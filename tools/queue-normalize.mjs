// queue-normalize.mjs — keep the pull-list dense and honest.
// Scheme (operator 2026-10-12): rank = pull order, contiguous 1..N over OPEN
// items only. Done items archive to queue.done[] (history preserved, board clean).
// New items append at bottom with queued_utc stamped — never fabricate dates.
// Run after any queue edit, or let the doctrine check flag drift.
import { readFileSync, writeFileSync } from 'fs'

const FILE = 'C:/Users/htsou/CascadeProjects/sentinal-ops/queue.json'
const j = JSON.parse(readFileSync(FILE, 'utf8').replace(/^﻿/, ''))

const open = (j.queue || []).filter(i => i.state === 'open')
const done = (j.queue || []).filter(i => i.state === 'done')

// stable sort by existing rank (nulls last), then compact to 1..N
open.sort((a, b) => (a.rank ?? 999) - (b.rank ?? 999))
open.forEach((item, i) => {
  item.rank = i + 1
  if (!item.queued_utc) item.queued_utc = null // unknown age stays unknown
})

// done items keep their last rank for history, appended to done[]
done.forEach((item, i) => { item.archived_rank = item.rank ?? null })

j.queue = open
j.done = [...(j.done || []), ...done]
j.note = 'rank = pull order over OPEN items, dense 1..N (queue-normalize.mjs). done[] = archive. queued_utc null = unknown age.'

writeFileSync(FILE, JSON.stringify(j, null, 2))
console.log(`open: ${open.length} (ranks 1-${open.length}) | archived done: ${j.done.length}`)
