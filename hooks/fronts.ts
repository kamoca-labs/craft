import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'

export type Criterion = { id: string, text: string, by: 'verifier' | 'user' }
export type Verdict = { criterion: string, pass: boolean, evidence: string, fingerprint: string, at: string }
export type Lesson = { kind: 'worked' | 'failed' | 'improve', text: string }
export type Front = {
  id: string
  title: string
  goal: string
  paths: string[]
  uses: string[]
  needs: string[]
  accept: Criterion[]
  status: 'planned' | 'open' | 'delivered' | 'accepted'
  verdicts: Verdict[]
  lessons: Lesson[]
  log: string[]
  session?: string
  root?: string
  base?: string
  dirty?: string[]
  blocked?: string
}
export type Board = { goal: string, master: string, startedAt: string }

const git = (root: string, args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], maxBuffer: 64 * 1024 * 1024 })

function mainCheckout(root: string): string {
  try {
    return path.dirname(git(root, ['rev-parse', '--path-format=absolute', '--git-common-dir']).trim())
  } catch {
    return root
  }
}

export function checkoutRoot(folder: string): string {
  if (!fs.existsSync(folder)) return folder
  try {
    return fs.realpathSync(git(folder, ['rev-parse', '--show-toplevel']).trim())
  } catch {
    return fs.realpathSync(folder)
  }
}

export const localRoot =(root: string) => path.join(mainCheckout(root), '.claude', 'local')
export const boardDir = (root: string) => path.join(localRoot(root), 'fronts')

function readJson<T>(file: string): T | null {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return null
  }
}

export const readBoard = (dir: string) => readJson<Board>(path.join(dir, 'board.json'))
export const saveBoard = (dir: string, board: Board) => fs.writeFileSync(path.join(dir, 'board.json'), JSON.stringify(board, null, 2))
export const saveFront = (dir: string, front: Front) => fs.writeFileSync(path.join(dir, `${front.id}.json`), JSON.stringify(front, null, 2))

export function readFronts(dir: string): Front[] {
  if (!fs.existsSync(dir)) return []
  return fs.readdirSync(dir).filter((file) => file.endsWith('.json') && file !== 'board.json').sort().flatMap((file) => readJson<Front>(path.join(dir, file)) ?? [])
}

export const inProgress = (fronts: Front[]) => fronts.some((front) => front.status !== 'accepted')

const isInside = (file: string, folder: string) => file === folder || file.startsWith(`${folder.replace(/\/$/, '')}/`)
export const covers = (front: Front, file: string) => front.paths.some((folder) => isInside(file, folder))
export const sharedPaths = (one: Front, other: Front) => one.paths.filter((mine) => other.paths.some((theirs) => isInside(mine, theirs) || isInside(theirs, mine)))

export function fingerprint(root: string, paths: string[]): string {
  const files = [...new Set(git(root, ['ls-files', '-z', '--cached', '--others', '--exclude-standard', '--', ...paths]).split('\0').filter(Boolean))].sort()
  const hash = createHash('sha256').update(paths.join('\0'))
  for (const file of files) {
    const absolute = path.join(root, file)
    if (fs.existsSync(absolute) && fs.statSync(absolute).isFile()) hash.update(`\0${file}\0`).update(fs.readFileSync(absolute))
  }
  return hash.digest('hex')
}

export const headOf = (root: string) => git(root, ['rev-parse', 'HEAD']).trim()
export const dirtyFiles = (root: string) => git(root, ['status', '--porcelain', '-z', '--untracked-files=all', '--no-renames']).split('\0').filter(Boolean).map((line) => line.slice(3))

export function changedOutside(front: Front): string[] {
  const root = front.root!
  const committed = git(root, ['diff', '--name-only', '-z', `${front.base}`, 'HEAD']).split('\0').filter(Boolean)
  const uncommitted = dirtyFiles(root).filter((file) => !front.dirty?.includes(file))
  return [...new Set([...committed, ...uncommitted])].filter((file) => !covers(front, file)).sort()
}

function problemOf(front: Front, criterion: Criterion, current: string): string | null {
  const last = front.verdicts.filter((verdict) => verdict.criterion === criterion.id).at(-1)
  const label = `${criterion.id} ${criterion.text}`
  if (!last) return `${label}: ${criterion.by === 'user' ? 'waits for the user (approve --quote)' : 'no verdict of the verifier'}`
  if (!last.pass) return `${label}: failed, ${last.evidence}`
  if (criterion.by === 'verifier' && last.fingerprint !== current) return `${label}: files changed after the verdict`
  return null
}

export function openCriteria(front: Front): string[] {
  const current = fingerprint(front.root!, front.paths)
  return front.accept.flatMap((criterion) => problemOf(front, criterion, current) ?? [])
}
