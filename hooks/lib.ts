import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { projectRoot, readActivity } from './activity.ts'
import { boardDir, inProgress, readBoard, readFronts } from './fronts.ts'

export type HookInput = {
  tool_name?: string
  tool_input: { command?: string, file_path?: string, subagent_type?: string, model?: string, offset?: number, limit?: number }
  last_assistant_message?: string
  stop_hook_active?: boolean
  background_tasks?: unknown[]
  session_id?: string
  agent_id?: string
  agent_type?: string
  cwd?: string
}

const CASES_LOG = process.env.HOOK_CASES_LOG || path.join(os.homedir(), '.claude', 'hook-cases.jsonl')
const MESSAGES: Record<string, string> = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'locales', 'en.json'), 'utf8'))

export const CODE_FILE = /\.(ts|tsx|js|jsx|mjs|cjs|vue|svelte|astro|php|py|go|rs|java|kt|rb|cs)$/

const HEREDOC = /<<-?\s*(['"]?)(\w+)\1[^\n]*\n[\s\S]*?(\n\s*\2\s*(\n|$)|$)/g
const QUOTED = /(\s-\w*c\s+)?('[^']*'|"(?:\\.|[^"\\])*")/g
const SEGMENT = /&&|\|\||[;|\n]/

export function shellCommands(command: string): string[] {
  const code = command.replace(HEREDOC, '\n').replace(QUOTED, (quoted, shellFlag) => (shellFlag || !/\s/.test(quoted) ? quoted : "''"))
  return code.split(SEGMENT).map((segment) => segment.trim()).filter(Boolean)
}

export function message(key: string, params: Record<string, string> = {}): string {
  return MESSAGES[key].replaceAll('${CLAUDE_PLUGIN_ROOT}', process.env.CLAUDE_PLUGIN_ROOT || '').replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match)
}

export function readInput(): HookInput {
  const input = JSON.parse(fs.readFileSync(0, 'utf8')) as HookInput
  return { ...input, tool_input: input.tool_input ?? {} }
}

function flowActive(root: string, session: string): boolean {
  if (readActivity(root, session)?.status === 'active') return true
  const dir = boardDir(root)
  const fronts = readFronts(dir)
  return inProgress(fronts) && (readBoard(dir)?.master === session || fronts.some((front) => front.session === session))
}

export function readActiveInput(): HookInput {
  const input = readInput()
  if (!input.session_id || !flowActive(projectRoot(input.cwd), input.session_id)) process.exit(0)
  return input
}

function capture(useCase: object) {
  try {
    fs.appendFileSync(CASES_LOG, `${JSON.stringify({ plugin: 'craft', origin: 'real', ...useCase })}\n`)
  } catch {}
}

export function deny(rule: string, input: HookInput, found = ''): never {
  const reason = [found && `Found: ${found}.`, message(`deny.${rule}`)].filter(Boolean).join(' ')
  capture({ description: reason, tool_name: input.tool_name, tool_input: input.tool_input, deny: [rule] })
  process.stderr.write(`[craft:${rule}] ${reason}\n`)
  process.exit(2)
}
