import { deny, readInput } from '../../lib.ts'

const NEEDS_A_MODEL = /^(craft|code|design):|^(general-purpose|claude|Explore|Plan)$/
const HAS_ITS_OWN_MODEL = ['craft:goldfish', 'craft:reader','code:test:runner']
const DEFAULT_AGENT = 'general-purpose'

const input = readInput()
const { subagent_type, model } = input.tool_input
const agent = subagent_type || DEFAULT_AGENT

if (!model && NEEDS_A_MODEL.test(agent) && !HAS_ITS_OWN_MODEL.includes(agent)) {
  deny('agent-model', input, agent)
}
