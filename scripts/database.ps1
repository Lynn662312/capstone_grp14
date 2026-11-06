param([ValidateSet('start','stop','status')][string]$Action = 'start')
$ErrorActionPreference = 'Stop'
$localRoot = Join-Path (Split-Path $PSScriptRoot -Parent) '../.local'
$pgCtl = Join-Path $localRoot 'server/pgsql/bin/pg_ctl.exe'
$data = Join-Path $localRoot 'pgdata'
if (!(Test-Path $pgCtl)) { throw 'PostgreSQL binaries are missing from ../.local/server/pgsql.' }
if ($Action -eq 'start') {
    & $pgCtl -D $data status *> $null
    if ($LASTEXITCODE -eq 0) { Write-Output 'PostgreSQL is already running.'; exit 0 }
    & $pgCtl -D $data -l (Join-Path $localRoot 'postgresql.log') -w start
} elseif ($Action -eq 'stop') {
    & $pgCtl -D $data -m fast -w stop
} else { & $pgCtl -D $data status }
exit $LASTEXITCODE
