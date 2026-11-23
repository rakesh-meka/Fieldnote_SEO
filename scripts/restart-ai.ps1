# Reload the local AI service without interrupting the browser or gateway.
$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
$artifactRoot = Join-Path $projectRoot '.artifacts'
$stateFile = Join-Path $artifactRoot 'processes.json'
if (-not (Test-Path -LiteralPath $stateFile)) { throw 'Start the application with start.ps1 first.' }
$records = @(Get-Content -LiteralPath $stateFile -Raw | ConvertFrom-Json)
$record = $records | Where-Object { $_.Name -eq 'ai' }
if (-not $record) { throw 'No Luma-managed AI service is recorded.' }
$process = Get-Process -Id $record.Id -ErrorAction SilentlyContinue
if ($process -and $process.StartTime.ToUniversalTime().Ticks -ne ([datetime]$record.StartTime).ToUniversalTime().Ticks) { throw 'Process identity changed; refusing to stop it.' }
if ($process) {
    & taskkill.exe /PID $record.Id /T /F | Out-Null
    if ($LASTEXITCODE -ne 0) { throw 'Could not stop the existing AI service tree.' }
    $process.WaitForExit(5000) | Out-Null
}
$pythonExe = Join-Path $projectRoot '.venv\Scripts\python.exe'
$next = Start-Process -FilePath $pythonExe -ArgumentList '-m uvicorn app:app --host 127.0.0.1 --port 3000' -WorkingDirectory (Join-Path $projectRoot 'ai-layer') -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $artifactRoot 'ai.out.log') -RedirectStandardError (Join-Path $artifactRoot 'ai.err.log')
$record.Id = $next.Id
$record.StartTime = $next.StartTime.ToUniversalTime().ToString('o')
ConvertTo-Json -InputObject $records | Set-Content -LiteralPath $stateFile
for ($attempt = 0; $attempt -lt 20; $attempt++) {
    try { $null = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/health' -TimeoutSec 2; Write-Output 'AI service restarted. Browser content was preserved.'; return } catch { Start-Sleep -Milliseconds 500 }
}
throw 'AI service did not become ready; check .artifacts/ai.err.log.'
