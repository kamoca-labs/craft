import { projectRoot } from '../../activity.ts'
import { boardDir, openCriteria, readFronts } from '../../fronts.ts'
import { message, readInput } from '../../lib.ts'

const input = readInput()
const waits = input.stop_hook_active || Boolean(input.background_tasks?.length) || (input.last_assistant_message ?? '').trim().endsWith('?')
const mine = waits || !input.session_id ? undefined : readFronts(boardDir(projectRoot(input.cwd))).find((front) => front.status === 'open' && front.session === input.session_id && !front.blocked)

if (mine) {
  const missing = openCriteria(mine).map((line) => `- ${line}`).join('\n') || '- every criterion passed: run deliver'
  process.stdout.write(JSON.stringify({ decision: 'block', reason: `[craft:front-gate] ${message('gate.front', { front: mine.id })}\n${missing}` }))
}
