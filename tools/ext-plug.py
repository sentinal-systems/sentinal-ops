# ext-plug.py - the estate's extension plug. semi-permanent mute for editor
# extensions: renames the extension dir to <name>.estate-muted, which the
# editor cannot activate. everything preserved byte-for-byte; unmute reverts.
# survives nothing being lost, re-appliable after updates, journaled on use.
# usage: py ext-plug.py mute|unmute|status [filter]   (default filter: java)
import sys, json, time, subprocess
from pathlib import Path

EXT_DIR = Path.home() / '.devin' / 'extensions'
MUTED_SUFFIX = '.estate-muted'
JOURNAL = Path(__file__).parent / 'journal-append.mjs'

def state():
    live, muted = [], []
    if EXT_DIR.exists():
        for d in EXT_DIR.iterdir():
            if not d.is_dir():
                continue
            (muted if d.name.endswith(MUTED_SUFFIX) else live).append(d)
    return live, muted

def matches(d, filt):
    base = d.name.replace(MUTED_SUFFIX, '')
    return filt.lower() in base.lower()

def journal(summary):
    try:
        subprocess.run(['node', str(JOURNAL), '--author', 'devin', '--kind', 'note',
                        '--summary', summary], capture_output=True, timeout=15)
    except Exception:
        pass

def mute(filt):
    live, _ = state()
    targets = [d for d in live if matches(d, filt)]
    if not targets:
        print(f'nothing live matching "{filt}"'); return
    for d in targets:
        dest = d.with_name(d.name + MUTED_SUFFIX)
        if dest.exists():
            print(f'skip {d.name}: muted copy already exists (update reinstalled?)')
            continue
        try:
            d.rename(dest)
            print(f'MUTED: {d.name}')
        except PermissionError:
            print(f'LOCKED (will retry next logon): {d.name}')
    journal(f'ext-plug mute [{filt}]: ' + ', '.join(d.name for d in targets))

def unmute(filt):
    _, muted = state()
    targets = [d for d in muted if matches(d, filt)]
    if not targets:
        print(f'nothing muted matching "{filt}"'); return
    for d in targets:
        dest = d.with_name(d.name[:-len(MUTED_SUFFIX)])
        if dest.exists():
            print(f'skip {d.name}: live copy exists - update reinstalled; inspect first')
            continue
        try:
            d.rename(dest)
            print(f'UNMUTED: {dest.name}')
        except PermissionError:
            print(f'LOCKED (close the editor first): {d.name}')
    journal(f'ext-plug unmute [{filt}]: ' + ', '.join(d.name for d in targets))

def status(filt=None):
    live, muted = state()
    if filt:
        live = [d for d in live if matches(d, filt)]
        muted = [d for d in muted if matches(d, filt)]
    print(f'live ({len(live)}):')
    for d in sorted(live, key=lambda x: x.name): print('  ' + d.name)
    print(f'muted ({len(muted)}):')
    for d in sorted(muted, key=lambda x: x.name): print('  ' + d.name)

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'status'
    filt = sys.argv[2] if len(sys.argv) > 2 else ('java' if cmd in ('mute','unmute') else None)
    {'mute': mute, 'unmute': unmute, 'status': status}.get(cmd, status)(filt) if filt else {'mute': mute, 'unmute': unmute}.get(cmd, lambda f: status(None))(filt)

# MANUAL REVERSAL (no tools, no agent, no memory - pure explorer):
#   1. open  C:\Users\htsou\.devin\extensions\
#   2. any folder ending in .estate-muted - rename it, delete the suffix
#   3. stop the auto-plug forever: delete  shell:startup\estate-extplug.bat
#   (or double-click Desktop\RESTORE-JAVA-EXTENSIONS.bat which does both)
