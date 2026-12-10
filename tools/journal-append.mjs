#!/usr/bin/env node
// journal-append — shared writer for the sentinal-ops journal.
// Usage: node tools/journal-append.mjs --author devin --kind handoff \
//          --summary "..." [--refs a,b,c] [--supersedes <id>]
// Appends one contract-shaped line to journal/YYYY-MM.<author>.jsonl.
// Atomic per line; per-author files mean no lock contention.
import { appendFileSync, mkdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { randomBytes } from 'node:crypto'

const here = dirname(fileURLToPath(import.meta.url))
const JOURNAL_DIR = resolve(here, '..', 'journal')

const args = {}
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1]

const author = String(args.author || '')
const kind = String(args.kind || '')
const summary = String(args.summary || '').replace(/\\n/g, ' ').replace(/\s+/g, ' ').trim()
if (!['harry', 'devin', 'copilot'].includes(author)) { console.error('author must be harry|devin|copilot'); process.exit(2) }
if (!['handoff', 'decision', 'note', 'event'].includes(kind)) { console.error('kind must be handoff|decision|note|event'); process.exit(2) }
if (!summary) { console.error('--summary required'); process.exit(2) }

const now = new Date()
const compact = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
const nonce = randomBytes(2).toString('hex')
const entry = {
  id: `${compact}-${author}-${nonce}`,
  ts: now.toISOString(),
  author, kind, summary,
  refs: args.refs ? String(args.refs).split(',').map((s) => s.trim()).filter(Boolean) : [],
  supersedes: args.supersedes || null,
}

mkdirSync(JOURNAL_DIR, { recursive: true })
const month = now.toISOString().slice(0, 7)
const file = resolve(JOURNAL_DIR, `${month}.${author}.jsonl`)
const line = JSON.stringify(entry) + '\n'
// tiny EBUSY retry — Windows file locks are transient
for (let attempt = 0; ; attempt++) {
  try { appendFileSync(file, line, 'utf8'); break }
  catch (e) {
    if ((e.code === 'EBUSY' || e.code === 'EPERM') && attempt < 5) { await new Promise((r) => setTimeout(r, 100 * (attempt + 1))); continue }
    throw e
  }
}
console.log(`journaled ${entry.id} -> ${file}`)
