// devin-timeclock.mjs - the agent's temporal sense, injected at SessionStart.
// standalone: reads journal shards directly, zero daemon dependency - the
// clock must work even when every other estate organ is down.
// prints hookSpecificOutput JSON on stdout for the SessionStart hook.
// compute-on-read from immutable append-only history; entries parsed, never fabricated.

import { readdirSync, readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'

const JOURNAL_DIR = resolve('C:/Users/htsou/CascadeProjects/sentinal-ops/journal')

function entries() {
  const out = []
  if (!existsSync(JOURNAL_DIR)) return out
  for (const f of readdirSync(JOURNAL_DIR)) {
    if (!f.endsWith('.jsonl')) continue
    try {
      for (const line of readFileSync(resolve(JOURNAL_DIR, f), 'utf-8').split('\n')) {
        if (!line.trim()) continue
        try { out.push(JSON.parse(line)) } catch { /* never fabricate */ }
      }
    } catch { /* skip unreadable shard */ }
  }
  return out
}

function entryTime(e) {
  if (e.ts) { const t = Date.parse(e.ts); if (!Number.isNaN(t)) return t }
  const m = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z/.exec(e.id || '')
  if (m) return Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6])
  return 0
}

function fmtAge(ms) {
  const s = Math.max(0, Math.round(ms / 1000))
  if (s < 120) return `${s}s`
  const m = Math.round(s / 60)
  if (m < 120) return `${m}m`
  const h = Math.round(m / 60)
  if (h < 72) return `${h}h`
  return `${Math.floor(h / 24)}d`
}

const nowMs = Date.now()
const now = new Date(nowMs)
const day = 86_400_000
const all = entries().map((e) => ({ e, t: entryTime(e) })).filter((x) => x.t > 0).sort((a, b) => a.t - b.t)

const lines = []
lines.push(`TIMECLOCK: ${now.toISOString()} (${now.toLocaleDateString('en-GB', { weekday: 'long', timeZone: 'UTC' })})`)

if (all.length === 0) {
  lines.push('journal DEGRADED/unreadable - do not trust continuity assumptions; verify state from files directly')
} else {
  const genesis = all[0].t
  const latest = all[all.length - 1].t
  const in7 = all.filter((x) => nowMs - x.t < 7 * day).length
  lines.push(`estate journal age: ${Math.floor((nowMs - genesis) / day)}d (${all.length} entries, cadence ${(in7 / 7).toFixed(1)}/day this week) - note: journal is younger than the estate/session`)
  lines.push(`last journal entry: ${fmtAge(nowMs - latest)} ago - read recent entries if you need session continuity`)
  const mm = now.getUTCMonth() + 1, dd = now.getUTCDate(), todayIso = now.toISOString().slice(0, 10)
  const onThisDay = all.filter((x) => {
    const d = new Date(x.t)
    return d.getUTCMonth() + 1 === mm && d.getUTCDate() === dd && d.toISOString().slice(0, 10) !== todayIso
  }).slice(-3)
  for (const x of onThisDay) {
    lines.push(`on this day: [${new Date(x.t).toISOString().slice(0, 10)}] ${(x.e.summary || '').slice(0, 120)}`)
  }
}
lines.push('reminder: your only native clock is this injection. for fresh time mid-session query http://127.0.0.1:8890/time (copilot) or re-derive from file timestamps - never guess durations.')

// triple mode: --plain for mid-session glances (the pocket watch),
// hook JSON for the SessionStart injection (the alarm clock),
// --auto for the UserPromptSubmit hook: self-throttled heartbeat that
// keeps the sense current mid-session without taxing every prompt.
if (process.argv.includes('--plain')) {
  process.stdout.write(lines.join('\n') + '\n')
} else if (process.argv.includes('--auto')) {
  const STAMP = resolve('C:/Users/htsou/CascadeProjects/sentinal-ops/data/timeclock-auto-stamp')
  const THROTTLE_MS = 15 * 60 * 1000 // one heartbeat per quarter hour at most
  let last = 0
  try { last = Number(readFileSync(STAMP, 'utf-8').trim()) || 0 } catch { /* first beat */ }
  if (nowMs - last < THROTTLE_MS) process.exit(0) // silent: sense is still fresh
  try {
    mkdirSync(resolve('C:/Users/htsou/CascadeProjects/sentinal-ops/data'), { recursive: true })
    writeFileSync(STAMP, String(nowMs))
  } catch { /* stamp failure never blocks the beat */ }
  const compact = [
    `TIMECLOCK heartbeat: ${now.toISOString()}`,
    all.length ? `last journal entry: ${fmtAge(nowMs - all[all.length - 1].t)} ago` : 'journal unreadable - verify state from files',
  ].join('\n')
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'UserPromptSubmit',
      additionalContext: compact,
    },
  }))
} else {
  process.stdout.write(JSON.stringify({
    hookSpecificOutput: {
      hookEventName: 'SessionStart',
      additionalContext: lines.join('\n'),
    },
  }))
}
