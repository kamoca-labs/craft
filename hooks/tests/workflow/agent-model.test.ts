import assert from 'node:assert'
import { test } from 'node:test'
import { sandbox } from '../helpers.ts'

const start = (toolInput: object, tool = 'Agent') => sandbox({ activity: false }).pre('agent-model', tool, { prompt: 'x', description: 'x', ...toolInput })

test('denies an agent that writes or judges when the call has no model', () => {
  for (const subagent_type of ['craft:worker', 'craft:verifier', 'code:backend:coder', 'code:test:frontend:feature', 'code:frontend:auditor', 'design:figcraft-designer', 'general-purpose', 'claude', 'Explore', 'Plan']) {
    const result = start({ subagent_type })
    assert.strictEqual(result.status, 2, subagent_type)
    assert.match(result.stderr, /\[craft:agent-model\].*model/, subagent_type)
    assert.ok(result.stderr.includes(subagent_type), subagent_type)
  }
})

test('denies a call with no type, because it starts the general agent', () => {
  assert.strictEqual(start({}).status, 2)
})

test('denies an empty model and the older name of the tool', () => {
  assert.strictEqual(start({ subagent_type: 'craft:worker', model: '' }).status, 2)
  assert.strictEqual(start({ subagent_type: 'craft:worker' }, 'Task').status, 2)
})

test('allows any model that the call names', () => {
  for (const model of ['haiku', 'sonnet', 'opus', 'fable']) assert.strictEqual(start({ subagent_type: 'craft:worker', model }).status, 0, model)
})

test('allows an agent that has its own model or cannot take one', () => {
  for (const subagent_type of ['craft:goldfish', 'craft:reader','code:test:runner', 'fork', 'web-fetch', 'claude-code-guide', 'other-plugin:agent']) {
    assert.strictEqual(start({ subagent_type }).status, 0, subagent_type)
  }
})
