$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$env:PATH = "$ScriptDir\venv\Scripts;$env:PATH"
& "$ScriptDir\venv\Scripts\python.exe" "$ScriptDir\reflection.py" @args
