# New-GameProject.ps1 — stamp a disciplined Unity game skeleton
# Proven by the Bunker Builders spike (2026-12-11). Copies PATTERNS, not demo code.
# Usage: powershell -File New-GameProject.ps1 -Name "My Game" [-Path "E:\CascadeProjects"]
#
# What it stamps:
#   folder spine, Packages/manifest (minimal: no URP/Burst), .gitignore,
#   Assets/Scripts/{Core,Runtime,Editor}, validator skeleton, debug overlay,
#   serialized-material discipline note, git init.
# What it deliberately does NOT stamp: RAM preflight wrapper or build script —
# those wrap `unity run` invocations and live in sentinal-ops until proven twice.

param(
    [Parameter(Mandatory=$true)][string]$Name,
    [string]$Path = "E:\CascadeProjects",
    [string]$UnityVersion = "6000.3.10f1"
)

$ErrorActionPreference = 'Stop'
$projectRoot = Join-Path $Path $Name
if (Test-Path $projectRoot) { Write-Error "already exists: $projectRoot"; exit 1 }

# --- folder spine ---
$dirs = @(
    "$projectRoot/Assets/Scripts/Core",
    "$projectRoot/Assets/Scripts/Runtime",
    "$projectRoot/Assets/Scripts/Editor",
    "$projectRoot/Assets/Scenes",
    "$projectRoot/docs",
    "$projectRoot/Packages",
    "$projectRoot/ProjectSettings"
)
$dirs | ForEach-Object { New-Item -ItemType Directory -Force -Path $_ | Out-Null }

# --- minimal manifest: deliberately no URP, no Burst (the spike's lesson:
#     unneeded packages cost RAM and import time on constrained machines) ---
@'
{
  "dependencies": {
    "com.unity.modules.accessibility": "1.0.0",
    "com.unity.modules.ai": "1.0.0",
    "com.unity.modules.androidjni": "1.0.0",
    "com.unity.modules.animation": "1.0.0",
    "com.unity.modules.assetbundle": "1.0.0",
    "com.unity.modules.audio": "1.0.0",
    "com.unity.modules.cloth": "1.0.0",
    "com.unity.modules.director": "1.0.0",
    "com.unity.modules.imageconversion": "1.0.0",
    "com.unity.modules.imgui": "1.0.0",
    "com.unity.modules.jsonserialize": "1.0.0",
    "com.unity.modules.particlesystem": "1.0.0",
    "com.unity.modules.physics": "1.0.0",
    "com.unity.modules.physics2d": "1.0.0",
    "com.unity.modules.screencapture": "1.0.0",
    "com.unity.modules.terrain": "1.0.0",
    "com.unity.modules.terrainphysics": "1.0.0",
    "com.unity.modules.tilemap": "1.0.0",
    "com.unity.modules.ui": "1.0.0",
    "com.unity.modules.uielements": "1.0.0",
    "com.unity.modules.umbra": "1.0.0",
    "com.unity.modules.unityanalytics": "1.0.0",
    "com.unity.modules.unitywebrequest": "1.0.0",
    "com.unity.modules.unitywebrequestassetbundle": "1.0.0",
    "com.unity.modules.unitywebrequestaudio": "1.0.0",
    "com.unity.modules.unitywebrequesttexture": "1.0.0",
    "com.unity.modules.unitywebrequestwww": "1.0.0",
    "com.unity.modules.vehicles": "1.0.0",
    "com.unity.modules.video": "1.0.0",
    "com.unity.modules.vr": "1.0.0",
    "com.unity.modules.wind": "1.0.0",
    "com.unity.modules.xr": "1.0.0"
  }
}
'@ | Set-Content "$projectRoot/Packages/manifest.json" -Encoding UTF8

# --- project version ---
"m_EditorVersion: $UnityVersion" | Set-Content "$projectRoot/ProjectSettings/ProjectVersion.txt" -Encoding UTF8

