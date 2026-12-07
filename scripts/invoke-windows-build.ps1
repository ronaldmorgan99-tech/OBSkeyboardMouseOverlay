# Version-controlled PowerShell helper for native Windows compilation and output verification.
# Preserves executable paths and arguments as distinct values, validates AST syntax before running
# custom build scripts, enforces explicit native exit-code checks, and verifies PE output binaries.

param(
  [Parameter(Mandatory = $false)]
  [string]$ProjectName = $env:INPUT_PROJECT_NAME,

  [Parameter(Mandatory = $false)]
  [string]$BuildStrategy = $env:INPUT_BUILD_STRATEGY,

  [Parameter(Mandatory = $false)]
  [string]$BuildCommand = $env:INPUT_BUILD_COMMAND,

  [Parameter(Mandatory = $false)]
  [string[]]$AdditionalPyInstallerArgs = @(),

  [Parameter(Mandatory = $false)]
  [string]$WorkingDirectory = "",

  [Parameter(Mandatory = $false)]
  [switch]$VerifyOutputExecutable
)

$ErrorActionPreference = 'Stop'

if (-not [string]::IsNullOrWhiteSpace($WorkingDirectory)) {
  if (-not (Test-Path -LiteralPath $WorkingDirectory)) {
    throw "STAGE_FAILED: WORKSPACE_SETUP - Working directory does not exist: $WorkingDirectory"
  }
  Set-Location -LiteralPath $WorkingDirectory
}

$resolvedProjectName = if (-not [string]::IsNullOrWhiteSpace($ProjectName)) { $ProjectName.Trim() } else { "UniversalApp" }
$safeProjectName = ($resolvedProjectName -replace '\s+', '-' -replace '[^a-zA-Z0-9_-]', '')
if (-not $safeProjectName) { $safeProjectName = "UniversalApp" }

$resolvedStrategy = if (-not [string]::IsNullOrWhiteSpace($BuildStrategy)) { $BuildStrategy.Trim().ToLower() } else { "" }
$resolvedCommand = if (-not [string]::IsNullOrWhiteSpace($BuildCommand)) { $BuildCommand.Trim() } else { "" }

function Invoke-ValidatedCustomBuildScript {
  param(
    [Parameter(Mandatory = $true)]
    [string]$CommandText
  )

  $customScriptFile = "custom-build-step.ps1"
  Set-Content -LiteralPath $customScriptFile -Value $CommandText -Encoding utf8
  $scriptPath = (Resolve-Path -LiteralPath $customScriptFile).Path

  $tokens = $null
  $errors = $null
  $null = [System.Management.Automation.Language.Parser]::ParseFile(
    $scriptPath,
    [ref]$tokens,
    [ref]$errors
  )

  if ($null -ne $errors -and $errors.Count -gt 0) {
    Write-Host "Generated PowerShell syntax errors:" -ForegroundColor Red
    $errors | ForEach-Object {
      Write-Host $_.Message
    }
    $errMsg = "STAGE_FAILED: CUSTOM_SCRIPT_SYNTAX - Generated PowerShell script failed syntax validation."
    [Console]::Error.WriteLine($errMsg)
    throw $errMsg
  }

  $global:LASTEXITCODE = 0
  $pwshArgs = @('-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', $scriptPath)
  & pwsh @pwshArgs
  $customExitCode = $global:LASTEXITCODE
  if ($null -ne $customExitCode -and $customExitCode -ne 0) {
    $errMsg = "STAGE_FAILED: CUSTOM_BUILD_COMMAND - Custom build command failed with exit code $customExitCode."
    [Console]::Error.WriteLine($errMsg)
    throw $errMsg
  }
}

