@echo off
echo =====================================================
echo   MongoDB Installation Script for D Drive
echo =====================================================
echo.

REM Check if running as administrator
net session >nul 2>&1
if %errorLevel% == 0 (
    echo ✅ Running as administrator
) else (
    echo ❌ Please run this script as administrator
    echo Right-click and select "Run as administrator"
    pause
    exit /b 1
)

echo 📁 Creating MongoDB directory on D drive...
if not exist "D:\MongoDB" mkdir "D:\MongoDB"
cd /d "D:\MongoDB"

echo 📁 Creating data and log directories...
if not exist "D:\MongoDB\data\db" mkdir "D:\MongoDB\data\db"
if not exist "D:\MongoDB\logs" mkdir "D:\MongoDB\logs"

echo 📁 Creating config directory...
if not exist "D:\MongoDB\config" mkdir "D:\MongoDB\config"

echo 📝 Creating MongoDB configuration file...
(
echo # MongoDB Configuration File
echo # D:\MongoDB\config\mongod.conf
echo.
echo storage:
echo   dbPath: "D:\\MongoDB\\data\\db"
echo   journal:
echo     enabled: true
echo.
echo systemLog:
echo   destination: file
echo   path: "D:\\MongoDB\\logs\\mongod.log"
echo   logAppend: true
echo.
echo net:
echo   bindIp: 127.0.0.1
echo   port: 27017
echo.
echo security:
echo   authorization: disabled
echo.
echo setParameter:
echo   enableLocalhostAuthBypass: true
) > "D:\MongoDB\config\mongod.conf"

echo 🔽 MongoDB configuration created at D:\MongoDB\config\mongod.conf
echo.
echo ⚠️  MANUAL STEPS REQUIRED:
echo.
echo 1. Download MongoDB Community Server from:
echo    https://www.mongodb.com/try/download/community
echo.
echo 2. During installation:
echo    - Choose "Custom" installation
echo    - Set installation path to: D:\MongoDB\Server\7.0
echo    - Uncheck "Install MongoDB as a Service" (we'll do it manually)
echo    - Uncheck "Install MongoDB Compass" (optional)
echo.
echo 3. After installation, add to System PATH:
echo    D:\MongoDB\Server\7.0\bin
echo.
echo 4. Install MongoDB as Windows Service:
echo    mongod --config "D:\MongoDB\config\mongod.conf" --install --serviceName "MongoDB"
echo.
echo 5. Start MongoDB service:
echo    net start MongoDB
echo.
echo 📁 Directory structure created:
echo    D:\MongoDB\
echo    ├── config\
echo    │   └── mongod.conf
echo    ├── data\
echo    │   └── db\
echo    ├── logs\
echo    └── Server\ (after installation)
echo.
pause