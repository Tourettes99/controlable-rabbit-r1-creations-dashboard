@echo off
echo Stopping any running Node processes...
taskkill /F /IM node.exe

echo.
echo Cleaning Vite cache...
cd dashboard
if exist "node_modules\.vite" (
    rmdir /s /q "node_modules\.vite"
    echo Vite cache cleared.
) else (
    echo No Vite cache found.
)

echo.
echo Starting Dashboard with force update...
call npm run dev -- --force
pause
