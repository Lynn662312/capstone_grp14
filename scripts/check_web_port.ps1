$ErrorActionPreference = 'Stop'
try {
    $listener = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
    if (-not $listener) { exit 0 }
    try {
        $spec = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/openapi.json' -TimeoutSec 3
        $health = Invoke-RestMethod -Uri 'http://127.0.0.1:8000/api/health' -TimeoutSec 3
        if ($spec.info.title -eq 'Dementia Care Digital Support API' -and $health.status -eq 'ok') { exit 10 }
    } catch { }
    exit 11
} catch {
    Write-Host 'Unable to check port 8000.'
    exit 1
}
