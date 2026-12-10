#!/usr/bin/env node
// lesson-append.mjs — frictionless doctrine capture.
// One command: what burned, what shape, what rule it suggests.
// Lessons live in doctrine/lessons.jsonl (append-only, like the journal)
// and flow outward via the audit sweep + dispatch injection.
//
// usage: node tools/lesson-append.mjs --shape small-sample-overconfidence \
//          --evidence "win11-lean brain false L4 at launch, conf read high on 3 samples" \
//          --rule "predictive instruments require maturity gates before alerting" \
//          [--tags brain,prediction] [--state lesson|candidate|active] [--promote 9.6]
//
// --promote <doctrine-ref>: mark this lesson as the origin evidence of an
// existing doctrine section — links scars to laws so the bible can cite its
// problems instead of floating free.

import { appendFileSync, mkdirSync, readFileSync, existsSync } from 'fs'
import { resolve, dirname } from 'path'
import { fileURLToPath } from 'url'
import { randomBytes } from 'crypto'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const FILE = resolve(root, 'doctrine', 'lessons.jsonl')

const args = {}
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, '')] = process.argv[i + 1]

const shape = String(args.shape || '').trim()
const evidence = String(args.evidence || '').trim()
const rule = String(args.rule || '').trim()
if (!shape || !rule) { console.error('--shape and --rule required'); process.exit(2) }

const valid = ['lesson', 'candidate', 'active', 'retired']
const state = valid.includes(args.state) ? args.state : 'lesson'

const now = new Date()
const compact = now.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')
const entry = {
  id: `L-${compact}-${randomBytes(2).toString('hex')}`,
  ts: now.toISOString(),
  shape,
  evidence: evidence || null,
  rule,
  tags: args.tags ? String(args.tags).split(',').map(s => s.trim()).filter(Boolean) : [],
  state,
  promotes: args.promote || null,
  recurrence: 0,
  recurrence_dates: [],
}

mkdirSync(resolve(root, 'doctrine'), { recursive: true })
appendFileSync(FILE, JSON.stringify(entry) + '\n', 'utf8')
console.log(`lesson ${entry.id} [${state}] -> ${FILE}`)
console.log(`  shape: ${shape}`)
console.log(`  rule:  ${rule}`)
if (entry.promotes) console.log(`  promotes doctrine ${entry.promotes}`)
