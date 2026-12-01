@echo off
rem Lanzador de VideoMaker: ejecuta scripts\vm.py con el Python del entorno virtual.
rem Uso:  .\vm.cmd <comando> [argumentos]      (.\vm.cmd ayuda  para ver los comandos)
setlocal
if "%VIDEOMAKER_HOME%"=="" set "VIDEOMAKER_HOME=%USERPROFILE%\.videomaker"
set "PYTHONUTF8=1"
set "VM_PY=%VIDEOMAKER_HOME%\venv\Scripts\python.exe"
if not exist "%VM_PY%" (
  echo [vm] No existe el entorno virtual en "%VIDEOMAKER_HOME%\venv". Revisa PENDIENTES.md ^(seccion Entorno^).
  exit /b 1
)
"%VM_PY%" "%~dp0scripts\vm.py" %*
exit /b %ERRORLEVEL%
