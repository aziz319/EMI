@echo off
echo Installing dependencies and building EMI Payroll Windows (.exe)...
call npm install
call npm run build:win
echo Done! Check the dist\ folder for EMI Payroll System Setup .exe and portable .exe.
pause
