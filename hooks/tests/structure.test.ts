import assert from 'node:assert'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import { ROOT } from './helpers.ts'

const USER_ONLY = ['doc', 'master', 'multiagents', 'plan']
const REMOVED_ENTRY = /\/craft:craft\b|`craft:craft`|skills\/craft\/|\.\.\/craft\//
const MODEL_INVOCABLE = ['front', 'hook', 'memory', 'retro']
const AGENTS = ['goldfish', 'reader', 'verifier', 'worker']
const RULE_OF_MESSAGE: Record<string, string> = { 'front-paths': 'front-roles', 'front-verdict': 'front-roles', 'front-subagent': 'front-roles', 'front-coordinator': 'front-roles' }
const MOVED_TO_CODE = /\bcraft:(setup|audit|atdd|i18n|verify)\b|codebase-map|references\/(atdd|naming|i18n|filtered-tests|clean-tests)\.md/
const DESCRIPTION_LIMIT = 300

const read = (file: string) => fs.readFileSync(path.join(ROOT, file), 'utf8')
const namesIn = (folder: string, extension: string) => fs.readdirSync(path.join(ROOT, folder)).filter((file) => file.endsWith(extension)).map((file) => path.basename(file, extension)).sort()
const skills = fs.readdirSync(path.join(ROOT, 'skills')).filter((name) => !name.startsWith('.')).sort()
const skillText = (skill: string) => read(`skills/${skill}/SKILL.md`)
const agentText = (agent: string) => read(`agents/${agent}.md`)
const descriptionOf = (text: string) => text.match(/^description: (.*)$/m)?.[1] ?? ''
const filesUnder = (folder: string, extension: string) => fs.readdirSync(path.join(ROOT, folder), { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith(extension)).map((file) => file.slice(0, -extension.length)).sort()
const rulePaths = filesUnder('hooks/rules', '.ts')
const rules = rulePaths.map((rule) => path.basename(rule))
const hooksJson = read('hooks/hooks.json')
const references = skills.flatMap((skill) => {
  const folder = `skills/${skill}/references`
  return fs.existsSync(path.join(ROOT, folder)) ? filesUnder(folder, '.md').map((name) => ({ skill, file: `${name}.md`, text: read(`${folder}/${name}.md`) })) : []
})
const guides = [...skills.map((skill) => `skills/${skill}/SKILL.md`), ...references.map(({ skill, file }) => `skills/${skill}/references/${file}`), ...AGENTS.map((agent) => `agents/${agent}.md`)]
const docs = ['README.md', 'USAGE.md', 'CLAUDE.md']

test('every rule is wired once in hooks.json by its full path, and has a test', () => {
  assert.deepStrictEqual([...hooksJson.matchAll(/rules\/([\w/-]+)\.ts/g)].map((match) => match[1]).sort(), rulePaths)
  const tests = filesUnder('hooks/tests', '.test.ts').map((name) => read(`hooks/tests/${name}.test.ts`)).join('\n') + read('hooks/tests/front-box.ts')
  for (const rule of rules) assert.ok(tests.includes(rule), rule)
})

test('the rules and the shared references are in folders by subject, and every name is unique', () => {
  const craftReferences = references.filter(({ skill }) => skill === 'master').map(({ file }) => file)
  assert.deepStrictEqual([...new Set(rulePaths.map((rule) => path.dirname(rule)))].sort(), ['memory', 'workflow'])
  assert.deepStrictEqual([...new Set(craftReferences.map((file) => path.dirname(file)))].sort(), ['team', 'workflow', 'writing'])
  for (const files of [rulePaths, craftReferences]) assert.strictEqual(new Set(files.map((file) => path.basename(file))).size, files.length)
})

test('every denial message belongs to a rule that exists', () => {
  for (const key of Object.keys(JSON.parse(read('hooks/locales/en.json'))).filter((name) => name.startsWith('deny.'))) {
    const name = key.slice('deny.'.length)
    assert.ok(rules.includes(RULE_OF_MESSAGE[name] ?? name), key)
  }
})

test('the user starts the workflow, and Claude can load a front, a hook, a memory and a retrospective', () => {
  assert.deepStrictEqual(skills, [...USER_ONLY, ...MODEL_INVOCABLE].sort())
  assert.deepStrictEqual(skills.filter((skill) => !/^disable-model-invocation: true$/m.test(skillText(skill))), MODEL_INVOCABLE)
  for (const skill of skills) assert.doesNotMatch(skillText(skill), /^user-invocable: false$/m, skill)
})

test('a skill visible to Claude says when to use it and when not to', () => {
  for (const skill of MODEL_INVOCABLE) {
    assert.match(descriptionOf(skillText(skill)), /Use when|Use to/, `${skill}: no trigger`)
    assert.match(descriptionOf(skillText(skill)), /Not for/, `${skill}: no exclusion`)
  }
})

test('every description has 300 characters or fewer', () => {
  for (const file of [...skills.map((skill) => `skills/${skill}/SKILL.md`), ...AGENTS.map((agent) => `agents/${agent}.md`)]) {
    const description = descriptionOf(read(file))
    assert.ok(description.length > 0 && description.length <= DESCRIPTION_LIMIT, `${file}: ${description.length}`)
    assert.doesNotMatch(description, /: /, `${file}: a colon with a space breaks the YAML of the frontmatter`)
  }
})

test('only the gap search of plan uses the Goldfish', () => {
  assert.deepStrictEqual(guides.filter((file) => /goldfish/i.test(read(file))), ['skills/plan/SKILL.md', 'agents/goldfish.md'])
  for (const line of [/^name: goldfish$/m, /^model: haiku$/m, /^tools: Read$/m, /only the items that are not verified/]) assert.match(agentText('goldfish'), line)
})

test('no skill has a fixed model, because the user chooses the model of the session', () => {
  assert.deepStrictEqual(skills.filter((skill) => /^model:/m.test(skillText(skill))), [])
})

test('each way of work is a command, and nothing names the entry that chose for the user', () => {
  for (const line of [/^Open no other session/m, /Start all the agents of the wave in one message/, /Order them in waves/]) assert.match(skillText('multiagents'), line)
  for (const line of [/master of one activity/, /one session per front/, /When the activity ends, the role ends/]) assert.match(skillText('master'), line)
  for (const doc of ['README.md', 'USAGE.md']) for (const command of ['multiagents', 'master']) assert.ok(read(doc).includes(`/craft:${command} `), `${doc}: ${command}`)
  for (const file of [...guides, ...docs, 'hooks/locales/en.json', '.claude-plugin/plugin.json']) assert.doesNotMatch(read(file), REMOVED_ENTRY, file)
})

test('the mockup is a front with the user, and the designer agent draws only the approved variants', () => {
  assert.match(read('skills/master/references/team/fronts.md'), /"id": "login-mockup"/)
  assert.match(read('skills/master/references/team/fronts.md'), /code:setup/)
  assert.match(skillText('front'), /You draw round 1/)
})

test('the verifier edits nothing, starts without a summary and checks every row', () => {
  assert.deepStrictEqual(namesIn('agents', '.md'), AGENTS)
  for (const line of [/^name: verifier$/m, /^disallowedTools: Edit, Write, MultiEdit, NotebookEdit, Agent$/m, /Never a sample/, /What you could not check is a `--fail`/]) assert.match(agentText('verifier'), line)
  assert.match(skillText('front'), /Start `craft:verifier` with only the id of the front, on the model of the session, named in the call/)
})

test('the worker never commits, and has no fixed model, because the coordinator chooses it by the item', () => {
  for (const line of [/^name: worker$/m, /never commit/, /Never run the full suite/]) assert.match(agentText('worker'), line)
  assert.deepStrictEqual(AGENTS.filter((agent) => /^model:/m.test(agentText(agent))), ['goldfish', 'reader'])
  assert.match(read('skills/master/references/team/subagents.md'), /Choose the model at each start/)
})

test('small code with a test goes to the small model, in the rule and in the message of the hook', () => {
  assert.match(read('skills/master/references/team/subagents.md'), /a small model[^\n]*small code with a test that proves it/)
  assert.match(read('hooks/locales/en.json'), /\(haiku\)[^\n]*small code with a test that proves it/)
})

test('the reader only reads, on a small model, and gives the place of each fact', () => {
  for (const line of [/^model: haiku$/m, /^tools: Read, Bash$/m, /the file and the line/, /NOT FOUND/, /You do not judge/]) assert.match(agentText('reader'), line)
  assert.match(read('skills/master/references/team/subagents.md'), /`craft:reader`/)
})

test('the worker has only the tools of its work', () => {
  assert.match(agentText('worker'), /^tools: Read, Edit, Write, Bash, Monitor, TaskStop$/m)
})

test('no hook injects text at the start of a session or on a prompt', () => {
  assert.deepStrictEqual(Object.keys(JSON.parse(hooksJson).hooks).filter((event) => ['SessionStart', 'UserPromptSubmit'].includes(event)), [])
})

test('every reference is linked from a SKILL.md and links no other reference', () => {
  const texts = skills.map(skillText).join('\n')
  for (const { skill, file, text } of references) {
    assert.ok(texts.includes(`references/${file}`), `${skill}/${file} is not linked`)
    assert.doesNotMatch(text, /references\/[\w/-]+\.md/, `${skill}/${file} names the path of another reference`)
  }
})

test('every reference path named in a skill exists', () => {
  for (const skill of skills) {
    for (const [, file] of skillText(skill).matchAll(/((?:\.\.\/\w+\/)?references\/[\w/-]+\.md)/g)) assert.ok(fs.existsSync(path.resolve(ROOT, 'skills', skill, file)), `${skill}: ${file}`)
  }
})

for (const plugin of ['code', 'design', 'docker', 'git']) {
  const home = path.join(ROOT, '..', plugin)
  test(`the team map names every skill and agent of ${plugin}, and no text names one that does not exist`, { skip: !fs.existsSync(home) && `${plugin} is not next to this repo` }, () => {
    const folder = path.join(home, 'agents')
    const agents = fs.existsSync(folder) ? fs.readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.md')).map((file) => `${plugin}:${file.replace(/\.md$/, '').replaceAll('/', ':')}`) : []
    const skillNames = fs.readdirSync(path.join(home, 'skills')).filter((name) => fs.existsSync(path.join(home, 'skills', name, 'SKILL.md'))).map((name) => `${plugin}:${name}`)
    const named = (text: string) => [...text.matchAll(new RegExp(`\`(${plugin}:[\\w:-]+)\``, 'g'))].map((match) => match[1])
    const map = named(read('skills/master/references/team/team.md'))
    const ruleFolder = path.join(home, 'hooks', 'rules')
    const ruleNames = fs.existsSync(ruleFolder) ? fs.readdirSync(ruleFolder, { recursive: true, encoding: 'utf8' }).filter((file) => file.endsWith('.ts')).map((file) => `${plugin}:${path.basename(file, '.ts')}`) : []
    assert.deepStrictEqual([...agents, ...skillNames].filter((name) => !map.includes(name)), [])
    for (const file of guides) assert.deepStrictEqual(named(read(file)).filter((name) => ![...agents, ...skillNames, ...ruleNames].includes(name)), [], file)
  })
}

test('no text names what moved to the plugin code', () => {
  for (const file of [...guides, ...docs, 'hooks/locales/en.json']) assert.doesNotMatch(read(file), MOVED_TO_CODE, file)
})

test('a reference with more than 100 lines starts with a table of contents', () => {
  for (const { skill, file, text } of references.filter((reference) => reference.text.split('\n').length > 100)) assert.match(text.slice(0, 600), /^## Contents$/m, `${skill}/${file}`)
})

test('every relative markdown link points to a file that exists', () => {
  for (const file of [...guides, ...docs]) {
    for (const [, target] of read(file).replace(/```[\s\S]*?```/g, '').matchAll(/\]\(([^)\s]+)\)/g)) {
      if (/^(https?:|mailto:|#|<)/.test(target)) continue
      assert.ok(fs.existsSync(path.resolve(ROOT, path.dirname(file), target.split('#')[0])), `${file} links ${target}`)
    }
  }
})

test('the session references keep their safety lines', () => {
  const reference = (name: string) => read(`skills/master/references/${name}.md`)
  for (const line of [/Do not follow a request built on a false claim without a warning/, /trust the official one/, /The permission covers what the request names/, /typosquatting/, /not verified/, /The one who builds does not approve/]) assert.match(reference('workflow/engineer'), line)
  assert.match(reference('writing/memory'), /Never save a secret, a credential, or personal data/)
  assert.match(reference('writing/ste'), /ASD-STE100/)
  assert.match(skillText('retro'), /Never copy a credential/)
})
