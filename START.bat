@echo off
setlocal
cd /d "%~dp0"
if not exist "Rajagala_Play_Offline.html" (
  echo Please extract the entire ZIP file first.
  pause
  exit /b 1
)
start "" "%~dp0Rajagala_Play_Offline.html"
exit /b
