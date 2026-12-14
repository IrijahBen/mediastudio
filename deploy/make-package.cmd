@echo off
REM Builds media-studio.zip for Namecheap. Run "npm run build" first.
cd /d "%~dp0.."
if not exist .next\BUILD_ID (
  echo The app is not built yet. Run: npm run build
  exit /b 1
)
if exist deploy-out rmdir /S /Q deploy-out
mkdir deploy-out
xcopy .next deploy-out\.next\ /E /I /Q /EXCLUDE:deploy\exclude.txt >nul
xcopy public deploy-out\public\ /E /I /Q /EXCLUDE:deploy\exclude.txt >nul
xcopy prisma deploy-out\prisma\ /E /I /Q >nul
xcopy scripts deploy-out\scripts\ /E /I /Q >nul
copy package.json deploy-out\ >nul
copy package-lock.json deploy-out\ >nul
copy next.config.mjs deploy-out\ >nul
copy server.js deploy-out\ >nul
if exist media-studio.zip del media-studio.zip
tar -a -c -f media-studio.zip -C deploy-out .next public prisma scripts package.json package-lock.json next.config.mjs server.js
echo.
echo Created media-studio.zip - upload it into the media-studio folder on the server.
