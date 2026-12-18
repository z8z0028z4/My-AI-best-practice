#!/usr/bin/env node
// Prepare the current GitHub checkout for the GitHub coordination flow in DURABLE_FILES.md. Safe to re-run.
//
//   node setup.mjs [--agents claude,codex] [--dry-run]
//
// Uses the current `gh` login. The private board always needs the owner's own login, because a GitHub App
// cannot write a personal-owner Project. Built-in workflows have no API, so the script ends with the
// checklist the owner sets once in the web UI.
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { spawnSync } from 'node:child_process';

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const rest = args.filter(arg => arg !== '--dry-run');
let agents = ['claude', 'codex'];
if (rest.length === 2 && rest[0] === '--agents') agents = rest[1].split(',').map(agent => agent.trim()).filter(Boolean);
else if (rest.length) fail('usage: node setup.mjs [--agents claude,codex] [--dry-run]');
if (!agents.length || agents.some(agent => !/^[a-z0-9-]+$/.test(agent))) fail('--agents takes lowercase names separated by commas');

const COLORS = ['d97757', '10a37f', '4285f4', '8250df', 'bf8700'];
const LABELS = [
  ...agents.map((agent, index) => [`writer:${agent}`, COLORS[index % COLORS.length], `${agent} is writing (remove on handoff)`]),
  ['needs-owner', 'd73a4a', 'Waiting for the owner to decide, authorize or accept'],
  ['blocked', 'b60205', 'Technical blocker; reason in the latest comment'],
];
const STATUS = [['Todo', 'GRAY', 'Issue created, no PR yet'], ['In progress', 'YELLOW', 'A Draft PR is linked'], ['Done', 'GREEN', 'Issue closed (PR merged to main)']];
const API_VERSION = 'X-GitHub-Api-Version: 2026-03-10';

function fail(message) { console.error(`setup: ${message}`); process.exit(1); }
function say(message) { console.log(`setup: ${message}`); }
function run(command, argv, input) {
  const result = spawnSync(command, argv, { encoding: 'utf8', input, maxBuffer: 16 * 1024 * 1024 });
  if (result.status !== 0) fail(`${command} ${argv.slice(0, 3).join(' ')} failed: ${(result.stderr || result.stdout).trim().slice(0, 400)}`);
  return result.stdout;
}
const gh = argv => run('gh', argv);
function gql(query, variables = {}) {
  const out = JSON.parse(run('gh', ['api', 'graphql', '--input', '-'], JSON.stringify({ query, variables })));
  if (out.errors) fail(`GraphQL: ${JSON.stringify(out.errors).slice(0, 400)}`);
  return out.data;
}

const repository = JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner'])).nameWithOwner;
const [owner, name] = repository.split('/');
const root = run('git', ['rev-parse', '--show-toplevel']).trim();
say(`repository ${repository}${dryRun ? ' (dry run)' : ''}`);

// 1. Coordination labels.
const existing = new Set(JSON.parse(gh(['label', 'list', '--limit', '200', '--json', 'name'])).map(label => label.name.toLowerCase()));
for (const [label, color, description] of LABELS) {
  if (existing.has(label.toLowerCase())) continue;
  if (!dryRun) gh(['label', 'create', label, '--color', color, '--description', description]);
  say(`label ${label} ${dryRun ? 'would be created' : 'created'}`);
}

// 2. Issue and PR templates in the working tree; the agent commits them on a feature branch.
const templates = path.join(import.meta.dirname, 'templates');
for (const relative of ['ISSUE_TEMPLATE/feature.md', 'pull_request_template.md']) {
  const target = path.join(root, '.github', relative);
  if (fs.existsSync(target)) { say(`.github/${relative} exists; left unchanged`); continue; }
  if (!dryRun) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, fs.readFileSync(path.join(templates, relative), 'utf8').replaceAll('{{REPOSITORY}}', repository));
  }
  say(`.github/${relative} ${dryRun ? 'would be written' : 'written'}`);
}

