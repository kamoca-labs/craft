import { spawnSync, type SpawnSyncReturns } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

export const ROOT = path.join(import.meta.dirname, '..', '..')
export const SESSION = 'test-session'
const RULES = path.join(ROOT, 'hooks', 'rules')

export function rulePath(rule: string): string {
  const file = fs.readdirSync(RULES, { recursive: true, encoding: 'utf8' }).find((entry) => path.basename(entry) === `${rule}.ts`)
  if (!file) throw new Error(`no rule named ${rule} in hooks/rules`)
  return path.join(RULES, file)
}

export function startActivity(projectDir: string, session = SESSION) {
  const dir = path.join(projectDir, '.claude', 'local', 'activities', 'test')
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(projectDir, '.claude', 'local', '.gitignore'), '*\n')
  fs.writeFileSync(path.join(dir, 'index.md'), `---\nactivity: test\nsession: ${session}\nstatus: active\n---\n`)
}

export type Sandbox = {
  casesLog: string
  projectDir: string
  pre: (rule: string, toolName: string, toolInput: object) => SpawnSyncReturns<string>
}

export function sandbox({ activity = true } = {}): Sandbox {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'craft-hooks-'))
  const casesLog = path.join(dir, 'cases.jsonl')
  const projectDir = path.join(dir, 'project')
  fs.mkdirSync(projectDir)
  if (activity) startActivity(projectDir)
  const pre = (rule: string, toolName: string, toolInput: object) =>
    spawnSync('node', [rulePath(rule)], {
      input: JSON.stringify({ session_id: SESSION, hook_event_name: 'PreToolUse', tool_name: toolName, tool_input: toolInput }),
      encoding: 'utf8',
      env: { ...process.env, HOOK_CASES_LOG: casesLog, CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PROJECT_DIR: projectDir },
    })
  return { casesLog, projectDir, pre }
}
