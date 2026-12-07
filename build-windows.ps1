python -m pip install --upgrade pip pyinstaller
if (Test-Path requirements.txt) { pip install -r requirements.txt }
pyinstaller --onefile --windowed --name OBSkeyboardMouseOverlay main.py