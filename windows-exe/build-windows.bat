@echo off
setlocal
pushd "%~dp0" || exit /b 1

echo Installing dependencies and building EMI Payroll Windows executables...
call npm install
if errorlevel 1 goto :failed
call npm run build:win
if errorlevel 1 goto :failed

echo Build complete. Check the dist\ folder for the installer and portable executable.
popd
exit /b 0

:failed
set "build_exit=%errorlevel%"
echo Windows build failed with exit code %build_exit%. 1>&2
popd
exit /b %build_exit%