if ($resolvedStrategy -eq "pyinstaller" -or (Test-Path -LiteralPath "main.py") -or (Test-Path -LiteralPath "app.py")) {
  $isCustomNonPyInstaller = ($resolvedCommand -and
    $resolvedCommand -ne "npm install && npm run build && npx @tauri-apps/cli build" -and
    $resolvedCommand -notlike "*pyinstaller*")

  if ($isCustomNonPyInstaller) {
    Write-Host "Executing custom Python build script: $resolvedCommand" -ForegroundColor Cyan
    Invoke-ValidatedCustomBuildScript -CommandText $resolvedCommand
  } else {
    Write-Host "Preparing Python environment and dependencies..." -ForegroundColor Cyan
    $global:LASTEXITCODE = 0
    $pipUpgradeArgs = @('-m', 'pip', 'install', '--upgrade', 'pip', 'pyinstaller')
    & python @pipUpgradeArgs
    $pipExitCode = $global:LASTEXITCODE
    if ($null -ne $pipExitCode -and $pipExitCode -ne 0) {
      if (-not (Get-Command pyinstaller -ErrorAction SilentlyContinue)) {
        $errMsg = "STAGE_FAILED: PYTHON_DEPENDENCY_INSTALL - Failed to install pyinstaller (exit code $pipExitCode) and pyinstaller is not available on PATH."
        [Console]::Error.WriteLine($errMsg)
        throw $errMsg
      }
      Write-Warning "pip upgrade exited with code $pipExitCode; proceeding with installed pyinstaller."
      $global:LASTEXITCODE = 0
    }

    if (Test-Path -LiteralPath "requirements.txt") {
      Write-Host "Installing requirements.txt..." -ForegroundColor Cyan
      $global:LASTEXITCODE = 0
      $pipReqArgs = @('install', '-r', 'requirements.txt')
      & pip @pipReqArgs
      $reqExitCode = $global:LASTEXITCODE
      if ($null -ne $reqExitCode -and $reqExitCode -ne 0) {
        $errMsg = "STAGE_FAILED: PYTHON_REQUIREMENTS_INSTALL - Installing requirements.txt failed with exit code $reqExitCode."
        [Console]::Error.WriteLine($errMsg)
        throw $errMsg
      }
    }

    $entryPoint = if (Test-Path -LiteralPath "main.py") { "main.py" } elseif (Test-Path -LiteralPath "app.py") { "app.py" } else { "main.py" }
    if (-not (Test-Path -LiteralPath $entryPoint)) {
      $errMsg = "STAGE_FAILED: PYTHON_ENTRYPOINT_VALIDATION - Required Python entry point '$entryPoint' was not found in '$((Get-Location).Path)'."
      [Console]::Error.WriteLine($errMsg)
      throw $errMsg
    }

    $cleanExtraArgs = @()
    if ($null -ne $AdditionalPyInstallerArgs -and $AdditionalPyInstallerArgs.Count -gt 0) {
      $cleanExtraArgs = @($AdditionalPyInstallerArgs | Where-Object { $null -ne $_ -and [string]$_ -ne '' })
    } elseif ($env:INPUT_PYINSTALLER_ARGS -and -not [string]::IsNullOrWhiteSpace($env:INPUT_PYINSTALLER_ARGS)) {
      $argTokens = $null
      $argErrors = $null
      $null = [System.Management.Automation.Language.Parser]::ParseInput("Write-Output -- " + $env:INPUT_PYINSTALLER_ARGS, [ref]$argTokens, [ref]$argErrors)
      if ($null -ne $argErrors -and $argErrors.Count -gt 0) {
        $errMsg = "STAGE_FAILED: PYINSTALLER_ARG_VALIDATION - Malformed INPUT_PYINSTALLER_ARGS: $($argErrors[0].Message)"
        [Console]::Error.WriteLine($errMsg)
        throw $errMsg
      }
      foreach ($tok in ($argTokens | Select-Object -Skip 2)) {
        if ($tok.Kind -ne [System.Management.Automation.Language.TokenKind]::EndOfInput) {
          $tokVal = if ($null -ne $tok.Value) { [string]$tok.Value } else { [string]$tok.Text }
          if (-not [string]::IsNullOrEmpty($tokVal)) {
            $cleanExtraArgs += $tokVal
          }
        }
      }
    }

    $pyinstallerArgs = @(
      '--onefile',
      '--windowed',
      '--name',
      $safeProjectName
    )
    if ($cleanExtraArgs.Count -gt 0) {
      $pyinstallerArgs += $cleanExtraArgs
    }
    $pyinstallerArgs += $entryPoint

    $displayCommand = "pyinstaller " + ($pyinstallerArgs -join " ")
    Write-Host "Invoking PyInstaller: $displayCommand" -ForegroundColor Cyan

    $global:LASTEXITCODE = 0
    & pyinstaller @pyinstallerArgs
    $pyExitCode = $global:LASTEXITCODE
    if ($null -ne $pyExitCode -and $pyExitCode -ne 0) {
      $errMsg = "STAGE_FAILED: PYINSTALLER_COMPILATION - PyInstaller failed with exit code $pyExitCode."
      [Console]::Error.WriteLine($errMsg)
      throw $errMsg
    }
  }
} else {
  $isCustomNonTauri = ($resolvedCommand -and
    $resolvedCommand -ne "npm install && npm run build && npx @tauri-apps/cli build" -and
    $resolvedCommand -ne "npx @tauri-apps/cli build")

  if ($isCustomNonTauri) {
    Write-Host "Executing custom build script: $resolvedCommand" -ForegroundColor Cyan
    Invoke-ValidatedCustomBuildScript -CommandText $resolvedCommand
  } else {
    $global:LASTEXITCODE = 0
    $tauriCliArgs = @('@tauri-apps/cli', 'build')
    & npx @tauriCliArgs
    $tauriExitCode = $global:LASTEXITCODE
    if ($null -ne $tauriExitCode -and $tauriExitCode -ne 0) {
      $errMsg = "STAGE_FAILED: TAURI_COMPILATION - Tauri build failed with exit code $tauriExitCode."
      [Console]::Error.WriteLine($errMsg)
      throw $errMsg
    }
  }
}

if ($VerifyOutputExecutable -or $env:REQUIRE_COMPILE_OUTPUT_EXE -eq "true") {
  $foundExes = @(Get-ChildItem -Path . -Filter "*.exe" -File -Recurse -ErrorAction SilentlyContinue | Where-Object {
    $_.FullName -notlike '*node_modules*' -and
    $_.FullName -notlike '*\.cargo\*' -and
    $_.FullName -notlike '*/.cargo/*' -and
    $_.FullName -notlike '*\build\*' -and
    $_.FullName -notlike '*/build/*' -and
    $_.FullName -notlike '*\deps\*' -and
    $_.FullName -notlike '*/deps/*' -and
    $_.Length -ge 512
  })

  $validPeExes = @()
  foreach ($cand in $foundExes) {
    $bytes = [System.IO.File]::ReadAllBytes($cand.FullName)
    if ($bytes.Length -ge 512 -and $bytes[0] -eq 0x4D -and $bytes[1] -eq 0x5A) {
      $validPeExes += $cand
    }
  }

  if ($validPeExes.Count -eq 0) {
    $errMsg = "STAGE_FAILED: OUTPUT_EXECUTABLE_VALIDATION - Compilation finished with exit code 0, but no valid Windows PE executable (.exe with MZ header) was produced."
    [Console]::Error.WriteLine($errMsg)
    throw $errMsg
  }
}
