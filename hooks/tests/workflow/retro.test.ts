import assert from 'node:assert'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import { ROOT } from '../helpers.ts'

const YESTERDAY = Date.now() - 86_400_000
const at = (minute: number) => new Date(YESTERDAY + minute * 60_000).toISOString()
const user = (minute: number, content: unknown) => ({ type: 'user', timestamp: at(minute), message: { role: 'user', content } })
const tool = (minute: number, id: string, name: string, input: object) => ({ type: 'assistant', timestamp: at(minute), message: { content: [{ type: 'tool_use', id, name, input }] } })
const failure = (minute: number, id: string, content: string) => user(minute, [{ type: 'tool_result', tool_use_id: id, is_error: true, content }])

function home() {
  const config = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-retro-'))
  const project = path.join(config, 'my.app')
  fs.mkdirSync(project)
  const encoded = project.replace(/[^a-zA-Z0-9]/g, '-')
  const write = (file: string, entries: object[], folder = encoded) => {
    const target = path.join(config, 'projects', folder, file)
    fs.mkdirSync(path.dirname(target), { recursive: true })
    fs.writeFileSync(target, entries.map((entry) => JSON.stringify(entry)).join('\n'))
  }
  const run = (...args: string[]) => {
    const result = spawnSync('node', [path.join(ROOT, 'scripts', 'retro.ts'), '--json', ...args], { encoding: 'utf8', env: { ...process.env, CLAUDE_CONFIG_DIR: config, CLAUDE_PROJECT_DIR: project } })
    assert.strictEqual(result.status, 0, result.stderr)
    return JSON.parse(result.stdout).sessions
  }
  return { write, run, encoded }
}

test('a session shows its active time without the long pauses, in any order of the lines', () => {
  const box = home()
  box.write('s1.jsonl', [user(0, 'build the login'), user(100, 'and now?'), tool(5, 'a', 'Bash', { command: 'ls' }), tool(104, 'b', 'Bash', { command: 'ls' })])
  assert.strictEqual(box.run()[0].activeMinutes, 9)
})

test('denials, other errors, compactions and full test runs are counted', () => {
  const box = home()
  box.write('s1.jsonl', [
    user(0, 'go'),
    tool(1, 'a', 'Bash', { command: 'pnpm test:coverage' }),
    tool(2, 'b', 'Bash', { command: 'pnpm vitest run src/a.test.ts --coverage' }),
    tool(3, 'c', 'Bash', { command: 'sed -i x' }), failure(3, 'c', 'hook error: [code:no-shell-edit] do not edit'),
    tool(4, 'd', 'Bash', { command: 'false' }), failure(4, 'd', 'Exit code 1'),
    { type: 'system', subtype: 'compact_boundary', timestamp: at(5) },
  ])
  const [session] = box.run()
  assert.deepStrictEqual(session.denials, { 'code:no-shell-edit': 1 })
  assert.strictEqual(session.otherErrors, 1)
  assert.strictEqual(session.compactions, 1)
  assert.strictEqual(session.fullRuns, 1)
})

test('a check of the runner counts only when it ran a suite, not for a saved result, a busy resource or a lint', () => {
  const box = home()
  const check = (name: string) => ({ command: `node /p/code/scripts/check.ts run ${name}` })
  const answer = (minute: number, id: string, content: unknown) => user(minute, [{ type: 'tool_result', tool_use_id: id, content }])
  box.write('s1.jsonl', [
    user(0, 'go'),
    tool(1, 'a', 'Bash', check('backend-coverage')), answer(2, 'a', 'GREEN backend-coverage: ran in 40 s.'),
    tool(3, 'b', 'Bash', check('backend-coverage')), answer(3, 'b', [{ type: 'text', text: 'GREEN backend-coverage: saved result of 2026-12-22.' }]),
    tool(4, 'c', 'Bash', check('backend-lint')), answer(4, 'c', 'GREEN backend-lint: ran in 4 s.'),
    tool(5, 'd', 'Bash', check('frontend-tests')), answer(5, 'd', 'BUSY backend-coverage is running on "stack"'),
  ])
  assert.strictEqual(box.run()[0].fullRuns, 1)
})

