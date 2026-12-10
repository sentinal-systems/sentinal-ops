# Register-OpsSyncTask.ps1 - daily evening ops-sync (atlas scan + publish + push).
# The VPS mirror stays fresh without anyone remembering to run ops-sync.ps1;
# the SYNC OPS button in the copilot HUD remains the manual path.
param([string]$Time = '21:00')

$action = New-ScheduledTaskAction -Execute 'powershell.exe' `
  -Argument '-NoProfile -ExecutionPolicy Bypass -File "C:\Users\htsou\CascadeProjects\sentinal-ops\tools\ops-sync.ps1"'
$trigger = New-ScheduledTaskTrigger -Daily -At $Time
Register-ScheduledTask -TaskName 'SentinalOps-Sync' -Action $action -Trigger $trigger -Force |
  Select-Object TaskName, State
