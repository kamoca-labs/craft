import fs from 'node:fs'
import path from 'node:path'
import { parseArgs } from 'node:util'
import { projectRoot } from '../hooks/activity.ts'
import {
  type Criterion, type Front, type Lesson, boardDir, changedOutside, checkoutRoot, dirtyFiles, fingerprint, headOf, inProgress, localRoot, openCriteria, readBoard, readFronts, saveBoard, saveFront, sharedPaths,
} from '../hooks/fronts.ts'

const USAGE = `usage: node scripts/front.ts <command> [front] --session <id>
  start --plan <file>                                      master: create the board (json: goal, fronts: id, title, goal, paths, uses, needs, accept)
  take-master --reason <why>                               a new session continues the master
  board | show <front> | prompt <front>                    the state of all | one front in full | the prompt that opens its session
  open <front> [--takeover <why>]                          the session of the front claims it, or removes its block
  verdict <front> --criterion <id> --pass|--fail --evidence <what was seen>    craft:verifier only
  approve <front> --criterion <id> --quote <words of the user>
  block <front> --reason <why>                             the front waits for something outside it
  lesson <front> --kind worked|failed|improve --text <one sentence>
  deliver <front>                                          the front asks the master to accept
  accept <front> --note <what you checked> | return <front> --reason <what is wrong>    master
  widen <front> --paths <a,b> --reason <why>               master: more files for the front`

const { positionals: [command, id], values: flags } = parseArgs({
  allowPositionals: true,
  options: {
    session: { type: 'string' }, plan: { type: 'string' }, reason: { type: 'string' }, takeover: { type: 'string' }, criterion: { type: 'string' }, evidence: { type: 'string' }, quote: { type: 'string' },
    kind: { type: 'string' }, text: { type: 'string' }, note: { type: 'string' }, paths: { type: 'string' }, pass: { type: 'boolean' }, fail: { type: 'boolean' },
  },
})
const root = checkoutRoot(projectRoot())
const dir = boardDir(root)
const now = () => new Date().toISOString()

function fail(text: string): never {
  process.stderr.write(`${text}\n`)
  process.exit(1)
}

function required(name: 'session' | 'reason' | 'evidence' | 'quote' | 'text' | 'note' | 'paths' | 'plan'): string {
  return flags[name]?.trim() || fail(`--${name} is required`)
}

function front(): Front {
  return readFronts(dir).find((entry) => entry.id === id) ?? fail(`unknown front ${id}. Fronts: ${readFronts(dir).map((entry) => entry.id).join(', ') || 'none'}`)
}

function asMaster() {
  if (readBoard(dir)?.master !== required('session')) fail('only the master session does this')
}

function mine(): Front {
  const entry = front()
  if (entry.session !== required('session')) fail(`${entry.id} belongs to another session. Open it first.`)
  if (entry.status !== 'open') fail(`${entry.id} is ${entry.status}, not open`)
  return entry
}

function save(entry: Front, event: string) {
  entry.log.push(`${now()} ${event}`)
  saveFront(dir, entry)
  process.stdout.write(`${entry.id}: ${entry.status}. ${event}\n`)
}

const list = (value: unknown): string[] => (Array.isArray(value) ? value.map(String).map((entry) => entry.trim()).filter(Boolean) : [])

function normalize(raw: Partial<Front> & { accept?: (Partial<Criterion> | string)[] }): Front {
  const accept = (raw.accept ?? []).map((entry, index) => {
    const { text = '', by = 'verifier' } = typeof entry === 'string' ? { text: entry } : entry
    return { id: `C${index + 1}`, text: text.trim(), by } as Criterion
  })
  return { id: raw.id ?? '', title: raw.title ?? '', goal: raw.goal ?? '', paths: list(raw.paths), uses: list(raw.uses), needs: list(raw.needs), accept, status: 'planned', verdicts: [], lessons: [], log: [] }
}

