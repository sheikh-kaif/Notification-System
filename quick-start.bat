@echo off
echo =====================================================
echo 🔔 Notification System - Quick Start
echo =====================================================
echo.

echo Checking if MongoDB is running...
echo Make sure MongoDB is running (mongod)
echo.

echo Starting Backend Server...
cd server
start cmd /k "npm run dev"
echo Backend started on http://localhost:5000
echo.

timeout /t 3 /nobreak

echo Starting Frontend Development Server...
cd ..\client
start cmd /k "npm run dev"
echo Frontend started on http://localhost:5173
echo.

echo =====================================================
echo ✓ Both servers are starting!
echo.
echo Frontend: http://localhost:5173
echo Backend:  http://localhost:5000
echo.
echo Open http://localhost:5173 in your browser
echo =====================================================
