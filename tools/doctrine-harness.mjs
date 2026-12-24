#!/usr/bin/env node
// doctrine-harness.mjs — honest verification for the doctrine shout system.
// fires EVERY active/candidate lesson through the REAL preflight script
// (not a reimplementation - the true path, subprocess and all) using probe
// prompts derived from the lesson's own tags. reports fires and misses.
//
// expansion room, designed-in:
//   --mode tag      (default: probes built from lesson tags)
//   --mode corpus   (future: realistic prompt corpus from probes/ dir)
//   --mode negative (future: assert unrelated prompts do NOT over-fire)
//   --json          machine output for copilot ingestion
// exit code 1 if any ACTIVE lesson is unreachable by its own tags.
// usage: node tools/doctrine-harness.mjs [--json] [--verbose]

import { readFileSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { execFileSync } from 'child_process'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LESSONS = resolve(root, 'doctrine', 'lessons.jsonl')
const PREFLIGHT = resolve(root, 'tools', 'doctrine-preflight.mjs')

const args = process.argv.slice(2)
const asJson = args.includes('--json')
const verbose = args.includes('--verbose')

const entries = readFileSync(LESSONS, 'utf8').split('\n').filter(Boolean)
  .map(l => { try { return JSON.parse(l) } catch { return null } })
  .filter(Boolean)

function probe(lesson) {
  // build a prompt from the lesson's own tokens, mimicking how a real
  // prompt would contain them. uses the strongest (longest) tags first.
  const tokens = [...(lesson.tags || []), ...String(lesson.shape).split(/[-_]/)].filter(t => t.length >= 4)
  const strongest = tokens.sort((a, b) => b.length - a.length).slice(0, 3)
  return `working on ${strongest.join(' ')} stuff now`
}

function fires(lesson, session) {
  const input = JSON.stringify({ prompt: probe(lesson), session_id: session })
  try {
    const out = execFileSync('node', [PREFLIGHT], { input, timeout: 8000 }).toString()
    if (!out.trim()) return { fired: false, reason: 'no output' }
    const ctx = JSON.parse(out)?.hookSpecificOutput?.additionalContext || ''
    // dedup means one session can only inject a rule once - use a fresh
    // session per probe. hit = this lesson's shape appears in the output
    return ctx.includes(lesson.shape)
      ? { fired: true }
      : { fired: false, reason: 'other rules matched but not this one', ctx: ctx.slice(0, 120) }
  } catch (e) {
    return { fired: false, reason: `harness error: ${String(e).slice(0, 80)}` }
  }
}

const runId = Date.now()
const results = []
for (const e of entries) {
  if (e.state !== 'active' && e.state !== 'candidate') {
    results.push({ id: e.id, shape: e.shape, state: e.state, skipped: true })
    continue
  }
  const r = fires(e, `harness-${runId}-${e.id}`)
  results.push({ id: e.id, shape: e.shape, state: e.state, tags: e.tags, ...r })
}

const testable = results.filter(r => !r.skipped)
const fired = testable.filter(r => r.fired)
const missedActive = testable.filter(r => !r.fired && r.state === 'active')

if (asJson) {
  console.log(JSON.stringify({ total: entries.length, testable: testable.length, fired: fired.length, missed_active: missedActive.length, results }, null, 1))
} else {
  console.log(`doctrine-harness: ${fired.length}/${testable.length} lessons reachable by their own tags`)
  for (const r of testable) {
    const mark = r.fired ? 'FIRE ' : 'MISS '
    console.log(`  ${mark} [${r.state}] ${r.shape}${!r.fired ? '  <- ' + r.reason : ''}`)
    if (verbose && r.tags) console.log(`       tags: ${r.tags.join(',')} | probe: "${probe(r)}"`)
  }
  if (missedActive.length) {
    console.log(`\nFAIL: ${missedActive.length} active lesson(s) unreachable - tags too weak or matcher broken`)
  } else {
    console.log(`\nPASS: every active lesson is reachable`)
  }
}
process.exit(missedActive.length ? 1 : 0)