function planErrors(fronts: Front[]): string[] {
  const ids = fronts.map((entry) => entry.id)
  return fronts.flatMap((entry, index) => [
    ...(/^[a-z0-9][a-z0-9-]*$/.test(entry.id) && entry.id !== 'board' ? [] : [`front ${index + 1}: id must be kebab-case and not "board"`]),
    ...(ids.indexOf(entry.id) === index ? [] : [`${entry.id}: duplicate id`]),
    ...(['title', 'goal'] as const).filter((field) => !entry[field].trim()).map((field) => `${entry.id}: ${field} is empty`),
    ...(['paths', 'accept'] as const).filter((field) => !entry[field].length).map((field) => `${entry.id}: ${field} is empty`),
    ...entry.accept.filter((criterion) => !criterion.text || !['verifier', 'user'].includes(criterion.by)).map((criterion) => `${entry.id}: ${criterion.id} needs a text, and by is verifier or user`),
    ...entry.needs.filter((need) => !ids.slice(0, index).includes(need)).map((need) => `${entry.id}: needs ${need}, which is not an earlier front`),
  ])
}

function start() {
  const plan = JSON.parse(fs.readFileSync(required('plan'), 'utf8')) as { goal?: string, fronts?: Partial<Front>[] }
  const fronts = (plan.fronts ?? []).map(normalize)
  const errors = [...(plan.goal?.trim() ? [] : ['the plan needs a goal']), ...(fronts.length ? [] : ['the plan needs fronts']), ...planErrors(fronts)]
  if (errors.length) fail(`the plan is invalid:\n- ${errors.join('\n- ')}`)
  const before = readBoard(dir)
  if (before && inProgress(readFronts(dir))) fail(`the board "${before.goal}" still has open work. Finish it, or continue it with take-master.`)
  if (before) fs.renameSync(dir, `${dir}-${before.startedAt.replace(/\D/g, '').slice(0, 14)}`)
  fs.mkdirSync(dir, { recursive: true })
  fs.writeFileSync(path.join(localRoot(root), '.gitignore'), '*\n')
  saveBoard(dir, { goal: plan.goal!, master: required('session'), startedAt: now() })
  for (const entry of fronts) saveFront(dir, entry)
  board()
}

function board() {
  const state = readBoard(dir) ?? fail('no board. Create it with start.')
  process.stdout.write(`${state.goal}\n`)
  for (const entry of readFronts(dir)) {
    const passed = entry.accept.filter((criterion) => entry.verdicts.filter((verdict) => verdict.criterion === criterion.id).at(-1)?.pass).length
    const notes = [`${passed}/${entry.accept.length} criteria`, entry.needs.length ? `needs ${entry.needs.join(', ')}` : '', entry.blocked ? `BLOCKED: ${entry.blocked}` : '', entry.root ? `in ${entry.root}` : ''].filter(Boolean)
    process.stdout.write(`${entry.id.padEnd(20)} ${entry.status.padEnd(10)} ${notes.join(' | ')}\n`)
  }
}

function conflicts(entry: Front): string[] {
  const others = readFronts(dir).filter((other) => other.id !== entry.id && (other.status === 'open' || other.status === 'delivered'))
  const waiting = entry.needs.filter((need) => readFronts(dir).find((other) => other.id === need)?.status !== 'accepted')
  return [
    ...waiting.map((need) => `it needs ${need}, which is not accepted yet`),
    ...others.filter((other) => other.root === root).map((other) => `${other.id} is open in the same checkout. Use another worktree with its own environment, or wait.`),
    ...others.flatMap((other) => sharedPaths(entry, other).map((shared) => `${other.id} owns files of the path ${shared} (${other.paths.join(', ')})`)),
    ...others.flatMap((other) => entry.uses.filter((resource) => other.uses.includes(resource)).map((resource) => `${other.id} uses the same resource ${resource}`)),
  ]
}

function open() {
  const entry = front()
  const session = required('session')
  if (entry.status === 'delivered' || entry.status === 'accepted') fail(`${entry.id} is ${entry.status}`)
  if (entry.status === 'open' && entry.session !== session && !flags.takeover?.trim()) fail(`${entry.id} belongs to another session. If that session stopped, use --takeover "<why>".`)
  const found = conflicts(entry)
  if (found.length) fail(`${entry.id} cannot open:\n- ${found.join('\n- ')}`)
  const fresh = entry.status === 'planned'
  Object.assign(entry, { status: 'open', session, root, blocked: undefined }, fresh ? { base: headOf(root), dirty: dirtyFiles(root) } : {})
  save(entry, fresh ? 'opened' : `continued${flags.takeover ? `, takeover: ${flags.takeover}` : ''}`)
}

function criterionOf(entry: Front, by: Criterion['by']): string {
  const found = entry.accept.find((criterion) => criterion.id === flags.criterion) ?? fail(`--criterion must be one of ${entry.accept.map((criterion) => criterion.id).join(', ')}`)
  if (found.by !== by) fail(`${found.id} belongs to the ${found.by}${found.by === 'user' ? ': use approve --quote "<words of the user>"' : ': use verdict'}`)
  return found.id
}

