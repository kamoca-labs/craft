import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { projectRoot } from '../hooks/activity.ts'

type Block = { type?: string, id?: string, tool_use_id?: string, name?: string, text?: string, is_error?: boolean, content?: unknown, input?: { command?: string } }
type Origin = { kind?: string }
type Entry = { type?: string, subtype?: string, timestamp?: string, isMeta?: boolean, isSidechain?: boolean, origin?: Origin, message?: { content?: string | Block[] }, attachment?: { type?: string, prompt?: string | Block[], commandMode?: string, origin?: Origin, isMeta?: boolean } }
type AgentTotals = Record<string, { count: number, activeMinutes: number, fullRuns: number }>

const PAUSE_MINUTES = 15
const MESSAGE_LENGTH = 400
const DEFAULT_DAYS = '14'
const FULL_RUN = /\b(pnpm|npm|yarn|bun)\s+(run\s+)?test:coverage\b|\bvitest\s+run\s+--coverage\b(?!\s+--coverage\.include)/
const SUITE_CHECK = /\bcheck\.ts['"]?\s+run\s+[\w-]*(cover|test|suite|unit|e2e)/i
const DID_NOT_RUN = /saved result of |\bBUSY /
const DENIAL = /\[([a-z][\w-]*:[a-z][\w-]*)\]/
const INJECTED = /^\s*<(?!command-(name|message))|^\[Request interrupted|^This session is being continued|^Caveat:/
const HUMAN = 'human'
const NOTE = /<system-reminder>[\s\S]*?<\/system-reminder>/g
const SPOKEN = /^\s*Spoken on a voice call, by a caller who may not know of the latest messages above: /
const SECRET = /((?:otpauth:\/\/|figcraft:\/\/join)\S+)|((?:password|passwd|senha|secret|token|api[_-]?key|totp)\w*["']?\s*(?:[:=]|is|é)\s*)\S+|\b(?:sk|ghp|gho|xox[bp]|AKIA)[-_A-Za-z0-9]{12,}/gi

const { values: flags } = parseArgs({ options: { days: { type: 'string', default: DEFAULT_DAYS }, session: { type: 'string' }, exclude: { type: 'string' }, all: { type: 'boolean' }, json: { type: 'boolean' } } })
const projects = path.join(process.env.CLAUDE_CONFIG_DIR || path.join(os.homedir(), '.claude'), 'projects')
const since = Date.now() - Number(flags.days) * 86_400_000

function readEntries(file: string): Entry[] {
  return fs.readFileSync(file, 'utf8').split('\n').flatMap((line) => {
    try {
      const entry = JSON.parse(line)
      return entry && typeof entry === 'object' ? [entry as Entry] : []
    } catch {
      return []
    }
  })
}

const blocksOf = (entry: Entry): Block[] => (Array.isArray(entry.message?.content) ? entry.message.content : [])
const timesOf = (entries: Entry[]) => entries.flatMap((entry) => (entry.timestamp ? [Date.parse(entry.timestamp)] : [])).sort((a, b) => a - b)
const redact = (text: string) => text.replace(SECRET, (_, _uri, label) => `${label ?? ''}[removed]`)

function activeMinutes(times: number[]): number {
  const gaps = times.slice(1).map((time, index) => (time - times[index]) / 60_000)
  return Math.round(gaps.filter((gap) => gap < PAUSE_MINUTES).reduce((sum, gap) => sum + gap, 0))
}

function fullRuns(entries: Entry[]): number {
  const blocks = entries.flatMap(blocksOf)
  const results = new Map(blocks.filter((block) => block.type === 'tool_result').map((block) => [block.tool_use_id, JSON.stringify(block.content ?? '')]))
  return blocks.filter((block) => {
    const command = block.type === 'tool_use' ? (block.input?.command ?? '') : ''
    return FULL_RUN.test(command) || (SUITE_CHECK.test(command) && !DID_NOT_RUN.test(results.get(block.id) ?? ''))
  }).length
}

function errorsOf(entries: Entry[]) {
  const denials: Record<string, number> = {}
  let otherErrors = 0
  for (const block of entries.flatMap(blocksOf).filter((item) => item.type === 'tool_result' && item.is_error)) {
    const rule = DENIAL.exec(JSON.stringify(block.content ?? ''))?.[1]
    if (rule) denials[rule] = (denials[rule] ?? 0) + 1
    else otherErrors++
  }
  return { denials, otherErrors }
}

function writtenByTheUser(entry: Entry): string | Block[] | undefined {
  if (entry.isMeta || entry.isSidechain) return undefined
  if (entry.type === 'user') return (entry.origin?.kind ?? HUMAN) === HUMAN ? entry.message?.content : undefined
  const { type, prompt, commandMode, origin, isMeta } = entry.attachment ?? {}
  return type === 'queued_command' && commandMode === 'prompt' && !isMeta && (origin?.kind ?? HUMAN) === HUMAN ? prompt : undefined
}

function messagesOf(entries: Entry[]): string[] {
  return entries.flatMap((entry) => {
    const content = writtenByTheUser(entry) ?? []
    const texts = typeof content === 'string' ? [content] : content.flatMap((block) => (block.type === 'text' && block.text ? [block.text] : []))
    return texts.map((text) => text.replace(NOTE, '').replace(SPOKEN, '').trim()).filter((text) => text && !INJECTED.test(text)).map((text) => redact(text).slice(0, MESSAGE_LENGTH))
  })
}

function agentsOf(folder: string): AgentTotals {
  const totals: AgentTotals = {}
  const seen = new Set<number>()
  if (!fs.existsSync(folder)) return totals
  for (const file of fs.readdirSync(folder).filter((name) => name.endsWith('.jsonl')).sort()) {
    const entries = readEntries(path.join(folder, file))
    const times = timesOf(entries)
    if (!times.length || seen.has(times[0])) continue
    seen.add(times[0])
    const meta = path.join(folder, file.replace(/\.jsonl$/, '.meta.json'))
    const type = fs.existsSync(meta) ? (JSON.parse(fs.readFileSync(meta, 'utf8')).agentType ?? 'unknown') : 'unknown'
    totals[type] ??= { count: 0, activeMinutes: 0, fullRuns: 0 }
    totals[type].count++
    totals[type].activeMinutes += activeMinutes(times)
    totals[type].fullRuns += fullRuns(entries)
  }
  return totals
}

function report(folder: string, file: string) {
  const id = path.basename(file, '.jsonl')
  const entries = readEntries(path.join(projects, folder, file))
  const times = timesOf(entries)
  return {
    id, project: folder, start: times.length ? new Date(times[0]).toISOString() : '', end: times.length ? new Date(times.at(-1)!).toISOString() : '', activeMinutes: activeMinutes(times),
    compactions: entries.filter((entry) => entry.subtype === 'compact_boundary').length, fullRuns: fullRuns(entries), ...errorsOf(entries), agents: agentsOf(path.join(projects, folder, id, 'subagents')), messages: messagesOf(entries),
  }
}

function selected(): { folder: string, file: string }[] {
  const current = projectRoot().replace(/[^a-zA-Z0-9]/g, '-')
  const folders = fs.existsSync(projects) ? fs.readdirSync(projects).filter((name) => flags.all || name === current || name.startsWith(`${current}--claude-worktrees-`)) : []
  return folders.flatMap((folder) => {
    const dir = path.join(projects, folder)
    if (!fs.statSync(dir).isDirectory()) return []
    return fs.readdirSync(dir).filter((file) => file.endsWith('.jsonl') && file !== `${flags.exclude}.jsonl` && (flags.session ? file === `${flags.session}.jsonl` : fs.statSync(path.join(dir, file)).mtimeMs >= since)).map((file) => ({ folder, file }))
  })
}

const sessions = selected().map(({ folder, file }) => report(folder, file)).filter((session) => session.messages.length || Object.keys(session.agents).length).sort((a, b) => a.start.localeCompare(b.start))

if (flags.json) process.stdout.write(JSON.stringify({ sessions }))
else {
  for (const session of sessions) {
    const agents = Object.entries(session.agents).map(([type, total]) => `${type} x${total.count} (${total.activeMinutes} min, ${total.fullRuns} full runs)`)
    const denials = Object.entries(session.denials).sort(([, a], [, b]) => b - a).map(([rule, count]) => `${rule} x${count}`)
    process.stdout.write([
      `## ${session.id} ${session.start.slice(0, 16)} to ${session.end.slice(0, 16)}${flags.all ? ` ${session.project}` : ''}`,
      `active ${session.activeMinutes} min | compactions ${session.compactions} | full runs ${session.fullRuns} | other errors ${session.otherErrors}`,
      `denials: ${denials.join(', ') || 'none'}`, `agents: ${agents.join(', ') || 'none'}`, 'user:', ...session.messages.map((text) => `- ${text.replace(/\s+/g, ' ')}`), '', '',
    ].join('\n'))
  }
  if (!sessions.length) process.stdout.write('no session found\n')
}