// 3. Private board on the owner's account, linked to the repository. Copying the template board carries its views,
// statuses and built-in workflows (all but auto-add), so the owner only turns on auto-add.
const TEMPLATE = 'Board template (do not delete)';
const title = `${name} progress`;
let fromTemplate = false;
const user = gql('query($login:String!){user(login:$login){id projectsV2(first:100){nodes{id number title public}}}}', { login: owner }).user;
let project = user.projectsV2.nodes.find(node => node.title === title);
const template = user.projectsV2.nodes.find(node => node.title === TEMPLATE && !node.public);
if (!project && !dryRun) {
  const repositoryId = gql('query($owner:String!,$name:String!){repository(owner:$owner,name:$name){id}}', { owner, name }).repository.id;
  if (template) {
    project = gql('mutation($i:CopyProjectV2Input!){copyProjectV2(input:$i){projectV2{id number title public}}}',
      { i: { projectId: template.id, ownerId: user.id, title, includeDraftIssues: false } }).copyProjectV2.projectV2;
    gql('mutation($i:LinkProjectV2ToRepositoryInput!){linkProjectV2ToRepository(input:$i){repository{id}}}', { i: { projectId: project.id, repositoryId } });
    fromTemplate = true;
    say(`board copied from "${TEMPLATE}": ${title}`);
  } else {
    project = gql('mutation($i:CreateProjectV2Input!){createProjectV2(input:$i){projectV2{id number title public}}}',
      { i: { ownerId: user.id, title, repositoryId } }).createProjectV2.projectV2;
    say(`board created without a template: ${title}`);
  }
}
if (!project) { say(`board "${title}" would be ${template ? `copied from "${TEMPLATE}"` : 'created without a template'}`); process.exit(0); }
if (project.public && !dryRun) gql('mutation($i:UpdateProjectV2Input!){updateProjectV2(input:$i){projectV2{public}}}', { i: { projectId: project.id, public: false } });

const board = gql(`query($login:String!,$n:Int!){user(login:$login){projectV2(number:$n){public
  fields(first:50){nodes{... on ProjectV2FieldCommon{id databaseId name} ... on ProjectV2SingleSelectField{options{id name}}}}
  views(first:20){nodes{id number name}}}}}`, { login: owner, n: project.number }).user.projectV2;
if (board.public) fail('board is not private');
const fields = Object.fromEntries(board.fields.nodes.filter(Boolean).map(field => [field.name, field]));

// Three automatic states, keeping the option IDs GitHub created (Todo, In progress, Done).
const options = fields.Status.options;
if (options.map(option => option.name).join() !== STATUS.map(([label]) => label).join() && !dryRun) {
  if (options.length !== 3) fail('Status does not have exactly three options; fix it in the UI, then re-run');
  gql('mutation($i:UpdateProjectV2FieldInput!){updateProjectV2Field(input:$i){projectV2Field{... on ProjectV2SingleSelectField{options{name}}}}}',
    { i: { fieldId: fields.Status.id, singleSelectOptions: STATUS.map(([label, color, description], index) => ({ id: options[index].id, name: label, color, description })) } });
  say(`status options set: ${STATUS.map(([label]) => label).join(' / ')}`);
}

// Views on native fields; REST is the only API that sets grouping.
const id = fieldName => fields[fieldName].databaseId;
const views = new Set(board.views.nodes.map(view => view.name));
const wanted = [
  { name: 'Board', layout: 'board', filter: 'is:issue', vertical_group_by: [id('Status')], group_by: [id('Milestone')], visible_fields: [id('Title'), id('Labels'), id('Milestone')] },
  { name: 'Needs owner', layout: 'table', filter: 'is:issue is:open label:needs-owner', visible_fields: [id('Title'), id('Status'), id('Labels'), id('Milestone')] },
  { name: 'Milestones', layout: 'table', filter: 'is:issue', group_by: [id('Milestone')], visible_fields: [id('Title'), id('Status'), id('Labels')] },
];
for (const view of wanted) {
  if (views.has(view.name) || dryRun) continue;
  run('gh', ['api', '--method', 'POST', '-H', API_VERSION, `users/${owner}/projectsV2/${project.number}/views`, '--input', '-'], JSON.stringify(view));
  say(`view ${view.name} created`);
}
const first = board.views.nodes.find(view => view.number === 1);
if (first && first.name !== 'All' && !dryRun) {
  gql('mutation($i:UpdateProjectV2ViewInput!){updateProjectV2View(input:$i){projectV2View{name}}}',
    { i: { viewId: first.id, name: 'All', layout: 'TABLE_LAYOUT', filter: '', configuration: { visibleFieldIds: ['Title', 'Status', 'Labels', 'Milestone'].map(fieldName => fields[fieldName].id) } } });
}

const base = `https://github.com/users/${owner}/projects/${project.number}`;
console.log(`
Board: ${base}
The owner, once, at ${base}/workflows:
  1. Auto-add to project: repository ${name}, filter "is:issue", enable.${fromTemplate ? `
  (The other workflows came with the template; nothing else to set.)` : `
  2. Item added to project -> Todo; Pull request linked to issue -> In progress; Item closed -> Done (re-select each and save).
  3. Item reopened -> In progress; Auto-archive items: "is:closed updated:<@today-14d", enable.
  4. Disable Auto-close issue.`}
Issues created before auto-add is on are not added; edit them once afterwards, or add them as a repair.
Next for the agent: create milestones from PLAN, commit the .github templates and the SPEC
Constraints line on a feature branch, and register the open feature issue(s).`);
