#!/usr/bin/env node
// doctrine-preflight.mjs — Devin CLI UserPromptSubmit hook.
// Tag-matched doctrine injection: reads the prompt, matches against active
// lesson tags/shapes, injects ONLY relevant laws — nothing on unrelated prompts.
//
// Safeguards (per operator spec):
//   - fast local read: lessons.jsonl direct, zero network/daemon, sub-ms parse
//   - hard cap: max 5 matching rules, never a wall of text
//   - session dedup: each rule injects once per session_id (temp file state)
//
// stdin:  {"prompt": "...", "session_id": "..."}
// stdout: {"hookSpecificOutput": {"hookEventName": "UserPromptSubmit",
//         "additionalContext": "..."}} — or nothing when no rules match.

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { tmpdir } from 'os'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const LESSONS = resolve(root, 'doctrine', 'lessons.jsonl')
const MAX_RULES = 5

let input = ''
process.stdin.on('data', d => input += d)
process.stdin.on('end', () => {
  try { main(JSON.parse(input)) } catch { process.exit(0) }
})

function main(data) {
  const prompt = String(data.prompt || '').toLowerCase()
  const sessionId = String(data.session_id || 'unknown')
  if (!prompt.trim()) process.exit(0)

  let entries = []
  try {
    entries = readFileSync(LESSONS, 'utf8').split('\n').filter(Boolean)
      .map(l => { try { return JSON.parse(l) } catch { return null } })
      .filter(e => e && (e.state === 'active' || e.state === 'candidate'))
  } catch { process.exit(0) }
  if (!entries.length) process.exit(0)

  // session dedup: which rule ids already injected this session
  const stateDir = resolve(tmpdir(), 'devin-doctrine-preflight')
  const stateFile = resolve(stateDir, sessionId.replace(/[^a-zA-Z0-9-]/g, '_') + '.json')
  let seen = []
  try { seen = JSON.parse(readFileSync(stateFile, 'utf8')) } catch { /* first prompt */ }

  // match: any tag or shape token (>=4 chars) appearing in the prompt
  const scored = []
  for (const e of entries) {
    if (seen.includes(e.id)) continue
    const tokens = [...(e.tags || []), ...String(e.shape).split(/[-_]/)].map(t => t.toLowerCase()).filter(t => t.length >= 4)
    const hits = tokens.filter(t => prompt.includes(t)).length
    if (hits > 0) scored.push({ e, hits })
  }
  scored.sort((a, b) => b.hits - a.hits)
  const picked = scored.slice(0, MAX_RULES)
  if (!picked.length) process.exit(0)

  // record injections for dedup
  try {
    mkdirSync(stateDir, { recursive: true })
    writeFileSync(stateFile, JSON.stringify([...seen, ...picked.map(p => p.e.id)]))
  } catch { /* dedup is polish, never a blocker */ }

  const lines = picked.map(p =>
    `- [${p.e.state}] ${p.e.rule} (shape: ${p.e.shape}${p.e.promotes ? ', doctrine §' + p.e.promotes : ''})`)
  const context = '[estate doctrine — laws matching this prompt, comply or violate knowingly]\n' + lines.join('\n')

  process.stdout.write(JSON.stringify({
    hookSpecificOutput: { hookEventName: 'UserPromptSubmit', additionalContext: context },
  }))
}
