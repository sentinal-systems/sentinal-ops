# Register-VpsSnapshotTask.ps1 — schedule the monthly VPS snapshot pull.
# Runs on the 2nd of each month at 06:00 local (VPS snapshot completes
# on the 1st at 04:17 UTC). Per-user task, no admin required.
schtasks /Create /TN "Sentinal-VpsSnapshotPull" /SC MONTHLY /D 2 /ST 06:00 `
  /TR "powershell.exe -NoProfile -ExecutionPolicy Bypass -File \"C:\Users\htsou\CascadeProjects\sentinal-ops\checks\Invoke-VpsSnapshotPull.ps1\"" /F
schtasks /Query /TN "Sentinal-VpsSnapshotPull" /FO LIST | Select-Object -First 8