# --- gitignore: the Unity standard, lean ---
@'
[Ll]ibrary/
[Tt]emp/
[Oo]bj/
[Bb]uild/
[Bb]uilds/
[Ll]ogs/
[Uu]ser[Ss]ettings/
MemoryCaptures/
*.csproj
*.sln
*.user
*.pidb
*.booproj
.vs/
.idea/
crashlytics-build.properties
'@ | Set-Content "$projectRoot/.gitignore" -Encoding UTF8

# --- design canon stub ---
@'
# $Name — design canon

## What this is
(spike? game? tool? name it honestly — see doctrine lesson simplified-slice-conflation)

## Core loop
## Materials / vocabulary
## Milestones
'@ | Set-Content "$projectRoot/docs/DESIGN.md" -Encoding UTF8 -NoNewline:$false

# --- validator skeleton: the pattern that caught real bugs in the spike ---
@'
using UnityEngine;

namespace Game.Core.EditorTools
{
    /// <summary>
    /// Validator skeleton — the pattern: hard numeric assertions in batchmode.
    /// Copy this into Assets/Scripts/Editor/YourValidator.cs, rename namespace,
    /// fill in Check() calls. Run headless:
    ///   unity run "PROJECT" -- -executeMethod NAMESPACE.YourValidator.RunBatch
    /// Exit code 0 = green, 1 = red. The validator is the game's immune system.
    /// </summary>
    public static class ValidatorSkeleton
    {
        static int failures;

        public static void RunBatch()
        {
            Debug.Log("[validator] skeleton run — replace with real assertions");
            // Check(true, "sanity");
            if (failures == 0) Debug.Log("[validator] ALL CHECKS PASSED");
            else { Debug.Log($"[validator] FAILED — {failures} assertion(s)"); UnityEditor.EditorApplication.Exit(1); }
        }

        static void Check(bool condition, string label)
        {
            if (condition) Debug.Log($"[validator] ok: {label}");
            else { failures++; Debug.LogError($"[validator] FAIL: {label}"); }
        }
    }
}
'@ | Set-Content "$projectRoot/Assets/Scripts/Editor/ValidatorSkeleton.cs" -Encoding UTF8

# --- debug overlay skeleton: never fly blind in a build ---
@'
using UnityEngine;

namespace Game.Runtime
{
    /// <summary>
    /// On-screen debug overlay — the instrument panel. Toggle F1.
    /// Doctrine: editor-build-divergence — players ship with this so
    /// build-only failures surface in seconds, not after a guessing session.
    /// </summary>
    public sealed class DebugOverlay : MonoBehaviour
    {
        public Camera Cam;
        bool visible = true;
        string lastError = "";
        float fps;

        void OnEnable() => Application.logMessageReceived += OnLog;
        void OnDisable() => Application.logMessageReceived -= OnLog;

        void OnLog(string msg, string stack, LogType type)
        {
            if (type == LogType.Error || type == LogType.Exception)
                lastError = msg.Length > 120 ? msg.Substring(0, 120) : msg;
        }

        void Update()
        {
            if (Input.GetKeyDown(KeyCode.F1)) visible = !visible;
            fps = fps * 0.95f + (1f / Mathf.Max(Time.unscaledDeltaTime, 0.0001f)) * 0.05f;
        }

        void OnGUI()
        {
            if (!visible) return;
            GUI.Box(new Rect(8, 8, 300, 70), GUIContent.none);
            GUI.Label(new Rect(16, 12, 290, 60),
                $"FPS {fps:F0}\npos {(Cam ? Cam.transform.position.ToString("F1") : "?")}\n[F1] toggle" +
                (lastError.Length > 0 ? $"\nERR: {lastError}" : ""));
        }
    }
}
'@ | Set-Content "$projectRoot/Assets/Scripts/Runtime/DebugOverlay.cs" -Encoding UTF8

# --- git init ---
Push-Location $projectRoot
git init | Out-Null
git add -A
git -c user.name="Devin" -c user.email="158243242+devin-ai-integration[bot]@users.noreply.github.com" commit -qm "scaffold: New-GameProject.ps1 skeleton ($Name)" | Out-Null
Pop-Location

Write-Output "scaffolded: $projectRoot"
Write-Output "next: open in Unity $UnityVersion, build first scene, run validator"
