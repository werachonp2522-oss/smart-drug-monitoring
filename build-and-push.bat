@echo off
setlocal enabledelayedexpansion

:: Load Docker Hub variables from .env if they exist
if exist .env (
    for /f "tokens=2 delims==" %%i in ('findstr /i "^DOCKER_HUB_USERNAME=" .env') do set "DOCKER_HUB_USERNAME=%%i"
    for /f "tokens=2 delims==" %%i in ('findstr /i "^DOCKER_IMAGE_TAG=" .env') do set "DOCKER_IMAGE_TAG=%%i"
)

:: Get Username
set USERNAME=%DOCKER_HUB_USERNAME%
if "%USERNAME%" == "" set USERNAME=sdm
if "%USERNAME%"=="your_docker_hub_username" set USERNAME=sdm

if "%USERNAME%"=="sdm" (
    set /p INPUT_USERNAME="Enter your Docker Hub username: "
    if not "!INPUT_USERNAME!"=="" (
        set USERNAME=!INPUT_USERNAME!
    )
)

set TAG=%DOCKER_IMAGE_TAG%
if "%TAG%"=="" set TAG=latest

echo =============================================
echo Building and Pushing to Docker Hub
echo Username: %USERNAME%
echo Tag: %TAG%
echo =============================================

:: 1. Backend build & push
echo --^> Building backend image: %USERNAME%/sdm-backend:%TAG%...
docker build -t %USERNAME%/sdm-backend:%TAG% -f .\backend\Dockerfile --target prod .\backend
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Backend build failed!
    exit /b %ERRORLEVEL%
)

echo --^> Pushing backend image to Docker Hub...
docker push %USERNAME%/sdm-backend:%TAG%
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Backend push failed!
    exit /b %ERRORLEVEL%
)

:: 2. Frontend build & push
echo --^> Building frontend image: %USERNAME%/sdm-frontend:%TAG%...
docker build -t %USERNAME%/sdm-frontend:%TAG% -f .\frontend\Dockerfile .\frontend
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Frontend build failed!
    exit /b %ERRORLEVEL%
)

echo --^> Pushing frontend image to Docker Hub...
docker push %USERNAME%/sdm-frontend:%TAG%
if %ERRORLEVEL% neq 0 (
    echo [ERROR] Frontend push failed!
    exit /b %ERRORLEVEL%
)

echo =============================================
echo Successfully built and pushed all images!
echo You can deploy using: docker compose -f docker-compose.prod.yml up -d
echo =============================================
