# worker.ps1 - Ctrl+C で即座に終了可能な worker 起動スクリプト
# 使用方法: powershell -ExecutionPolicy Bypass -File worker\worker.ps1

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:PATH = "$ScriptDir\venv\Scripts;$env:PATH"
& "$ScriptDir\venv\Scripts\python.exe" "$ScriptDir\worker.py" @args
