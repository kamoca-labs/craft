import path from 'node:path'
import { projectRoot, readActivity } from '../../activity.ts'
import { boardDir, checkoutRoot, covers, inProgress, readBoard, readFronts } from '../../fronts.ts'
import { CODE_FILE, deny, readInput, shellCommands } from '../../lib.ts'

const VERIFIER = 'craft:verifier'
const FLOW_AGENT = /^(craft:(worker|verifier)|(code|design):[\w:-]+)$/
const FRONT_CLI = /\bfront\.ts\b/
const CLI_OR_VARIABLE = /\bfront\.ts\b|\$\{?\w/
const MASTER_OR_FRONT_ONLY = /^(start|take-master|open|approve|deliver|accept|return|widen)$/
const ACTIVITY_MODE = /\bactivity\.ts\b.*\smode\s/
const GIT_WRITE = /\bgit\s+(-\S+\s+(\S+\s+)?)*(commit|push)\b/

const input = readInput()
const { file_path = '', command = '' } = input.tool_input

for (const segment of shellCommands(command)) {
  const words = FRONT_CLI.test(command) && CLI_OR_VARIABLE.test(segment) ? segment.split(/\s+/) : []
  const reserved = words.find((word) => MASTER_OR_FRONT_ONLY.test(word))
  if (words.includes('verdict') && input.agent_type !== VERIFIER) deny('front-verdict', input)
  if (input.agent_id && reserved) deny('front-subagent', input, reserved)
  if (input.agent_id && ACTIVITY_MODE.test(segment)) deny('front-subagent', input, 'mode')
  if (GIT_WRITE.test(segment) && FLOW_AGENT.test(input.agent_type ?? '')) deny('front-subagent', input, 'git commit or push')
}

if (!file_path || !CODE_FILE.test(file_path)) process.exit(0)
const project = projectRoot(input.cwd)
const root = checkoutRoot(project)
const file = path.relative(root, path.resolve(project, file_path))
if (file.startsWith('..') || file.startsWith('.claude/local/')) process.exit(0)

const activity = input.agent_id || !input.session_id ? null : readActivity(project, input.session_id)
if (activity?.status === 'active' && activity.mode === 'agents') deny('front-coordinator', input, file)

const dir = boardDir(root)
const board = readBoard(dir)
const fronts = readFronts(dir)
if (!board || !inProgress(fronts)) process.exit(0)

const mine = fronts.find((front) => front.status === 'open' && (front.session === input.session_id || (input.agent_id && front.root === root)))
if (mine && !covers(mine, file)) deny('front-paths', input, `${file}, and the front ${mine.id} owns ${mine.paths.join(', ')}`)
if (!mine && board.master === input.session_id) deny('front-roles', input)