test('the agents of a session are grouped by type, and a copied agent counts once', () => {
  const box = home()
  box.write('s1.jsonl', [user(0, 'go')])
  for (const name of ['agent-1', 'agent-copy']) {
    box.write(`s1/subagents/${name}.jsonl`, [user(1, 'brief'), tool(3, 'x', 'Bash', { command: 'npm run test:coverage' })])
    box.write(`s1/subagents/${name}.meta.json`, [{ agentType: 'craft:worker' }])
  }
  assert.deepStrictEqual(box.run()[0].agents, { 'craft:worker': { count: 1, activeMinutes: 2, fullRuns: 1 } })
})

test('the words of the user are listed without tool output, injected text and secrets', () => {
  const box = home()
  box.write('s1.jsonl', [
    user(0, 'no, the button is wrong'), user(1, '<system-reminder>x</system-reminder>'), user(2, [{ type: 'tool_result', content: 'output' }]),
    user(3, 'the password: hunter2-long and otpauth://totp/x?secret=ABC'), user(4, [{ type: 'text', text: 'stop repeating' }]),
  ])
  const { messages } = box.run()[0]
  assert.deepStrictEqual([messages[0], messages.at(-1), messages.length], ['no, the button is wrong', 'stop repeating', 3])
  assert.doesNotMatch(messages.join(' '), /hunter2|ABC/)
})

const queued = (minute: number, prompt: unknown, origin: object, extra = {}) => ({ type: 'attachment', timestamp: at(minute), attachment: { type: 'queued_command', prompt, commandMode: 'prompt', origin, ...extra } })
const NOTE = { type: 'text', text: '<system-reminder>\nThis came from a voice call.\n</system-reminder>\n\n' }

test('a message sent while Claude works, or spoken on a voice call, is a message of the user', () => {
  const box = home()
  box.write('s1.jsonl', [
    user(0, '<system-reminder>a note</system-reminder>\n\nbuild the login'),
    user(1, [NOTE, { type: 'text', text: 'Spoken on a voice call, by a caller who may not know of the latest messages above: I keep reminding you' }]),
    queued(2, [NOTE, { type: 'text', text: 'the worker is still fixed' }], { kind: 'human' }),
    queued(3, 'typed in the middle', { kind: 'human' }),
  ])
  assert.deepStrictEqual(box.run()[0].messages, ['build the login', 'I keep reminding you', 'the worker is still fixed', 'typed in the middle'])
})

test('a report of an agent, a task or another session is not a message of the user', () => {
  const box = home()
  box.write('s1.jsonl', [
    user(0, 'go'),
    queued(1, 'I am done', { kind: 'peer' }, { isMeta: true }),
    queued(2, 'finished', { kind: 'task-notification' }, { commandMode: 'task-notification' }),
    { ...user(3, 'I am done too'), origin: { kind: 'peer' } },
    user(4, '<system-reminder>x</system-reminder>\n\n<side-sessions-event>None works now</side-sessions-event>'),
  ])
  assert.deepStrictEqual(box.run()[0].messages, ['go'])
})

test('the link of a live design session is removed, because it carries a token', () => {
  const box = home()
  box.write('s1.jsonl', [user(0, 'join figcraft://join/abc?t=XYZ now')])
  assert.deepStrictEqual(box.run()[0].messages, ['join [removed] now'])
})

test('only the current project and its worktrees are read, unless all are asked, and the current session stays out', () => {
  const box = home()
  box.write('s1.jsonl', [user(0, 'one')])
  box.write('now.jsonl', [user(0, 'current')])
  box.write('w1.jsonl', [user(0, 'worktree')], `${box.encoded}--claude-worktrees-login`)
  box.write('o1.jsonl', [user(0, 'other')], `${box.encoded}-other`)
  const ids = (sessions: { id: string }[]) => sessions.map(({ id }) => id).sort()
  assert.deepStrictEqual(ids(box.run('--exclude', 'now')), ['s1', 'w1'])
  assert.deepStrictEqual(ids(box.run('--exclude', 'now', '--all')), ['o1', 's1', 'w1'])
  assert.deepStrictEqual(ids(box.run('--session', 's1')), ['s1'])
})

test('a broken line does not stop the report', () => {
  const box = home()
  box.write('s1.jsonl', [user(0, 'go'), 'not an entry' as never, null as never])
  assert.strictEqual(box.run().length, 1)
})
