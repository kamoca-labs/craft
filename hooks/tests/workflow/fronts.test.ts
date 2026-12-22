import assert from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { LOGIN, SEARCH, board } from '../front-box.ts'

const VERIFIER = { agent_id: 'a1', agent_type: 'craft:verifier' }

test('the master plans the fronts, and each one has a goal, paths and criteria', () => {
  const box = board()
  assert.match(box.cli('m', 'board').stdout, /login\s+planned.*\n.*search\s+planned/)
  const bad = board({ start: false })
  const result = bad.start([{ id: 'login', title: 'Login', goal: 'x', paths: [], accept: [] }])
  assert.strictEqual(result.status, 1)
  assert.match(result.stderr, /login: paths is empty/)
  assert.match(result.stderr, /login: accept is empty/)
})

test('a second plan does not replace a board with work in progress', () => {
  assert.match(board().start([LOGIN]).stderr, /still has open work/)
})

test('a front opens only after the fronts it needs are accepted', () => {
  const box = board({ fronts: [LOGIN, { ...SEARCH, needs: ['login'] }] })
  assert.match(box.cli('f2', 'open', 'search').stderr, /needs login/)
})

test('two open fronts never share a checkout, a path or a resource', () => {
  const box = board({ fronts: [LOGIN, SEARCH, { ...SEARCH, id: 'nested', paths: ['src/login/form'] }, { ...SEARCH, id: 'stack', paths: ['src/stack'], uses: ['dev-stack'] }] })
  assert.strictEqual(box.cli('f1', 'open', 'login').status, 0)
  assert.match(box.cli('f2', 'open', 'search').stderr, /same checkout/)
  const other = box.worktree('search')
  assert.match(box.cliIn(other, 'f2', 'open', 'nested').stderr, /src\/login/)
  assert.match(box.cliIn(other, 'f2', 'open', 'stack').stderr, /dev-stack/)
  assert.strictEqual(box.cliIn(other, 'f2', 'open', 'search').status, 0)
})

test('a front of another session needs a reason to be taken over', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  assert.match(box.cli('f9', 'open', 'login').stderr, /--takeover/)
  assert.strictEqual(box.cli('f9', 'open', 'login', '--takeover', 'the session stopped at the limit').status, 0)
})

test('a front is delivered only with a passing verdict for each criterion on the current files', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  assert.match(box.cli('f1', 'deliver', 'login').stderr, /C1.*no verdict/)
  box.pass('login', 'C1')
  box.cli('f1', 'verdict', 'login', '--criterion', 'C2', '--fail', '--evidence', 'the error does not appear')
  assert.match(box.cli('f1', 'deliver', 'login').stderr, /C2.*the error does not appear/)
  box.pass('login', 'C2')
  box.write('src/login/form.ts', 'changed')
  assert.match(box.cli('f1', 'deliver', 'login').stderr, /C1.*files changed after the verdict/)
  box.pass('login', 'C1')
  box.pass('login', 'C2')
  assert.strictEqual(box.cli('f1', 'deliver', 'login').status, 0)
})

test('a verdict needs evidence', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  assert.match(box.cli('f1', 'verdict', 'login', '--criterion', 'C1', '--pass').stderr, /--evidence/)
})

test('a criterion of the user needs the words of the user, and the verifier cannot give it', () => {
  const box = board({ fronts: [{ ...LOGIN, accept: [{ text: 'the mockup is approved', by: 'user' }] }] })
  box.cli('f1', 'open', 'login')
  assert.match(box.cli('f1', 'verdict', 'login', '--criterion', 'C1', '--pass', '--evidence', 'looks fine').stderr, /user/)
  assert.match(box.cli('f1', 'approve', 'login', '--criterion', 'C1').stderr, /--quote/)
  assert.strictEqual(box.cli('f1', 'approve', 'login', '--criterion', 'C1', '--quote', 'ok, approved').status, 0)
  assert.strictEqual(box.cli('f1', 'deliver', 'login').status, 0)
})

test('a change outside the paths of the front stops the delivery until the master widens them', () => {
  const box = board()
  box.write('notes.txt', 'dirty before the front')
  box.cli('f1', 'open', 'login')
  box.write('src/shared.ts', 'x')
  box.pass('login', 'C1')
  box.pass('login', 'C2')
  const result = box.cli('f1', 'deliver', 'login')
  assert.match(result.stderr, /src\/shared\.ts/)
  assert.doesNotMatch(result.stderr, /notes\.txt/)
  assert.match(box.cli('f1', 'widen', 'login', '--paths', 'src/shared.ts', '--reason', 'x').stderr, /only the master/)
  assert.strictEqual(box.cli('m', 'widen', 'login', '--paths', 'src/shared.ts', '--reason', 'shared rule').status, 0)
  assert.match(box.cli('f1', 'deliver', 'login').stderr, /files changed after the verdict/)
})

