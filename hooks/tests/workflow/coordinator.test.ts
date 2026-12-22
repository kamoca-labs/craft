import assert from 'node:assert'
import { test } from 'node:test'
import { board } from '../front-box.ts'
import { startActivity } from '../helpers.ts'

const PLAN = { goal: 'Pages in the list', items: [{ title: 'Pages', do: 'add pages', accept: 'page 2 has 10 items', check: 'true' }] }
const FILE = 'src/login/form.ts'
const CODER = { agent_id: 'a', agent_type: 'code:backend:coder' }

function started() {
  const box = board({ start: false })
  const result = box.activity('s', 'start', '--plan', box.planFile(PLAN))
  assert.strictEqual(result.status, 0, result.stderr)
  return box
}

test('the session of an activity commands, and its agents write the code', () => {
  const box = started()
  assert.match(box.edit('s', FILE).stderr, /\[craft:front-coordinator\].*agent/)
  assert.strictEqual(box.edit('s', FILE, CODER).status, 0)
  assert.strictEqual(box.edit('s', 'docs/PLAN.md').status, 0)
  assert.strictEqual(box.edit('someone-else', FILE).status, 0)
})

test('only the words of the user let the session write alone, and they stay in the record', () => {
  const box = started()
  assert.match(box.activity('s', 'mode', 'alone').stderr, /--quote/)
  assert.strictEqual(box.edit('s', FILE).status, 2)
  assert.strictEqual(box.activity('s', 'mode', 'alone', '--quote', 'do it yourself').status, 0)
  assert.strictEqual(box.edit('s', FILE).status, 0)
  assert.match(box.activity('s', 'show').stdout, /mode alone \| user: "do it yourself"/)
  assert.strictEqual(box.activity('s', 'mode', 'agents').status, 0)
  assert.strictEqual(box.edit('s', FILE).status, 2)
  assert.match(box.activity('s', 'mode', 'other').stderr, /agents or alone/)
})

test('a subagent does not release the session from its agents', () => {
  const box = started()
  assert.strictEqual(box.bash('s', 'node /p/activity.ts mode alone --quote "ok" --session s', CODER).status, 2)
})

test('an activity of an earlier version, with no mode in its file, holds no edit', () => {
  const box = board({ start: false })
  startActivity(box.dir, 's')
  assert.strictEqual(box.edit('s', FILE).status, 0)
})

test('an activity that is complete holds no edit', () => {
  const box = started()
  box.activity('s', 'begin', 'T1')
  box.activity('s', 'done', 'T1')
  assert.strictEqual(box.activity('s', 'verify', 'T1').status, 0)
  assert.match(box.stopActivity('s'), /ACTIVITY COMPLETE/)
  assert.strictEqual(box.edit('s', FILE).status, 0)
})

test('the end of the turn is free while the agents of the activity work', () => {
  const box = started()
  assert.strictEqual(box.stopActivity('s', { background_tasks: [{ id: 'x' }] }), '')
  assert.match(box.stopActivity('s'), /Next item: T1/)
})
