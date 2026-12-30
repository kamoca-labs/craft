import assert from 'node:assert'
import { spawnSync } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { ROOT, rulePath } from '../helpers.ts'

const LARGE = 20_000

function box(name = 'src/report.ts', size = LARGE) {
  const project = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-large-read-'))
  const file = path.join(project, name)
  fs.mkdirSync(path.dirname(file), { recursive: true })
  fs.writeFileSync(file, 'x'.repeat(size))
  const session = randomUUID()
  const read = (toolInput: object = {}, input: object = {}) => spawnSync('node', [rulePath('large-read')], {
    input: JSON.stringify({ session_id: session, cwd: project, tool_name: 'Read', tool_input: { file_path: file, ...toolInput }, ...input }),
    encoding: 'utf8',
    env: { ...process.env, HOOK_CASES_LOG: '/dev/null', CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PROJECT_DIR: project },
  })
  return { read, file }
}

test('denies the first whole read of a large file, and names the three ways out', () => {
  const result = box().read()
  assert.strictEqual(result.status, 2)
  for (const line of [/\[craft:large-read\]/, /report\.ts/, /craft:reader/, /offset/, /same call again/]) assert.match(result.stderr, line)
})

test('allows the same call again, because the session decided that it needs the whole file', () => {
  const { read } = box()
  read()
  assert.strictEqual(read().status, 0)
})

test('another session gets its own notice for the same file', () => {
  const { read } = box()
  read()
  assert.strictEqual(read({}, { session_id: randomUUID() }).status, 2)
})

test('allows a part of the file, a small file and a file that does not exist', () => {
  assert.strictEqual(box().read({ offset: 1, limit: 80 }).status, 0)
  assert.strictEqual(box().read({ limit: 80 }).status, 0)
  assert.strictEqual(box('src/small.ts', 4_000).read().status, 0)
  assert.strictEqual(box().read({ file_path: '/nowhere/missing.ts' }).status, 0)
})

test('allows an agent, because its context ends with the item', () => {
  assert.strictEqual(box().read({}, { agent_id: 'agent-1', agent_type: 'craft:reader' }).status, 0)
})

test('allows the instructions that the session must follow, and what is not text', () => {
  for (const name of ['CLAUDE.md', 'skills/code/SKILL.md', 'skills/code/references/flow/atdd.md', '.claude/memory/MEMORY.md', '.claude/local/activities/x/index.md', 'design/screen.png', 'docs/manual.pdf']) {
    assert.strictEqual(box(name).read().status, 0, name)
  }
})
