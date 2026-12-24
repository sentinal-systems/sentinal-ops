# ext-plug-startup.ps1 - logon-time plug applier. runs BEFORE devin desktop
# opens, while nothing holds extension dirs. re-mutes after updates reinstall.
# estate law: wired by default or it does not exist.
py "C:/Users/htsou/CascadeProjects/sentinal-ops/tools/ext-plug.py" mute java *> "C:/Users/htsou/CascadeProjects/sentinal-ops/telemetry/ext-plug-last.log"
