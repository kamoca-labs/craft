import assert from 'node:assert'
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { ROOT, rulePath } from './helpers.ts'

export const LOGIN = { id: 'login', title: 'Login', goal: 'The user signs in', paths: ['src/login'], uses: ['dev-stack'], accept: [{ text: 'a valid user reaches the home' }, { text: 'a wrong password shows the error' }] }
export const SEARCH = { id: 'search', title: 'Search', goal: 'The user finds an item', paths: ['src/search'], accept: [{ text: 'the list shows the match' }] }

export function board({ start = true, fronts = [LOGIN, SEARCH] as object[] } = {}) {
  const home = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'craft-fronts-')))
  const dir = path.join(home, 'app')
  const write = (file: string, content: string) => {
    fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true })
    fs.writeFileSync(path.join(dir, file), content)
  }
  const git = (...args: string[]) => {
    const result = spawnSync('git', ['-c', 'user.name=test', '-c', 'user.email=test@example.com', ...args], { cwd: dir, encoding: 'utf8' })
    assert.strictEqual(result.status, 0, result.stderr)
  }
  write('src/login/form.ts', 'one')
  git('init', '-q', '-b', 'main')
  git('add', '-A')
  git('commit', '-q', '-m', 'base')
  const env = (cwd: string) => ({ ...process.env, CLAUDE_PROJECT_DIR: cwd, CLAUDE_PLUGIN_ROOT: ROOT, HOOK_CASES_LOG: path.join(home, 'cases.jsonl') })
  const cliIn = (cwd: string, session: string, ...args: string[]) =>
    spawnSync('node', [path.join(ROOT, 'scripts', 'front.ts'), ...args, '--session', session], { cwd, encoding: 'utf8', env: env(cwd) })
  const cli = (session: string, ...args: string[]) => cliIn(dir, session, ...args)
  const hook = (rule: string, input: object) =>
    spawnSync('node', [rulePath(rule)], { cwd: dir, encoding: 'utf8', env: env(dir), input: JSON.stringify({ cwd: dir, tool_input: {}, ...input }) })
  const begin = (plan: object[]) => {
    const file = path.join(home, 'plan.json')
    fs.writeFileSync(file, JSON.stringify({ goal: 'The app', fronts: plan }))
    return cli('m', 'start', '--plan', file)
  }
  if (start) {
    const result = begin(fronts)
    assert.strictEqual(result.status, 0, result.stderr)
  }
  return {
    dir, write, cli, cliIn, start: begin,
    activity: (session: string, ...args: string[]) =>
      spawnSync('node', [path.join(ROOT, 'scripts', 'activity.ts'), ...args, '--session', session], { cwd: dir, encoding: 'utf8', env: env(dir) }),
    planFile: (plan: object) => {
      const file = path.join(home, 'activity.json')
      fs.writeFileSync(file, JSON.stringify(plan))
      return file
    },
    stopActivity: (session: string, input = {}) => hook('activity-gate', { hook_event_name: 'Stop', session_id: session, last_assistant_message: 'Done.', ...input }).stdout,
    worktree: (name: string) => {
      git('worktree', 'add', '-q', '-b', name, path.join(home, name))
      return path.join(home, name)
    },
    pass: (front: string, criterion: string) => assert.strictEqual(cli('f1', 'verdict', front, '--criterion', criterion, '--pass', '--evidence', 'seen on the screen').status, 0),
    edit: (session: string, file: string, agent = {}) => hook('front-roles', { session_id: session, tool_name: 'Edit', tool_input: { file_path: path.join(dir, file) }, ...agent }),
    bash: (session: string, command: string, agent = {}) => hook('front-roles', { session_id: session, tool_name: 'Bash', tool_input: { command }, ...agent }),
    stop: (session: string, input = {}) => {
      const result = hook('front-gate', { hook_event_name: 'Stop', session_id: session, last_assistant_message: 'Done.', ...input })
      assert.strictEqual(result.status, 0, result.stderr)
      return result.stdout ? JSON.parse(result.stdout) : null
    },
  }
}