test('only the master accepts a delivery, and a returned front comes back with the reason', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  assert.match(box.cli('m', 'accept', 'login', '--note', 'ok').stderr, /not delivered/)
  box.pass('login', 'C1')
  box.pass('login', 'C2')
  box.cli('f1', 'deliver', 'login')
  assert.match(box.cli('f1', 'accept', 'login', '--note', 'ok').stderr, /only the master/)
  box.cli('m', 'return', 'login', '--reason', 'the empty state is missing')
  assert.match(box.cli('f1', 'show', 'login').stdout, /the empty state is missing/)
  assert.match(box.cli('f1', 'deliver', 'login').stderr, /C1/)
  box.pass('login', 'C1')
  box.pass('login', 'C2')
  box.cli('f1', 'deliver', 'login')
  assert.strictEqual(box.cli('m', 'accept', 'login', '--note', 'read the diff and opened the screen').status, 0)
  assert.match(box.cli('m', 'board').stdout, /login\s+accepted/)
})

test('the prompt of a front names the skill, the front and nothing that needs the conversation', () => {
  assert.match(board().cli('m', 'prompt', 'login').stdout, /craft:front.*login/s)
})

test('the lessons of a front stay in its record', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  box.cli('f1', 'lesson', 'login', '--kind', 'failed', '--text', 'two builders edited the same dictionary')
  assert.match(box.cli('m', 'show', 'login').stdout, /two builders edited the same dictionary/)
})

test('the board of a worktree is the board of the main checkout', () => {
  const box = board()
  assert.match(box.cliIn(box.worktree('w'), 'm', 'board').stdout, /login/)
})

test('the master and its agents never edit code while a front is not accepted, and can write docs', () => {
  const box = board()
  assert.match(box.edit('m', 'src/login/form.ts').stderr, /\[craft:front-roles\].*master/)
  assert.strictEqual(box.edit('m', 'src/login/form.ts', { agent_id: 'a', agent_type: 'craft:worker' }).status, 2)
  assert.strictEqual(box.edit('m', 'docs/PLAN.md').status, 0)
  assert.strictEqual(box.edit('someone-else', 'src/login/form.ts').status, 0)
})

test('a front and its agents edit code only inside the paths of the front', () => {
  const box = board()
  box.cli('f1', 'open', 'login')
  assert.strictEqual(box.edit('f1', 'src/login/form.ts').status, 0)
  assert.match(box.edit('f1', 'src/search/list.ts').stderr, /src\/login/)
  assert.strictEqual(box.edit('other-id', 'src/search/list.ts', { agent_id: 'a', agent_type: 'craft:worker' }).status, 2)
})

test('only the verifier agent records a verdict', () => {
  const box = board()
  const verdict = 'node "/plugins/craft/scripts/front.ts" verdict login --criterion C1 --pass --evidence x --session f1'
  assert.match(box.bash('f1', verdict).stderr, /craft:verifier/)
  assert.strictEqual(box.bash('f1', verdict, { agent_id: 'a', agent_type: 'craft:worker' }).status, 2)
  assert.strictEqual(box.bash('f1', verdict, VERIFIER).status, 0)
  for (const hidden of ['node /p/front.ts --session f1 verdict login --criterion C1 --pass --evidence x', 'F=/p/front.ts; node $F verdict login --criterion C1 --pass --evidence x']) {
    assert.strictEqual(box.bash('f1', hidden, { agent_id: 'a', agent_type: 'code:backend:coder' }).status, 2, hidden)
  }
  assert.strictEqual(box.bash('f1', 'node /p/front.ts lesson login --kind worked --text "the verdict came fast"').status, 0)
})

test('a front opened from a subfolder still sees a change after the verdict', () => {
  const box = board()
  const inside = path.join(box.dir, 'src')
  box.cliIn(inside, 'f1', 'open', 'login')
  box.pass('login', 'C1')
  box.pass('login', 'C2')
  box.write('src/login/form.ts', 'changed')
  assert.match(box.cliIn(inside, 'f1', 'deliver', 'login').stderr, /files changed after the verdict/)
})

test('a subagent never accepts, returns, widens, approves or commits', () => {
  const box = board()
  for (const command of ['accept', 'return', 'widen', 'approve', 'start']) {
    assert.strictEqual(box.bash('f1', `node /plugins/craft/scripts/front.ts ${command} login --session m`, VERIFIER).status, 2, command)
  }
  assert.strictEqual(box.bash('f1', 'git commit -m x', { agent_id: 'a', agent_type: 'craft:worker' }).status, 2)
  for (const agentType of ['code:backend:coder', 'code:test:runner', 'design:figcraft-designer']) assert.strictEqual(box.bash('f1', 'git push', { agent_id: 'a', agent_type: agentType }).status, 2, agentType)
  assert.strictEqual(box.bash('f1', 'git commit -m x').status, 0)
})

test('the end of the turn is held once while the front is not delivered', () => {
  const box = board()
  assert.strictEqual(box.stop('f1'), null)
  box.cli('f1', 'open', 'login')
  const held = box.stop('f1')
  assert.strictEqual(held.decision, 'block')
  assert.match(held.reason, /C1/)
  assert.strictEqual(box.stop('f1', { stop_hook_active: true }), null)
  assert.strictEqual(box.stop('f1', { background_tasks: [{ id: 'x' }] }), null)
  assert.strictEqual(box.stop('f1', { last_assistant_message: 'Which one?' }), null)
  assert.strictEqual(box.stop('m'), null)
  box.cli('f1', 'block', 'login', '--reason', 'waits for the mockup')
  assert.strictEqual(box.stop('f1'), null)
})

test('the records stay out of git', () => {
  const box = board()
  assert.strictEqual(fs.readFileSync(path.join(box.dir, '.claude', 'local', '.gitignore'), 'utf8').trim(), '*')
})
