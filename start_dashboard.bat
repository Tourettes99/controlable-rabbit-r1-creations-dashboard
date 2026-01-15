@echo off
echo Starting Vibe Coding Dashboard...

start cmd /k "cd server && node server.js"
timeout /t 2 >nul
start cmd /k "cd dashboard && npm run dev"

timeout /t 4 >nul
start http://localhost:5173

echo Dashboard should be running at http://localhost:5173
echo Backend running at http://localhost:3001
pause
