// Setup from the UI, without the server around it: what a config holds, the keys a tester adds, the
// Jira lookup, the test environment's URL, and the draft a sheet scan leaves in test-cases/.setup.json
// (format in .claude/skills/setup/SKILL.md).
import { createHash } from 'node:crypto';

// One per company, named atlassian-<company>. A "__" would end the server's part of a tool name, so it
// can't be in the server's own name.
export const JIRA_SERVER = /^atlassian-[A-Za-z0-9]+(?:[-_][A-Za-z0-9]+)*$/;

const text = (v) => typeof v === 'string' && v.trim() !== '';
const isObject = (v) => Boolean(v) && typeof v === 'object' && !Array.isArray(v);
export const digest = (content) => content === null ? null : createHash('sha256').update(content).digest('hex');

export const sheetIdOf = (url) => String(url ?? '').trim()
  .match(/^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/([A-Za-z0-9_-]{10,})(?:[/?#]|$)/)?.[1] ?? null;

// The sheet is an add-on: without one, stories come from Jira and results stay in results.json.
export const isSheetless = (config) => !config?.sheet;

// The stories this checkout works on. An older config kept them in "session", with a topic.
const isKey = (k) => typeof k === 'string' && /^[A-Z][A-Z0-9]+-\d+$/.test(k);
export const storiesOf = (config) => [...new Set((config?.stories ?? config?.session?.stories ?? []).filter(isKey))];
export const upgradeConfig = (config) => {
  if (!config?.session) return config;
  const { session, ...rest } = config;
  return { ...rest, stories: storiesOf(config) };
};

// Where the tester moves a ticket by hand after its report, as this Jira names the statuses.
export const lanesOf = (config) => ({ passed: config?.jira?.lanes?.passed || 'Next version', failed: config?.jira?.lanes?.failed || 'More Work Required' });

// What a checkout still lacks before stories can be added; empty when the setup is complete.
export const setupMissing = (config, contextMd) => [
  !text(config?.tester) && 'the tester',
  !JIRA_SERVER.test(config?.jira?.server) && 'the Jira server',
  !(text(config?.jira?.site) && text(config?.jira?.cloudId)) && 'the Jira site',
  !text(contextMd) && 'the recording rules',
].filter(Boolean);

// `claude mcp list`, reduced to the servers setup needs. Names and states only: the lines also hold
// URLs and commands.
export const parseConnections = (output) => {
  const all = output.split('\n').flatMap(line => {
    const m = line.match(/^(.+?): .* - (.+)$/);
    return m ? [{ name: m[1].trim(), status: /✔/.test(m[2]) ? 'connected' : /authenticat/i.test(m[2]) ? 'sign-in' : 'failed' }] : [];
  });
  return { jira: all.filter(s => JIRA_SERVER.test(s.name)), sheets: all.find(s => s.name === 'claude.ai Google Sheets')?.status ?? 'missing' };
};

// A tab's mapping as a flat list: [field, header or null]. Fields inside "result" read "result.state".
export const mappedColumns = (columns) => Object.entries(columns ?? {}).flatMap(([field, v]) =>
  field === 'result' ? Object.entries(v ?? {}).map(([f, h]) => [`result.${f}`, h ?? null])
  : field === 'neverWrite' ? (v ?? []).map(h => [field, h])
  : field === 'skip' ? [[field, v?.column ?? null]]
  : [[field, v ?? null]]);

// Mapped headers that their tab doesn't have: later stages would look for a column that isn't there.
export const columnProblems = (draft) => (draft.config.sheet?.tabs ?? []).flatMap(tab =>
  mappedColumns(tab.columns).filter(([, header]) => header !== null && !draft.headers[tab.title].includes(header))
    .map(([field, header]) => ({ tab: tab.title, field, header })));

// Why a sheet scan's draft can't be reviewed, or null when it can.
export const draftProblem = (d) => {
  if (!isObject(d) || !isObject(d.config)) return 'it has no config';
  const problem = sheetProblem(d);
  if (problem) return problem;
  if (!text(d.contextMd)) return 'the recording rules are missing';
  if (!Array.isArray(d.testers) || !d.testers.every(text)) return 'the tester names are missing';
  if (!Array.isArray(d.openQuestions)) return 'the open questions are missing';
  return null;
};
const sheetProblem = (d) => {
  const sheet = d.config.sheet;
  if (!isObject(sheet)) return 'it has no sheet';
  if (!Array.isArray(sheet.tabs) || !sheet.tabs.length) return 'it has no test-case tab';
  for (const tab of sheet.tabs) {
    if (!text(tab?.title) || !isObject(tab.columns)) return 'a tab has no title or columns';
    if (!Array.isArray(d.headers?.[tab.title]) || !d.headers[tab.title].every(h => typeof h === 'string')) return `the headers of "${tab.title}" are missing`;
    const { result, skip, neverWrite } = tab.columns;
    if ((result != null && !isObject(result)) || (skip != null && !isObject(skip)) || (neverWrite != null && !Array.isArray(neverWrite))
      || mappedColumns(tab.columns).some(([, h]) => h !== null && typeof h !== 'string')) return `the columns of "${tab.title}" have the wrong shape`;
  }
  const ranges = d.config.instructions?.ranges;
  return Array.isArray(ranges) && ranges.every(text) ? null : 'the instruction ranges are missing';
};

// The config with the reviewed sheet linked.
export const withSheet = (current, draft, { tester, at }) => ({
  ...current, tester,
  sheet: { ...draft.config.sheet, spreadsheetId: sheetIdOf(draft.form.sheetUrl), url: draft.form.sheetUrl },
  instructions: { ranges: draft.config.instructions.ranges, confirmedAt: at },
});
// Saving accepts the proposed rules, so their markers go.
export const confirmedRules = (contextMd) => contextMd.replace(/[ \t]*(\*\*|_|`)?\(proposed\)\1?/gi, '').trimEnd() + '\n';

// The rules name where the tester moves a ticket: that line follows the statuses chosen in setup.
export const withLanes = (md, { passed, failed }) => {
  const line = `- By hand, after the report: Passed and Passed with remarks → ${passed}, Failed and Blocked → ${failed}`;
  if (/^- By hand, after the report:.*$/m.test(md)) return md.replace(/^- By hand, after the report:.*$/m, () => line);
  if (/^## Moving the ticket[ \t]*$/m.test(md)) return md.replace(/^## Moving the ticket[ \t]*$/m, (h) => `${h}\n\n${line}`);
  return `${md.trimEnd()}\n\n## Moving the ticket\n\n${line}\n`;
};

// --- Stories added by key or link ---------------------------------------------------------------

// One entry the tester typed: a key, or a link to a ticket on this Jira site.
const keyOf = (token, host) => {
  if (!/^[a-z]+:\/\//i.test(token)) {
    const key = token.toUpperCase();
    return isKey(key) ? { key } : { error: `"${token}" isn't a key like SHOP-123 or a Jira link` };
  }
  let url;
  try { url = new URL(token); } catch { return { error: `"${token}" isn't a valid link` }; }
  if (url.host.toLowerCase() !== host) return { error: `${url.host || token} isn't your Jira site (${host})` };
  const key = (url.pathname.match(/\/browse\/([^/]+)/)?.[1] ?? url.searchParams.get('selectedIssue') ?? url.pathname.match(/\/issues?\/([^/]+)/)?.[1] ?? '').toUpperCase();
  return isKey(key) ? { key } : { error: `No ticket in the link ${token}` };
};
export const parseKeys = (input, site) => {
  const host = new URL(site).host.toLowerCase();
  const found = String(input ?? '').split(/[\s,;]+/).filter(Boolean).map(t => keyOf(t, host));
  return { keys: [...new Set(found.flatMap(f => f.key ?? []))], errors: found.flatMap(f => f.error ?? []) };
};

// --- What the lookups answer --------------------------------------------------------------------

// The JSON object in a run's last message, with or without a code fence around it.
export const replyJson = (reply) => {
  const s = String(reply ?? '');
  try { const v = JSON.parse(s.slice(s.indexOf('{'), s.lastIndexOf('}') + 1)); return isObject(v) ? v : null; } catch { return null; }
};
const oneLine = (v, max = 200) => text(v) ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '';
// The sites a Jira server reaches with their status names, and the tester's own name there.
export const jiraFacts = (reply) => {
  const v = replyJson(reply);
  const sites = (Array.isArray(v?.sites) ? v.sites : []).filter(s => /^https:\/\/[^\s/]+$/.test(s?.site) && text(s.cloudId))
    .map(s => ({ site: s.site, cloudId: s.cloudId.trim(), statuses: [...new Set((Array.isArray(s.statuses) ? s.statuses : []).map(n => oneLine(n, 100)).filter(Boolean))].sort((a, b) => a.localeCompare(b)) }));
  return sites.length ? { sites, tester: oneLine(v.tester, 100) } : null;
};
// What Jira says about each key that was looked up; a key it left out has no answer.
export const storyFacts = (reply, keys) => {
  const v = replyJson(reply);
  const list = (x) => Array.isArray(x) ? x : [];
  return Object.fromEntries(keys.map(key => {
    const s = list(v?.stories).find(x => x?.key === key && text(x.summary)), no = list(v?.notFound).find(x => x?.key === key);
    if (s) return [key, { state: 'found', summary: oneLine(s.summary, 500), status: oneLine(s.status, 100), heldBy: oneLine(s.heldBy, 100) || null }];
    return [key, no ? { state: 'missing', reason: oneLine(no.reason) || 'Not found in Jira' } : { state: 'failed', reason: 'The lookup gave no answer for it' }];
  }));
};

// --- The test environment: APP_URL in .env.e2e --------------------------------------------------

const APP_URL = /^([ \t]*(?:export[ \t]+)?APP_URL=)(.*?)(\r?)$/m;
// Null while it isn't set, or still the template's example.
export const appUrlOf = (env) => {
  const v = env?.match(APP_URL)?.[2].trim().replace(/^(['"])(.*)\1$/, '$2') || null;
  return v && !/^https?:\/\/([^/]*\.)?example\.com(\/|$)/.test(v) ? v : null;
};
// The file is also read by a shell, so only characters that mean nothing there get in.
export const testUrl = (input) => {
  let url;
  try { url = new URL(String(input ?? '').trim()); } catch { throw new Error('Give a full address, such as https://qa.example.com'); }
  if (!['http:', 'https:'].includes(url.protocol)) throw new Error('The address must start with https:// or http://');
  if (url.username || url.password) throw new Error('Leave the user name and password out of the address: sign-ins go in .env.e2e');
  if (url.search || url.hash) throw new Error('Give the address without the part after ? or #');
  if (!/^[\w\-.~%/:[\]]*$/.test(url.host + url.pathname)) throw new Error('The address has characters that can\'t be saved');
  return url.origin + (url.pathname === '/' ? '' : url.pathname);
};
export const withAppUrl = (env, url) => APP_URL.test(env) ? env.replace(APP_URL, (_, name, _old, cr) => `${name}${url}${cr}`)
  : `${env && !env.endsWith('\n') ? `${env}\n` : env}APP_URL=${url}\n`;
