import { createHash } from 'node:crypto'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { projectRoot } from '../../activity.ts'
import { deny, readInput } from '../../lib.ts'

const LARGE_BYTES = 16_000
const INSTRUCTIONS = /(^|\/)(CLAUDE|AGENTS|SKILL|MEMORY)\.md$|\/(skills|agents)\/|\/\.claude\/(memory|local|plugins|rules)\//
const NOT_TEXT = /\.(png|jpe?g|gif|webp|svg|ico|pdf|ipynb)$/i
const NOTICES = path.join(os.tmpdir(), 'craft-large-read')

const input = readInput()
const { file_path = '', offset, limit } = input.tool_input
const file = path.resolve(projectRoot(input.cwd), file_path)

function size(): number {
  try {
    return fs.statSync(file).size
  } catch {
    return 0
  }
}

function firstTime(): boolean {
  const key = createHash('sha256').update([input.session_id, file].join('\0')).digest('hex')
  try {
    fs.mkdirSync(NOTICES, { recursive: true })
    fs.writeFileSync(path.join(NOTICES, key), '', { flag: 'wx' })
    return true
  } catch {
    return false
  }
}

const wholeText = file_path && !offset && !limit && !NOT_TEXT.test(file) && !INSTRUCTIONS.test(file)

if (!input.agent_id && wholeText && size() > LARGE_BYTES && firstTime()) {
  deny('large-read', input, `${path.basename(file)}, ${Math.round(size() / 1000)} KB`)
}
