# PowerShell Validator for Windows 3.00 Format ICO
# Ensures src-tauri/icons/icon.ico passes Microsoft RC.EXE / tauri-winres resource compilation without RC2175 errors

param(
  [string]$IconPath = "src-tauri/icons/icon.ico"
)

$ErrorActionPreference = 'Stop'

Write-Host "==========================================" -ForegroundColor Cyan
Write-Host "WINDOWS ICO VALIDATION & RC.EXE COMPLIANCE" -ForegroundColor Cyan
Write-Host "Target: $IconPath" -ForegroundColor Cyan
Write-Host "==========================================" -ForegroundColor Cyan

if ([string]::IsNullOrWhiteSpace($IconPath) -or -not (Test-Path -LiteralPath $IconPath)) {
  Write-Host "STAGE_FAILED: ICON_VALIDATION - ERROR: $IconPath does not exist." -ForegroundColor Red
  Write-Host "The Windows build cannot continue." -ForegroundColor Red
  exit 1
}

$fileItem = Get-Item -LiteralPath $IconPath
$fileSize = $fileItem.Length
Write-Host "File size: $fileSize bytes" -ForegroundColor DarkCyan

if ($fileSize -lt 62) {
  Write-Host "STAGE_FAILED: ICON_VALIDATION - ERROR: $IconPath is too small ($fileSize bytes; minimum Windows 3.00 ICO is 62 bytes)." -ForegroundColor Red
  Write-Host "The build cannot continue." -ForegroundColor Red
  exit 1
}

$resolvedIconPath = (Resolve-Path -LiteralPath $IconPath).Path
$bytes = [System.IO.File]::ReadAllBytes($resolvedIconPath)

# Print first 16 bytes in HEX
$lastIndex = [Math]::Min(15, $bytes.Length - 1)
$hexHeader = if ($bytes.Length -gt 0) {
  ($bytes[0..$lastIndex] | ForEach-Object { "{0:X2}" -f $_ }) -join " "
} else {
  ""
}
Write-Host "First bytes (HEX): $hexHeader" -ForegroundColor DarkCyan

# Detect common invalid formats
if ($bytes[0] -eq 0x89 -and $bytes[1] -eq 0x50 -and $bytes[2] -eq 0x4E -and $bytes[3] -eq 0x47) {
  Write-Host "ERROR: $IconPath is a raw PNG file renamed to .ico, NOT a genuine Windows ICO container." -ForegroundColor Red
  Write-Host "RC.EXE requires authentic Windows 3.00 format DIB icons. (RC2175)" -ForegroundColor Red
  exit 1
}

if ($bytes[0] -eq 0x41 -and $bytes[1] -eq 0x41 -and $bytes[2] -eq 0x41) {
  Write-Host "ERROR: $IconPath contains Base64 ASCII text string instead of binary data." -ForegroundColor Red
  Write-Host "The file was corrupted during transfer or double-encoded. (RC2175)" -ForegroundColor Red
  exit 1
}

if ($bytes[0] -eq 0x3C -and ($bytes[1] -eq 0x21 -or $bytes[1] -eq 0x68 -or $bytes[1] -eq 0x48)) {
  Write-Host "ERROR: $IconPath contains HTML text instead of binary icon data." -ForegroundColor Red
  exit 1
}

# Verify ICONDIR Header
$reserved = [BitConverter]::ToUInt16($bytes, 0)
$type = [BitConverter]::ToUInt16($bytes, 2)
$count = [BitConverter]::ToUInt16($bytes, 4)

if ($reserved -ne 0 -or $type -ne 1 -or $count -lt 1) {
  Write-Host "ERROR: $IconPath is not a valid Windows ICO file (reserved=$reserved, type=$type, count=$count)." -ForegroundColor Red
  Write-Host "The build cannot continue." -ForegroundColor Red
  exit 1
}

Write-Host "Valid ICO container header: $count embedded image representation(s)." -ForegroundColor Green

$allValid = $true
for ($i = 0; $i -lt $count; $i++) {
  $entryOffset = 6 + ($i * 16)
  if ($entryOffset + 16 -gt $bytes.Length) {
    Write-Host "ERROR: Directory entry $i exceeds file boundary." -ForegroundColor Red
    $allValid = $false
    break
  }

  $w = $bytes[$entryOffset]
  $h = $bytes[$entryOffset + 1]
  $displayW = if ($w -eq 0) { 256 } else { [int]$w }
  $displayH = if ($h -eq 0) { 256 } else { [int]$h }
  $planes = [BitConverter]::ToUInt16($bytes, $entryOffset + 4)
  $bitCount = [BitConverter]::ToUInt16($bytes, $entryOffset + 6)
  $bytesInRes = [BitConverter]::ToUInt32($bytes, $entryOffset + 8)
  $imageOffset = [BitConverter]::ToUInt32($bytes, $entryOffset + 12)

  if ($imageOffset + $bytesInRes -gt $bytes.Length) {
    Write-Host "ERROR: Image $i offset ($imageOffset) or size ($bytesInRes) exceeds file length ($($bytes.Length))." -ForegroundColor Red
    $allValid = $false
    break
  }

  # Inspect DIB Header (BITMAPINFOHEADER)
  if ($bytesInRes -lt 40) {
    Write-Host "ERROR: Image $i payload is too small for BITMAPINFOHEADER ($bytesInRes bytes)." -ForegroundColor Red
    $allValid = $false
    break
  }

  $biSize = [BitConverter]::ToUInt32($bytes, $imageOffset)
  if ($biSize -ne 40) {
    Write-Host "ERROR: Image $i ($displayW x $displayH) has biSize=$biSize (expected 40 for Windows 3.00 DIB header)." -ForegroundColor Red
    Write-Host "Compressed PNG-in-ICO images are rejected by Microsoft RC.EXE with error RC2175." -ForegroundColor Red
    $allValid = $false
    break
  }

  $biWidth = [BitConverter]::ToInt32($bytes, $imageOffset + 4)
  $biHeight = [BitConverter]::ToInt32($bytes, $imageOffset + 8)
  $biPlanes = [BitConverter]::ToUInt16($bytes, $imageOffset + 12)
  $biBitCount = [BitConverter]::ToUInt16($bytes, $imageOffset + 14)
  $biCompression = [BitConverter]::ToUInt32($bytes, $imageOffset + 16)

  if ($biCompression -ne 0) {
    Write-Host "ERROR: Image $i has compression=$biCompression (expected 0 for uncompressed BI_RGB)." -ForegroundColor Red
    $allValid = $false
    break
  }

  Write-Host "  ✓ Image #${i}: ${displayW}x${displayH} @ ${bitCount}bpp (DIB: biSize=40, biWidth=$biWidth, biHeight=$biHeight, biPlanes=$biPlanes, biCompression=0 [BI_RGB])" -ForegroundColor DarkGreen
}

if (-not $allValid) {
  Write-Host "==========================================" -ForegroundColor Red
  Write-Host "ERROR: $IconPath is not in 3.00 format. RC.EXE will fail with error RC2175." -ForegroundColor Red
  Write-Host "The build cannot continue." -ForegroundColor Red
  Write-Host "==========================================" -ForegroundColor Red
  exit 1
}

Write-Host "==========================================" -ForegroundColor Green
Write-Host "SUCCESS: $IconPath is 100% compliant with Windows 3.00 format (RC.EXE / tauri-winres ready)." -ForegroundColor Green
Write-Host "==========================================" -ForegroundColor Green
exit 0