function verdict() {
  const entry = front()
  if (entry.status !== 'open') fail(`${entry.id} is ${entry.status}, not open`)
  const criterion = criterionOf(entry, 'verifier')
  if (Boolean(flags.pass) === Boolean(flags.fail)) fail('use --pass or --fail')
  entry.verdicts.push({ criterion, pass: Boolean(flags.pass), evidence: required('evidence'), fingerprint: fingerprint(entry.root!, entry.paths), at: now() })
  save(entry, `${criterion} ${flags.pass ? 'passed' : 'failed'}`)
}

function approve() {
  const entry = mine()
  const criterion = criterionOf(entry, 'user')
  entry.verdicts.push({ criterion, pass: true, evidence: `user: "${required('quote')}"`, fingerprint: '', at: now() })
  save(entry, `${criterion} approved by the user`)
}

function lesson() {
  const entry = front()
  const kind = flags.kind as Lesson['kind']
  if (!['worked', 'failed', 'improve'].includes(kind)) fail('--kind is worked, failed or improve')
  entry.lessons.push({ kind, text: required('text') })
  save(entry, 'lesson recorded')
}

function deliver() {
  const entry = mine()
  const outside = changedOutside(entry)
  const found = [...openCriteria(entry), ...(outside.length ? [`files outside the front: ${outside.join(', ')}. Revert them, or ask the master to widen the paths.`] : [])]
  if (found.length) fail(`${entry.id} is not ready:\n- ${found.join('\n- ')}`)
  entry.status = 'delivered'
  save(entry, `delivered at ${headOf(entry.root!).slice(0, 12)}${dirtyFiles(entry.root!).length ? ', with files not committed' : ''}`)
}

function accept() {
  asMaster()
  const entry = front()
  if (entry.status !== 'delivered') fail(`${entry.id} is ${entry.status}, not delivered`)
  const found = openCriteria(entry)
  if (found.length) fail(`${entry.id} changed after the delivery:\n- ${found.join('\n- ')}\nReturn it.`)
  const note = required('note')
  entry.status = 'accepted'
  save(entry, `accepted: ${note}`)
}

function giveBack() {
  asMaster()
  const entry = front()
  if (entry.status !== 'delivered' && entry.status !== 'accepted') fail(`${entry.id} is ${entry.status}`)
  const reason = required('reason')
  Object.assign(entry, { status: 'open', verdicts: entry.verdicts.map((item) => ({ ...item, fingerprint: 'returned' })) })
  save(entry, `returned: ${reason}`)
}

function widen() {
  asMaster()
  const entry = front()
  entry.paths = [...new Set([...entry.paths, ...required('paths').split(',').map((item) => item.trim()).filter(Boolean)])]
  const taken = readFronts(dir).filter((other) => other.id !== entry.id && other.status === 'open').flatMap((other) => sharedPaths(entry, other).map((shared) => `${shared} belongs to ${other.id}`))
  if (taken.length) fail(taken.join('\n'))
  save(entry, `paths widened to ${entry.paths.join(', ')}: ${required('reason')}`)
}

function block() {
  const entry = mine()
  entry.blocked = required('reason')
  save(entry, `blocked: ${entry.blocked}`)
}

function takeMaster() {
  const state = readBoard(dir) ?? fail('no board')
  required('reason')
  saveBoard(dir, { ...state, master: required('session') })
  board()
}

function prompt() {
  const entry = front()
  process.stdout.write([
    `Load the skill craft:front with the argument "${entry.id}" and follow it until the front is delivered.`,
    `You own the front "${entry.title}": ${entry.goal}`,
    `The brief is ${path.join(dir, `${entry.id}.md`)}. The state and the criteria come from the front CLI (show ${entry.id}).`,
    `You own only: ${entry.paths.join(', ')}.`, '',
  ].join('\n'))
}

const COMMANDS: Record<string, () => void> = {
  start, board, open, verdict, approve, lesson, deliver, accept, widen, block, prompt, return: giveBack, 'take-master': takeMaster, show: () => process.stdout.write(`${JSON.stringify(front(), null, 2)}\n`),
}
const run = COMMANDS[command ?? ''] ?? (() => fail(USAGE))
run()
