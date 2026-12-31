// The TestPilot UI, laid out as the "QA workspace redesign" canvas: the inbox (left, collapsible to a
// rail), the work on one ticket (middle) and its context (right). A ticket has four screens:
// #/KEY the overview with its next step, #/KEY/run the automated run, #/KEY/manual/CASE the manual
// case runner and #/KEY/report the report review. #/setup sets TestPilot up, and #/setup/sheet links a Google Sheet. Actions run the pipeline's skills through the local server.
const $ = (id) => document.getElementById(id);
const inboxEl = $('inbox'), detailEl = $('detail'), sideEl = $('side');

let overview = null;
let story = null;
// The screen of the selected ticket ('overview', 'run', 'manual', 'report') and, for manual, its case; or 'setup'.
let view = 'overview';
let viewCase = null;
let sideTab = null;
let stream = null;
const filter = { q: '' };

const ICONS = {
  external: '<path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  back: '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  play: '<path d="M6 4.5v15l13-7.5z"/>',
  prepare: '<path d="M9 6h11"/><path d="M9 12h11"/><path d="M9 18h11"/><path d="m3 6 1.5 1.5L7 5"/><path d="m3 12 1.5 1.5L7 11"/><path d="m3 18 1.5 1.5L7 17"/>',
  draft: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="M9 13h6"/><path d="M9 17h4"/>',
  review: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  send: '<path d="m22 2-7 20-4-9-9-4z"/><path d="M22 2 11 13"/>',
  stop: '<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  alert: '<path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><path d="M12 9v4"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  tool: '<path d="m4 17 6-6-6-6"/><path d="M12 19h8"/>',
  plus: '<path d="M12 5v14"/><path d="M5 12h14"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  cross: '<path d="M18 6 6 18"/><path d="m6 6 12 12"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
  bug: '<rect x="7" y="7" width="10" height="13" rx="5"/><path d="M9 7a3 3 0 0 1 6 0"/><path d="M3 13h4"/><path d="M17 13h4"/><path d="m4 8 3 2"/><path d="m20 8-3 2"/><path d="m4 19 3-2"/><path d="m20 19-3-2"/><path d="M12 11v9"/>',
  comment: '<path d="M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12z"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5z"/><path d="m3 13 9 5 9-5"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v8a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2z"/><path d="M14 6v12" stroke-dasharray="2 2"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18"/><path d="M3 15h18"/><path d="M9 4v16"/>',
  import: '<path d="M12 3v12"/><path d="m7 10 5 5 5-5"/><path d="M5 21h14"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  refresh: '<path d="M21 12a9 9 0 0 1-15.5 6.2L3 16"/><path d="M3 21v-5h5"/><path d="M3 12a9 9 0 0 1 15.5-6.2L21 8"/><path d="M21 3v5h-5"/>',
  lock: '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  filter: '<path d="M3 6h18"/><path d="M7 12h10"/><path d="M10 18h4"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  hand: '<path d="M18 11V6a2 2 0 0 0-4 0v5"/><path d="M14 10V4a2 2 0 0 0-4 0v6"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-5.99-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/>',
  wait: '<path d="M12 7v6"/><path d="M12 17h.01"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
};
const icon = (name, cls = '') => `<svg class="icon ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[name]}</svg>`;

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const api = async (path, opts) => {
  const res = await fetch(path, opts);
  const body = await res.json();
  if (!res.ok) throw new Error(body.error ?? res.statusText);
  return body;
};
const fmt = (iso) => iso ? new Date(iso).toLocaleString('nl-NL', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '';
const short = (id) => id.split('-').pop();
// A time as the top bars show it: the clock today, else the day.
const fmtShort = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  return d.toDateString() === new Date().toDateString()
    ? d.toLocaleTimeString('nl-NL', { hour: '2-digit', minute: '2-digit' })
    : d.toLocaleDateString('nl-NL', { day: '2-digit', month: '2-digit' });
};
const initial = (name) => (String(name ?? '').trim()[0] ?? '?').toUpperCase();
// Per-viewer conveniences (inbox scope, collapsed rail), kept in this browser only.
const loadPref = (k, d) => { try { return localStorage.getItem(k) ?? d; } catch { return d; } };
const savePref = (k, v) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } };

const STAGES = {
  collected: { label: 'Collected', cls: '' },
  prepared: { label: 'Prepared', cls: 'info' },
  tested: { label: 'Tested', cls: 'warn' },
  drafted: { label: 'Report drafted', cls: 'accent' },
  reported: { label: 'Reported', cls: 'ok' },
  skipped: { label: 'Report skipped', cls: 'ok' },
};
const STATE_CLS = { Passed: 'ok', 'Passed with remarks': 'ok', Failed: 'bad', Blocked: 'warn', 'Not testable': 'warn' };
const RANK = { failed: 0, blocked: 1, flaky: 2, passed: 3, 'not-automated': 4, skipped: 5 };
const CASE_CLS = { passed: 'ok', failed: 'bad', blocked: 'warn', flaky: 'warn' };
// The tester moves the ticket in Jira by hand once the result is recorded (context.md).
// Jira lanes that close a ticket: nothing is left to test or report on it.
const CLOSED_LANES = new Set(['Done', 'Closed', 'Resolved', 'Released']);
// Reported (or skipped) and closed in Jira: finished, even with cases still without a result.
const closedInJira = (s) => (s.reported || s.stage === 'skipped' || s.report?.posted) && CLOSED_LANES.has(jiraStatus(s.key)) && !s.retest;
// Closed in Jira while the story is still open here (never reported or skipped): the tester may mark it finished.
const closedOpen = (s) => CLOSED_LANES.has(jiraStatus(s.key)) && !(s.reported || s.stage === 'skipped' || s.report?.posted) && s.owner?.state !== 'other';
// The next step of a draft that posts nothing; the draft's nothingToPost says why.
const NOTHING_TO_POST = 'Nothing to report';
// The statuses come from the setup, as this Jira names them.
const moveTo = (state) => ({ Passed: overview.lanes.passed, 'Passed with remarks': overview.lanes.passed, Failed: overview.lanes.failed, Blocked: overview.lanes.failed })[state];
const stagePill = (s) => `<span class="stage stage-${esc(s)}"><i aria-hidden="true"></i>${esc(STAGES[s]?.label ?? s)}</span>`;
// What a run could have written to: only Jira when no sheet is linked.
const jiraOrSheet = () => overview.sheetless ? 'Jira' : 'Jira or the sheet';
const jiraAndSheet = () => overview.sheetless ? 'Jira' : 'Jira and the sheet';
const notPosted = () => overview.sheetless ? 'posted to Jira' : 'posted to Jira or written to the sheet';
const statePill = (s, partial = false) => s ? `<span class="pill ${STATE_CLS[s] ?? ''}${partial ? ' partial' : ''}" ${partial ? `title="Result of the cases tested so far. ${overview.sheetless ? 'The report' : 'The sheet'} waits until every case has a result."` : ''}>${esc(s)}${partial ? ' so far' : ''}</span>` : '';
const isRunning = (key) => overview?.jobs.some(j => j.state === 'running' && (j.keys ?? [j.key]).includes(key));
const jiraUrl = (key) => overview?.jiraSite ? `${overview.jiraSite}/browse/${key}` : null;

// --- Notification bar, running jobs and settings ---------------------------------------

const QA_JOB = 'QA-ACCESS';
const qaState = () => {
  const renewing = overview.jobs.some(j => j.key === QA_JOB && j.state === 'running');
  const last = overview.jobs.filter(j => j.key === QA_JOB).at(-1);
  return renewing ? 'renewing' : overview.qaAccess.valid ? 'ok' : last?.state === 'failed' ? 'failed' : 'expired';
};
const renderNotice = () => { if (settings.open) renderSettings(); };
const renewAccess = async () => {
  try { await api('/api/qa-access', { method: 'POST' }); await refresh(); } catch (e) { alert(e.message); }
};

// The inbox footer: QA access when it blocks automated runs (Renew right there), then the tester.
const accessBanner = (st) => st === 'renewing'
  ? `<button class="access busy" id="access-btn" title="Sign in to Cloudflare (and the admin) in the Chromium window that opened">${icon('refresh')}<span><strong>Renewing QA access</strong> · sign in in the window that opened</span></button>`
  : `<button class="access" id="access-btn">${icon('lock')}<span><strong>QA access ${overview.qaAccess.saved ? 'expired' : 'not saved'}</strong> · blocks automated runs${st === 'failed' ? '. The last renewal didn\'t finish' : ''}</span><span class="go">Renew</span></button>`;
const renderFooter = () => {
  const foot = $('inbox-foot');
  const st = qaState(), me = overview.tester ?? 'No tester';
  const running = overview.jobs.filter(j => j.state === 'running' && j.key !== QA_JOB).length;
  foot.innerHTML = collapsed
    ? `${st !== 'ok' ? `<button class="rail-lock" id="access-btn" aria-label="${st === 'renewing' ? 'Renewing QA access' : 'QA access expired, renew'}" title="${st === 'renewing' ? 'Renewing QA access' : 'QA access expired · Renew'}">${icon(st === 'renewing' ? 'refresh' : 'lock')}</button>` : ''}
      <button class="icon-btn" id="settings-open" aria-label="Settings" title="Settings">${icon('settings')}</button>
      <span class="avatar lg" title="${esc(me)}">${esc(initial(me))}</span>`
    : `${st !== 'ok' ? accessBanner(st) : ''}
      <div class="me">
        <div class="me-name"><span class="avatar lg" aria-hidden="true">${esc(initial(me))}</span>${esc(me)}${running ? `<span class="running">· ${running} running</span>` : ''}</div>
        <button class="icon-btn" id="settings-open" aria-label="Settings" title="Settings">${icon('settings')}</button>
      </div>`;
  $('settings-open').onclick = openSettings;
  const access = $('access-btn');
  if (access) access.onclick = () => st === 'renewing' ? openSettings() : renewAccess();
};

const settings = $('settings');
const settingRow = (ic, label, value, aside = '') => `
  <li class="setting">
    <span class="setting-icon">${icon(ic)}</span>
    <div class="setting-text"><span class="setting-label">${label}</span><span class="setting-value">${value}</span></div>
    ${aside}
  </li>`;
const renderSettings = () => {
  const { qaAccess: qa, listed } = overview;
  const ready = !overview.setupMissing.length;
  const host = (url) => { try { return new URL(url).host; } catch { return url; } };
  $('settings-body').innerHTML = `
    ${overview.setupMissing.length ? `<div class="alert alert-warn settings-setup">${icon('alert')}<div><b>TestPilot isn't set up yet.</b> Missing: ${esc(overview.setupMissing.join(', '))}.
      <div class="buttons"><a class="button primary" href="#/setup" id="settings-setup">Set up TestPilot</a></div></div></div>` : ''}
    <h3 class="settings-group">Testing</h3>
    <ul class="settings-list">
      ${settingRow('user', 'Tester', esc(overview.tester ?? 'Not set'))}
      ${settingRow('layers', 'Stories', `${listed.length} <span class="muted">· a sync collects them again</span>`)}
    </ul>
    ${(() => {
      const done = withJiraOnly(overview.stories).filter(s => placeOf(s).group === 'finished').sort((a, b) => b.key.localeCompare(a.key, undefined, { numeric: true }));
      return done.length ? `<details class="settings-fold"><summary class="settings-group">Finished stories <span class="muted">${done.length}</span></summary>
      <ul class="settings-list">${done.map(s => settingRow('check', `<a href="#/${esc(s.key)}">${esc(s.key)}</a>`, `${esc(s.summary)} <span class="muted">· ${esc(placeOf(s).line)}</span>`)).join('')}</ul></details>` : '';
    })()}
    <h3 class="settings-group">Connections</h3>
    <ul class="settings-list">
      ${(() => {
        const st = qaState();
        const value = st === 'renewing' ? 'Renewing: sign in to Cloudflare (and the admin) in the Chromium window that opened'
          : qa.valid ? `Valid until ${esc(fmt(qa.expires))}`
          : `${qa.saved ? `Expired ${esc(fmt(qa.expires))}` : 'Not saved'}. Tests can't run until it is renewed.${st === 'failed' ? ' The last renewal didn\'t finish.' : ''}`;
        const aside = st === 'renewing' ? '<span class="pill warn">Renewing</span>' : qa.valid ? '<span class="pill ok">Valid</span>' : '<button type="button" id="settings-renew" class="small-btn">Renew</button>';
        return settingRow('shield', 'QA access', value, aside);
      })()}
      ${settingRow('ticket', 'Jira', overview.jiraSite ? `<a class="ext" href="${esc(overview.jiraSite)}" target="_blank" rel="noopener">${esc(host(overview.jiraSite))}${icon('external')}</a>` : '<span class="muted">Not set</span>', ready ? '<a class="button small-btn quiet" href="#/setup" data-leave>Edit setup</a>' : '')}
      ${settingRow('table', 'Google Sheet', overview.sheet ? `<a class="ext" href="${esc(overview.sheet)}" target="_blank" rel="noopener">Open the test plan${icon('external')}</a>` : '<span class="muted">Optional add-on, not connected</span>', ready ? overview.sheetless ? '<a class="button small-btn quiet" href="#/setup/sheet" data-leave>Connect a sheet</a>' : '<a class="button small-btn quiet" href="#/setup" data-leave>Edit import</a>' : '')}
    </ul>`;
  $('settings-body').querySelectorAll('#settings-setup, [data-leave]').forEach(a => a.onclick = () => settings.close());
  const renew = $('settings-renew');
  if (renew) renew.onclick = renewAccess;
};
const openSettings = () => { renderSettings(); settings.showModal(); };

// --- Confirmation modal, in place of the browser's confirm() --------------------------------

const confirmDlg = $('confirm');
const ask = ({ title, body = '', ok, okIcon = 'check', danger = false }) => new Promise((resolve) => {
  $('confirm-title').textContent = title;
  $('confirm-body').innerHTML = body;
  const okBtn = $('confirm-ok');
  okBtn.innerHTML = `${icon(okIcon)} ${esc(ok)}`;
  okBtn.classList.toggle('danger', danger);
  const done = (answer) => { confirmDlg.close(); resolve(answer); };
  okBtn.onclick = () => done(true);
  $('confirm-cancel').onclick = () => done(false);
  confirmDlg.oncancel = (e) => { e.preventDefault(); done(false); }; // Escape
  confirmDlg.showModal();
  $('confirm-cancel').focus(); // the safe choice has focus
});

// --- Run dialog: adding stories by key, and the log and outcome of a sync or import ---------

const runDlg = $('run-dialog');
let runView = { mode: 'add' };
let runDlgStream = null;
const jobText = (action) => ({
  sync: ['Syncing', `Collects your stories again and checks ${overview.sheetless ? 'your results' : 'the sheet'} against Jira. Reads only: nothing is written to ${jiraOrSheet()}.`],
  'import-start': ['Importing the stories', 'Collects their criteria, status and attachments list. Reads only.'],
  'setup-scan': ['Reading the sheet', 'Reads only: nothing is saved until you review it.'],
})[action];
const openRunDialog = (mode) => {
  const job = collectJob();
  runView = job ? { mode: 'job', id: job.id } : { mode: mode ?? 'add' };
  renderRunDialog();
  if (!runDlg.open) runDlg.showModal();
};
$('rundlg-close').onclick = () => runDlg.close();
runDlg.addEventListener('close', () => { runDlgStream?.close(); runDlgStream = null; });

// --- Sync report: what a sync found (.sync.json) and the Jira half (.status.json), as follow-up actions ---

// A sync's .sync.json counts only when the run wrote it: one older than the run's start is from an earlier sync.
const syncFresh = (run, sync) => Boolean(sync?.syncedAt) && (!run || new Date(sync.syncedAt) >= new Date(run.startedAt));
const summaryOf = (key) => overview.stories.find(x => x.key === key)?.summary ?? overview.archived?.find(x => x.key === key)?.summary ?? '';
const tierRank = (t) => { const m = /^P(\d+)/i.exec(String(t ?? '')); return m ? Number(m[1]) : 99; };
// One story in a report list: "KEY summary", linking to the story (side: the tab it opens on).
const syncStory = (key, summary, extra = '', side = '') =>
  `<li><a href="#/${esc(key)}"${side ? ` data-side="${side}"` : ''}><b class="key">${esc(key)}</b> ${esc(summary || summaryOf(key))}</a>${extra}</li>`;
const syncAction = (id, title, items, after = '') => `<li class="sync-action" data-action="${id}"><h4>${esc(title)}</h4><ul class="sync-stories">${items.join('')}</ul>${after}</li>`;
const syncReport = (run) => {
  const sync = overview.sync;
  const fresh = syncFresh(run, sync);
  // The Jira half counts only when this run checked Jira: a sync that stopped early leaves an older .status.json.
  const jiraFresh = Boolean(overview.jira?.checkedAt) && (!run || new Date(overview.jira.checkedAt) >= new Date(run.startedAt));
  const jira = jiraFresh ? overview.jira : {};
  const said = run?.result ? `<details class="outcome-text"${fresh ? '' : ' open'}><summary>What the run said</summary><div class="md">${markdown(run.result)}</div></details>` : '';
  const untouched = `<p class="small muted sync-readonly">Nothing was written to ${jiraOrSheet()}.</p>`;
  if (!fresh) return `<div class="sync-report"><div class="alert alert-bad outcome">${icon('cross')}<div><b>The sync didn't finish.</b> ${run?.state === 'done' ? 'The run ended without writing its report' : 'The run failed or was stopped'}, so there are no follow-up actions; sync again to get them.</div></div>${untouched}${said}</div>`;
  const added = sync.added ?? [], changed = sync.criteriaChanged ?? [], cands = sync.candidates ?? [], missing = sync.missingName ?? [];
  const toMove = jira.toMove ?? [], retest = jira.retest ?? [], flags = jira.flags ?? [];
  const others = overview.stories.filter(x => x.owner?.state === 'other');
  const stopped = sync.outcome === 'stopped-over-limit';
  const sentence = stopped ? `Didn't add ${cands.length} new stories: that is over the limit of 10.`
    : sync.outcome === 'nothing-new' ? 'Nothing new: your stories are up to date.'
    : `Collected ${plural(added.length, 'new story', 'new stories')}.`;
  const counts = [['Stories added', added.length], ['Criteria changed', changed.length], ['To move in Jira', toMove.length], ['Ready for retest', retest.length], ['To check', flags.length]];
  const actions = [
    toMove.length && syncAction('move', `Move ${plural(toMove.length, 'ticket')} in Jira`, toMove.map(t => syncStory(t.key, t.summary, t.moveTo ? ` <span class="pill warn">${icon('arrow')} ${esc(t.moveTo)}</span>` : ''))),
    retest.length && syncAction('retest', `Retest ${plural(retest.length, 'story', 'stories')} that came back to QA Testing`, retest.map(t => syncStory(t.key, t.summary))),
    stopped && cands.length && syncAction('choose', `Choose which of ${cands.length} new stories to add`,
      [...cands].sort((a, b) => tierRank(a.tier) - tierRank(b.tier)).map(c => `<li><label><input type="checkbox" class="sync-pick" value="${esc(c.key)}"> <b class="key">${esc(c.key)}</b> ${esc(c.summary)}<span class="small muted"> · ${[c.tier, c.status].filter(Boolean).map(esc).join(' · ')}</span></label></li>`),
      `<div class="sync-action-do"><button type="button" class="primary" id="sync-choose" disabled>${icon('plus')} Add them</button></div>`),
    changed.length && syncAction('changed', `Check ${plural(changed.length, 'story', 'stories')} whose criteria changed`,
      changed.map(c => syncStory(c.key, c.summary, `<div class="small">${esc(c.what ?? '')} <a href="#/${esc(c.key)}" data-side="plan" class="sync-hint">Open the test plan and prepare it again</a></div>`))),
    missing.length && syncAction('name', `Put your name in the Tester cell of ${plural(missing.length, 'row')}`, missing.map(r => syncStory(r.key, '', `<span class="small muted"> · ${esc(r.tab ?? '')} row ${esc(r.row)}</span>`))),
    flags.length && syncAction('flags', `Look at ${plural(flags.length, 'mismatch', 'mismatches')} between ${overview.sheetless ? 'your results' : 'the sheet'} and Jira`, flags.map(f => syncStory(f.key, f.summary, `<div class="small">${esc(f.flag ?? '')}</div>`))),
    others.length && syncAction('owners', `${plural(others.length, 'story', 'stories')} ${others.length === 1 ? 'is' : 'are'} now on another tester's name`, others.map(x => syncStory(x.key, x.summary, x.owner?.tester ? `<span class="small muted"> · ${esc(x.owner.tester)}</span>` : ''))),
  ].filter(Boolean);
  const left = sync.left ?? {};
  const reasons = [
    ['otherTester', "On another tester's name", r => `${r.key}${r.row ? ` (row ${r.row}${r.tester ? `, ${r.tester}` : ''})` : ''}`],
    ['otherAssignee', 'Assigned in Jira to another tester', r => `${r.key}${r.assignee ? ` (${r.assignee})` : ''}`],
    ['archived', 'Archived', r => r.key],
  ].filter(([id]) => left[id]?.length);
  const nLeft = reasons.reduce((n, [id]) => n + left[id].length, 0);
  return `<div class="sync-report">
    <div class="alert ${run?.state === 'failed' ? 'alert-bad' : stopped ? 'alert-warn' : 'alert-ok'} outcome">${icon(stopped || run?.state === 'failed' ? 'alert' : 'check')}<div><b>${esc(sentence)}</b>${run?.state === 'failed' ? ' The run then ended with an error; see what it said below.' : ''}</div></div>
    <dl class="sync-counts">${counts.map(([label, n]) => `<div class="${n ? 'some' : ''}"><dt>${label}</dt><dd>${n}</dd></div>`).join('')}</dl>
    ${added.length ? `<ul class="sync-stories sync-added" aria-label="Stories added">${added.map(a => syncStory(a.key, a.summary)).join('')}</ul>` : ''}
    ${jiraFresh ? '' : `<p class="small muted">This sync didn't check Jira, so there is nothing to move or retest from it${overview.jira?.checkedAt ? `; Jira was last checked ${esc(fmt(overview.jira.checkedAt))}` : ''}.</p>`}
    ${untouched}
    <h3 class="sync-head">Follow-up actions</h3>
    ${actions.length ? `<ol class="sync-actions">${actions.join('')}</ol>` : '<p class="sync-none">All up to date, nothing to follow up.</p>'}
    ${sync.notes ? `<p class="small">${esc(sync.notes)}</p>` : ''}
    ${nLeft ? `<details class="outcome-text sync-left"><summary>Not collected <span class="count">${nLeft}</span></summary>
      <ul>${reasons.map(([id, label, line]) => `<li><b>${label}: ${left[id].length}</b><div class="small muted">${left[id].map(r => esc(line(r))).join(', ')}</div></li>`).join('')}</ul></details>` : ''}
    ${said}
  </div>`;
};

const importOutcome = (job, state) => {
  if (job?.action === 'sync') return syncReport(job);
  const said = job?.result ? `<details class="outcome-text" open><summary>What the run said</summary><div class="md">${markdown(job.result)}</div></details>` : '';
  if (job?.action === 'import-start') {
    const fresh = (job.targets ?? []).filter(k => { const st = overview.stories.find(x => x.key === k); return st?.collectedAt && new Date(st.collectedAt) >= new Date(job.startedAt); });
    const missed = (job.targets ?? []).filter(k => !fresh.includes(k));
    if (!fresh.length) return `<div class="alert alert-bad outcome">${icon('cross')}<div><b>Nothing was imported.</b> The run ${state === 'done' ? 'stopped without collecting' : 'failed or was stopped'}; the inbox is unchanged.${said}</div></div>`;
    return `<div class="alert alert-ok outcome">${icon('check')}<div><b>Imported ${esc(fresh.join(', '))}.</b>${missed.length ? ` Not imported: ${esc(missed.join(', '))}.` : ''} Open ${fresh.length > 1 ? 'them' : 'it'} in the inbox to prepare the test plan.${said.replace(' open>', '>')}</div></div>`;
  }
  return said ? `<div class="outcome-plain">${said}</div>` : '';
};

// A story link in the dialog leads out of it: close the dialog, and open the tab the link asks for.
let nextSideTab = null;
$('rundlg-body').addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#/"]');
  if (!a) return;
  nextSideTab = a.dataset.side ?? null;
  runDlg.close();
  if (location.hash === a.getAttribute('href')) { e.preventDefault(); if (nextSideTab) { sideTab = nextSideTab; nextSideTab = null; } render(); }
});

const renderRunDialog = () => {
  const body = $('rundlg-body');
  const v = runView;
  if (v.mode === 'job') {
    const job = overview.jobs.find(j => j.id === v.id);
    const [title, what] = jobText(job?.action) ?? ['Running', ''];
    $('rundlg-title').textContent = title;
    body.innerHTML = `
      <p class="small muted">${esc(what)}</p>
      <div class="log rundlg-log" id="rundlg-log"></div>
      <div class="dialog-actions" id="rundlg-actions">${job?.state === 'running' ? `<button type="button" id="rundlg-stop">${icon('stop')} Stop</button>` : ''}</div>`;
    const log = $('rundlg-log');
    runDlgStream?.close();
    runDlgStream = new EventSource(`/api/jobs/${v.id}/events`);
    runDlgStream.onmessage = async (m) => {
      const e = JSON.parse(m.data);
      log.appendChild(logLine(e)); log.scrollTop = log.scrollHeight;
      if (e.type !== 'end') return;
      runDlgStream.close();
      if (job?.state === 'running') await refresh();
      if (job.action === 'sync') { runView = { mode: 'sync' }; renderRunDialog(); return; }
      // Say what the run achieved, not only that it ended: a collect run can stop without collecting.
      const ended = overview.jobs.find(j => j.id === v.id) ?? job;
      $('rundlg-actions').insertAdjacentHTML('beforebegin', importOutcome(ended, e.state));
      $('rundlg-actions').innerHTML = `<button type="button" class="primary" id="rundlg-done">${icon('check')} Close</button>`;
      $('rundlg-done').onclick = () => runDlg.close();
    };
    const stop = $('rundlg-stop');
    if (stop) stop.onclick = () => api(`/api/jobs/${v.id}/stop`, { method: 'POST' });
    return;
  }
  if (v.mode === 'sync') {
    const run = overview.lastSync;
    $('rundlg-title').textContent = `Sync report · ${fmt(run?.endedAt ?? overview.sync?.syncedAt)}`;
    body.innerHTML = `${syncReport(run)}<div class="dialog-actions"><button type="button" class="primary" id="rundlg-done">${icon('check')} Close</button></div>`;
    $('rundlg-done').onclick = () => runDlg.close();
    const choose = $('sync-choose');
    if (choose) {
      const picks = () => [...body.querySelectorAll('.sync-pick:checked')].map(i => i.value);
      body.querySelectorAll('.sync-pick').forEach(i => i.onchange = () => { choose.disabled = !picks().length; choose.innerHTML = `${icon('plus')} Add ${picks().length || 'them'}`; });
      choose.onclick = async () => { if (await addStories(picks().join(' '))) { runView = { mode: 'add' }; renderRunDialog(); } };
    }
    return;
  }
  $('rundlg-title').textContent = 'Add stories';
  body.innerHTML = `
    <div id="add-box"></div>
    <div class="dialog-actions"><button type="button" class="primary" id="add-go">${icon('import')} Import</button></div>`;
  drawAdding($('add-box'));
  const go = $('add-go'), n = importable().length;
  go.disabled = Boolean(whyNoImport());
  go.title = whyNoImport();
  if (n) go.innerHTML = `${icon('import')} Import ${plural(n, 'story', 'stories')}`;
  go.onclick = async () => { const job = await startImport(); if (job) { runView = { mode: 'job', id: job.id }; renderRunDialog(); } };
};

// --- Adding stories by key or link: the same box in the setup and in the run dialog ----------------

let addText = '', addError = '', addNote = '';
const post = (path, body = {}) => api(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const importable = () => overview.adding.filter(e => e.state === 'found' && !e.heldBy);
const lookingUp = () => overview.adding.some(e => e.state === 'looking');
const whyNoImport = () => collectJob() ? 'Wait for the run to finish.' : lookingUp() ? 'Waiting for the titles from Jira.' : !overview.adding.length ? 'Add a story first.' : !importable().length ? 'None of these can be imported.' : '';
// Redraws what shows the stories being added, wherever that is.
const redrawAdding = () => { if (runDlg.open && runView.mode === 'add') renderRunDialog(); if (view === 'setup') renderDetail(); };
const addStories = async (text) => {
  addError = addNote = '';
  try {
    const r = await post('/api/adding', { text });
    addText = '';
    addNote = [r.already.length && `${r.already.join(', ')} ${r.already.length > 1 ? 'are' : 'is'} already in your list.`, r.archived.length && `${r.archived.join(', ')} ${r.archived.length > 1 ? 'are' : 'is'} archived: restore ${r.archived.length > 1 ? 'them' : 'it'} in the inbox.`].filter(Boolean).join(' ');
  } catch (e) { addError = e.message; }
  await refresh(); redrawAdding();
  return !addError;
};
const startImport = async () => {
  try { const job = await post('/api/adding/start'); await refresh(); return job; } catch (e) { alert(e.message); return null; }
};
const drawAdding = (box) => {
  const had = document.activeElement?.id === 'add-key';
  const line = (e) => e.state === 'looking' ? '<span class="muted">Looking up…</span>'
    : e.state === 'found' ? `<span class="add-title" title="${esc(e.summary)}">${esc(e.summary)}</span>${e.heldBy ? `<span class="small add-bad">On ${esc(e.heldBy)}'s name in the sheet: not imported</span>` : ''}`
    : `<span class="add-bad">${e.state === 'missing' ? `Not found: ${esc(e.reason)}` : `${esc(e.reason)}.`}</span>`;
  const locked = Boolean(collectJob());
  box.innerHTML = `
    <form class="add-form" id="add-form">
      <label for="add-key">Add a story by key or link</label>
      <div class="add-row"><input type="text" id="add-key" autocomplete="off" spellcheck="false" placeholder="SHOP-123 or a Jira link" value="${esc(addText)}" aria-describedby="add-help" aria-invalid="${Boolean(addError)}">
        <button type="submit">Add</button></div>
      <span class="small ${addError ? 'add-bad' : 'muted'}" id="add-help" role="status">${esc(addError || addNote || 'Paste several at once if you like. TestPilot gets the titles from Jira.')}</span>
    </form>
    ${overview.adding.length ? `<ul class="add-list" aria-label="Stories to import">${overview.adding.map(e => `
      <li class="${e.state}${e.heldBy ? ' held' : ''}"><span class="key">${esc(e.key)}</span><span class="add-what">${line(e)}</span>
        <button type="button" class="icon-btn" data-drop="${esc(e.key)}" aria-label="Remove ${esc(e.key)}" ${locked ? 'disabled' : ''}>${icon('cross')}</button></li>`).join('')}</ul>` : ''}
    ${overview.adding.some(e => e.state === 'failed') && !lookingUp() ? `<button type="button" class="linkish" id="add-retry">Look up again</button>` : ''}`;
  const input = $('add-key');
  input.oninput = () => { addText = input.value; };
  $('add-form').onsubmit = (e) => { e.preventDefault(); if (input.value.trim()) addStories(input.value); else input.focus(); };
  box.querySelectorAll('[data-drop]').forEach(b => b.onclick = async () => { try { await post(`/api/adding/${b.dataset.drop}/remove`); } catch (e) { alert(e.message); } await refresh(); redrawAdding(); $('add-key')?.focus(); });
  $('add-retry')?.addEventListener('click', async () => { await post('/api/adding/retry'); await refresh(); redrawAdding(); });
  if (had) { input.focus(); input.setSelectionRange(input.value.length, input.value.length); }
  followJob(overview.jobs.find(j => j.action === 'import-lookup' && j.state === 'running'), redrawAdding);
};
// Shows a run's outcome the moment it ends, rather than at the next poll.
const followed = new Set();
const followJob = (job, then) => {
  if (!job || followed.has(job.id)) return;
  followed.add(job.id);
  const source = new EventSource(`/api/jobs/${job.id}/events`);
  source.onmessage = async (m) => { if (JSON.parse(m.data).type === 'end') { source.close(); await refresh(); then(); } };
};

// --- Left: inbox ------------------------------------------------------------------------

// Each story sits in the first group that matches, in this order; the inbox shows them in GROUPS order.
// A Jira check is per ticket ("keyChecks", from a check of one story) or for the whole list.
const checkedAt = (key) => overview.jira?.keyChecks?.[key] ?? overview.jira?.checkedAt ?? null;
// "I moved it" counts until a Jira check newer than the move says otherwise.
const movedBy = (key) => { const m = overview.moves?.[key]; const c = checkedAt(key); return m && (!c || m.at > c) ? m : null; };
const jiraStatus = (key) => movedBy(key)?.lane ?? overview.jira?.statuses?.[key] ?? null;
const jiraChecking = (key) => overview.jobs.some(j => j.state === 'running' && (j.key === 'JIRA' || j.key === 'COLLECT' || (j.action === 'jira-check' && j.key === key)));
// A sheet whose own Jira column lags behind holds no task for the tester: that column isn't theirs to
// write (it follows the sheet's Jira Status tab), so it never keeps a story waiting on Jira.
const sheetLags = (f) => f.kind ? f.kind === 'sheet-lags' : /Jira column lags/i.test(f.flag ?? '');
const jiraFlag = (key) => overview.jira?.flags?.find(m => m.key === key && !sheetLags(m)) ?? null;
// The inbox follows the steps of a story. A story the tester is done with (reported or skipped, and
// its ticket out of QA Testing without a flag from the Jira check) is finished: it leaves the inbox.
const GROUPS = [
  { id: 'prepare', title: 'Prepare' },
  { id: 'test', title: 'Test' },
  { id: 'report', title: 'Report' },
  { id: 'jira', title: 'Waiting on Jira' },
  // Claimed by another tester since it was collected: theirs to test and report, so folded away.
  { id: 'other', title: 'Not yours' },
  // Only while searching: finished stories are otherwise in Settings.
  { id: 'finished', title: 'Finished' },
];
const folded = new Set(['other', 'archived']);
// Whose a story's sheet row is now, as a label: another tester's name, or nobody's yet.
// Another tester's name needs no pill: the row's line already names them.
const ownerPill = (o) => o?.state === 'unclaimed' ? `<span class="pill" title="Sheet row ${esc(o.row)} has no tester yet: put your name in it">Unclaimed</span>` : '';
// Where a story stands: its group, the one line on what's next, its rank within the group (lower first),
// and `mismatch` when the sheet's result and the Jira lane disagree.
const placeOf = (s) => {
  if (s.owner?.state === 'other') return { group: 'other', line: `${s.owner.tester}'s row: archive it`, rank: 0 };
  const untested = s.counts?.manualOpen ?? 0;
  if (closedInJira(s)) return { group: 'finished', line: `${jiraStatus(s.key)} in Jira${untested ? ` · ${plural(untested, 'case')} without a result` : ''}`, rank: 0 };
  const done = s.jiraOnly || ['reported', 'skipped'].includes(s.stage);
  if (done && s.retest) return { group: 'test', line: `Back in QA Testing since your test on ${s.retest.testDate || 'an unknown date'}: test it again`, rank: 0 };
  if (done) {
    const lane = jiraStatus(s.key), want = moveTo(s.rowState);
    if (!lane) return { group: 'jira', line: 'Jira lane unknown: check Jira', rank: 1 };
    // Not testable has no lane in the rules (context.md): it waits, but nothing contradicts.
    if (lane === 'QA Testing' && s.rowState && !want) return { group: 'jira', line: `Still in QA Testing: the rules give ${s.rowState} no lane`, rank: 1 };
    if (lane === 'QA Testing') return { group: 'jira', line: `Still in QA Testing${want ? `: move it to ${want}` : ''}`, mismatch: `${overview.sheetless ? 'Result' : 'Sheet'} ${s.rowState ?? 'has no result'}, Jira QA Testing`, rank: 0 };
    // "No retest needed" accepts the lane Jira gave the ticket, so its flag no longer applies.
    const flag = !movedBy(s.key) && !s.noRetest && jiraFlag(s.key);
    if (flag) return { group: 'jira', line: flag.flag, mismatch: `${overview.sheetless ? 'Result' : 'Sheet'} ${flag.sheet}, Jira ${flag.jira}`, rank: 0 };
    return { group: 'finished', line: `${s.stage === 'skipped' ? 'Report skipped' : 'Reported'} · ${lane}${s.noRetest ? ' · no retest needed' : ''}`, rank: 0 };
  }
  if (s.stage === 'collected') return { group: 'prepare', line: 'Prepare the test plan', rank: 0 };
  if (s.next.action === 'test') return { group: 'test', line: s.next.label, rank: 1 };
  const open = s.counts?.manualOpen ?? 0;
  if (open) return { group: 'test', line: `${plural(open, 'manual case')} to test${s.reportedEarly ? ' · already reported' : ''}`, rank: 2 };
  if (s.next.action === 'report-draft') return { group: 'report', line: s.next.label, rank: 1 };
  if (s.next.action === 'report-post') return { group: 'report', line: 'Review the draft and post it', rank: 0 };
  return { group: 'report', line: s.next.label, rank: 2 };
};
// Tickets to move that have no story folder (tested before this checkout) still get a row.
const withJiraOnly = (stories) => [...stories, ...(overview.jira?.toMove ?? []).filter(m => !stories.some(s => s.key === m.key))
  .map(m => ({ key: m.key, summary: m.summary ?? '', stage: 'none', next: { action: null }, rowState: m.result, tier: null, lane: m.jira, jiraOnly: true }))];
const selected = new Set();

// Filters are a per-viewer convenience, kept in this browser only.
const FILTERS = {
  stage: { label: 'Stage', values: ['collected', 'prepared', 'tested', 'drafted', 'reported', 'skipped'], name: v => STAGES[v].label, of: s => s.stage },
  result: { get label() { return overview.sheetless ? 'Result' : 'Sheet result'; }, values: ['Passed', 'Passed with remarks', 'Failed', 'Blocked', 'Not testable', 'none'], name: v => v === 'none' ? 'No result yet' : v, of: s => s.rowState ?? 'none' },
  tier: { label: 'Priority', values: ['P0', 'P1', 'P2', 'P3', 'none'], name: v => v === 'none' ? 'No tier' : v, of: s => s.tier ?? 'none' },
};
const loadFilters = () => { try { return JSON.parse(localStorage.getItem('inbox-filters')) ?? {}; } catch { return {}; } };
const activeFilters = loadFilters();
const saveFilters = () => { try { localStorage.setItem('inbox-filters', JSON.stringify(activeFilters)); } catch { /* storage unavailable */ } };
const filterCount = () => Object.values(activeFilters).reduce((n, v) => n + (v?.length ?? 0), 0);
const passesFilters = (s) => Object.entries(activeFilters).every(([k, vals]) => !vals?.length || vals.includes(FILTERS[k].of(s)));

// Whose tickets the inbox lists: the tester's own, the sheet rows nobody claimed yet, or the whole team's.
const SCOPES = [['mine', 'Mine'], ['unclaimed', 'Unclaimed'], ['team', 'Team']];
const scopeOf = (s) => s.owner?.state === 'unclaimed' ? 'unclaimed' : s.owner?.state === 'other' ? 'other' : 'mine';
const inScope = (s, sc) => sc === 'team' || scopeOf(s) === sc;
let inboxScope = loadPref('inbox-scope', 'mine');
let collapsed = loadPref('inbox-collapsed', '0') === '1';
const setCollapsed = (on) => { collapsed = on; savePref('inbox-collapsed', on ? '1' : '0'); renderInbox(); renderFooter(); };

// A row's stage, as one name and a tone for its dot: neutral, blocked (amber), off (red), or running (blue).
const stageOfRow = (s, place) => {
  if (isRunning(s.key)) return ['Running', 'link', 'a run is in progress'];
  switch (place.group) {
    case 'prepare': return ['Prepare', '', place.line];
    case 'test':
      if (s.retest && ['reported', 'skipped'].includes(s.stage)) return ['Retest', '', place.line];
      if (s.next?.action === 'test') return overview.qaAccess.valid ? ['Run', '', place.line] : ['Run', 'warn', 'blocked by QA access'];
      return ['Manual', '', place.line];
    case 'report': return s.next?.action === 'report-post' ? ['Review report', '', 'draft ready'] : ['Draft report', '', place.line];
    case 'jira': return ['Move in Jira', place.mismatch ? 'bad' : 'warn', place.line];
    case 'other': return ['Not yours', '', place.line];
    case 'finished': return ['Done', 'ok', place.line];
    default: return ['', '', place.line];
  }
};
const shortKey = (key) => key.replace(/^[A-Z][A-Z0-9]*-/, '');

// The TestPilot mark: four square-cut ticks turned around the centre, like a propeller.
const logo = (size) => `<span class="brand-mark" aria-hidden="true"><svg width="${size}" height="${size}" viewBox="0 0 48 48" fill="none" stroke="#fff" stroke-width="5">${[0, 90, 180, 270].map(r => `<path d="M13.5 8.5 21 16 34.5 2.5" transform="rotate(${r} 24 24)"/>`).join('')}</svg></span>`;

const renderInbox = () => {
  $('inbox-pane').classList.toggle('rail', collapsed);
  if (collapsed) { filtersPanel.hidden = true; return renderRail(); }
  const q = filter.q.toLowerCase();
  const all = withJiraOnly(overview.stories)
    .map(s => ({ ...s, place: placeOf(s) }))
    // Finished stories only come back for a search.
    .filter(s => s.place.group !== 'finished' || q)
    .filter(passesFilters)
    .filter(s => !q || `${s.key} ${s.summary}`.toLowerCase().includes(q));
  // Without a sheet nobody claims rows, so there is nothing to choose between.
  const scope = overview.sheetless ? 'team' : inboxScope;
  const list = all.filter(s => inScope(s, scope));
  const item = (s, selectable) => {
    const [stage, tone, detail] = stageOfRow(s, s.place);
    return `
    <div class="item-wrap">
      ${selectable && !isRunning(s.key) ? `<input type="checkbox" class="pick" aria-label="Select ${esc(s.key)} to prepare" value="${esc(s.key)}" ${selected.has(s.key) ? 'checked' : ''}>` : ''}
      <a class="item ${story?.key === s.key ? 'on' : ''}" href="#/${esc(s.key)}">
        <div class="item-top">
          <span class="key">${esc(s.key)}${isRunning(s.key) ? '<span class="running-spin" role="img" aria-label="Running" title="A run is in progress"></span>' : ''}</span>
          <span class="flags">${ownerPill(s.owner)}${closedOpen(s) ? `<span class="pill" title="${esc(jiraStatus(s.key))} in Jira: mark it finished on the story page if nothing is left to test">${esc(jiraStatus(s.key))}</span>` : ''}${s.place.mismatch ? `<span class="pill bad mismatch" title="${esc(s.place.mismatch)}">${icon('alert')} Jira</span>` : ''}${statePill(s.rowState, s.rowPartial)}${s.tier ? `<span class="tier">${esc(s.tier)}</span>` : ''}</span>
        </div>
        <div class="desc">${esc(s.summary)}</div>
        <div class="item-foot ${tone ? `tone-${tone}` : ''}"><span class="dot" aria-hidden="true"></span><span class="stage-name">${esc(stage)}</span>${detail ? `<span class="next-line">· ${esc(detail)}</span>` : ''}</div>
      </a>
    </div>`;
  };
  const groups = GROUPS.map(g => {
    // Within a step: the most pressing first, then the oldest work.
    const items = list.filter(s => s.place.group === g.id).sort((a, b) => a.place.rank - b.place.rank
      || String(a.testedAt ?? a.collectedAt ?? '').localeCompare(String(b.testedAt ?? b.collectedAt ?? '')) || a.key.localeCompare(b.key, undefined, { numeric: true }));
    if (!items.length) return '';
    const preparable = g.id === 'prepare' ? items.filter(s => !isRunning(s.key) && scopeOf(s) !== 'other') : [];
    const picked = preparable.filter(s => selected.has(s.key)).map(s => s.key);
    const batch = g.id === 'prepare' && preparable.length
      ? `<button class="group-action" data-prepare="${esc((picked.length ? picked : preparable.map(s => s.key)).join(','))}">${picked.length ? `Prepare ${picked.length} selected` : `Prepare all ${preparable.length}`}</button>` : '';
    return `<section class="group group-${g.id}${folded.has(g.id) ? ' folded' : ''}">
      <header class="group-head"><h3><button class="group-toggle" data-fold="${g.id}" aria-expanded="${!folded.has(g.id)}">${icon('chevron')}${esc(g.title)}</button> <span class="count">${items.length}</span></h3>${batch}${g.id === 'jira' ? `<button class="group-action" id="jira-check-all" title="Check every ticket with a result in Jira, without collecting${overview.jira?.checkedAt ? `. Last checked ${esc(fmt(overview.jira.checkedAt))}` : ''}" ${jiraChecking() ? 'disabled' : ''}>${icon('refresh')} ${jiraChecking() ? 'Checking…' : 'Check Jira'}</button>` : ''}</header>
      ${folded.has(g.id) ? '' : items.map(s => item(s, g.id === 'prepare' && scopeOf(s) !== 'other')).join('')}
    </section>`;
  }).join('');
  // Archived stories (test-cases/.archive/) have no story page any more: only a way back.
  const archived = (overview.archived ?? []).filter(a => !q || `${a.key} ${a.summary}`.toLowerCase().includes(q));
  const archivedGroup = archived.length ? `<section class="group group-archived${folded.has('archived') ? ' folded' : ''}">
      <header class="group-head"><h3><button class="group-toggle" data-fold="archived" aria-expanded="${!folded.has('archived')}">${icon('chevron')}Archived</button> <span class="count">${archived.length}</span></h3></header>
      ${folded.has('archived') ? '' : archived.map(a => `
      <div class="item">
        <div class="item-top"><span class="key">${esc(a.key)}</span><button class="group-action" data-restore="${esc(a.key)}" title="Back into the inbox">Restore</button></div>
        <div class="desc">${esc(a.summary)}</div>
        <div class="item-foot"><span class="next-line">Archived ${esc(fmt(a.archivedAt))}</span></div>
      </div>`).join('')}
    </section>` : '';
  const keepFocus = document.activeElement?.id === 'search';
  // The inbox is rebuilt on every change; keep the reader where they were.
  const scrollTop = inboxEl.querySelector('.pane-scroll')?.scrollTop ?? 0;
  const nFilters = filterCount();
  const open = (sc) => all.filter(s => inScope(s, sc) && !['finished'].includes(s.place.group)).length;
  inboxEl.innerHTML = `
    <div class="inbox-top">
      <div class="brand" role="img" aria-label="TestPilot">${logo(18)}<span class="wordmark" aria-hidden="true">Test<span>Pilot</span></span></div>
      <div class="inbox-tools">
        <button id="sync" class="icon-btn sync${collectJob() ? ' spinning' : ''}" title="${collectJob() ? `${esc(collectJob().title)}…` : `Sync with ${jiraAndSheet()}: collect your stories again and check Jira`}" aria-label="Sync with ${jiraAndSheet()}" ${overview.listed.length || overview.sheetImport || collectJob() ? '' : 'disabled'}>${icon('refresh')}</button>
        <button id="inbox-collapse" class="icon-btn" aria-label="Collapse inbox" title="Collapse inbox  [">${icon('panel')}</button>
      </div>
    </div>
    ${lastSyncAt() && !collectJob() ? `<button type="button" class="linkish sync-last" id="sync-last" title="Reopen what the last sync found">${icon('refresh')} Last sync report · ${esc(fmt(lastSyncAt()))}</button>` : ''}
    <label class="search">${icon('search')}<input type="search" id="search" placeholder="Search key or title" aria-label="Search tickets" value="${esc(filter.q)}"><span class="kbd" aria-hidden="true">/</span></label>
    <div class="scope-chips" role="group" aria-label="Whose tickets">
      ${(overview.sheetless ? [] : SCOPES).map(([id, label]) => `<button class="chip${inboxScope === id ? ' on' : ''}" aria-pressed="${inboxScope === id}" data-scope="${id}">${label} <span class="chip-n">${open(id)}</span></button>`).join('')}
      <button id="filters-open" class="icon-btn" aria-label="Filters" title="Filters" aria-expanded="${!filtersPanel.hidden}" aria-controls="filters">${icon('filter')}${nFilters ? `<span class="badge">${nFilters}</span>` : ''}</button>
    </div>
    ${nFilters ? `<div class="filter-note">${nFilters} filter${nFilters > 1 ? 's' : ''} on · ${list.length} shown <button class="linkish" id="clear-filters">Clear</button></div>` : ''}
    <div class="pane-scroll">${groups || `<div class="placeholder">${!overview.stories.length && overview.setupMissing.length ? '<p>TestPilot isn\'t set up yet.</p><a class="button primary" href="#/setup">Set up TestPilot</a>' : overview.stories.length ? (filterCount() || q ? 'No tickets match.' : scope !== 'unclaimed' && (overview.sheetless || scope === 'mine') ? 'Nothing waits on you.' : 'No tickets here.') : 'No stories yet.'}</div>`}
      <div class="inbox-add"><button type="button" id="add-story" ${overview.setupMissing.length ? 'disabled title="Set up TestPilot first"' : ''}>${icon('plus')} Add a story by key or link</button>
        ${overview.sheetImport ? `<span class="small faint">A sync adds the stories on your name in the sheet.</span>` : ''}</div>${archivedGroup}</div>`;
  inboxEl.querySelector('.pane-scroll').scrollTop = scrollTop;
  inboxEl.querySelectorAll('[data-fold]').forEach(b => b.onclick = () => { folded.has(b.dataset.fold) ? folded.delete(b.dataset.fold) : folded.add(b.dataset.fold); renderInbox(); });
  inboxEl.querySelectorAll('[data-scope]').forEach(b => b.onclick = () => { inboxScope = b.dataset.scope; savePref('inbox-scope', inboxScope); renderInbox(); });
  $('sync').onclick = () => collectJob() ? openRunDialog() : startSync();
  $('add-story').onclick = () => openRunDialog('add');
  $('sync-last')?.addEventListener('click', () => openRunDialog('sync'));
  $('inbox-collapse').onclick = () => setCollapsed(true);
  $('filters-open').onclick = () => toggleFilters();
  const checkAll = $('jira-check-all');
  if (checkAll) checkAll.onclick = async () => { try { await api('/api/jira-check', { method: 'POST' }); await refresh(); } catch (e) { alert(e.message); } };
  inboxEl.querySelectorAll('.pick').forEach(c => c.onchange = () => {
    c.checked ? selected.add(c.value) : selected.delete(c.value);
    renderInbox();
    inboxEl.querySelector(`.pick[value="${CSS.escape(c.value)}"]`)?.focus({ preventScroll: true });
  });
  inboxEl.querySelectorAll('[data-prepare]').forEach(b => b.onclick = () => prepareBatch(b.dataset.prepare.split(',')));
  inboxEl.querySelectorAll('[data-restore]').forEach(b => b.onclick = async () => {
    try { await api(`/api/archive/${b.dataset.restore}/restore`, { method: 'POST' }); await refresh(); } catch (e) { alert(e.message); }
  });
  const clear = $('clear-filters');
  if (clear) clear.onclick = () => { for (const k of Object.keys(activeFilters)) delete activeFilters[k]; saveFilters(); renderInbox(); };
  const search = $('search');
  search.oninput = () => { filter.q = search.value; renderInbox(); };
  if (keepFocus) { search.focus(); search.setSelectionRange(search.value.length, search.value.length); }
};

// The collapsed inbox: the tester's own open tickets as a rail of short keys with their stage dot.
const renderRail = () => {
  const order = Object.fromEntries(GROUPS.map((g, i) => [g.id, i]));
  const mine = withJiraOnly(overview.stories).map(s => ({ ...s, place: placeOf(s) }))
    .filter(s => scopeOf(s) === 'mine' && !['finished', 'other'].includes(s.place.group))
    .sort((a, b) => order[a.place.group] - order[b.place.group] || a.place.rank - b.place.rank || a.key.localeCompare(b.key, undefined, { numeric: true }));
  inboxEl.innerHTML = `<div class="rail-col">
    ${logo(21)}
    <button class="icon-btn" id="inbox-expand" aria-label="Expand inbox" title="Expand inbox  ]">${icon('panel')}</button>
    <div class="rail-sep"></div>
    ${mine.map(s => {
      const [stage, tone, detail] = stageOfRow(s, s.place);
      return `<a class="rail-item${story?.key === s.key ? ' on' : ''}" href="#/${esc(s.key)}" aria-label="${esc(`${s.key}: ${stage}${detail ? `, ${detail}` : ''}`)}" title="${esc(`${s.key} · ${stage}${detail ? ` · ${detail}` : ''}`)}">
        <span class="n">${esc(shortKey(s.key))}</span><span class="dot ${tone ? `tone-${tone}` : 'tone-n'}"></span></a>`;
    }).join('')}
  </div>`;
  $('inbox-expand').onclick = () => setCollapsed(false);
};

const collectJob = () => overview.jobs.find(j => j.key === 'COLLECT' && j.state === 'running') ?? null;
// When the last sync ended, from the run (in memory or its log) or else its .sync.json.
const lastSyncAt = () => overview.lastSync?.endedAt ?? overview.lastSync?.startedAt ?? overview.sync?.syncedAt ?? null;
const startSync = async () => {
  try { await api('/api/sync', { method: 'POST' }); await refresh(); openRunDialog(); } catch (e) { alert(e.message); }
};

const prepareBatch = async (keys) => {
  if (!keys.length) return;
  try {
    await api('/api/prepare', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ keys }) });
    keys.forEach(k => selected.delete(k));
    await refresh();
  } catch (e) { alert(e.message); }
};

// Filters panel above the footer.
const filtersPanel = $('filters');
const renderFilters = () => {
  const count = (k, v) => overview.stories.filter(s => FILTERS[k].of(s) === v).length;
  filtersPanel.innerHTML = `
    ${Object.entries(FILTERS).map(([k, f]) => `
      <div class="filter-group" role="group" aria-label="${esc(f.label)}">
        <span class="filter-label">${esc(f.label)}</span>
        <div class="chips">
          ${f.values.map(v => ({ v, n: count(k, v), on: (activeFilters[k] ?? []).includes(v) })).filter(c => c.n || c.on).map(({ v, n, on }) => `
            <button class="chip${on ? ' on' : ''}" aria-pressed="${on}" data-filter="${k}" data-value="${esc(v)}">${on ? icon('check') : ''}${esc(f.name(v))}<span class="chip-n">${n}</span></button>`).join('')}
        </div>
      </div>`).join('')}
    <div class="filters-actions"><button class="linkish" id="filters-clear" ${filterCount() ? '' : 'hidden'}>Clear all</button><button id="filters-done">Done</button></div>`;
  filtersPanel.querySelectorAll('[data-filter]').forEach(c => c.onclick = () => {
    const vals = new Set(activeFilters[c.dataset.filter] ?? []);
    vals.has(c.dataset.value) ? vals.delete(c.dataset.value) : vals.add(c.dataset.value);
    activeFilters[c.dataset.filter] = [...vals];
    saveFilters(); renderFilters(); renderInbox();
    filtersPanel.querySelector(`[data-filter="${c.dataset.filter}"][data-value="${CSS.escape(c.dataset.value)}"]`)?.focus();
  });
  $('filters-clear').onclick = () => { for (const k of Object.keys(activeFilters)) delete activeFilters[k]; saveFilters(); renderFilters(); renderInbox(); };
  $('filters-done').onclick = () => toggleFilters(false);
};
const toggleFilters = (open = filtersPanel.hidden) => {
  filtersPanel.hidden = !open;
  $('filters-open').setAttribute('aria-expanded', String(open));
  if (open) renderFilters();
};

// --- Middle: story context, configuration and test actions -------------------------------

// The top bar of every ticket screen: where you are on the left, receipts from Jira and the sheet on the right.
const topbar = (crumbs, right = '') => `<div class="topbar"><nav class="crumbs" aria-label="Breadcrumb"><a class="back-link icon-btn" href="#/" aria-label="Back to the inbox">${icon('back')}</a>${crumbs}${jiraLink()}</nav><div class="topbar-right">${right}</div></div>`;
// Every story screen's header (topbar) ends with a link to the ticket in Jira, when the config names the Jira site.
const jiraLink = () => story && jiraUrl(story.key) ? `<a class="ext small" href="${esc(jiraUrl(story.key))}" target="_blank" rel="noopener" aria-label="Open ${esc(story.key)} in Jira">Open in Jira ${icon('external')}</a>` : '';
const crumbKey = (here) => `<a class="key" href="#/${esc(story.key)}">${esc(story.key)}</a><span>/</span><span class="here">${esc(here)}</span>`;
// The ticket's Jira status; a click checks this ticket alone (also for tickets not collected here).
const jiraChip = () => {
  const lane = jiraStatus(story.key), moved = movedBy(story.key), at = checkedAt(story.key), busy = jiraChecking(story.key);
  const when = moved ? `moved by you ${fmtShort(moved.at)}` : at ? `checked ${fmtShort(at)}` : 'not checked yet';
  return `<button class="receipt" data-jira-check title="${esc(busy ? 'Checking Jira…' : `Check ${story.key} in Jira (about half a minute)${at ? `. Last checked ${fmt(at)}` : ''}`)}" ${busy || isRunning(story.key) ? 'disabled' : ''}>
    <b>Jira</b>${busy ? '<span>Checking…</span>' : `<span>${esc(lane ?? 'status unknown')}</span><span class="faint">· ${esc(when)}</span>`}</button>`;
};
// The sheet row and the result it holds from this pipeline: written only on post, shown as a receipt.
const sheetChip = () => {
  const rows = story.source?.sheetRows ?? [], state = story.results?.row?.sheetState;
  const tone = { ok: 'tone-ok', bad: 'tone-bad', warn: 'tone-warn' }[STATE_CLS[state]] ?? '';
  if (overview.sheetless) return state ? `<span class="button receipt"><b>Result</b><span class="${tone}">${esc(state)}${story.rowPartial ? ' so far' : ''}</span></span>` : '';
  const inner = `<b>Sheet</b><span>${rows.length ? `Row ${esc(rows.join(', '))}` : 'No row'}</span>${state ? `<span class="${tone}">${esc(state)}${story.rowPartial ? ' so far' : ''}</span>` : ''}`;
  return overview.sheet ? `<a class="button receipt" href="${esc(overview.sheet)}" target="_blank" rel="noopener" title="Open the sheet">${inner}</a>` : `<span class="button receipt">${inner}</span>`;
};
const whoChip = () => `<span class="who"><span class="avatar" aria-hidden="true">${esc(initial(overview.tester))}</span>${esc(overview.tester ?? 'No tester')}</span>`;

// Collect lists a story's attachments; the tester fetches them (download and read) when they matter.
const RELEVANCE = { essential: ['Essential', 'bad'], context: ['Context', 'info'], none: ['Not relevant', ''] };
const attachmentsSection = () => {
  const fetched = story.attachments, listed = story.source?.attachments;
  const running = isRunning(story.key);
  if (!fetched && listed && !listed.length) return '<p class="small muted">None in Jira at collect.</p>';
  const button = `<button data-action="attachments" ${running ? 'disabled' : ''}>${fetched ? `${icon('refresh')} Fetch again` : 'Fetch'}</button>`;
  if (!fetched) return `
    ${listed ? `<ul class="att-listed">${listed.map(a => `<li>${esc(a.filename)} <span class="faint">· ${esc(a.mimeType)} · ${esc(a.size)} · ${esc(a.added)}</span></li>`).join('')}</ul>` : ''}
    <div class="att-empty"><span>${listed ? 'Not read yet.' : 'Not listed at collect: fetching checks Jira for them.'} Fetching summarises images, PDFs and videos for testing.</span>${button}</div>`;
  // A plan made before the fetch didn't see the summaries.
  const stale = story.cases?.preparedAt && fetched.fetchedAt > story.cases.preparedAt && fetched.files?.some(f => f.relevance === 'essential');
  // A test run checks Jira for files added since this fetch.
  const added = story.attachmentsCheck?.checkedAt > fetched.fetchedAt ? story.attachmentsCheck.newFiles ?? [] : [];
  const files = fetched.files ?? [];
  const essential = files.filter(f => f.relevance === 'essential'), rest = files.filter(f => f.relevance !== 'essential');
  const restCounts = ['context', 'none'].map(r => [rest.filter(f => f.relevance === r).length, RELEVANCE[r][0].toLowerCase()]).filter(([n]) => n).map(([n, l]) => `${n} ${l}`);
  return `
    ${added.length ? `<div class="alert alert-info">${icon('alert')}<div><b>${plural(added.length, 'new file')} in Jira since this fetch:</b> ${added.map(f => esc(f.filename)).join(', ')}. Fetch again to read ${added.length > 1 ? 'them' : 'it'}.</div></div>` : ''}
    <div class="att-list">${essential.map(attachmentCard).join('') || '<p class="small muted">No attachment is essential to this story.</p>'}</div>
    ${rest.length ? `<details class="att-more" data-fold-id="att-more"${openFolds.has('att-more') ? ' open' : ''}>
      <summary>${icon('chevron')} ${plural(rest.length, 'more file')}: ${esc(restCounts.join(', '))}</summary>
      <div class="att-list">${rest.map(attachmentCard).join('')}</div>
    </details>` : ''}
    ${(fetched.notFetched ?? []).map(f => `<p class="small">${esc(f.filename)} <span class="pill">Not fetched</span> <span class="muted">${esc(f.reason)}</span></p>`).join('')}
    ${stale ? `<div class="alert alert-warn">${icon('alert')}<div>Fetched after the test plan was made, and an attachment is essential: prepare again to use it.</div></div>` : ''}
    <div class="att-foot"><span class="small faint">${plural(files.length, 'file')} · fetched ${esc(fmt(fetched.fetchedAt))}</span>${button}</div>`;
};
const ATT_KIND = { image: 'Image', pdf: 'PDF', video: 'Video', text: 'Text', 'not read': 'File' };
// One line per file (kind, name, relevance, why); the summary and the file open on click.
const attachmentCard = (f) => {
  const [label, tone] = RELEVANCE[f.relevance] ?? [f.relevance, ''];
  const name = String(f.filename).replace(new RegExp(`^${story.key}[-_ ]`, 'i'), '');
  const id = `att-${f.id}`;
  return `<details class="att" data-fold-id="${esc(id)}"${openFolds.has(id) ? ' open' : ''}>
    <summary>
      <span class="att-kind">${esc(ATT_KIND[f.readAs] ?? 'File')}</span>
      <span class="att-main"><span class="att-head"><span class="att-name" title="${esc(f.filename)}">${esc(name)}</span>${f.acRefs?.length ? `<span class="att-acs">${esc(f.acRefs.join(', '))}</span>` : ''}</span><span class="att-why">${esc(f.why ?? '')}</span></span>
      <span class="pill ${tone}">${esc(label)}</span>
    </summary>
    <div class="att-body">
      ${f.summary ? `<p>${esc(f.summary)}</p>` : ''}
      <p class="small muted">${[f.author, f.created].filter(Boolean).map(esc).join(' · ')} · <a href="/api/stories/${esc(story.key)}/attachments/${esc(f.id)}" target="_blank" rel="noopener">Open file</a></p>
    </div>
  </details>`;
};
const checkOne = async () => {
  try { await api(`/api/stories/${story.key}/jira-check`, { method: 'POST' }); await refresh(); } catch (e) { alert(e.message); }
};

// --- Stages and results of one ticket -------------------------------------------------------

// The stages of a test round, read from the files in test-cases/<KEY>/. Each is done, the current one,
// blocked (something outside the tester's hands stops it), still to come, or not needed for this ticket.
const stagesOf = () => {
  const c = story.cases, a = story.next.action, rep = story.report;
  const e2e = c?.cases?.filter(k => k.automation === 'e2e').length ?? 0, manual = (c?.cases?.length ?? 0) - e2e;
  const retest = Boolean(story.retest && !story.noRetest && ['reported', 'skipped'].includes(story.stage));
  const job = story.jobs.find(j => j.state === 'running');
  const skipped = story.stage === 'skipped' && !retest;
  const reported = story.stage === 'reported' && !retest;
  const run = !e2e ? 'none' : !c ? 'todo' : ['test', 'rerun'].includes(job?.action) ? 'now'
    : a === 'test' || retest ? (overview.qaAccess.valid ? 'now' : 'blocked') : story.results ? 'done' : 'todo';
  const stopped = story.early && manualCases().some(k => story.untested.includes(k.id));
  const hand = !manual || stopped ? 'none' : !c || run === 'now' || run === 'blocked' ? (story.manualOpen ? 'todo' : 'done') : story.manualOpen ? 'now' : 'done';
  const draft = a === 'report-draft' ? 'now' : !retest && (['drafted', 'reported', 'skipped'].includes(story.stage) || rep?.posted) ? 'done' : 'todo';
  const review = a === 'report-post' ? 'now' : reported ? 'done' : skipped ? 'none' : 'todo';
  return [
    ['Prepare', c ? 'done' : 'now'],
    [run === 'blocked' ? 'Run · blocked' : run === 'none' ? 'Run · none' : 'Run', run],
    [stopped ? 'Manual · stopped' : hand === 'none' ? 'Manual · none' : 'Manual', hand],
    [skipped ? 'Report skipped' : 'Draft report', skipped ? 'none' : draft],
    ['Review report', review],
    [skipped ? 'Post · skipped' : 'Post', reported ? 'done' : skipped ? 'none' : 'todo'],
  ];
};
const stageRail = () => {
  const stages = stagesOf();
  const now = stages.find(([, s]) => s === 'now' || s === 'blocked');
  const retest = story.retest && !story.noRetest && ['reported', 'skipped', 'tested'].includes(story.stage) && story.report?.posted;
  const r = story.results;
  return `<div>
    <div class="round"><span><strong>${retest ? 'Retest' : 'Test'}</strong>${now ? ` · ${esc(now[0].replace(' · blocked', ''))}${now[1] === 'blocked' ? ' is blocked' : ''}` : ''}</span>
      ${retest ? `<span>Back in QA Testing since your test on ${esc(story.retest.testDate || 'an unknown date')}</span>` : r ? `<span>Last run ${esc(fmt(r.runAt))}</span>` : ''}</div>
    <div class="stage-rail" style="--n:${stages.length}" role="list" aria-label="Stages">${stages.map(([name, s]) => `<div class="stage-cell ${s}" role="listitem" aria-label="${esc(name)}: ${{ done: 'done', now: 'current', blocked: 'blocked', todo: 'to do', none: 'not needed' }[s]}"><span class="bar"></span><span class="name">${esc(name)}</span></div>`).join('')}</div>
  </div>`;
};

// A case's result as the tester or the run gave it: pass, fail, blocked, or open (none yet).
const caseState = (k) => {
  const r = resultOf(k);
  if (!r) return 'open';
  const own = r.manual ?? r.verdict;
  if (own) return { 'Passed': 'pass', 'Passed with remarks': 'pass', 'Failed': 'fail', 'Blocked': 'blocked', 'Not testable': 'blocked' }[own.result] ?? 'open';
  return { passed: 'pass', failed: 'fail', blocked: 'blocked', flaky: 'blocked' }[r.status] ?? 'open';
};
const STATE_ICON = { pass: ['check', 'ok', 'passed'], fail: ['cross', 'bad', 'failed'], blocked: ['wait', 'warn', 'blocked'] };
const caseHref = (k) => k.automation === 'e2e' ? `#/${story.key}/run` : `#/${story.key}/manual/${short(k.id)}`;
const caseTag = (k) => {
  const ic = STATE_ICON[caseState(k)];
  return `<a class="case-tag" href="${caseHref(k)}" title="${esc(k.title)}">${esc(short(k.id))}${ic ? `<svg class="icon ${ic[1]}" viewBox="0 0 24 24" role="img" aria-label="${ic[2]}">${ICONS[ic[0]]}</svg>` : ''}</a>`;
};
const VERDICT = {
  met: ['Met', 'Every case for this criterion passed.'],
  notmet: ['Not met', 'At least one case for this criterion failed.'],
  blocked: ['Blocked', 'A case for this criterion couldn\'t run or couldn\'t be tested, so nothing says it works yet.'],
  open: ['Not tested yet', 'A case for this criterion has no result yet.'],
  none: ['Not covered', 'No case tests this criterion. Prepare again to add one, or say why in the report.'],
};
// Each acceptance criterion, as written, with the cases that test it and what their results add up to.
const acTable = () => {
  const c = story.cases, acs = c?.story?.acceptanceCriteria ?? story.source?.acceptanceCriteria ?? [];
  if (!c || !acs.length) return '';
  const rows = acs.map(a => {
    const cases = c.cases.filter(k => k.acRefs?.includes(a.id));
    const st = cases.map(caseState);
    const v = !cases.length ? 'none' : st.includes('fail') ? 'notmet' : st.includes('blocked') ? 'blocked' : st.includes('open') ? 'open' : 'met';
    const bugs = [...new Set(cases.map(k => resultOf(k)?.reportedAs?.issue).filter(Boolean))];
    const remarks = cases.some(k => (resultOf(k)?.manual ?? resultOf(k)?.verdict)?.result === 'Passed with remarks');
    return { a, cases, v, sub: [bugs.length && `bug ${bugs.join(', ')}`, remarks && 'with remarks'].filter(Boolean).join(' · ') };
  });
  const legend = Object.keys(VERDICT).map(v => [v, rows.filter(x => x.v === v).length]).filter(([, n]) => n)
    .map(([v, n]) => `<span><i class="lg-${v}" aria-hidden="true"></i>${n} ${VERDICT[v][0].toLowerCase()}</span>`).join('');
  return `<section>
    <div class="sec-head"><h2>Result by acceptance criterion</h2><div class="legend">${legend}</div></div>
    <div role="table" class="grid-table" aria-label="Result by acceptance criterion">
      <div role="row" class="grid-row head"><span role="columnheader">AC</span><span role="columnheader">Criterion, as written</span><span role="columnheader">Cases</span><span role="columnheader">Verdict</span></div>
      ${rows.map(x => `<div role="row" class="grid-row">
        <span role="cell" class="ac">${esc(x.a.id)}</span>
        <span role="cell" class="crit" title="${esc(x.a.text)}">${esc(x.a.text)}</span>
        <span role="cell" class="cases">${x.cases.map(caseTag).join('') || '<span class="small faint">No case</span>'}</span>
        <span role="cell" class="verdict"><span class="v-${x.v}" title="${esc(VERDICT[x.v][1])}">${VERDICT[x.v][0]}</span>${x.sub ? `<span class="sub">${esc(x.sub)}</span>` : ''}</span>
      </div>`).join('')}
    </div>
  </section>`;
};

// --- Middle: the screens of one ticket ------------------------------------------------------

const renderDetail = () => {
  // Rebuilt on every change: keep the scroll position and anything typed while the screen stays the same.
  const screen = `${story?.key}/${view}/${viewCase ?? ''}`;
  const scrollTop = detailEl.dataset.screen === screen ? detailEl.scrollTop : 0;
  // The manual runner keeps its own notes as they're typed, so only the reason fields come back here.
  const typed = ['skip-reason', 'noretest-reason'].map(id => [id, $(id)?.value]).filter(([, v]) => v !== undefined);
  detailEl.dataset.screen = screen;
  if (view === 'setup') renderSetup();
  else if (!story) renderEmpty();
  else if (story.notCollected) renderNotCollected();
  else if (view === 'run') renderRun();
  else if (view === 'manual') renderManual();
  else if (view === 'report') renderReportMain();
  else renderOverview();
  for (const [id, v] of typed) if ($(id) && v) $(id).value = v;
  detailEl.scrollTop = scrollTop;
  detailEl.querySelectorAll('[data-jira-check]').forEach(b => b.onclick = () => { sideTab = 'activity'; checkOne(); });
  detailEl.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => openTab(b.dataset.tab));
  detailEl.querySelectorAll('[data-fold-id]').forEach(d => d.ontoggle = () => { d.open ? openFolds.add(d.dataset.foldId) : openFolds.delete(d.dataset.foldId); });
};
// A context tab, from any screen: the tabs live on the ticket's overview.
const openTab = (tab) => {
  sideTab = tab;
  if (view !== 'overview') location.hash = `#/${story.key}`;
  else renderSide();
};

// Empty state: what waits, and a way straight into the most urgent story.
const renderEmpty = () => {
  if (!overview.stories.length && overview.setupMissing.length) {
    detailEl.innerHTML = `<div class="empty"><div class="empty-inner"><h1>Set up TestPilot</h1>
      <p>Connect your company's Jira and add the stories to test.</p>
      <div class="buttons setup-start"><a class="button primary big" href="#/setup">Start the setup</a></div></div></div>`;
    return;
  }
  const placed = withJiraOnly(overview.stories).map(s => ({ ...s, place: placeOf(s) })).filter(s => scopeOf(s) === 'mine');
  const by = (g) => placed.filter(s => s.place.group === g).sort((a, b) => a.place.rank - b.place.rank);
  // What waits on the tester: stories to test, report or prepare. Waiting on Jira is theirs too, but outside this UI.
  const act = [...by('test'), ...by('report')], prep = by('prepare'), done = by('finished');
  const first = act[0] ?? prep[0];
  detailEl.innerHTML = `
    <div class="empty"><div class="empty-inner">
      <h1>${act.length ? `${act.length === 1 ? 'One ticket needs' : `${act.length} tickets need`} you` : 'Nothing waiting on you'}</h1>
      <p>Pick a ticket in the inbox to see its next step, run its cases and review its report.</p>
      <div class="empty-stats">
        <div class="empty-stat ${act.length ? 'hot' : ''}"><b>${act.length}</b><span>To test or report</span></div>
        <div class="empty-stat"><b>${prep.length}</b><span>To prepare</span></div>
        <div class="empty-stat"><b>${done.length}</b><span>Finished</span></div>
      </div>
      ${first ? `<a class="button primary big" href="#/${esc(first.key)}">Open ${esc(first.key)}</a>` : ''}
    </div></div>`;
};

// On the move list but never collected here: a details page from the Jira check alone.
const renderNotCollected = () => {
  const m = story.move, moved = movedBy(story.key);
  detailEl.innerHTML = `
    ${topbar(`<span class="key">${esc(story.key)}</span><span class="pill">Not collected here</span>`, `${jiraChip()}${whoChip()}`)}
    <div class="main-body narrow">
      <h1>${esc(m.summary ?? story.key)}</h1>
      <div class="alert alert-info">${icon('info')}<div><b>Not collected in this checkout.</b> The sheet has a result for it, but there's no test plan, test run or report here yet. To test it from the UI, <b>import it</b>: the ticket is collected into your domain and gets its own screens.</div></div>
      <section class="next">
        <h2>${moved ? `${icon('check')} Moved to ${esc(moved.lane)}` : `Move the ticket to ${esc(m.moveTo)} in Jira`}</h2>
        <dl class="kv">
          <dt>Sheet</dt><dd>${m.tab ? `${esc(m.tab)} row ${esc(m.row)}` : 'No row'}</dd>
          <dt>Result</dt><dd>${statePill(m.result)}</dd>
          <dt>Test date</dt><dd>${esc(m.testDate || 'missing')}</dd>
          ${moved ? `<dt>Moved</dt><dd>By you, ${esc(fmt(moved.at))}</dd>` : ''}
        </dl>
        <div class="buttons">
          ${jiraUrl(story.key) ? `<a class="button big" href="${esc(jiraUrl(story.key))}" target="_blank" rel="noopener">${icon('external')} Open in Jira</a>` : ''}
          ${moved ? `<button class="big" data-moved="undo">${icon('back')} Undo</button>` : `<button class="primary big" data-moved="${esc(m.moveTo)}">${icon('check')} I moved it</button>`}
          <button class="big" data-import ${overview.setupMissing.length ? 'disabled title="Set up TestPilot first"' : ''}>${icon('import')} Import it</button>
        </div>
      </section>
    </div>`;
  detailEl.querySelectorAll('[data-moved]').forEach(b => b.onclick = () => markMoved(b.dataset.moved));
  detailEl.querySelector('[data-import]').onclick = async () => { await addStories(story.key); openRunDialog('add'); };
};

// #/KEY: the ticket, where its round stands, the one next step, and the result per criterion.
const renderOverview = () => {
  const src = story.source ?? {};
  const c = story.cases;
  const running = isRunning(story.key);
  // Another tester claimed the row since collect: read-only, with Archive as the way out.
  const o = story.owner, locked = o?.state === 'other';
  const ownerAlert = locked
    ? `<div class="alert alert-warn">${icon('alert')}<div><b>This is ${esc(o.tester)}'s story now.</b> Sheet row ${esc(o.row)} is on ${esc(o.tester)}'s name (checked ${esc(fmt(o.checkedAt))}), so testing and reporting it is theirs: the pipeline won't run, post or write anything for it. If you found something worth knowing, tell ${esc(o.tester)} yourself.
        <div class="buttons"><button class="primary" data-archive>${icon('inbox')} Archive</button><button data-claim ${running ? 'disabled' : ''} title="Puts your name in the Tester cell instead of ${esc(o.tester)}'s">${icon('user')} Collect</button></div></div></div>`
    : o?.state === 'unclaimed' ? `<div class="alert alert-info">${icon('info')}<div><b>Nobody's name is on sheet row ${esc(o.row)} yet.</b> Put yours in the Tester column before you test it, so no one else picks it up.
        <div class="buttons"><button class="primary" data-claim ${running ? 'disabled' : ''} title="Puts your name in the Tester cell">${icon('user')} Collect</button></div></div></div>` : '';
  detailEl.innerHTML = `
    ${topbar(`<span>${esc(story.key.split('-')[0])}</span><span>/</span><span class="key">${esc(story.key)}</span>${src.type ? `<span class="pill">${esc(src.type)}</span>` : ''}${src.tier ? `<span class="pill">${esc(src.tier)}</span>` : ''}`,
      `${jiraChip()}${sheetChip()}${whoChip()}`)}
    <div class="main-body">
      <h1>${esc(src.summary ?? c?.story?.summary ?? story.key)}</h1>
      ${ownerAlert}
      ${stageRail()}
      ${nextSection()}
      ${story.rerunPending ? `<div class="alert alert-warn">${icon('alert')}<div><b>${plural(story.rerunPending.newFailures.length, 'new failure')} to judge.</b> The rerun of ${esc(fmt(story.rerunPending.runAt))} found ${story.rerunPending.newFailures.length > 1 ? 'failures' : 'a failure'} it can't judge on its own, so nothing was recorded yet:
        <ul>${story.rerunPending.newFailures.map(f => `<li><b>${esc(f.title)}</b>: ${esc(f.before === 'passed' ? 'passed before, fails now' : f.before ? 'fails differently than before' : 'not run before')} (${esc(f.errorCode ?? 'error')}${f.page ? ` on ${esc(f.page)}` : ''})</li>`).join('')}</ul>
        Claude decides whether the app or the test is wrong.
        <div class="buttons"><button class="primary" data-action="test-judge" ${running ? 'disabled' : ''}>${icon('play')} Run with Claude</button></div></div></div>` : ''}
      ${story.reportedEarly ? `<div class="alert alert-warn">${icon('alert')}<div><b>Reported before every case had a result.</b> ${plural(story.manualOpen, 'manual case')} still ${story.manualOpen > 1 ? 'need' : 'needs'} a result. Test ${story.manualOpen > 1 ? 'them' : 'it'} by hand; the story then asks for a new report, which updates ${jiraAndSheet()}. Don't move the ticket until then.</div></div>` : ''}
      ${c?.openQuestions?.length ? `<section><div class="sec-head"><h2>Open questions</h2><span class="small faint">${plural(c.openQuestions.length, 'question')}</span></div>${planQuestions(c.openQuestions, running)}</section>` : ''}
      ${acTable()}
    </div>`;
  bindNext(detailEl);
  const claim = detailEl.querySelector('[data-claim]');
  if (claim) claim.onclick = () => claimStory(story);
  const archive = detailEl.querySelector('[data-archive]');
  if (archive) archive.onclick = () => archiveStory(story.key);
  bindPlanQuestions();
};

// --- #/KEY/run: the automated cases of the last (or current) run, with its log alongside ----------

const RUN_STATE = {
  passed: ['Passed', 'tone-ok', 'ok', 'check'], failed: ['Failed', 'tone-bad', 'bad', 'cross'],
  blocked: ['No result', 'tone-warn', 'warn', 'wait'], flaky: ['Flaky', 'tone-warn', 'warn', 'wait'],
  running: ['Running', 'tone-link', 'now', null], none: ['Not run', 'faint', 'todo', null],
};
const runJob = () => story.jobs.filter(j => ['test', 'rerun'].includes(j.action)).at(-1) ?? null;
const duration = (from, to) => {
  const s = Math.max(0, Math.round((new Date(to) - new Date(from)) / 1000));
  return s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`;
};
const runButton = (label, cls = 'primary big') => {
  const qaOk = overview.qaAccess.valid, busy = isRunning(story.key);
  return story.rerun?.ok
    ? `<button class="${cls}" data-action="rerun" ${busy || !qaOk ? 'disabled' : ''} title="Runs the existing tests without Claude">${icon('play')} ${label}</button>`
    : `<button class="${cls}" data-action="test" ${busy || !qaOk ? 'disabled' : ''} title="Runs /test ${esc(story.key)} through Claude Code">${icon('play')} ${label}</button>`;
};
const renderRun = () => {
  const e2e = (story.cases?.cases ?? []).filter(k => k.automation === 'e2e');
  const job = runJob(), live = job?.state === 'running', r = story.results;
  const stateOf = (k) => live ? 'running' : runOf(k)?.status ?? 'none';
  const n = (st) => e2e.filter(k => stateOf(k) === st).length;
  const parts = [[n('passed'), 'passed'], [n('failed'), 'failed'], [n('blocked') + n('flaky'), 'couldn\'t run'], [n('none'), 'without a result']].filter(([x]) => x).map(([x, l]) => `${x} ${l}`);
  const title = !e2e.length ? 'No automated cases' : live ? `Running ${plural(e2e.length, 'automated case')}` : r ? `${plural(e2e.length, 'automated case')}: ${parts.join(', ')}` : `${plural(e2e.length, 'automated case')}, not run yet`;
  const qaOk = overview.qaAccess.valid;
  detailEl.innerHTML = `
    ${topbar(crumbKey('Run'), live
      ? `<span>Running · started ${esc(fmtShort(job.startedAt))}</span><button id="stop-run">${icon('stop')} Stop run</button>`
      : job?.endedAt ? `<span>Last run ${esc(fmtShort(job.endedAt))} · ${esc(job.state === 'done' ? 'finished' : 'stopped or failed')}</span>` : '')}
    <div class="main-body narrow">
      <div>
        <h1 class="case-h1">${esc(title)}</h1>
        <p class="note" style="margin-top:8px"><code>${esc(story.testFile ?? `tests/${story.key.toLowerCase()}.e2e.ts`)}</code>${story.testFile ? '' : ' (written on the first run)'} on the QA environment${job?.endedAt && !live ? ` · ${duration(job.startedAt, job.endedAt)}` : ''}${r && !live ? ` · results of ${esc(fmt(r.runAt))}` : ''}</p>
      </div>
      ${e2e.length ? `<div class="progress" role="progressbar" aria-label="Run progress" aria-valuemin="0" aria-valuemax="${e2e.length}" aria-valuenow="${e2e.length - n('none') - n('running')}" style="--n:${e2e.length}">${e2e.map(k => `<span class="p-${stateOf(k)}"></span>`).join('')}</div>` : ''}
      ${!qaOk && !live ? `<div class="alert alert-warn inline" role="alert">${icon('lock')}<span style="flex:1">Automated runs need QA access, and yours ${overview.qaAccess.saved ? 'expired' : 'isn\'t saved'}.</span><button class="primary" data-renew>Renew access</button></div>` : ''}
      ${story.rerunPending ? `<div class="alert alert-warn">${icon('alert')}<div><b>${plural(story.rerunPending.newFailures.length, 'new failure')} to judge.</b> The rerun found ${story.rerunPending.newFailures.length > 1 ? 'failures' : 'a failure'} it can't judge on its own, so nothing was recorded yet. Claude decides whether the app or the test is wrong.
        <div class="buttons"><button class="primary" data-action="test-judge" ${live ? 'disabled' : ''}>${icon('play')} Run with Claude</button></div></div></div>` : ''}
      <ol class="run-list">${e2e.map(k => {
        const st = stateOf(k), run = runOf(k), res = resultOf(k);
        const [label, tone, badge, ic] = RUN_STATE[st] ?? RUN_STATE.none;
        const own = res?.verdict;
        const problem = ['failed', 'blocked', 'flaky'].includes(st);
        return `<li class="run-case is-${st}">
          <div class="run-row">
            <span class="st ${badge}">${ic ? icon(ic) : ''}</span>
            <div style="display:flex;flex-direction:column;gap:4px;min-width:0">
              <span class="run-title"><span class="case-id">${esc(short(k.id))}</span><span>${esc(k.title)}</span></span>
              <span class="run-meta">${esc((k.acRefs ?? []).join(' · '))}${run?.uncertain ? ' · uncertain' : ''}</span>
            </div>
            <span class="run-state ${tone}">${own ? `Your verdict: ${esc(own.result)}` : label}</span>
          </div>
          ${problem || run?.notes || res?.reportedAs || run ? `<div class="run-detail">
            ${problem && run?.expected ? `<p><b>Expected</b> ${esc(run.expected)}</p>` : ''}
            ${problem && run?.actual ? `<p><b>Actual</b> ${esc(run.actual)}</p>` : ''}
            ${run?.notes && !own ? `<p>${esc(run.notes)}</p>` : ''}
            ${res?.reportedAs ? `<p><b>Reported</b> ${esc(res.reportedAs.type)} on ${esc(res.reportedAs.issue)}</p>` : ''}
            ${!live ? manualBlock(k) : ''}
            ${proofLine(k)}
          </div>` : ''}
        </li>`;
      }).join('')}</ol>
      ${e2e.length && !live ? `<div class="buttons">${runButton(r ? 'Run again' : 'Run tests')}${story.manualOpen ? `<a class="button big" href="#/${esc(story.key)}/manual">Go to the manual cases</a>` : ''}</div>` : ''}
      <p class="note">You can leave this screen while cases run. The inbox shows the progress, and the results land on the ticket.</p>
    </div>`;
  bindNext(detailEl);
  const stop = $('stop-run');
  if (stop) stop.onclick = () => api(`/api/jobs/${job.id}/stop`, { method: 'POST' });
  detailEl.querySelectorAll('.manual[data-case]').forEach(bindManual);
};

// --- #/KEY/manual/CASE: a manual case, step by step --------------------------------------------

// A step's verdict and what happened stay in this browser until the case's result is saved; that
// result goes into results.json like a run's (POST /manual). The steps themselves aren't stored.
const stepsKey = (id) => `manual-steps:${story.key}:${id}`;
const getRunner = (k) => { try { return JSON.parse(localStorage.getItem(stepsKey(k.id))) ?? { steps: [] }; } catch { return { steps: [] }; } };
const setRunner = (k, st) => { try { localStorage.setItem(stepsKey(k.id), JSON.stringify(st)); } catch { /* storage unavailable */ } };
const clearRunner = (k) => { try { localStorage.removeItem(stepsKey(k.id)); } catch { /* storage unavailable */ } };
const manualCases = () => (story.cases?.cases ?? []).filter(k => k.automation !== 'e2e');
const stepsOf = (k) => k.steps?.length ? k.steps : [k.title];
// What a step should show: its own expectation when the plan has one per step, else all of them on the last.
const stepExpect = (k, i) => {
  const exp = k.expected ?? [], n = stepsOf(k).length;
  return exp.length === n ? (exp[i] ? [exp[i]] : []) : i === n - 1 ? exp : [];
};
const STEP = { pass: ['Passed', 'ok', 'check', 'tone-ok'], fail: ['Failed', 'bad', 'cross', 'tone-bad'], blocked: ['Blocked', 'warn', 'wait', 'tone-warn'] };
// The step being worked on: the one the tester opened, else the first without a verdict; null once all have one.
const activeStep = (k, st) => {
  const n = stepsOf(k).length;
  if (st.at !== undefined && st.at !== null && st.at < n) return st.at;
  const open = [...Array(n).keys()].find(i => !st.steps[i]?.v);
  return open ?? null;
};
const derivedResult = (st) => st.steps.some(s => s?.v === 'fail') ? 'Failed' : st.steps.some(s => s?.v === 'blocked') ? 'Blocked' : 'Passed';
const derivedNote = (k, st) => stepsOf(k).map((s, i) => st.steps[i]?.note?.trim() ? `Step ${i + 1} (${s}): ${st.steps[i].note.trim()}` : null).filter(Boolean).join('\n');
const currentCase = () => {
  const list = manualCases();
  return list.find(k => viewCase && (short(k.id) === viewCase || k.id === viewCase))
    ?? list.find(k => !resultOf(k)?.manual) ?? list[0] ?? null;
};
const renderManual = () => {
  const list = manualCases(), k = currentCase();
  if (!k) {
    detailEl.innerHTML = `${topbar(crumbKey('Manual cases'))}<div class="main-body narrow"><h1 class="case-h1">No manual cases</h1><p class="note">Every case of this plan is automated. <a href="#/${esc(story.key)}/run">See the run</a>.</p></div>`;
    return;
  }
  const idx = list.indexOf(k), steps = stepsOf(k), st = getRunner(k), at = activeStep(k, st);
  const done = resultOf(k)?.manual, locked = story.owner?.state === 'other';
  const judged = steps.every((_, i) => st.steps[i]?.v);
  const result = st.result ?? derivedResult(st), note = st.note ?? derivedNote(k, st);
  const nextOpen = list.slice(idx + 1).find(x => !resultOf(x)?.manual) ?? list.find(x => x !== k && !resultOf(x)?.manual);
  const exp = (i) => stepExpect(k, i);
  const acs = (i) => exp(i).length && k.acRefs?.length ? ` <span class="acs">${esc(k.acRefs.join(' · '))}</span>` : '';
  const given = [...(k.preconditions ?? []).map(p => [p, null]), ...Object.entries(k.testData ?? {}).map(([n, v]) => [n, typeof v === 'string' ? v : JSON.stringify(v)])];
  const step = (s, i) => {
    const v = st.steps[i]?.v;
    if (i === at && !locked) return `<li class="step now" aria-current="step">
      <div class="step-main">
        <span class="st now">${i + 1}</span>
        <div>
          <span class="what">${esc(s)}</span>
          ${exp(i).length ? `<div class="expect"><span>Expect</span><span>${esc(exp(i).join('; '))}${acs(i)}</span></div>` : ''}
          <label class="field-label">What happened<textarea id="step-note" rows="2" placeholder="${esc(v === 'pass' ? 'Optional' : 'What you saw, so the report and a bug can say it')}">${esc(st.steps[i]?.note ?? '')}</textarea></label>
        </div>
      </div>
      <div class="verdicts" role="group" aria-label="Verdict for step ${i + 1}">
        <button class="v-pass" data-step-v="pass" aria-pressed="${v === 'pass'}">${v === 'pass' ? icon('check') : ''}Pass <span class="kbd">P</span></button>
        <button class="v-fail" data-step-v="fail" aria-pressed="${v === 'fail'}">${v === 'fail' ? icon('check') : ''}Fail <span class="kbd">F</span></button>
        <button class="v-block" data-step-v="blocked" aria-pressed="${v === 'blocked'}">${v === 'blocked' ? icon('check') : ''}Blocked <span class="kbd">B</span></button>
      </div>
    </li>`;
    if (v) return `<li class="step done">
      <span class="st ${STEP[v][1]}">${icon(STEP[v][2])}</span>
      <div><button class="step-open" data-step-open="${i}" ${locked ? 'disabled' : ''}><span class="what">${esc(s)}</span></button>${st.steps[i]?.note ? `<span class="exp">${esc(st.steps[i].note)}</span>` : exp(i).length ? `<span class="exp">${esc(exp(i).join('; '))}</span>` : ''}</div>
      <span class="said ${STEP[v][3]}">${STEP[v][0]}</span>
    </li>`;
    return `<li class="step">
      <span class="st todo">${i + 1}</span>
      <div><span class="what">${esc(s)}</span>${exp(i).length ? `<span class="exp">Expect: ${esc(exp(i).join('; '))}${k.acRefs?.length ? ` · ${esc(k.acRefs.join(' · '))}` : ''}</span>` : ''}</div>
    </li>`;
  };
  const needsNote = result !== 'Passed';
  const v = at !== null ? st.steps[at]?.v : null;
  detailEl.innerHTML = `
    ${topbar(crumbKey('Manual cases'), `<span>Case <strong>${idx + 1}</strong> of ${list.length}</span><span class="sep"></span><span>${done ? `Saved ${esc(fmtShort(done.at))}` : 'Not saved yet'}</span><a class="button" href="#/${esc(story.key)}" style="height:30px;font-size:12px">Pause</a>`)}
    <div class="main-body narrow">
      <div style="display:flex;flex-direction:column;gap:10px">
        <div class="case-meta"><span class="case-id">${esc(short(k.id))}</span><span class="pill hand">By hand</span>${k.acRefs?.length ? `<span>covers</span><span class="acs">${esc(k.acRefs.join(' · '))}</span>` : ''}${done ? `<span>· saved: <span class="${{ ok: 'tone-ok', bad: 'tone-bad', warn: 'tone-warn' }[STATE_CLS[done.result]] ?? ''}">${esc(done.result.toLowerCase())}</span></span>` : ''}</div>
        <h1 class="case-h1">${esc(k.title)}</h1>
        ${k.manualReason ? `<p class="note">${esc(k.manualReason)}</p>` : ''}
      </div>
      ${locked ? `<div class="alert alert-warn">${icon('alert')}<div><b>This is ${esc(story.owner.tester)}'s story now.</b> Results can't be recorded for it here.</div></div>` : ''}
      ${given.length ? `<div class="given"><span class="eyebrow">Given</span>${given.map(([t, val]) => `<div class="given-row"><span>${esc(t)}${val ? `: <code>${esc(val)}</code>` : ''}</span>${val ? `<button data-copy="${esc(val)}">Copy</button>` : ''}</div>`).join('')}</div>` : ''}
      <ol class="step-list">${steps.map(step).join('')}</ol>
      ${judged && at === null && !locked ? `<section class="case-result ${result === 'Failed' ? 'fail' : ''}" aria-label="Case result">
        <h2>Case result: ${statePill(result)}</h2>
        <p>Follows from its steps${st.result && st.result !== derivedResult(st) ? `; you changed it from ${esc(derivedResult(st))}` : ''}. Saving records it like a run's result, and the report takes it to ${jiraAndSheet()}.</p>
        <div class="chips" role="group" aria-label="Case result">${MANUAL_RESULTS.map(x => `<button class="chip${result === x ? ' on' : ''}" aria-pressed="${result === x}" data-case-result="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <label class="field-label">Note for the report<textarea id="case-note" rows="3" placeholder="${esc(NOTE_ASKS[result] ?? '')}">${esc(note)}</textarea></label>
        <div class="buttons"><button class="primary big" id="case-save" ${needsNote && !note.trim() ? 'disabled' : ''} ${isRunning(story.key) ? 'disabled' : ''}>${icon('check')} Save result</button>
          <button class="ghost" id="steps-reset">Start the steps over</button>
          ${done ? '<button class="ghost" id="case-clear">Remove the saved result</button>' : ''}</div>
      </section>` : ''}
    </div>
    <div class="runner-foot">
      <div class="left"><span class="segs" aria-hidden="true">${steps.map((_, i) => `<span class="${i === at ? 's-now' : st.steps[i]?.v ? `s-${st.steps[i].v}` : ''}"></span>`).join('')}</span>
        ${at === null ? `All ${plural(steps.length, 'step')} judged · ${esc(result.toLowerCase())}` : `Step ${at + 1} of ${steps.length}${v ? ` · ${STEP[v][0].toLowerCase()}` : ''} · the case result follows from its steps`}</div>
      ${at !== null && !locked ? `<button class="primary big" id="step-next" ${v ? '' : 'disabled'}>${judged || at === steps.length - 1 ? 'Finish steps' : 'Next step'} <span class="kbd">${/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'}↵</span></button>`
        : nextOpen ? `<a class="button primary big" href="#/${esc(story.key)}/manual/${esc(short(nextOpen.id))}">Next case: ${esc(short(nextOpen.id))}</a>` : `<a class="button big" href="#/${esc(story.key)}">Back to the ticket</a>`}
    </div>`;
  bindRunner(k);
};
const bindRunner = (k) => {
  const st = getRunner(k);
  const save = () => setRunner(k, st);
  const note = $('step-note');
  const at = activeStep(k, st);
  if (note) note.oninput = () => { st.steps[at] = { ...st.steps[at], note: note.value }; save(); };
  detailEl.querySelectorAll('[data-step-v]').forEach(b => b.onclick = () => judgeStep(k, b.dataset.stepV));
  detailEl.querySelectorAll('[data-step-open]').forEach(b => b.onclick = () => { st.at = Number(b.dataset.stepOpen); save(); renderDetail(); $('step-note')?.focus(); });
  const next = $('step-next');
  if (next) next.onclick = () => nextStep(k);
  detailEl.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => { try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied'; } catch { /* clipboard unavailable */ } });
  detailEl.querySelectorAll('[data-case-result]').forEach(b => b.onclick = () => { st.result = b.dataset.caseResult; save(); renderDetail(); });
  const caseNote = $('case-note');
  if (caseNote) caseNote.oninput = () => {
    st.note = caseNote.value; save();
    $('case-save').disabled = (st.result ?? derivedResult(st)) !== 'Passed' && !caseNote.value.trim();
  };
  const reset = $('steps-reset');
  if (reset) reset.onclick = () => { clearRunner(k); renderDetail(); };
  const saveBtn = $('case-save');
  if (saveBtn) saveBtn.onclick = async () => {
    const result = st.result ?? derivedResult(st), text = (st.note ?? derivedNote(k, st)).trim();
    try {
      story = { ...story, ...await api(`/api/stories/${story.key}/manual`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId: k.id, result, note: text }) }) };
      clearRunner(k);
      await loadOverview();
      // On to the next case without a result, or back to the ticket when every case has one.
      const nextOpen = manualCases().find(x => !resultOf(x)?.manual);
      if (nextOpen) location.hash = `#/${story.key}/manual/${short(nextOpen.id)}`;
      else location.hash = `#/${story.key}`;
      render();
    } catch (e) { alert(e.message); }
  };
  const clear = $('case-clear');
  if (clear) clear.onclick = () => ask({ title: `Remove your result for ${short(k.id)}?`, body: `<p>${esc(k.title)}</p><p class="small muted">The case goes back to having no result.</p>`, ok: 'Remove result', okIcon: 'cross', danger: true })
    .then(async yes => {
      if (!yes) return;
      try { story = { ...story, ...await api(`/api/stories/${story.key}/manual`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId: k.id, result: null, note: '' }) }) }; await refresh(); } catch (e) { alert(e.message); }
    });
};
const judgeStep = (k, v) => {
  const st = getRunner(k), at = activeStep(k, st);
  if (at === null) return;
  st.steps[at] = { ...st.steps[at], v, note: $('step-note')?.value ?? st.steps[at]?.note ?? '' };
  // A new verdict on a step changes the case result again; a choice made over the old one no longer holds.
  delete st.result; delete st.note;
  st.at = at;
  setRunner(k, st);
  renderDetail();
  $('step-note')?.focus();
};
const nextStep = (k) => {
  const st = getRunner(k), at = activeStep(k, st);
  if (at === null || !st.steps[at]?.v) return;
  const n = stepsOf(k).length;
  // The next step without a verdict after this one, or the result once every step has one.
  const after = [...Array(n).keys()].find(i => i > at && !st.steps[i]?.v) ?? [...Array(n).keys()].find(i => !st.steps[i]?.v);
  st.at = after ?? null;
  setRunner(k, st);
  renderDetail();
  if (after === undefined) $('case-note')?.focus(); else $('step-note')?.focus();
};
// P, F and B judge the active step (not while typing), and Cmd/Ctrl+Enter moves on.
const runnerKey = (e, typing) => {
  const k = currentCase();
  if (!k || story.owner?.state === 'other') return false;
  if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
    if ($('step-next')) { e.preventDefault(); nextStep(k); return true; }
    if ($('case-save') && !$('case-save').disabled) { e.preventDefault(); $('case-save').click(); return true; }
    return false;
  }
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return false;
  const v = { p: 'pass', f: 'fail', b: 'blocked' }[e.key.toLowerCase()];
  if (!v || !$('step-note')) return false;
  e.preventDefault();
  judgeStep(k, v);
  return true;
};

// The plan's open questions (from prepare or a test run), answered here and applied by /refine.
// The key of a question: its text as it stands in the file (the one line for a structured question).
const qText = (q) => typeof q === 'string' ? q : q?.question ?? q?.text ?? JSON.stringify(q);

// A question for the tester (.claude/skills/refine/question-format.md): one line, context behind an
// expand, and an answer control that fits it. Older questions are paragraphs: the sentence with the
// question mark becomes the question, the rest the context.
const normQ = (q) => {
  if (q && typeof q === 'object' && q.question) return { question: q.question, context: q.context ?? '', answer: q.answer ?? { type: 'text' } };
  const t = qText(q).trim();
  const sentences = t.split(/(?<=[.?!])\s+(?=[A-Z0-9"'(*])/);
  const at = sentences.findIndex(x => x.includes('?'));
  if (t.length <= 160 || at < 0) return { question: t, context: '', answer: { type: 'text' } };
  // A short question ("Can the developer confirm it?") keeps the sentence it refers to.
  const from = sentences[at].length < 80 && at > 0 ? at - 1 : at;
  return { question: sentences.slice(from, at + 1).join(' '), context: sentences.filter((_, j) => j < from || j > at).join(' '), answer: { type: 'text' } };
};
const answerOptions = (a) => a.type === 'yesno' ? (a.options?.length === 2 ? a.options : ['Yes', 'No']) : a.type === 'choice' ? (a.options ?? []) : [];
const otherOpen = new Set(); // questions whose "Other…" field is open while still empty
const questionCard = (q, i, value = '', disabled = false) => {
  const { question, context, answer: a } = normQ(q);
  const key = qText(q), opts = answerOptions(a);
  const other = opts.length && (a.other || a.type === 'choice') && (otherOpen.has(key) || (value && !opts.includes(value)));
  const dis = disabled ? 'disabled' : '';
  return `
    <div class="question" data-qi="${i}">
      <div class="q-line"><span class="q-n">${i + 1}.</span><span>${inline(question)}</span></div>
      ${context ? `<details class="q-context"><summary>More context</summary><div class="q-ctx">${context.split('\n').slice(0, 5).map(l => `<p>${inline(l)}</p>`).join('')}</div></details>` : ''}
      ${opts.length ? `<div class="chips q-chips" role="group" aria-label="Answer to question ${i + 1}">
        ${opts.map(o => `<button type="button" class="chip${value === o ? ' on' : ''}" aria-pressed="${value === o}" data-opt="${esc(o)}" ${dis}>${value === o ? icon('check') : ''}${esc(o)}${a.recommended === o ? '<span class="chip-n">recommended</span>' : ''}</button>`).join('')}
        ${a.other || a.type === 'choice' ? `<button type="button" class="chip${other ? ' on' : ''}" aria-pressed="${Boolean(other)}" data-opt-other ${dis}>${other ? icon('check') : ''}Other…</button>` : ''}
      </div>` : ''}
      ${!opts.length || other ? `<textarea class="answer q-text" rows="${opts.length ? 1 : 2}" aria-label="${opts.length ? 'Your other answer' : 'Your answer'} to question ${i + 1}" placeholder="${esc(a.placeholder ?? (opts.length ? 'Your answer' : 'Your answer'))}" ${dis}>${esc(!opts.length || other ? value : '')}</textarea>` : ''}
    </div>`;
};
// Wires the cards inside root: answers are stored by question key through get/set.
const bindQuestions = (root, questions, get, set, onChange, disabled = false) => {
  root.querySelectorAll('.question[data-qi]').forEach(function wire(card) {
    const i = Number(card.dataset.qi), q = questions[i], key = qText(q);
    const redraw = (focusText) => {
      card.outerHTML = questionCard(q, i, get()[key] ?? '', disabled);
      const fresh = root.querySelector(`.question[data-qi="${i}"]`);
      wire(fresh);
      if (focusText) fresh.querySelector('.q-text')?.focus();
    };
    const store = (v) => { const all = get(); all[key] = v; set(all); onChange(); };
    card.querySelectorAll('[data-opt]').forEach(b => b.onclick = () => {
      otherOpen.delete(key);
      store(get()[key] === b.dataset.opt ? '' : b.dataset.opt); redraw();
    });
    const otherBtn = card.querySelector('[data-opt-other]');
    if (otherBtn) otherBtn.onclick = () => {
      const opts = answerOptions(normQ(q).answer), v = get()[key] ?? '';
      const isOpen = otherOpen.has(key) || (v && !opts.includes(v));
      if (isOpen) { otherOpen.delete(key); if (!opts.includes(v)) store(''); redraw(); }
      else { otherOpen.add(key); if (opts.includes(v)) store(''); redraw(true); }
    };
    const text = card.querySelector('.q-text');
    if (text) text.oninput = () => store(text.value);
  });
};
const planKey = () => `plan-answers:${story.key}`;
const getPlanAnswers = () => { try { return JSON.parse(localStorage.getItem(planKey())) ?? {}; } catch { return {}; } };
const setPlanAnswers = (all) => { try { Object.values(all).some(v => v?.trim()) ? localStorage.setItem(planKey(), JSON.stringify(all)) : localStorage.removeItem(planKey()); } catch { /* storage unavailable */ } };
const planQuestions = (questions, running) => {
  const answers = getPlanAnswers();
  const n = questions.filter(q => answers[qText(q)]?.trim()).length;
  return `
    <p class="small muted">Answer what you can. Applying updates the test plan and records each answer under Decisions; questions you leave empty stay open. Nothing goes to ${jiraOrSheet()}.</p>
    <div class="plan-questions">${questions.map((q, i) => questionCard(q, i, answers[qText(q)] ?? '', running)).join('')}</div>
    <div class="actions"><button class="primary" id="apply-answers" ${running || !n ? 'disabled' : ''}>${icon('check')} <span id="apply-label">${n ? `Apply ${plural(n, 'answer')}` : 'Apply answers'}</span></button></div>`;
};
const bindPlanQuestions = () => {
  const questions = story.cases?.openQuestions ?? [];
  const box = detailEl.querySelector('.plan-questions');
  if (box) bindQuestions(box, questions, getPlanAnswers, setPlanAnswers, () => {
    const all = getPlanAnswers(), n = questions.filter(q => all[qText(q)]?.trim()).length;
    $('apply-label').textContent = n ? `Apply ${plural(n, 'answer')}` : 'Apply answers';
    $('apply-answers').disabled = !n;
  }, isRunning(story.key));
  const apply = $('apply-answers');
  if (apply) apply.onclick = async () => {
    const all = getPlanAnswers();
    const answers = questions.map(qText).filter(q => all[q]?.trim()).map(q => ({ question: q, answer: all[q].trim() }));
    await runAction('refine', { answers });
    if (isRunning(story.key)) setPlanAnswers({}); // kept until the run starts
  };
};

// Recording a manual case: the tester's verdict goes into results.json, as a test run would.
const MANUAL_RESULTS = ['Passed', 'Passed with remarks', 'Failed', 'Blocked', 'Not testable'];
const NOTE_ASKS = {
  'Passed': 'Optional: anything worth noting, such as the account or device used',
  'Passed with remarks': 'The remark: what works differently than it should, without blocking acceptance',
  'Failed': 'What happened instead of the expected result',
  'Blocked': 'What blocks it: missing test data, environment down, …',
  'Not testable': 'What is unclear in the criteria',
};
const manualDrafts = new Map();
const resultOf = (k) => story.results?.cases?.find(r => r.id === k.id) ?? null;
// The tester's own result: on a manual case, or their verdict on an e2e case's run.
const manualOf = (k) => (k.automation === 'e2e' ? resultOf(k)?.verdict : resultOf(k)?.manual) ?? null;
// The run's own result of an e2e case (kept under `e2e` while a verdict replaces it).
const runOf = (k) => { const r = resultOf(k); const run = r?.e2e ?? r; return run && !['skipped', 'not-automated'].includes(run.status) ? run : null; };
const manualBlock = (k) => {
  const e2e = k.automation === 'e2e';
  const run = e2e ? runOf(k) : null;
  // An e2e case without a run has nothing to disagree with yet.
  if (e2e && !run) return '';
  const done = manualOf(k);
  // Another tester's story: a result already given is shown, nothing can be changed.
  if (story.owner?.state === 'other') return done ? `
    <div class="manual"><div class="manual-done">${e2e ? '<span class="small muted">Your verdict</span>' : ''}${statePill(done.result)}<span class="small muted">by ${esc(done.tester ?? 'you')}, ${esc(fmt(done.at))}</span></div>
      ${done.note ? `<p class="manual-note">${esc(done.note)}</p>` : ''}</div>` : '';
  const draft = manualDrafts.get(k.id);
  const runSaid = run ? `<span class="small muted">${done ? 'Run said' : 'Run'}</span>${statePill(run.sheetState ?? run.status)}` : '';
  if (done && !draft) return `
    <div class="manual" data-case="${esc(k.id)}">
      <div class="manual-done">${e2e ? '<span class="small muted">Your verdict</span>' : ''}${statePill(done.result)}<span class="small muted">by ${esc(done.tester ?? 'you')}, ${esc(fmt(done.at))}</span>${e2e ? `<span class="verdict-run">${runSaid}</span>` : ''}
        <button class="edit-btn" data-manual="edit" ${isRunning(story.key) ? 'disabled' : ''}>Change</button></div>
      ${done.note ? `<p class="manual-note">${esc(done.note)}</p>` : ''}
    </div>`;
  if (e2e && !draft) return `
    <div class="manual manual-quiet" data-case="${esc(k.id)}">
      <div class="manual-done">${runSaid}
        <button class="edit-btn" data-manual="edit" ${isRunning(story.key) ? 'disabled' : ''} title="Give your own result when you don't agree with the run">Disagree</button></div>
    </div>`;
  const d = draft ?? { result: null, note: '' };
  // A verdict always says why: it overrules the run.
  const needsNote = d.result && (e2e || d.result !== 'Passed');
  return `
    <div class="manual" data-case="${esc(k.id)}">
      <div class="manual-label">${e2e ? `Your verdict <span class="verdict-run">${runSaid}</span>` : 'Your result'}</div>
      <div class="chips" role="group" aria-label="Result of ${esc(short(k.id))}">
        ${MANUAL_RESULTS.map(r => `<button class="chip res-${esc(STATE_CLS[r] ?? '')}${d.result === r ? ' on' : ''}" aria-pressed="${d.result === r}" data-result="${esc(r)}">${d.result === r ? icon('check') : ''}${esc(r)}</button>`).join('')}
      </div>
      ${d.result ? `
        <textarea class="manual-input" rows="2" placeholder="${esc(e2e ? 'Why you disagree with the run: what you checked and what happened' : NOTE_ASKS[d.result])}" aria-label="Note">${esc(d.note)}</textarea>
        <div class="manual-actions">
          <button class="primary" data-manual="save" ${needsNote && !d.note.trim() ? 'disabled' : ''}>${icon('check')} ${e2e ? 'Save verdict' : 'Save result'}</button>
          <button data-manual="cancel">Cancel</button>
          ${done ? `<button class="linkish danger" data-manual="clear">${e2e ? 'Remove verdict' : 'Remove result'}</button>` : ''}
        </div>` : done || e2e ? '<div class="manual-actions"><button data-manual="cancel">Cancel</button></div>' : ''}
    </div>`;
};
// What /test read in the developers' attachments for a case. On a manual case without a result it
// proposes one, which only counts once the tester saves it; on an e2e case it never changes the run.
const proofFiles = (p) => (p.files ?? []).map(f => `<a href="/api/stories/${esc(story.key)}/attachments/${esc(f.id)}" target="_blank" rel="noopener">${esc(String(f.filename).replace(new RegExp(`^${story.key}[-_ ]`, 'i'), ''))}</a>`).join(', ');
const proofLine = (k) => {
  const p = resultOf(k)?.proof;
  if (!p) return '';
  if (k.automation === 'e2e') return p.conflict ? `<div class="alert alert-warn proof">${icon('alert')}<div><b>Developer proof disagrees with the run.</b> ${esc(p.conflict)} <span class="small muted">(${proofFiles(p)})</span></div></div>` : '';
  if (manualOf(k) || !p.proposed || manualDrafts.has(k.id) || story.owner?.state === 'other') return '';
  return `<div class="proof" data-proof="${esc(k.id)}">
    <div class="small"><span class="muted">Proposed from developer proof</span> ${statePill(p.proposed)}</div>
    <p class="small">${esc(p.says)} <span class="muted">(${proofFiles(p)})</span></p>
    <button data-use-proof ${isRunning(story.key) ? 'disabled' : ''}>${icon('check')} Use this</button>
    <span class="small muted">You still save the result yourself.</span>
  </div>`;
};
const bindProof = (el) => {
  const id = el.dataset.proof;
  const k = story.cases.cases.find(c => c.id === id), p = resultOf(k).proof;
  const names = (p.files ?? []).map(f => f.filename).join(', ');
  el.querySelector('[data-use-proof]').onclick = () => {
    manualDrafts.set(id, { result: p.proposed, note: `From the developer's proof (${names}), not seen on QA myself: ${p.says}` });
    render();
    document.querySelector(`.manual[data-case="${CSS.escape(id)}"] .manual-input`)?.focus();
  };
};
const bindManual = (el) => {
  const id = el.dataset.case;
  const k = story.cases.cases.find(c => c.id === id);
  const redraw = () => { el.outerHTML = manualBlock(k); bindManual(document.querySelector(`.manual[data-case="${CSS.escape(id)}"]`)); };
  const e2e = k.automation === 'e2e';
  const save = async (result, note) => {
    try {
      story = { ...story, ...await api(`/api/stories/${story.key}/${e2e ? 'verdict' : 'manual'}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ caseId: id, result, note }) }) };
      manualDrafts.delete(id);
      await loadOverview(); render();
    } catch (e) { alert(e.message); }
  };
  el.querySelectorAll('[data-result]').forEach(b => b.onclick = () => {
    const d = manualDrafts.get(id) ?? { note: manualOf(k)?.note ?? '' };
    manualDrafts.set(id, { ...d, result: b.dataset.result });
    redraw();
    document.querySelector(`.manual[data-case="${CSS.escape(id)}"] .manual-input`)?.focus();
  });
  const input = el.querySelector('.manual-input');
  if (input) input.oninput = () => {
    const d = manualDrafts.get(id); d.note = input.value;
    const btn = el.querySelector('[data-manual="save"]');
    btn.disabled = (e2e || d.result !== 'Passed') && !d.note.trim();
  };
  el.querySelectorAll('[data-manual]').forEach(b => b.onclick = () => {
    const what = b.dataset.manual;
    if (what === 'edit') { const m = manualOf(k); manualDrafts.set(id, { result: m?.result ?? null, note: m?.note ?? '' }); redraw(); }
    if (what === 'cancel') { manualDrafts.delete(id); redraw(); }
    if (what === 'save') { const d = manualDrafts.get(id); save(d.result, d.note); }
    if (what === 'clear') ask(e2e
      ? { title: `Remove your verdict for ${short(id)}?`, body: `<p>${esc(k.title)}</p><p class="small muted">The run's own result counts again.</p>`, ok: 'Remove verdict', okIcon: 'cross', danger: true }
      : { title: `Remove your result for ${short(id)}?`, body: `<p>${esc(k.title)}</p><p class="small muted">The case goes back to having no result.</p>`, ok: 'Remove result', okIcon: 'cross', danger: true }).then(yes => yes && save(null, ''));
  });
};

// --- The next step: one card in the main column, with the one action that moves the ticket on ------

// The story whose report the tester is about to skip: the card then asks for the reason.
let skipFor = null;
let noRetestFor = null;
// The story the tester is about to mark as finished (closed in Jira, never reported): the card asks why.
let finishFor = null;
// Folded reference (decisions, source.md, attachment cards); one the tester opens stays open on re-render.
const openFolds = new Set();
const fold = (id, title, body, count = '') => `<details class="fold" data-fold-id="${id}"${openFolds.has(id) ? ' open' : ''}>
  <summary>${icon('chevron')}${esc(title)}${count ? ` <span class="count">${count}</span>` : ''}</summary><div class="fold-body">${body}</div></details>`;
const skipButton = () => `<button class="ghost big" data-skip="ask" title="For a story that needs no report: nothing is ${notPosted()}">Skip report</button>`;

const card = ({ title, why = '', extra = '', alert = '', actions = '', side = '', done = false }) => `
  <section class="next${done ? ' done' : ''}" aria-labelledby="next-step">
    <h2 id="next-step">${done ? icon('check') : ''}${title}</h2>
    ${why ? `<p class="why">${why}</p>` : ''}
    ${extra}${alert}
    ${actions || side ? `<div class="buttons">${actions}${side ? `<span class="spacer"></span>${side}` : ''}</div>` : ''}
  </section>`;
const qaAlert = () => `<div class="alert alert-warn inline" role="alert">${icon('lock')}<span>Automated runs need QA access, and yours ${overview.qaAccess.saved ? 'expired' : 'isn\'t saved'}.${qaState() === 'renewing' ? ' Renewing: sign in in the window that opened.' : ''}</span></div>`;
const renewButton = () => `<button class="primary big" data-renew ${qaState() === 'renewing' ? 'disabled' : ''}>${icon('lock')} ${qaState() === 'renewing' ? 'Renewing access…' : 'Renew access'}</button>`;

// A story closed in Jira but still open here gets a note above its next step, which stays: the tester
// may still test it, or mark it finished. Finishing skips the report with the Jira status as the reason.
const noPostReason = () => overview.sheetless ? 'It has no Jira post.' : 'It has no Jira post and changes no sheet cell.';
const nextSection = () => {
  if (isRunning(story.key) || !closedOpen(story)) return nextCard();
  const lane = esc(jiraStatus(story.key));
  if (finishFor === story.key) return card({ title: 'Mark as finished?',
    why: `${esc(story.key)} is ${lane} in Jira. The story leaves the inbox; nothing is ${notPosted()}. Undo brings it back.`,
    extra: `<input type="text" class="reason" id="finish-reason" maxlength="400" placeholder="Optional, for example: tested by the developer" aria-label="Why this story is finished">`,
    actions: `<button class="primary big" data-finish="confirm">${icon('check')} Mark as finished</button><button class="big" data-finish="cancel">Cancel</button>` });
  return `<div class="alert alert-info">${icon('info')}<div><b>${lane} in Jira.</b> The ticket is closed. If nothing is left to test here, mark the story as finished.
      <p style="margin:6px 0 0"><button data-finish="ask">${icon('check')} Mark as finished…</button></p></div></div>${nextCard()}`;
};
const nextCard = () => {
  const r = story.results, c = story.cases, a = story.next.action, key = esc(story.key);
  const running = isRunning(story.key);
  const e2e = c?.cases?.filter(k => k.automation === 'e2e').length ?? 0;
  const qaOk = overview.qaAccess.valid;
  const firstOpen = manualCases().find(k => !resultOf(k)?.manual);
  const prepAgain = c ? `<button class="ghost big" data-action="prepare" ${running ? 'disabled' : ''} title="Rewrites the plan from source.md; case ids and decisions are kept">Prepare again</button>` : '';
  const handButton = (cls = 'big') => firstOpen ? `<a class="button ${cls}" href="#/${key}/manual/${esc(short(firstOpen.id))}">${icon('hand')} Start ${esc(short(firstOpen.id))} by hand</a>` : '';
  // A retest redoes a manual case that already has a result: the first one that didn't pass, else the first.
  const redo = manualCases().find(k => caseState(k) !== 'pass') ?? manualCases()[0];
  // A failed story can't pass any more: its findings can go out while other cases still lack a result.
  const earlyButton = story.canReportEarly ? `<button class="big" data-early="ask" title="Stops testing here and drafts a report of what failed">${icon('draft')} Report findings now</button>` : '';
  const keepTesting = story.early && !story.report?.posted ? '<button class="ghost big" data-early="undo">Continue testing</button>' : '';
  const redoButton = (cls = 'big') => redo ? `<a class="button ${cls}" href="#/${key}/manual/${esc(short(redo.id))}">${icon('hand')} Redo ${esc(short(redo.id))} by hand</a>` : '';
  if (running) {
    const job = story.jobs.find(j => j.state === 'running');
    const isRun = ['test', 'rerun'].includes(job?.action);
    return card({ title: `${esc(job?.title ?? 'A run')} is in progress`, why: isRun ? 'You can leave this screen while cases run. The inbox shows the progress.' : 'Its log is in Activity.',
      actions: isRun ? `<a class="button primary big" href="#/${key}/run">Watch the run</a>` : `<button class="primary big" data-tab="activity">${icon('tool')} Watch it in Activity</button>` });
  }
  if (story.owner?.state === 'other') return '';
  if (closedInJira(story)) {
    const untested = story.manualOpen ?? 0;
    if (story.stage === 'skipped') return card({ done: true, title: `${esc(jiraStatus(story.key))} in Jira`,
      why: `Finished without a report: ${esc(story.report?.skipReason ?? 'no reason given')}. Nothing was ${notPosted()}.`,
      actions: `<button class="big" data-skip="undo">${icon('back')} Undo</button>` });
    return card({ done: true, title: `${esc(jiraStatus(story.key))} in Jira`, why: `The ticket is closed and your report is in${untested ? `. ${plural(untested, 'case')} never got a result; nothing is left to record for ${untested > 1 ? 'them' : 'it'}` : ''}.` });
  }
  if (skipFor === story.key && ['report-draft', 'report-post'].includes(a)) return card({ title: 'Why does this story need no report?',
    why: `Nothing is ${notPosted()}. The reason is kept in report.md.`,
    extra: `<input type="text" class="reason" id="skip-reason" maxlength="500" placeholder="For example: tested and recorded under SHOP-123" aria-label="Why this story needs no report">`,
    actions: `<button class="primary big" data-skip="confirm">${icon('check')} Skip report</button><button class="big" data-skip="cancel">Cancel</button>` });
  // Jira sent the ticket back after the report. Usually a retest, but not when, say, the defect moved
  // to a Bug of its own: the tester can say so, which keeps the posted report and the sheet as they are.
  const retest = (story.report?.posted || story.report?.skipped) && story.retest;
  const retested = retest && story.stage === 'tested';
  if (retest && noRetestFor === story.key) return card({ title: 'Why does this ticket need no retest?',
    why: `${overview.sheetless ? 'The posted report stays as it is' : 'The posted report and the sheet stay as they are'}, and nothing goes to Jira. Testing the story again undoes this.`,
    extra: `<input type="text" class="reason" id="noretest-reason" maxlength="500" placeholder="Optional, for example: defect moved to SHOP-123" aria-label="Why this ticket needs no retest">`,
    actions: `<button class="primary big" data-noretest="confirm">${icon('check')} No retest needed</button><button class="big" data-noretest="cancel">Cancel</button>` });
  const noRetestBtn = `<button class="ghost big" data-noretest="ask" title="For a ticket that came back without needing a new test, such as a defect moved to its own Bug. Asks for a reason and can be undone">No retest needed…</button>`;
  if (retest && retested && !story.manualOpen && a !== 'test') return card({ title: 'Retested: draft the new report',
    why: overview.sheetless ? 'The new report covers the new results.' : 'The new results replace the ones in the sheet once the report is posted.',
    actions: `<button class="primary big" data-action="report-draft">${icon('draft')} Draft report</button>`, side: noRetestBtn });
  if (retest && (retested || ['reported', 'skipped'].includes(story.stage))) {
    const todo = [e2e && `rerun the ${plural(e2e, 'automated case')}`, firstOpen ? `redo ${story.manualOpen > 1 ? `${plural(story.manualOpen, 'case')}` : esc(short(firstOpen.id))} by hand` : manualCases().length && 'give the manual cases a new result where they need one'].filter(Boolean);
    return card({ title: todo.length ? `${todo.join(', then ').replace(/^./, ch => ch.toUpperCase())}` : 'Test it again',
      why: `Jira moved ${key} back to QA Testing after your test on ${esc(retest.testDate || 'an unknown date')}. The new results then go to the report.`,
      alert: e2e && !qaOk ? qaAlert() : '',
      actions: `${e2e ? (qaOk ? runButton(r ? 'Run tests again' : 'Run tests') : renewButton()) : ''}${firstOpen ? handButton(e2e ? 'big' : 'primary big') : redoButton(e2e ? 'big' : 'primary big')}`,
      side: `${prepAgain}${noRetestBtn}` });
  }
  if (story.noRetest && ['reported', 'skipped'].includes(story.stage)) return card({ done: true, title: 'No retest needed',
    why: `${story.noRetest.reason ? `${esc(story.noRetest.reason)} · ` : ''}${esc(fmt(story.noRetest.at))}`, actions: `<button class="big" data-noretest="undo">${icon('back')} Undo</button>` });
  if (story.stage === 'skipped') {
    // Skipping the report still leaves the ticket to move: to the lane its result decides, or, with no
    // result at all, to the lane the tester picks. A result without a lane (Not testable) has no move.
    const state = r?.row?.sheetState;
    const lanes = state ? [moveTo(state)].filter(Boolean) : [...new Set(Object.values(overview.lanes))];
    const undoSkip = `<button class="big" data-skip="undo">${icon('back')} Undo skip</button>`;
    return moveCard(lanes, { note: `Report skipped: ${esc(story.report?.skipReason ?? '')}. `, extra: undoSkip })
      || card({ done: true, title: 'Report skipped', why: esc(story.report?.skipReason ?? ''), actions: undoSkip });
  }
  if (a === 'prepare') return card({ title: 'Prepare the test plan', why: `Runs <code>/prepare ${key}</code>. Questions it can't settle land under Open questions.`,
    actions: `<button class="primary big" data-action="prepare">${icon('prepare')} Prepare test plan</button>` });
  if (a === 'test') {
    const then = story.manualOpen ? `, then test ${firstOpen && story.manualOpen === 1 ? esc(short(firstOpen.id)) : plural(story.manualOpen, 'case')} by hand` : '';
    const hint = c?.openQuestions?.length ? `${plural(c.openQuestions.length, 'open question')}: answer ${c.openQuestions.length > 1 ? 'them' : 'it'} below first, so the tests check the right thing.`
      : story.rerun?.ok ? 'Runs the existing tests without Claude. Passes, flaky tests and failures judged before are recorded right away; only a new failure needs Claude.'
      : `Runs <code>/test ${key}</code> through Claude Code${story.testFile && story.rerun?.reason ? ` (${esc(story.rerun.reason.toLowerCase())})` : ''}.`;
    return card({ title: `Run the ${plural(e2e, 'automated case')}${then}`, why: `${story.next.label && !/^Run the tests$/.test(story.next.label) ? `${esc(story.next.label)}. ` : ''}${hint}`,
      alert: qaOk ? '' : qaAlert(),
      actions: `${qaOk ? runButton(r ? 'Run tests again' : 'Run tests') : renewButton()}${handButton()}${earlyButton}`, side: prepAgain });
  }
  if (story.manualOpen && !a && c) return card({ title: `Test ${firstOpen && story.manualOpen === 1 ? esc(short(firstOpen.id)) : plural(story.manualOpen, 'case')} by hand`,
    why: 'Step by step, noting what happened at each step. The case result follows from its steps.',
    actions: `${handButton('primary big')}${earlyButton}${e2e && r ? `<a class="button big" href="#/${key}/run">See the run</a>` : ''}`,
    side: `${e2e && r ? runButton('Run tests again', 'ghost big') : ''}${prepAgain}` });
  if (a === 'report-draft') return card({ title: esc(story.next.label.replace(/^Every case has a result: d/, 'D')) || 'Draft the report',
    why: `Runs <code>/report ${key}</code> as a draft: nothing is posted until you approve it.`,
    actions: `<button class="primary big" data-action="report-draft">${icon('draft')} Draft report</button>`, side: `${keepTesting || (e2e ? runButton('Run tests again', 'ghost big') : '')}${skipButton()}` });
  if (a === 'report-post') return card({ title: 'Review the draft, then approve to post it', why: `The draft shows exactly what goes to ${jiraAndSheet()}.`,
    actions: `<a class="button primary big" href="#/${key}/report">${icon('review')} Review report</a>`, side: `${keepTesting}${skipButton()}` });
  if (story.stage === 'reported' && r?.row?.sheetState) return moveCard([moveTo(r.row.sheetState)].filter(Boolean));
  // The reason reads as text under a short title, with the draft and the case to redo at hand.
  if (story.next.label === NOTHING_TO_POST) return card({ title: NOTHING_TO_POST,
    why: esc(story.report?.nothingToPost ?? noPostReason()),
    actions: `<a class="button primary big" href="#/${key}/report">${icon('review')} See the draft</a>${redoButton()}`, side: prepAgain });
  if (story.next.label) return card({ title: esc(story.next.label), actions: '', side: prepAgain });
  return '';
};
const bindNext = (root) => {
  root.querySelectorAll('[data-action]').forEach(b => b.onclick = () => b.dataset.action === 'test-judge' ? runAction('test', { judge: true }) : runAction(b.dataset.action));
  root.querySelectorAll('[data-moved]').forEach(b => b.onclick = () => markMoved(b.dataset.moved));
  root.querySelectorAll('[data-skip]').forEach(b => b.onclick = () => skipReport(b.dataset.skip));
  root.querySelectorAll('[data-noretest]').forEach(b => b.onclick = () => noRetest(b.dataset.noretest));
  root.querySelectorAll('[data-early]').forEach(b => b.onclick = () => b.dataset.early === 'ask' ? reportEarly() : continueTesting());
  root.querySelectorAll('[data-finish]').forEach(b => b.onclick = () => finishStory(b.dataset.finish));
  root.querySelectorAll('[data-renew]').forEach(b => b.onclick = renewAccess);
  if (skipFor === story.key) $('skip-reason')?.focus();
  if (finishFor === story.key) $('finish-reason')?.focus();
  if (noRetestFor === story.key) $('noretest-reason')?.focus();
};

// The last step once nothing is left to post: the tester moves the ticket in Jira by hand (context.md).
// One lane when the result decides it, else a button per lane. `note` and `extra` add to the card.
const moveCard = (lanes, { note = '', extra = '' } = {}) => {
  if (!lanes.length || !jiraUrl(story.key)) return '';
  const moved = movedBy(story.key);
  if (moved) return card({ done: true, title: `Moved to ${esc(moved.lane)}`, why: `By you, ${esc(fmt(moved.at))}. The next Jira check confirms it.`,
    actions: `<button class="big" data-moved="undo">${icon('back')} Undo</button>${extra}` });
  // Already in that lane according to the last check: nothing left to do.
  if (lanes.includes(jiraStatus(story.key))) return card({ done: true, title: `${esc(jiraStatus(story.key))} in Jira`, why: 'Reported, and the ticket is in the lane its result asks for.', actions: extra });
  const one = lanes.length === 1;
  return card({ title: `Move the ticket ${one ? `to ${esc(lanes[0])} ` : ''}in Jira`,
    why: `${note}By hand: the pipeline never moves tickets.${one ? '' : ' No result says where to, so pick the lane you moved it to.'}`,
    actions: `<a class="button primary big" href="${esc(jiraUrl(story.key))}" target="_blank" rel="noopener">${icon('external')} Open in Jira</a>${one
      ? `<button class="big" data-moved="${esc(lanes[0])}">${icon('check')} I moved it</button>`
      : lanes.map(l => `<button class="big" data-moved="${esc(l)}">${icon('check')} Moved to ${esc(l)}</button>`).join('')}${extra}` });
};

// Collect: the tester's name goes in the Tester cell of the story's row (the one sheet write outside /report).
const claimStory = (s) => {
  const o = s.owner, me = overview.tester ?? 'you', where = `sheet row ${esc(o.row)} of '${esc(o.tab)}'`;
  return ask(o.state === 'other' ? {
    title: `Take over ${s.key} from ${o.tester}?`,
    body: `<p>The Tester cell of ${where} says <b>${esc(o.tester)}</b>. Collect replaces it with <b>${esc(me)}</b>.</p><p class="small muted">Only do this when you agreed it with ${esc(o.tester)}. Nothing else in the sheet changes, and nothing goes to Jira.</p>`,
    ok: `Take over from ${o.tester}`, okIcon: 'user', danger: true,
  } : {
    title: `Put your name on ${s.key}?`,
    body: `<p>Writes <b>${esc(me)}</b> in the empty Tester cell of ${where}, so no one else picks it up.</p><p class="small muted">Nothing else in the sheet changes, and nothing goes to Jira.</p>`,
    ok: 'Collect', okIcon: 'user',
  }).then(async (yes) => {
    if (!yes) return;
    try { await api(`/api/stories/${s.key}/claim`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ expected: o.tester }) }); sideTab = 'activity'; await refresh(); } catch (e) { alert(e.message); }
  });
};

// Moves the story folder to test-cases/.archive/: into the inbox's Archived group, restorable from there.
const archiveStory = (key) => ask({
  title: `Archive ${key}?`,
  body: `<p>It leaves your inbox. Its test plan, results and report stay in <code>test-cases/.archive/${esc(key)}</code>, and the inbox's Archived group can restore it.</p><p class="small muted">Nothing changes in ${jiraOrSheet()}.</p>`,
  ok: 'Archive', okIcon: 'inbox',
}).then(async (yes) => {
  if (!yes) return;
  try { await api(`/api/stories/${key}/archive`, { method: 'POST' }); location.hash = '#/'; await refresh(); } catch (e) { alert(e.message); }
});

const markMoved = async (what) => {
  const undo = what === 'undo';
  try {
    await api(`/api/stories/${story.key}/moved`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(undo ? { undo: true } : { lane: what }) });
    await refresh();
  } catch (e) { alert(e.message); }
};

const skipReport = async (step) => {
  if (step === 'ask' || step === 'cancel') { skipFor = step === 'ask' ? story.key : null; if (view !== 'overview') location.hash = `#/${story.key}`; else renderDetail(); return; }
  const reason = $('skip-reason')?.value.trim() ?? '';
  if (step === 'confirm' && !reason) { $('skip-reason').focus(); return; }
  try {
    story = { ...story, ...await api(`/api/stories/${story.key}/skip-report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(step === 'undo' ? { undo: true } : { reason }) }) };
    skipFor = null;
    await refresh();
  } catch (e) { alert(e.message); }
};

// Reporting a failed story before every case has a result: the tester sees what goes in and what is left out.
const reportEarly = async () => {
  const cases = story.cases?.cases ?? [], item = (id) => { const c = cases.find(k => k.id === id); return `<li>${icon('cross')}<span><b>${esc(short(id))}</b> ${esc(c?.title ?? '')}</span></li>`; };
  const failed = (story.results?.cases ?? []).filter(c => c.classification === 'app-defect' && cases.some(k => k.id === c.id)).map(c => c.id);
  const yes = await ask({
    title: `Report the findings of ${story.key} now?`,
    body: `<p>Testing stops here, and the result stays Failed. Claude drafts a report of what failed; nothing is ${notPosted()} until you approve it.</p>
      <ul class="confirm-list">${failed.map(item).join('')}</ul>
      ${story.untested.length ? `<p class="small muted">Named in the report as not tested: ${story.untested.map(id => esc(short(id))).join(', ')}.</p>` : ''}`,
    ok: 'Draft report', okIcon: 'draft',
  });
  if (yes) await runAction('report-draft', { early: true });
};
const continueTesting = async () => {
  try { await post(`/api/stories/${story.key}/continue-testing`, {}); await refresh(); } catch (e) { alert(e.message); }
};

// Marking a story finished skips its report, with the Jira status (and the tester's note) as the reason.
const finishStory = async (step) => {
  if (step === 'ask' || step === 'cancel') { finishFor = step === 'ask' ? story.key : null; renderDetail(); return; }
  const note = $('finish-reason')?.value.trim() ?? '';
  try {
    story = { ...story, ...await api(`/api/stories/${story.key}/skip-report`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: `${jiraStatus(story.key)} in Jira${note ? `: ${note}` : ''}` }) }) };
    finishFor = null;
    await refresh();
  } catch (e) { alert(e.message); }
};

const noRetest = async (step) => {
  if (step === 'ask' || step === 'cancel') { noRetestFor = step === 'ask' ? story.key : null; renderDetail(); return; }
  try {
    await api(`/api/stories/${story.key}/no-retest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(step === 'undo' ? { undo: true } : { reason: $('noretest-reason')?.value.trim() ?? '' }) });
    noRetestFor = null;
    await refresh();
  } catch (e) { alert(e.message); }
};

// --- Right: the ticket's context. On the overview four tabs; the other screens bring their own panel ---

const renderSide = () => {
  document.body.classList.toggle('wide-side', view === 'run');
  if (!story || story.notCollected) { sideEl.innerHTML = ''; return; }
  if (view === 'run') return renderRunSide();
  if (view === 'manual') return renderManualSide();
  if (view === 'report') return renderReportSide();
  const running = isRunning(story.key);
  sideTab = sideTab ?? (running ? 'activity' : 'ticket');
  const tabs = [['ticket', 'Ticket', false], ['plan', 'Test plan', Boolean(story.manualOpen)], ['files', 'Files', false], ['activity', 'Activity', running]];
  // Rebuilt on every change: keep the scroll position while the story and tab stay the same.
  const at = `${story.key}/${sideTab}`;
  const scrollTop = sideEl.dataset.view === at ? sideEl.querySelector('.pane-scroll')?.scrollTop ?? 0 : 0;
  sideEl.dataset.view = at;
  sideEl.innerHTML = `
    <nav class="tabs" role="tablist" aria-label="Ticket context">${tabs.map(([id, label, dot]) => `<button role="tab" aria-selected="${sideTab === id}" data-tab="${id}" class="${sideTab === id ? 'on' : ''}">${esc(label)}${dot ? '<span class="tab-dot" aria-label="needs attention"></span>' : ''}</button>`).join('')}</nav>
    <div class="pane-scroll"><div class="side-body" id="side-body"></div></div>`;
  sideEl.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { sideTab = b.dataset.tab; renderSide(); });
  ({ ticket: sideTicket, plan: sidePlan, files: sideFiles, activity: sideActivity })[sideTab]($('side-body'));
  sideEl.querySelectorAll('[data-fold-id]').forEach(d => d.ontoggle = () => { d.open ? openFolds.add(d.dataset.foldId) : openFolds.delete(d.dataset.foldId); });
  if (sideTab !== 'activity') sideEl.querySelector('.pane-scroll').scrollTop = scrollTop;
};

const sideTicket = (el) => {
  const c = story.cases, src = story.source ?? {};
  const e2e = c?.cases?.filter(k => k.automation === 'e2e').length ?? 0;
  const accounts = [...new Set((c?.cases ?? []).map(k => k.testData?.credential).filter(Boolean))];
  const acs = c?.story?.acceptanceCriteria ?? src.acceptanceCriteria ?? [];
  el.innerHTML = `
    <section>
      <h3 class="eyebrow">Setup</h3>
      <dl class="kv">
        <dt>Tester</dt><dd>${esc(c?.tester ?? c?.session?.tester ?? overview.tester ?? '')}</dd>
        ${c ? `<dt>Cases</dt><dd>${e2e} automated · ${c.cases.length - e2e} by hand</dd>
        <dt>Test file</dt><dd>${story.testFile ? `<code>${esc(story.testFile)}</code>` : '<span class="muted">Written by the first run</span>'}</dd>
        <dt>Accounts</dt><dd>${accounts.length ? accounts.map(a => `<code>${esc(a)}</code>`).join(', ') : 'None needed · QA access only'}</dd>
        <dt>Prepared</dt><dd>${esc(fmt(c.preparedAt))}</dd>` : '<dt>Plan</dt><dd class="muted">Not prepared yet</dd>'}
        <dt>Collected</dt><dd>${esc(src.collectedAt ? fmt(src.collectedAt) : '')}${src.lane ?? src.status ? ` · ${esc(src.lane ?? src.status)} then` : ''}</dd>
      </dl>
    </section>
    <section>
      <h3 class="eyebrow">Acceptance criteria</h3>
      ${acs.length ? `<ol class="ac-list">${acs.map(a => `<li><span class="ac-id">${esc(a.id)}</span><div><p>${esc(a.text)}</p>${c ? `<span class="cover">${esc((c.coverage?.[a.id] ?? []).map(short).join(', ') || 'not covered')}</span>` : ''}</div></li>`).join('')}</ol>` : '<p class="small muted">None found.</p>'}
    </section>
    <section>
      <h3 class="eyebrow">Attachments</h3>
      ${attachmentsSection()}
    </section>
    <section>
      ${c?.decisions?.length ? fold('decisions', 'Decisions', `<ul class="plain">${c.decisions.map(d => `<li><b>${esc(d.question)}</b><br>${esc(d.answer)}</li>`).join('')}</ul>`, c.decisions.length) : ''}
      ${story.sourceText ? fold('source', overview.sheetless ? 'Jira story' : 'Jira story and sheet row', `<div class="md">${markdown(story.sourceText)}</div>`) : ''}
    </section>`;
  el.querySelectorAll('[data-action]').forEach(b => b.onclick = () => runAction(b.dataset.action));
};

const sidePlan = (el) => {
  const c = story.cases;
  if (!c) { el.innerHTML = '<p class="small muted">No test plan yet. Prepare writes one from the story.</p>'; return; }
  el.innerHTML = `<ol class="case-list">${c.cases.map(k => {
    const state = caseState(k), own = resultOf(k)?.manual ?? resultOf(k)?.verdict, run = runOf(k);
    const tag = own ? statePill(own.result) : run ? `<span class="pill ${CASE_CLS[run.status] ?? ''}">${esc(run.status)}</span>` : '';
    return `<li>
      <div class="case-head"><span class="case-id">${esc(short(k.id))}</span><span class="case-title">${esc(k.title)}</span>
        <span class="case-tags">${k.automation === 'e2e' ? '<span class="pill info">Automated</span>' : '<span class="pill hand">By hand</span>'}${tag}${k.acRefs?.length ? `<span class="small faint mono">${esc(k.acRefs.join(' · '))}</span>` : ''}</span></div>
      <dl class="case-detail">
        ${k.preconditions?.length ? `<dt>Given</dt><dd>${esc(k.preconditions.join('; '))}</dd>` : ''}
        ${k.steps?.length ? `<dt>Steps</dt><dd>${k.steps.length > 1 ? `<ol class="steps">${k.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : esc(k.steps[0])}</dd>` : ''}
        ${k.expected?.length ? `<dt>Expect</dt><dd>${esc(k.expected.join('; '))}</dd>` : ''}
        ${k.manualReason ? `<dt>Why</dt><dd>${esc(k.manualReason)}</dd>` : ''}
      </dl>
      ${k.automation === 'e2e' || manualDrafts.has(k.id) ? manualBlock(k) : story.owner?.state === 'other' ? '' : `<div class="case-actions buttons"><a class="button" href="#/${esc(story.key)}/manual/${esc(short(k.id))}">${icon('hand')} ${state === 'open' ? 'Test by hand' : 'Test again'}</a>${own?.note ? `<span class="small muted">${esc(own.note.length > 80 ? `${own.note.slice(0, 80)}…` : own.note)}</span>` : ''}</div>`}
      ${proofLine(k)}
    </li>`;
  }).join('')}</ol>`;
  el.querySelectorAll('.manual[data-case]').forEach(bindManual);
  el.querySelectorAll('[data-proof]').forEach(bindProof);
};

const sideFiles = (el) => {
  el.innerHTML = `<section><h3 class="eyebrow">Attachments</h3>${attachmentsSection()}</section>
    <section><h3 class="eyebrow">Test file</h3>${story.testFile ? `<p class="small" style="margin:0"><code>${esc(story.testFile)}</code> · run on the QA environment</p>` : '<p class="small muted" style="margin:0">Written by the first run.</p>'}</section>`;
  el.querySelectorAll('[data-action]').forEach(b => b.onclick = () => runAction(b.dataset.action));
};

// report.md, split into what it would post: "## Jira: …" sections, the "## Sheet" table, and the
// rest (intro, reminders), which is never posted.
// A report.md can hold several rounds, each ending in "## Posted": only the current one is shown,
// the open draft after the last Posted, or else the round that Posted closed.
const currentRound = (parts) => {
  const ends = parts.map((p, i) => /^Posted\b/.test(p) ? i : -1).filter(i => i >= 0);
  if (!ends.length) return parts;
  const last = ends.at(-1), after = parts.slice(last + 1);
  if (after.some(p => /^(Jira|Sheet)\b/.test(p))) return after;
  return parts.slice((ends.at(-2) ?? -1) + 1, last + 1);
};
// "1. question" items, each with the lines that follow it.
const listItems = (body) => body.split('\n').reduce((items, l) => {
  if (/^\d+\.\s/.test(l) || (/^[-*]\s/.test(l) && !items.length)) items.push(l.replace(/^(\d+\.|[-*])\s+/, ''));
  else if (items.length) items[items.length - 1] += `\n${l.replace(/^ {2,3}/, '')}`;
  return items;
}, []).map(q => q.trim()).filter(Boolean);

const parseReport = (md) => {
  const all = md.split(/^## /m);
  const intro = all.shift().replace(/^# .*\n/, '').trim();
  const parts = currentRound(all);
  const jira = [], notes = intro && parts === all ? [intro] : []; let sheet = null, posted = null, applied = null, questions = [];
  for (const part of parts) {
    const nl = part.indexOf('\n');
    const head = (nl < 0 ? part : part.slice(0, nl)).trim(), body = nl < 0 ? '' : part.slice(nl + 1).trim();
    if (/^(Open )?questions\b/i.test(head)) {
      const json = body.match(/```(?:json)?\s*([\s\S]*?)```/)?.[1];
      try { questions = json ? JSON.parse(json) : []; } catch { questions = []; }
      if (!Array.isArray(questions) || !questions.length) { questions = listItems(body); if (!questions.length && body) questions = [body]; }
      continue;
    }
    // A post's heading, as the server reads it (JIRA_POST): "Jira status" and such are notes.
    if (/^Jira(?::|\s*$|\s+(?:drafts?|comment|bug)\b)/i.test(head)) {
      const kind = /\bbug\b/i.test(head) ? 'bug' : /comment/i.test(head) ? 'comment' : 'other';
      const meta = head.replace(/^Jira:?\s*/, '').replace(/^(new )?bug,?\s*/i, '').replace(/^comment\s*/i, '');
      // A Bug is titled by its summary, which then isn't repeated in the body.
      const summary = kind === 'bug' ? body.match(/^\*\*Summary:\*\*\s*(.+)$/m)?.[1] : null;
      // raw: the section's text exactly as in report.md, which an edit replaces.
      jira.push({ kind, meta, title: summary ?? null, body: summary ? body.replace(/^\*\*Summary:\*\*.*\n+/m, '') : body, raw: body });
    }
    else if (/^Sheet\b/.test(head)) { sheet = parseSheet(body); if (sheet.rest) notes.push(sheet.rest); }
    else if (/^Posted\b/.test(head)) posted = body;
    else if (/^Feedback applied\b/.test(head)) applied = body;
    else notes.push(`## ${head}\n${body}`);
  }
  // Bugs are posted before the comment that refers to them (report, section 5).
  jira.sort((a, b) => (a.kind === 'bug' ? 0 : 1) - (b.kind === 'bug' ? 0 : 1));
  return { jira, sheet, posted, notes, applied, questions };
};
// A change that replaces a value: not an empty cell, a placeholder state, or a note added below the old text.
const PLACEHOLDER = /^\(?(empty|leeg)?\)?$|^(not started|in progress)$/i;
const overwrites = (from, to) => to !== null && !PLACEHOLDER.test((from ?? '').trim()) && !String(to).replace(/<br>/gi, '\n').startsWith(String(from).trim());
// A note added below the existing text: what's added, or null when the change is something else.
const appended = (from, to) => {
  const f = String(from ?? '').trim(), t = String(to ?? '').replace(/<br\s*\/?>/gi, '\n');
  return f && !PLACEHOLDER.test(f) && t.startsWith(f) && t.length > f.length ? t.slice(f.length).trim() : null;
};
const COLUMN = { 'Tester': 'I', 'Test result': 'J', 'Test date': 'K', 'Comment / bug key': 'L' };
const parseSheet = (body) => {
  const lines = body.split('\n');
  const at = lines.findIndex(l => /^\| Tab \| Row \|/.test(l));
  if (at < 0) return { rows: [], rest: body };
  const split = (l) => l.split('|').slice(1, -1).map(c => c.trim());
  const head = split(lines[at]);
  let i = at + 2; const rows = [];
  for (; i < lines.length && lines[i].startsWith('|'); i++) {
    const c = split(lines[i]);
    // The draft may annotate the row ("183 (key SHOP-68 checked, not moved)"): a cell address takes only its number.
    const rowNo = c[1].match(/^\d+/)?.[0] ?? c[1];
    // line and raw: the row and each cell exactly as in report.md, for the tester's edits.
    rows.push({ tab: c[0], row: c[1], line: lines[i], cells: head.slice(2).map((h, j) => {
      const raw = c[j + 2] ?? '';
      // Whatever the draft calls it, permission is only given here, at approval.
      const clean = raw.replace(/\((?:needs |no )?permission[^)]*\)/gi, '').trim();
      const [from, to] = clean.includes('→') ? clean.split(/\s*→\s*/, 2) : [clean, null];
      return { column: h, cell: COLUMN[h] ? `${COLUMN[h]}${rowNo}` : null, from, to, raw, needs: overwrites(from, to) || /needs permission/i.test(raw) };
    }) });
  }
  return { rows, rest: [...lines.slice(0, at), ...lines.slice(i)].join('\n').trim() };
};
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

let reportEditing = null;

// Saves the open edit into report.md: a Jira post's whole text, or one cell's new value, which goes
// back into its table row. The server only replaces text that is still in the draft unchanged.
const saveEdit = async (r, id) => {
  const value = $('report-edit')?.value ?? '';
  let old, text;
  if (id.startsWith('jira-')) {
    old = r.jira[Number(id.slice(5))].raw;
    text = value.trim();
  } else {
    const [ri, ci] = id.slice(5).split('-').map(Number);
    const row = r.sheet.rows[ri], c = row.cells[ci];
    const to = value.trim();
    if (!to || /[|\n]/.test(to)) { alert('A cell value can\'t be empty or hold a "|"'); return; }
    const at = c.raw.lastIndexOf(c.to);
    const cells = row.line.split('|').slice(1, -1).map(x => x.trim());
    cells[ci + 2] = c.raw.slice(0, at) + to + c.raw.slice(at + c.to.length);
    old = row.line;
    text = `| ${cells.join(' | ')} |`;
  }
  if (text === old) { reportEditing = null; redrawReport(); return; }
  try {
    story = { ...story, ...await api(`/api/stories/${story.key}/report-edit`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ old, text }) }) };
    reportEditing = null;
    redrawReport();
  } catch (e) { alert(e.message); }
};

// --- #/KEY/report: the draft as the document it posts, with feedback and what posting does alongside ---

const KIND = { bug: ['bug', 'New Bug'], comment: ['comment', 'Comment'], other: ['ticket', 'Jira'] };
const redrawReport = () => { renderDetail(); renderSide(); };
// What the report screen works from: the parsed draft and what it would write, or null without a draft.
const reportModel = () => {
  const rep = story.report, text = rep?.text;
  if (!text) return null;
  const r = parseReport(text);
  // A report blocked on questions has no Jira or Sheet section yet, but its questions still need answers.
  const blocked = !rep.draft && !rep.posted && !rep.skipped && r.questions.length > 0;
  if (!rep.draft && !blocked) return { rep, r, reviewable: false };
  const cells = r.sheet?.rows.flatMap(x => x.cells.filter(c => c.to !== null)) ?? [];
  const locked = story.owner?.state === 'other', busy = isRunning(story.key);
  return { rep, r, reviewable: true, cells, locked, busy, posted: rep.posted, open: r.questions.length, editable: !rep.posted && !busy && !locked };
};
const renderReportMain = () => {
  const m = reportModel(), rep = story.report;
  const head = topbar(`${crumbKey('Report')}${rep ? `<span class="small" style="margin-left:6px">${rep.posted ? 'Posted' : rep.draft ? 'Review report' : 'Draft'}</span>` : ''}`,
    rep?.at ? `<span>Drafted ${esc(fmtShort(rep.at))}</span>` : '');
  if (!m) {
    detailEl.innerHTML = `${head}<div class="main-body narrow"><h1 class="case-h1">No report yet</h1>
      <p class="note">Drafting one shows here exactly what would be posted, before anything is.</p>
      <div class="buttons">${story.next.action === 'report-draft' ? `<button class="primary big" data-action="report-draft">${icon('draft')} Draft report</button>` : `<a class="button big" href="#/${esc(story.key)}">Back to the ticket</a>`}</div></div>`;
    bindNext(detailEl);
    return;
  }
  if (!m.reviewable) {
    // A draft that posts nothing (no Jira post, no sheet cell that changes) has no Approve: it says why,
    // and what comes first. Results newer than the draft ask for a new one.
    detailEl.innerHTML = `${head}<div class="report-wrap"><article class="report-doc">${!rep.posted && !rep.skipped
      ? `<div class="alert alert-info">${icon('info')}<div><b>Nothing to report.</b> ${esc(rep.nothingToPost ?? noPostReason())}${story.next.label && story.next.label !== NOTHING_TO_POST && story.stage !== 'reported' ? `<p style="margin:6px 0 0"><b>Next:</b> ${esc(story.next.label)}</p>` : ''}</div></div>
        ${fold('draft', 'The draft', `<div class="md">${markdown(rep.text)}</div>`)}`
      : `<p class="note">A note, not a draft: nothing here would be posted.</p><div class="md">${markdown(rep.text)}</div>`}</article></div>`;
    return;
  }
  const { r, posted, open, editable } = m;
  const editing = editable && reportEditing?.key === story.key ? reportEditing.id : null;
  const answers = getAnswers();
  const bugs = r.jira.filter(j => j.kind === 'bug').length, comments = r.jira.length - bugs;
  const jiraWhat = [bugs && plural(bugs, 'Bug'), comments && plural(comments, 'comment')].filter(Boolean).join(' and ');
  const summary = [jiraWhat && `${jiraWhat} to Jira`, m.cells.length && `${plural(m.cells.length, 'cell')} in the sheet`].filter(Boolean).join(', and writes ');
  detailEl.innerHTML = `${head}
    <div class="report-wrap"><article class="report-doc" id="report-doc">
      <div class="doc-meta"><span>${posted ? 'What was posted' : `Preview of what gets posted · edit any post${overview.sheetless ? '' : ' or cell'} in place, or select text to comment`}</span><span>Drafted ${esc(fmt(rep.at))}</span></div>
      ${postOutcome(posted)}
      ${posted
        ? `<div class="alert alert-ok">${icon('check')}<div><b>Posted.</b> ${overview.sheetless ? 'Jira is' : 'Jira and the sheet are'} updated.${r.posted ? `<div class="md posted-md">${markdown(r.posted)}</div>` : ''}</div></div>`
        : open ? `<div class="alert alert-warn">${icon('alert')}<div><b>${plural(open, 'open question')} before this can be posted.</b> Answer ${open > 1 ? 'them' : 'it'} below, then redraft: the draft can't be posted while questions are open.</div></div>`
        : `<div class="alert alert-info">${icon('review')}<div><b>Nothing is posted yet.</b> Approving ${summary ? `posts ${esc(summary)}` : 'posts nothing'}: exactly what is below.</div></div>`}
      ${open && !posted ? `<section><h3 class="post-group" style="margin-bottom:10px">Answer before posting</h3>
        <div class="report-questions questions-list">${r.questions.map((q, i) => questionCard(q, i, answers[qText(q)] ?? '')).join('')}</div></section>` : ''}
      ${r.applied && !posted ? `<details class="applied" open><summary>${icon('check')} Your feedback, applied</summary><div class="md">${markdown(r.applied)}</div></details>` : ''}
      ${r.jira.length ? `<h3 class="post-group">${posted ? 'Posted to Jira' : 'To Jira'}</h3>` : ''}
      ${r.jira.map((j, n) => `
        <article class="post" data-where="${esc(`Jira ${n + 1}: ${KIND[j.kind][1]}${j.title ? ` (${j.title})` : j.meta ? ` (${j.meta})` : ''}`)}">
          <header class="post-head"><span class="post-icon post-${j.kind}">${icon(KIND[j.kind][0])}</span>
            <div><div class="post-kind">${n + 1}. ${KIND[j.kind][1]}${j.title && j.meta ? ` · ${esc(j.meta)}` : ''}</div><div class="post-title">${esc(j.title ?? (j.meta ? j.meta[0].toUpperCase() + j.meta.slice(1) : KIND[j.kind][1]))}</div></div>
            ${editable && editing !== `jira-${n}` ? `<button class="edit-btn post-edit" data-edit="jira-${n}">Edit</button>` : ''}</header>
          ${editing === `jira-${n}`
            ? `<div class="post-editor"><textarea id="report-edit" data-edit="jira-${n}" rows="${Math.min(24, j.raw.split('\n').length + 2)}">${esc(j.raw)}</textarea>
              <p class="small muted">Markdown, posted as you leave it${j.kind === 'bug' ? '. The <code>**Summary:**</code> line is the Bug\'s title' : ''}.</p>
              <div class="buttons"><button class="primary" data-save="jira-${n}">${icon('check')} Save</button><button data-cancel>Cancel</button></div></div>`
            : `<div class="md post-body">${markdown(j.body)}</div>`}
        </article>`).join('')}
      ${r.sheet?.rows.length ? `<h3 class="post-group">${posted ? 'Written to the sheet' : 'To the sheet'}</h3>
        ${r.sheet.rows.map((row, ri) => `
          <article class="post" data-where="${esc(`Sheet: ${row.tab} row ${row.row}`)}">
            <header class="post-head"><span class="post-icon">${icon('table')}</span><div><div class="post-kind">${esc(row.tab)}</div><div class="post-title">Row ${esc(row.row)}</div></div></header>
            <div class="cells">${row.cells.map((c, ci) => `
              <div class="cell-row ${c.to === null ? 'same' : ''}" data-where="${esc(`Sheet row ${row.row}, ${c.column}`)}">
                <span class="cell-col">${esc(c.column)}</span>
                <span class="cell-val">${editing === `cell-${ri}-${ci}`
                  ? `<input type="text" id="report-edit" class="cell-editor" data-edit="cell-${ri}-${ci}" value="${esc(c.to)}">
                    <span class="buttons"><button class="primary" data-save="cell-${ri}-${ci}">${icon('check')} Save</button><button data-cancel>Cancel</button></span>`
                  : c.to === null
                  ? `<span>${esc(c.from || 'empty')} · stays</span>`
                  : appended(c.from, c.to)
                  ? `<span class="faint">${esc(c.from)}</span><span class="added">${icon('check')}<span>Adds a line: <b>${esc(appended(c.from, c.to))}</b></span></span>`
                  : `${c.from && !/^\(?empty\)?$/i.test(c.from) ? `<s>${esc(c.from)}</s> ${icon('back', 'flip')} ` : ''}<b>${esc(c.to)}</b>`}
                  ${editable && c.to !== null && editing !== `cell-${ri}-${ci}` ? `<button class="edit-btn cell-edit" data-edit="cell-${ri}-${ci}" title="Edit the new value">Edit</button>` : ''}
                  ${c.needs && !posted ? `<label class="perm"><input type="checkbox" value="${esc(c.cell)}"> Allow overwriting ${esc(c.cell)}</label>` : ''}</span>
              </div>`).join('')}</div>
          </article>`).join('')}` : ''}
      ${r.notes.length ? `<details class="notes" data-where="Notes (not posted)"><summary>Notes for you (not posted)</summary><div class="md">${markdown(r.notes.join('\n\n'))}</div></details>` : ''}
    </article></div>`;
  const doc = $('report-doc');
  const rq = doc.querySelector('.report-questions');
  if (rq) bindQuestions(rq, r.questions, getAnswers, setAnswers, () => {
    const all = getAnswers();
    const label = $('redraft-label');
    if (label) label.textContent = redraftLabel(r.questions.filter(q => all[qText(q)]?.trim()).length, getFeedback().length);
  });
  doc.querySelectorAll('[data-edit]:not(#report-edit)').forEach(b => b.onclick = () => { reportEditing = { key: story.key, id: b.dataset.edit }; redrawReport(); });
  doc.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { reportEditing = null; redrawReport(); });
  doc.querySelectorAll('[data-save]').forEach(b => b.onclick = () => saveEdit(r, b.dataset.save));
  const editor = $('report-edit');
  if (editor) {
    editor.focus();
    // A cell is one line: Enter saves it, Escape cancels any edit.
    editor.onkeydown = (e) => {
      if (e.key === 'Escape') { reportEditing = null; redrawReport(); }
      else if (e.key === 'Enter' && editor.tagName === 'INPUT') { e.preventDefault(); saveEdit(r, editor.dataset.edit); }
    };
  }
  if (!posted) markFeedback(doc, getFeedback());
};

const renderReportSide = () => {
  const m = reportModel();
  sideEl.dataset.view = `${story.key}/report`;
  if (!m?.reviewable) {
    sideEl.innerHTML = `<div class="pane-scroll"><section class="side-section"><h2>Nothing to review</h2>
      <p class="small muted">${m ? `This draft has nothing to post. ${esc(story.report?.nothingToPost ?? '')}` : `No draft yet. ${esc(story.next.label ?? '')}`}</p>
      <a class="button" href="#/${esc(story.key)}">Back to the ticket</a></section></div>`;
    return;
  }
  const { r, posted, open, locked, busy } = m;
  const fb = getFeedback();
  const answers = getAnswers();
  const answered = r.questions.filter(q => answers[qText(q)]?.trim()).length;
  const state = story.results?.row?.sheetState, lane = moveTo(state);
  // What posting does, one line per post; moving the ticket stays the tester's own step (context.md).
  const lines = [
    ...r.jira.map(j => `<li>${icon(KIND[j.kind][0])}<span>${j.kind === 'bug' ? `New Bug: ${esc(j.title ?? j.meta)}` : `${KIND[j.kind][1]} on <span class="mono">${esc(story.key)}</span> in Jira`}</span></li>`),
    ...(r.sheet?.rows ?? []).map(row => {
      const changed = row.cells.filter(c => c.to !== null);
      return `<li>${icon('table')}<span>Sheet row ${esc(row.row)}${changed.length ? `: ${changed.map(c => `${esc(c.column.toLowerCase())} <b>${esc(String(c.to).replace(/<br\s*\/?>/gi, ' '))}</b>`).join(', ')}` : ': no changes'}</span></li>`;
    }),
    ...(lane && jiraUrl(story.key) ? [`<li class="by-hand">${icon('hand')}<span>Then move <span class="mono">${esc(story.key)}</span> to <b>${esc(lane)}</b> in Jira yourself: the pipeline never moves tickets.</span></li>`] : []),
  ];
  const blockers = locked ? `<div class="alert alert-warn">${icon('alert')}<div><b>Not posted: this is ${esc(story.owner.tester)}'s story now.</b> The draft stays here for reference; archive the story to clear it from your inbox.</div></div>`
    : story.manualOpen ? `<div class="alert alert-warn">${icon('alert')}<div><b>${plural(story.manualOpen, 'manual case')} without a result.</b> Every case needs a result before ${overview.sheetless ? 'the report' : 'the sheet and Jira are updated'}. <a href="#/${esc(story.key)}/manual">Test ${story.manualOpen > 1 ? 'them' : 'it'} by hand</a>, then redraft.</div></div>`
    : story.next.action === 'test' ? `<div class="alert alert-warn">${icon('alert')}<div><b>Not ready to post.</b> ${esc(story.next.label)}. This draft reports the old run; redraft after the tests.</div></div>` : '';
  const pending = fb.length + answered;
  sideEl.innerHTML = `<div class="pane-scroll">
    ${posted ? '' : `<section class="side-section">
      <div class="sec-head"><h2>Your feedback</h2><span>${fb.length ? `${fb.length} open` : ''}</span></div>
      ${fb.map((f, i) => `<div class="fb-card">
        <span class="fb-where">On: ${esc(f.where)}</span>
        ${f.quote ? `<blockquote>${esc(f.quote.length > 220 ? `${f.quote.slice(0, 220)}…` : f.quote)}</blockquote>` : ''}
        <span class="fb-comment">${esc(f.comment)}</span>
        <div class="buttons"><button class="ghost" data-fb-remove="${i}">Delete</button></div>
      </div>`).join('')}
      <label class="field-label">Add a note, or select text in the draft<textarea id="fb-note" rows="2" placeholder="What should change in the draft?" ${locked ? 'disabled' : ''}></textarea></label>
      <div class="buttons"><button id="fb-add" disabled>${icon('comment')} Add note</button></div>
      <button class="${pending ? 'primary' : ''} big" id="redraft" ${busy || locked ? 'disabled' : ''}>${icon('draft')} <span id="redraft-label">${redraftLabel(answered, fb.length)}</span></button>
    </section>`}
    <section class="side-section">
      <h2>${posted ? 'What posting did' : 'When you post'}</h2>
      <ul class="post-list">${lines.join('') || '<li><span></span><span class="muted">Nothing to post.</span></li>'}</ul>
      ${posted ? '' : blockers || `<div style="display:flex;flex-direction:column;gap:6px">
        ${m.cells.some(c => c.needs) ? '<p class="small muted" style="margin:0">A cell that already holds a value keeps it unless you allow overwriting it in the draft.</p>' : ''}
        <button class="${pending ? '' : 'primary'} big" id="approve" ${busy || open || reportEditing?.key === story.key ? 'disabled' : ''}>${icon('send')} Post to ${jiraAndSheet()}</button>
        ${open ? '<span class="post-note">Posting is possible once no questions are open.</span>' : reportEditing?.key === story.key ? '<span class="post-note">Save or cancel your edit first.</span>' : fb.length ? `<span class="post-note">${plural(fb.length, 'open note')} ${fb.length > 1 ? 'aren\'t' : 'isn\'t'} in this draft yet</span>` : ''}
      </div>`}
      ${posted && lane && jiraUrl(story.key) ? `<a class="button" href="#/${esc(story.key)}">Back to the ticket</a>` : ''}
    </section>
  </div>`;
  sideEl.querySelectorAll('[data-fb-remove]').forEach(b => b.onclick = () => { const list = getFeedback(); list.splice(Number(b.dataset.fbRemove), 1); setFeedback(list); redrawReport(); });
  const note = $('fb-note'), add = $('fb-add');
  if (note) {
    note.oninput = () => { add.disabled = !note.value.trim(); };
    note.onkeydown = (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && note.value.trim()) add.click(); };
    add.onclick = () => { setFeedback([...getFeedback(), { where: 'The whole report', quote: '', comment: note.value.trim() }]); redrawReport(); };
  }
  const redraft = $('redraft');
  if (redraft) redraft.onclick = async () => {
    const all = getAnswers();
    const feedback = [
      ...r.questions.filter(q => all[qText(q)]?.trim()).map(q => ({ where: 'Open question', quote: qText(q), comment: all[qText(q)].trim() })),
      ...getFeedback(),
    ];
    await runAction('report-draft', { feedback });
    // Kept until the run starts: a refused start leaves comments and answers in place.
    if (isRunning(story.key)) { setFeedback([]); setAnswers({}); }
  };
  const approve = $('approve');
  if (approve) approve.onclick = () => {
    const permittedCells = [...detailEl.querySelectorAll('.perm input:checked')].map(i => i.value);
    const left = getFeedback().length;
    const items = [
      ...r.jira.map(j => `<li>${icon(KIND[j.kind][0])}<span><b>${KIND[j.kind][1]}</b> ${esc(j.title ?? j.meta)}</span></li>`),
      ...(r.sheet?.rows ?? []).map(row => `<li>${icon('table')}<span><b>Sheet row ${esc(row.row)}</b> ${esc(row.cells.filter(c => c.to !== null).map(c => c.column).join(', ') || 'no changes')}</span></li>`),
    ];
    ask({
      title: `Post the report for ${story.key}?`,
      body: `
        ${left ? `<div class="alert alert-warn">${icon('alert')}<div><b>${plural(left, 'note')} not applied.</b> Posting now posts the draft without ${left > 1 ? 'them' : 'it'}. Redraft first to apply ${left > 1 ? 'them' : 'it'}.</div></div>` : ''}
        <p>This posts exactly the draft you reviewed. Jira posts can't be taken back.</p>
        <ul class="confirm-list">${items.join('')}</ul>
        ${permittedCells.length ? `<p class="small">Overwriting allowed: ${permittedCells.map(c => `<code>${esc(c)}</code>`).join(', ')}</p>` : ''}
        ${lane ? `<p class="small muted">Afterwards, move the ticket to ${esc(lane)} in Jira yourself.</p>` : ''}`,
      ok: 'Post now', okIcon: 'send',
    }).then(yes => yes && runAction('report-post', { permittedCells }));
  };
};

// Marks each comment's quote in the part of the draft it was made on. A selection can span
// paragraphs and styles, so text is compared without whitespace and marked node by node.
const markFeedback = (el, list) => {
  for (const f of list) {
    if (!f.quote) continue;
    const where = [...el.querySelectorAll('[data-where]')].find(n => n.dataset.where === f.where);
    if (where) markText(where, f.quote, f.comment);
  }
};
const markText = (root, quote, comment) => {
  const want = quote.replace(/\s+/g, '');
  if (!want) return;
  const chars = []; let text = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => n.parentElement.closest('label, button, .fb-mark') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT });
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    for (let i = 0; i < n.data.length; i++) if (!/\s/.test(n.data[i])) { text += n.data[i]; chars.push([n, i]); }
  }
  const at = text.indexOf(want);
  if (at < 0) return; // the draft changed since the comment
  const spans = new Map();
  for (const [n, i] of chars.slice(at, at + want.length)) {
    const sp = spans.get(n) ?? { from: i, to: i };
    sp.from = Math.min(sp.from, i); sp.to = Math.max(sp.to, i);
    spans.set(n, sp);
  }
  // Inner pieces are marked whole, spaces included, so the mark reads as one stretch.
  const nodes = [...spans.keys()], first = nodes[0], last = nodes.at(-1);
  for (const [n, { from, to }] of [...spans].reverse()) {
    const range = document.createRange();
    range.setStart(n, n === first ? from : 0); range.setEnd(n, n === last ? to + 1 : n.data.length);
    const mark = document.createElement('mark');
    mark.className = 'fb-mark'; mark.title = comment;
    range.surroundContents(mark);
  }
};

// --- Feedback on a draft: select text, comment, then redraft with the comments --------------

const redraftLabel = (answers, comments) => {
  const parts = [answers && plural(answers, 'answer'), comments && plural(comments, 'note')].filter(Boolean);
  return parts.length ? `Redraft with ${parts.join(' and ')}` : 'Redraft';
};
const ansKey = () => `report-answers:${story.key}`;
const getAnswers = () => { try { return JSON.parse(localStorage.getItem(ansKey())) ?? {}; } catch { return {}; } };
const setAnswers = (all) => { try { Object.values(all).some(v => v?.trim()) ? localStorage.setItem(ansKey(), JSON.stringify(all)) : localStorage.removeItem(ansKey()); } catch { /* storage unavailable */ } };

// What the last Approve & post did: running, posted, or stopped without posting (and why).
const postOutcome = (posted) => {
  const job = story.jobs.filter(j => j.action === 'report-post').at(-1);
  if (!job) return '';
  if (job.state === 'running') return `<div class="alert alert-info outcome">${icon('send')}<div><b>Posting…</b> This takes a minute or two. <button class="linkish" data-tab="activity">Watch it in Activity</button></div></div>`;
  // Only the attempt that belongs to the draft on screen: a later redraft starts over.
  if (story.report?.at && job.endedAt && story.report.at > job.endedAt && !posted) return '';
  const said = job.result ? `<details class="outcome-text"${posted ? '' : ' open'}><summary>What the run said</summary><div class="md">${markdown(job.result)}</div></details>` : '';
  if (posted) return `<div class="alert alert-ok outcome">${icon('check')}<div><b>Posted ${esc(fmt(job.endedAt))}.</b>${said}</div></div>`;
  return `<div class="alert alert-bad outcome">${icon('cross')}<div><b>Nothing was posted.</b> The run ${job.state === 'failed' ? 'failed or was stopped' : 'stopped without posting'} (${esc(fmt(job.endedAt))}). Nothing went to ${jiraOrSheet()}.${said}</div></div>`;
};

// Kept per story in this browser until the redraft starts.
const fbKey = () => `report-feedback:${story.key}`;
const getFeedback = () => { try { return JSON.parse(localStorage.getItem(fbKey())) ?? []; } catch { return []; } };
const setFeedback = (list) => { try { list.length ? localStorage.setItem(fbKey(), JSON.stringify(list)) : localStorage.removeItem(fbKey()); } catch { /* storage unavailable */ } };
// The Comment button that follows a selection inside a drafted post, and the popover it opens.
const fbButton = document.createElement('button');
fbButton.className = 'fb-float primary'; fbButton.hidden = true;
fbButton.innerHTML = `${icon('comment')} Add a note`;
const fbPop = document.createElement('div');
fbPop.className = 'fb-pop'; fbPop.hidden = true; fbPop.setAttribute('role', 'dialog'); fbPop.setAttribute('aria-label', 'Comment on the draft');
document.body.append(fbButton, fbPop);
let fbTarget = null;
const placeNear = (node, rect) => {
  node.hidden = false;
  const w = node.offsetWidth, h = node.offsetHeight;
  node.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - w - 8))}px`;
  node.style.top = `${rect.bottom + 8 + h > window.innerHeight ? Math.max(8, rect.top - h - 8) : rect.bottom + 8}px`;
};
document.addEventListener('selectionchange', () => {
  if (!fbPop.hidden) return;
  const sel = window.getSelection();
  const text = sel?.toString().trim();
  const node = sel?.anchorNode?.parentElement;
  const where = node?.closest('#report-doc [data-where]');
  if (!text || !where || !story?.report?.draft || story.report.posted) { fbButton.hidden = true; return; }
  fbTarget = { where: (node.closest('.cell-row[data-where]') ?? where).dataset.where, quote: text };
  placeNear(fbButton, sel.getRangeAt(0).getBoundingClientRect());
});
fbButton.onmousedown = (e) => e.preventDefault(); // keep the selection while clicking
fbButton.onclick = () => { const rect = fbButton.getBoundingClientRect(); fbButton.hidden = true; openFeedback(fbTarget, rect); };
const openFeedback = (target, rect) => {
  fbPop.innerHTML = `
    <div class="fb-where">${esc(target.where)}</div>
    ${target.quote ? `<blockquote>${esc(target.quote.length > 220 ? `${target.quote.slice(0, 220)}…` : target.quote)}</blockquote>` : ''}
    <textarea rows="3" aria-label="Your comment" placeholder="What should change here?"></textarea>
    <div class="buttons"><button class="primary" data-fb="add" disabled>${icon('check')} Add note</button><button data-fb="cancel">Cancel</button></div>`;
  placeNear(fbPop, rect);
  const area = fbPop.querySelector('textarea');
  const add = fbPop.querySelector('[data-fb="add"]');
  area.oninput = () => { add.disabled = !area.value.trim(); };
  area.onkeydown = (e) => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey) && area.value.trim()) add.click(); if (e.key === 'Escape') closeFeedback(); };
  add.onclick = () => { setFeedback([...getFeedback(), { ...target, comment: area.value.trim() }]); closeFeedback(); window.getSelection()?.removeAllRanges(); redrawReport(); };
  fbPop.querySelector('[data-fb="cancel"]').onclick = closeFeedback;
  area.focus();
};
const closeFeedback = () => { fbPop.hidden = true; fbButton.hidden = true; };
document.addEventListener('mousedown', (e) => { if (!fbPop.hidden && !fbPop.contains(e.target)) closeFeedback(); });

// A job's log, replayed and then followed live. Only a run watched live refreshes the panes when it ends;
// a finished job replays its end too, and refreshing on that would reopen the stream, forever.
const streamJob = (job, log) => {
  stream?.close();
  stream = new EventSource(`/api/jobs/${job.id}/events`);
  const live = job.state === 'running';
  stream.onmessage = (m) => {
    const e = JSON.parse(m.data);
    log.appendChild(logLine(e));
    const scroller = log.closest('.pane-scroll'); if (scroller) scroller.scrollTop = scroller.scrollHeight;
    if (e.type === 'end') { stream.close(); if (live) refresh(); }
  };
  stream.onerror = () => stream.close();
};
const jobHead = (job) => `<div class="log-meta"><b style="color:var(--ink);font-weight:600">${esc(job.title)}</b>
  <span class="pill ${job.state === 'running' ? 'accent' : job.state === 'done' ? 'ok' : 'bad'}">${esc(job.state)}</span>
  <span>${esc(fmt(job.startedAt))}</span>
  ${job.state === 'running' ? `<button class="ghost" id="stop" style="height:28px">${icon('stop')} Stop</button>` : ''}</div>`;
const sideActivity = (el) => {
  const job = story.jobs.find(j => j.state === 'running') ?? story.jobs.at(-1);
  if (!job) { el.innerHTML = '<p class="small muted">No runs from the UI yet for this ticket.</p>'; return; }
  el.style.padding = '0';
  el.innerHTML = `${jobHead(job)}<div class="log" id="log"></div>`;
  streamJob(job, $('log'));
  const stop = $('stop');
  if (stop) stop.onclick = () => api(`/api/jobs/${job.id}/stop`, { method: 'POST' });
};

// #/KEY/run's panel: the log of the run, with a filter for problems and a copy of it all.
let onlyProblems = false;
const renderRunSide = () => {
  const job = runJob();
  sideEl.dataset.view = `${story.key}/run`;
  sideEl.innerHTML = `
    <div class="side-head"><h2>Log</h2><div class="buttons">
      <button id="log-problems" aria-pressed="${onlyProblems}">Only problems</button>
      <button id="log-copy" ${job ? '' : 'disabled'}>${icon('copy')} Copy</button></div></div>
    <div class="pane-scroll">${job ? `${jobHead(job)}<div class="log${onlyProblems ? ' only-problems' : ''}" id="log"></div>` : '<p class="small muted" style="padding:16px 20px">No run from the UI yet for this ticket.</p>'}</div>`;
  $('log-problems').onclick = () => { onlyProblems = !onlyProblems; $('log-problems').setAttribute('aria-pressed', String(onlyProblems)); $('log')?.classList.toggle('only-problems', onlyProblems); };
  if (!job) return;
  streamJob(job, $('log'));
  $('log-copy').onclick = async () => {
    const text = [...$('log').children].map(d => d.textContent.trim()).join('\n');
    try { await navigator.clipboard.writeText(text); $('log-copy').textContent = 'Copied'; } catch { /* clipboard unavailable */ }
  };
  const stop = $('stop');
  if (stop) stop.onclick = () => api(`/api/jobs/${job.id}/stop`, { method: 'POST' });
};

// #/KEY/manual's panel: the criteria this case covers, its saved result, the other manual cases, the keys.
const renderManualSide = () => {
  const k = currentCase();
  sideEl.dataset.view = `${story.key}/manual`;
  if (!k) { sideEl.innerHTML = ''; return; }
  const acs = (story.cases?.story?.acceptanceCriteria ?? story.source?.acceptanceCriteria ?? []).filter(a => k.acRefs?.includes(a.id));
  const done = resultOf(k)?.manual, proof = resultOf(k)?.proof;
  const list = manualCases();
  sideEl.innerHTML = `<div class="pane-scroll"><div class="side-body">
    <section><h3 class="eyebrow">Criteria for this case</h3>
      ${acs.length ? `<ol class="ac-list">${acs.map(a => `<li class="hl"><span class="ac-id">${esc(a.id)}</span><p>${esc(a.text)}</p></li>`).join('')}</ol>` : '<p class="small muted">The case names no criterion.</p>'}</section>
    ${done ? `<section><h3 class="eyebrow">Saved result · ${esc(fmt(done.at))}</h3>
      <div class="prev">${statePill(done.result)}${done.note ? `<span style="white-space:pre-wrap">${esc(done.note)}</span>` : ''}<span class="small faint">By ${esc(done.tester ?? 'you')}. Saving again replaces it.</span></div></section>` : ''}
    ${proof?.proposed && !done ? `<section><h3 class="eyebrow">Developer proof</h3>
      <div class="prev">${statePill(proof.proposed)}<span>${esc(proof.says)}</span><span class="small faint">${proofFiles(proof)} · not seen on QA yourself</span></div></section>` : ''}
    ${list.length > 1 ? `<section><h3 class="eyebrow">Manual cases</h3><nav class="case-nav">${list.map(x => {
      const own = resultOf(x)?.manual;
      return `<a href="#/${esc(story.key)}/manual/${esc(short(x.id))}" class="${x === k ? 'on' : ''}"${x === k ? ' aria-current="page"' : ''}><span class="case-id">${esc(short(x.id))}</span><span class="t">${esc(x.title)}</span>${own ? statePill(own.result) : '<span class="small faint">open</span>'}</a>`;
    }).join('')}</nav></section>` : ''}
    <section style="margin-top:auto"><h3 class="eyebrow">Keys</h3>
      <div class="keys"><span><b>P F B</b> verdict</span><span><b>${/Mac/.test(navigator.platform) ? '⌘' : 'Ctrl'}↵</b> next step</span><span><b>/</b> search</span><span><b>[ ]</b> inbox</span></div></section>
  </div></div>`;
};

const logLine = (e) => {
  const d = document.createElement('div');
  const [cls, text] = e.type === 'tool' ? ['tool', `${e.name}${e.detail ? `: ${e.detail}` : ''}`]
    : e.type === 'result' ? [e.isError ? 'err' : 'result', e.text]
    : e.type === 'stderr' ? ['err', e.text]
    : e.type === 'end' ? [e.state === 'done' ? 'result' : 'err', e.state === 'done' ? 'Finished' : 'Stopped or failed']
    : [e.type === 'text' ? 'text' : '', e.text ?? ''];
  d.className = cls;
  d.innerHTML = `<span class="t">${e.at ? esc(new Date(e.at).toLocaleTimeString('nl-NL')) : ''}</span><span>${esc(String(text).trim())}</span>`;
  return d;
};

const runAction = async (action, body = {}) => {
  try {
    await api(`/api/stories/${story.key}/${action}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    // A test run is followed on the Run screen, a post on the report; anything else in Activity.
    if (['test', 'rerun'].includes(action)) { if (view !== 'run') { location.hash = `#/${story.key}/run`; return; } }
    else if (action !== 'report-post') { sideTab = 'activity'; if (view !== 'overview') { location.hash = `#/${story.key}`; return; } }
    await refresh();
  } catch (e) { alert(e.message); }
};

// A small Markdown renderer for report.md and source.md: headings, lists, tables, code, bold.
const inline = (s) => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const markdown = (md) => {
  const lines = md.split('\n'); const out = []; let list = null;
  const closeList = () => { if (list) { out.push(`</${list}>`); list = null; } };
  for (let i = 0; i < lines.length; i++) {
    const l = lines[i];
    if (/^\|/.test(l) && /^\|[\s-:|]+\|$/.test(lines[i + 1] ?? '')) {
      closeList();
      const row = (r, tag) => `<tr>${r.split('|').slice(1, -1).map(c => `<${tag}>${inline(c.trim())}</${tag}>`).join('')}</tr>`;
      let html = `<div class="table-wrap"><table><thead>${row(l, 'th')}</thead><tbody>`; i += 2;
      while (i < lines.length && /^\|/.test(lines[i])) { html += row(lines[i], 'td'); i++; }
      out.push(html + '</tbody></table></div>'); i--; continue;
    }
    let m;
    // One level down: the story title is the page's only h1.
    if ((m = l.match(/^(#{1,4}) (.*)/))) { closeList(); const h = Math.min(m[1].length + 1, 5); out.push(`<h${h}>${inline(m[2])}</h${h}>`); }
    else if ((m = l.match(/^\s*[-*] (.*)/))) { if (list !== 'ul') { closeList(); out.push('<ul>'); list = 'ul'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if ((m = l.match(/^\s*\d+\. (.*)/))) { if (list !== 'ol') { closeList(); out.push('<ol>'); list = 'ol'; } out.push(`<li>${inline(m[1])}</li>`); }
    else if (!l.trim()) closeList();
    else { closeList(); out.push(`<p>${inline(l)}</p>`); }
  }
  closeList();
  return out.join('\n');
};

// --- #/setup: connect Jira, import stories, connect a test environment; #/setup/sheet: the sheet add-on ---

let setup = null; // GET /api/setup
let setupConn = null; // { jira, sheets }, { error }, or 'checking'
let setupStream = null;
// What the tester opened and typed but didn't save yet. The sheet's form keeps its own.
const freshSetupUi = () => ({ edit: null, server: null, changeServer: false, site: null, tester: null, passed: null, failed: null, rulesOpen: false, url: null, urlError: '', importStatus: null, importOn: null });
let setupUi = freshSetupUi();
let sheetForm = { url: '', ranges: '' };
let sheetToForm = false; // the tester went back from the review to the form

const loadSetup = async () => { setup = await api('/api/setup'); };
const openSetup = async () => {
  await loadSetup();
  if (setup.draft && !sheetForm.url) sheetForm = { url: setup.draft.form.sheetUrl, ranges: setup.draft.form.ranges.join('\n') };
  if (!setupConn && (viewCase === 'sheet' || setup.missing.length)) checkConnections();
};
const closeSetup = () => { if (setupUi.edit || detailEl.dataset.setupJob) setupUi = freshSetupUi(); setupStream?.close(); setupStream = null; delete detailEl.dataset.setupJob; };
const checkConnections = async () => {
  setupConn = 'checking'; if (view === 'setup') renderDetail();
  try { setupConn = await api('/api/setup/connections'); } catch (e) { setupConn = { error: e.message }; }
  const all = setupConn.jira ?? [], up = all.filter(s => s.status === 'connected');
  if (!all.some(s => s.name === setupUi.server)) setupUi.server = all.find(s => s.name === setup.current.server)?.name ?? (all.length === 1 ? all[0].name : up.length === 1 ? up[0].name : null);
  if (view === 'setup') renderDetail();
};
const lastJob = (action) => overview.jobs.filter(j => j.action === action).at(-1);
const runningJob = (action) => overview.jobs.find(j => j.action === action && j.state === 'running');
// Rebuilds the page around the field the tester is in.
const drawSetup = (html) => {
  const el = document.activeElement, id = detailEl.contains(el) ? el.id : '', at = id && el.type === 'text' ? [el.selectionStart, el.selectionEnd] : null;
  detailEl.innerHTML = html;
  const next = id && $(id);
  if (next) { next.focus({ preventScroll: true }); if (at && next.setSelectionRange) next.setSelectionRange(...at); }
};
const setupHead = (where) => `
  <header class="topbar setup-top"><a class="brand" href="#/" aria-label="TestPilot, to the inbox">${logo(18)}<span class="wordmark" aria-hidden="true">Test<span>Pilot</span></span></a>
    <div class="topbar-right"><span>${where}</span>${overview.tester ? whoChip() : ''}</div></header>`;

const CONN_STATE = { connected: ['ok', 'Connected'], 'sign-in': ['warn', 'Sign in needed'], failed: ['bad', "Can't connect"], missing: ['warn', 'Not added'] };
const connPill = (status) => `<span class="pill ${CONN_STATE[status][0]}">${CONN_STATE[status][1]}</span>`;
const saidBy = (job) => job?.result ? `<details class="outcome-text"><summary>What the run said</summary><div class="md">${markdown(job.result)}</div></details>` : '';

// The step to show open: the one the tester chose, else the first that isn't done or skipped.
const SETUP_SKIP = { 2: 'setup-no-stories', 3: 'setup-no-environment' };
const setupStep = () => {
  if (setup.missing.length) return 1;
  if (runningJob('import-start')) return 2;
  if (setupUi.edit) return setupUi.edit;
  if (!overview.listed.length && loadPref(SETUP_SKIP[2], '0') !== '1') return 2;
  if (!setup.appUrl && loadPref(SETUP_SKIP[3], '0') !== '1') return 3;
  return 0;
};
const setupNext = (skipped = null) => { if (skipped) savePref(SETUP_SKIP[skipped], '1'); setupUi = { ...freshSetupUi(), server: setupUi.server }; renderDetail(); };

const renderSetup = () => {
  const job = viewCase === 'sheet' ? runningJob('setup-scan') : runningJob('import-start');
  // The log streams into the page: rebuilding it would start it over.
  if (job && detailEl.dataset.setupJob === job.id && $('setup-log')) return;
  setupStream?.close(); setupStream = null; delete detailEl.dataset.setupJob;
  if (viewCase === 'sheet') return renderSheetSetup(job);
  const now = setupStep(), host = (url) => url.replace(/^https:\/\//, '');
  const { listed } = overview, left = overview.adding.length;
  const step = (n, { title, done, line, action, body, optional }) => {
    const mark = done && now !== n ? `<span class="setup-step-mark done">${icon('check')}</span>` : `<span class="setup-step-mark${now === n ? ' on' : ''}">${n}</span>`;
    if (now === n) return `<li class="setup-step on" aria-current="step">${mark}<div class="setup-step-body"><div><h2>${title}</h2><p class="setup-step-lede">${body.lede}</p></div>${body.html}</div></li>`;
    return `<li class="setup-step">${mark}<div class="setup-step-text"><span class="setup-step-title">${title}${done ? '<span class="sr-only"> (done)</span>' : ''}</span><span class="setup-step-line">${line}</span></div>
      ${!setup.missing.length && action ? `<button type="button" class="edit-btn" data-step="${n}" aria-label="${action}: ${title}">${action}</button>` : optional ? '<span class="pill">Optional</span>' : ''}</li>`;
  };
  drawSetup(`${setupHead(now ? `Setup · step ${now} of 3` : 'Setup')}
    <div class="setup-page">
      <div class="setup-main">
        <div class="setup-intro"><h1>${setup.missing.length ? 'Set up TestPilot' : now ? 'Set up TestPilot' : 'TestPilot is ready'}</h1>
          <p>${now ? 'Connect Jira and import the stories to test. A test environment is only needed for automated cases.' : `${listed.length ? 'Your stories are in the inbox.' : 'Add stories from the inbox when you have them.'} You can change any of this later.`}</p></div>
        <ol class="setup-steps">
          ${step(1, { title: setup.missing.length ? 'Connect Jira' : 'Jira connected', done: !setup.missing.length, action: 'Edit',
            line: setup.missing.length ? '' : `<span class="mono">${esc(host(setup.current.site))}</span> · ${esc(setup.current.tester)}`,
            body: now === 1 ? jiraStep() : null })}
          ${step(2, { title: 'Import stories', done: Boolean(listed.length), action: listed.length ? 'Edit' : 'Add',
            line: listed.length ? `${plural(listed.length, 'story', 'stories')} in your list${left ? ` · ${left} not imported` : ''}` : 'Add the stories to test, by key or link.',
            body: now === 2 ? storiesStep(job) : null })}
          ${step(3, { title: setup.appUrl ? 'Test environment connected' : 'Connect a test environment', done: Boolean(setup.appUrl), action: setup.appUrl ? 'Edit' : 'Connect', optional: true,
            line: setup.appUrl ? `<span class="mono">${esc(setup.appUrl)}</span>` : 'Lets TestPilot run automated cases on the environment the project tests on, such as QA, Review or Dev. Testing by hand works without it.',
            body: now === 3 ? environmentStep() : null })}
        </ol>
        ${setup.missing.length ? '' : `<div class="buttons"><a class="button big${now ? '' : ' primary'}" href="#/">To the inbox</a></div>`}
        ${sheetAddon()}
      </div>
      ${setupTouches()}
    </div>`);
  detailEl.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
    setupUi = { ...freshSetupUi(), server: setupUi.server, edit: Number(b.dataset.step) };
    if (setupUi.edit === 1 && !setupConn && setup.jira?.server !== setup.current.server) checkConnections();
    renderDetail(); detailEl.querySelector('.setup-step.on input, .setup-step.on select, .setup-step.on button')?.focus();
  });
  ({ 1: bindJira, 2: () => bindStories(job), 3: bindEnvironment })[now]?.();
  bindSheetAddon();
};

// Step 1: the server and its sign-in, then what the lookup found.
const jiraFacts = () => setup.jira && !setupUi.changeServer && (setup.missing.length ? !setupUi.server || setup.jira.server === setupUi.server : setup.jira.server === (setupUi.server ?? setup.current.server)) ? setup.jira : null;
const jiraFields = () => {
  const facts = jiraFacts(), cur = setup.current;
  const site = facts.sites.find(s => s.site === (setupUi.site ?? cur.site)) ?? (facts.sites.length === 1 ? facts.sites[0] : null);
  const statuses = site?.statuses ?? [];
  const lane = (typed, saved, usual) => typed ?? (saved && (!statuses.length || statuses.includes(saved)) ? saved : statuses.includes(usual) ? usual : '');
  return { site, statuses, tester: setupUi.tester ?? cur.tester ?? facts.tester ?? '', passed: lane(setupUi.passed, cur.lanes?.passed, 'Next version'), failed: lane(setupUi.failed, cur.lanes?.failed, 'More Work Required') };
};
const jiraWhy = (f) => !f.site ? 'Choose the Jira site.' : !f.tester.trim() ? 'Fill in the tester.' : !f.passed || !f.failed ? 'Choose where tested tickets go.' : '';
const jiraStep = () => {
  const lookup = runningJob('jira-lookup'), facts = jiraFacts();
  const back = setup.missing.length ? '' : '<button type="button" class="ghost big" id="step-cancel">Cancel</button>';
  if (facts && !lookup) {
    const f = jiraFields(), host = (url) => url.replace(/^https:\/\//, '');
    const pick = (id, label, value) => `<div class="setup-field"><label for="${id}">${label}</label>
      ${f.statuses.length ? `<select id="${id}"><option value="">Choose a status</option>${f.statuses.map(n => `<option ${n === value ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : `<input type="text" id="${id}" maxlength="100" autocomplete="off" value="${esc(value)}" placeholder="The status name in Jira">`}</div>`;
    const why = jiraWhy(f);
    return { lede: `Signed in through <span class="mono">${esc(facts.server)}</span>. Check what TestPilot found.`, html: `
      <form id="jira-form" class="setup-step-form">
        <div class="setup-pair">
          <div class="setup-field">${facts.sites.length === 1 ? `<span class="setup-label">Jira site</span><span class="setup-value">${esc(host(facts.sites[0].site))}</span>` : `<label for="jira-site">Jira site</label><select id="jira-site"><option value="">Choose the site</option>${facts.sites.map(s => `<option value="${esc(s.site)}" ${s === f.site ? 'selected' : ''}>${esc(host(s.site))}</option>`).join('')}</select>`}</div>
          <div class="setup-field"><label for="jira-tester">Tester</label><input type="text" id="jira-tester" maxlength="100" autocomplete="off" value="${esc(f.tester)}" aria-describedby="jira-tester-help"><span class="small muted" id="jira-tester-help">${overview.sheetless ? 'As Jira reports should name you.' : 'Exactly as the sheet writes your name.'}</span></div>
        </div>
        <fieldset class="setup-rules"><legend>How results are recorded</legend>
          <p class="small muted">You move tickets in Jira yourself. TestPilot reminds you where each one goes after its report.</p>
          <div class="setup-pair">${pick('jira-passed', 'Passed tickets go to', f.passed)}${pick('jira-failed', 'Failed or blocked tickets go to', f.failed)}</div>
          <details class="setup-change" id="jira-rules"${setupUi.rulesOpen ? ' open' : ''}><summary>See all recording rules</summary><div class="md setup-card">${rulesPreview(f)}</div>
            <p class="small muted">To change the other rules, run <code>/setup</code> in Claude Code.</p></details>
        </fieldset>
        <div class="setup-go"><button type="submit" class="primary big" id="jira-save" ${why ? 'disabled' : ''}>Save and continue</button>${back}<span class="small muted" id="jira-why" role="status">${why}</span></div>
        <div class="setup-links"><button type="button" class="linkish" id="jira-again">Look up again</button><button type="button" class="linkish" id="jira-server">Use another Jira server</button></div>
      </form>` };
  }
  const c = setupConn, chosen = c?.jira?.find(s => s.name === setupUi.server);
  const signing = runningJob('sign-in'), tried = lastJob('sign-in'), looked = lastJob('jira-lookup');
  const lede = 'Use the Jira of the company you test for. TestPilot reaches it through Claude Code.';
  if (lookup) return { lede, html: `<p class="setup-wait" role="status"><span class="running-spin" aria-hidden="true"></span> Looking up the site, your name and the statuses in Jira…</p><div><button type="button" data-stop="${lookup.id}">${icon('stop')} Stop</button></div>` };
  if (signing) return { lede, html: `<div class="alert alert-info" role="status">${icon('info')}<div><b>Sign in in the browser window that opened.</b> On Atlassian's page, choose the site of the company you test for.
    ${signing.link ? `<div>No window? <a href="${esc(signing.link)}" target="_blank" rel="noopener">Open the sign-in page</a>.</div>` : ''}<div class="buttons"><button type="button" data-stop="${signing.id}">${icon('stop')} Stop</button></div></div></div>` };
  if (!c || c === 'checking') return { lede, html: '<p class="setup-wait" role="status"><span class="running-spin" aria-hidden="true"></span> Checking the connections. This takes a few seconds…</p>' };
  const again = `<button type="button" class="${c.jira?.length ? 'ghost ' : ''}big" id="setup-check">${icon('refresh')} Check again</button>`;
  if (c.error) return { lede, html: `<div class="alert alert-bad" role="alert">${icon('alert')}<div>${esc(c.error)}.</div></div><div class="setup-go">${again}${back}</div>` };
  if (!c.jira.length) return { lede, html: `<div class="alert alert-warn">${icon('alert')}<div><b>No Jira server on this machine yet.</b> Run this in a terminal in this project, with your company's name, then check again:
    <pre>claude mcp add --scope local --transport http atlassian-&lt;company&gt; https://mcp.atlassian.com/v2/mcp</pre></div></div><div class="setup-go">${again}${back}</div>` };
  const signFailed = tried && chosen && tried.targets?.[0] === chosen.name && chosen.status !== 'connected';
  const lookFailed = looked?.state === 'failed' && (!setup.jira || looked.startedAt > setup.jira.at);
  return { lede, html: `
    <fieldset class="setup-servers"><legend>Jira server</legend>
      ${c.jira.map(s => `<div class="setup-server"><label><input type="radio" name="setup-server" id="server-${esc(s.name)}" value="${esc(s.name)}" ${s.name === setupUi.server ? 'checked' : ''}><span class="mono">${esc(s.name)}</span></label>${connPill(s.status)}</div>`).join('')}</fieldset>
    ${signFailed ? `<div class="alert alert-bad" role="alert">${icon('alert')}<div><b>The sign-in didn't finish.</b> Try again, or run this in a terminal in this project:<pre>claude mcp login ${esc(chosen.name)}</pre>Then check again.</div></div>` : ''}
    ${lookFailed ? `<div class="alert alert-bad" role="alert">${icon('alert')}<div><b>The lookup didn't finish.</b> ${esc(looked.problem ?? 'It failed or was stopped, so nothing changed.')}${saidBy(looked)}</div></div>` : ''}
    <div class="setup-go">${chosen?.status === 'sign-in' ? `<button type="button" class="primary big" id="jira-sign-in">${icon('external')} Sign in</button>`
      : `<button type="button" class="primary big" id="jira-look" ${chosen?.status === 'connected' ? '' : 'disabled'}>Continue</button>`}${again}${back}
      <span class="small muted" role="status">${!chosen ? 'Choose a server.' : chosen.status === 'failed' ? 'Claude Code can\'t reach this server right now.' : chosen.status === 'sign-in' ? 'Opens your browser. Choose the site of the company you test for.' : ''}</span></div>` };
};
const rulesPreview = (f) => markdown(setup.rules.replace(/^# .*\n/, '').replace(/^- By hand, after the report:.*$/m, () => `- By hand, after the report: Passed and Passed with remarks → ${f.passed || '…'}, Failed and Blocked → ${f.failed || '…'}`));
const bindJira = () => {
  const act = async (path, body) => { try { await post(path, body); await refresh(); } catch (e) { alert(e.message); await refresh(); } };
  detailEl.querySelectorAll('[data-stop]').forEach(b => b.onclick = () => api(`/api/jobs/${b.dataset.stop}/stop`, { method: 'POST' }));
  detailEl.querySelectorAll('[name="setup-server"]').forEach(i => i.onchange = () => { setupUi.server = i.value; renderDetail(); });
  $('setup-check')?.addEventListener('click', checkConnections);
  $('step-cancel')?.addEventListener('click', () => setupNext());
  $('jira-sign-in')?.addEventListener('click', (e) => { e.currentTarget.disabled = true; act('/api/setup/sign-in', { server: setupUi.server }); });
  const look = (e) => { e.currentTarget.disabled = true; const server = setupUi.server ?? setup.jira?.server ?? setup.current.server; setupUi.server = server; setupUi.changeServer = false; act('/api/setup/lookup', { server }); };
  $('jira-look')?.addEventListener('click', look);
  $('jira-again')?.addEventListener('click', look);
  $('jira-server')?.addEventListener('click', () => { setupUi.changeServer = true; checkConnections(); });
  followJob(runningJob('sign-in'), checkConnections);
  followJob(runningJob('jira-lookup'), () => { if (view === 'setup') renderDetail(); });
  const form = $('jira-form');
  if (!form) return;
  $('jira-rules').ontoggle = (e) => { setupUi.rulesOpen = e.target.open; };
  const site = $('jira-site');
  if (site) site.onchange = () => { Object.assign(setupUi, { site: site.value, passed: null, failed: null }); renderDetail(); };
  for (const k of ['tester', 'passed', 'failed']) $(`jira-${k}`).oninput = (e) => {
    setupUi[k] = e.target.value;
    const f = jiraFields(), why = jiraWhy(f);
    $('jira-save').disabled = Boolean(why); $('jira-why').textContent = why;
    $('jira-rules').querySelector('.md').innerHTML = rulesPreview(f);
  };
  form.onsubmit = async (e) => {
    e.preventDefault();
    const f = jiraFields();
    try { await post('/api/setup/jira', { at: setup.jira.at, site: f.site.site, tester: f.tester, passed: f.passed, failed: f.failed }); } catch (err) { alert(err.message); return; }
    await loadOverview(); await loadSetup(); setupNext();
  };
};

// Step 2: the stories to add, and the run that collects them.
const storiesStep = (job) => {
  const lede = 'Add the stories to test, by key or link.';
  if (job) return { lede: 'Collecting the stories from Jira. You can leave this page: the run goes on.', html: `
    <div class="log rundlg-log setup-log" id="setup-log" role="log" aria-label="What the run does"></div><div><button type="button" id="setup-stop">${icon('stop')} Stop</button></div>` };
  const last = lastJob('import-start'), missed = last && overview.adding.some(e => last.targets.includes(e.key) && e.state === 'failed');
  return { lede, html: `
    ${missed ? `<div class="alert alert-bad" role="alert">${icon('alert')}<div><b>Not everything was imported.</b> The stories below are still waiting.${saidBy(last)}</div></div>` : ''}
    <div id="add-box" class="add-box"></div>
    <div class="setup-go"><button type="button" class="primary big" id="stories-go">Save and continue</button><span class="small faint" id="stories-why" role="status">More can be added later from the inbox.</span></div>` };
};
const bindStories = (job) => {
  if (job) return followLog(job, async () => { setupUi.edit = null; await refresh(); });
  drawAdding($('add-box'));
  const go = $('stories-go'), why = overview.adding.length || collectJob() ? whyNoImport() : '';
  go.disabled = Boolean(why);
  if (why) $('stories-why').textContent = why;
  go.onclick = async () => {
    // A key still in the field would be lost.
    if (addText.trim()) { await addStories(addText); return; }
    if (overview.adding.length) await startImport(); else setupNext(overview.listed.length ? null : 2);
  };
};
const followLog = (job, then) => {
  detailEl.dataset.setupJob = job.id;
  $('setup-stop').onclick = () => api(`/api/jobs/${job.id}/stop`, { method: 'POST' });
  const log = $('setup-log'), source = setupStream = new EventSource(`/api/jobs/${job.id}/events`);
  source.onmessage = async (m) => {
    const e = JSON.parse(m.data);
    log.appendChild(logLine(e)); log.scrollTop = log.scrollHeight;
    if (e.type === 'end') { source.close(); await then(); }
  };
};

// Step 3: the address automated tests run on.
const environmentStep = () => ({ lede: 'The address TestPilot runs automated cases on, such as QA, Review or Dev. Testing by hand works without it.', html: `
  <form id="env-form" class="setup-step-form">
    <div class="setup-field"><label for="env-url">Address of the test environment</label>
      <input type="text" inputmode="url" id="env-url" autocomplete="off" spellcheck="false" placeholder="https://qa.example.com" value="${esc(setupUi.url ?? setup.appUrl ?? '')}" aria-describedby="env-help" aria-invalid="${Boolean(setupUi.urlError)}">
      <span class="small ${setupUi.urlError ? 'setup-bad' : 'muted'}" id="env-help" role="status">${setupUi.urlError ? `${esc(setupUi.urlError)}.` : 'Saved as APP_URL in .env.e2e. Your test accounts and AI key stay in that file, outside this page.'}</span></div>
    <div class="setup-go"><button type="submit" class="primary big">Save</button><button type="button" class="ghost big" id="env-skip">${setup.appUrl ? 'Cancel' : 'Skip for now'}</button></div>
  </form>` });
const bindEnvironment = () => {
  $('env-url').oninput = (e) => { setupUi.url = e.target.value; };
  $('env-skip').onclick = () => setupNext(setup.appUrl ? null : 3);
  $('env-form').onsubmit = async (e) => {
    e.preventDefault();
    try { await post('/api/setup/environment', { url: $('env-url').value }); } catch (err) { setupUi.urlError = err.message; renderDetail(); $('env-url').focus(); return; }
    await loadSetup(); setupNext();
  };
};

// The add-on, below the steps: a sheet to connect, or what a sync takes from the connected one.
const sheetAddon = () => {
  const ready = !setup.missing.length, on = setupUi.importOn ?? Boolean(overview.sheetImport), status = setupUi.importStatus ?? overview.sheetImport?.status ?? '';
  const statuses = setup.jira?.sites.find(s => s.site === setup.current.site)?.statuses ?? [];
  const options = [...new Set([...statuses, ...(status ? [status] : [])])];
  return `<section class="addon" aria-labelledby="addon-title">
    <div class="addon-head"><div><h2 id="addon-title">Google Sheet add-on</h2><p>For projects that track progress in a sheet. Not part of setup.</p></div><span class="pill${overview.sheetless ? '' : ' ok'}">${overview.sheetless ? 'Optional' : 'Connected'}</span></div>
    ${overview.sheetless ? `<div class="setup-go">${ready ? '<a class="button" href="#/setup/sheet">Connect a sheet</a>' : '<button type="button" disabled>Connect a sheet</button>'}<span class="small faint">${ready ? 'Can also be connected later, in Settings.' : 'Connect Jira first.'}</span></div>`
      : `<div class="addon-import">
        <label class="addon-check"><input type="checkbox" id="import-on" ${on ? 'checked' : ''}><span><b>Import every story assigned to this tester</b><span class="small muted">Each sync reads the sheet, matches the keys in Jira and adds the new stories.</span></span></label>
        <div class="setup-pair"><div class="setup-field"><span class="setup-label">Tester</span><span class="setup-value">${esc(overview.tester)}</span></div>
          <div class="setup-field"><label for="import-status">Jira status</label>${options.length ? `<select id="import-status"><option value="">Choose a status</option>${options.map(n => `<option ${n === status ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : `<input type="text" id="import-status" maxlength="100" autocomplete="off" value="${esc(status)}">`}</div></div>
        <span class="small muted" id="import-said" role="status">${on && !status ? 'Choose the status your tickets have when they\'re ready to test.' : ''}</span></div>
      <p class="small muted"><a class="ext" href="${esc(setup.current.sheetUrl)}" target="_blank" rel="noopener">Open the sheet${icon('external')}</a> · To change its columns or rules, run <code>/setup</code> in Claude Code.</p>`}
  </section>`;
};
const bindSheetAddon = () => {
  const box = $('import-on'), status = $('import-status');
  if (!box) return;
  const save = async () => {
    Object.assign(setupUi, { importOn: box.checked, importStatus: status.value });
    const said = $('import-said');
    if (box.checked && !status.value.trim()) { said.textContent = 'Choose the status your tickets have when they\'re ready to test.'; return; }
    try { await post('/api/setup/sheet-import', { on: box.checked, status: status.value }); await loadOverview(); setupUi.importOn = null; said.textContent = box.checked ? 'Saved. The next sync adds them.' : 'Saved.'; } catch (e) { said.textContent = `${e.message}.`; }
  };
  box.onchange = save; status.onchange = save;
};

const setupTouches = () => {
  const block = (title, rows) => `<div class="touch"><h3>${title}</h3><dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl></div>`;
  return `<aside class="setup-side"><h2>What TestPilot reads and writes</h2><div class="touches">
    ${block('Jira', [['Reads', 'Stories in your list, with their acceptance criteria and attachments'], ['Writes', 'A comment on a story, or a new Bug linked to it, only on Post']])}
    ${block('Test environment', [['Runs', 'The test files prepared for your stories'], ['Uses', 'The test accounts you list in <code>e2e.config.ts</code>']])}
    ${overview.sheetless ? '' : block('Google Sheet', [['Reads', 'The rows of your stories, and the recording rules'], ['Writes', 'Results, only on Post, and your name on a row you collect']])}
  </div><p>Nothing is written to Jira until you review and post the report.</p></aside>`;
};

// --- #/setup/sheet: the link, a scan that drafts the columns and rules, and their review ------------

// The tester's changes to the draft, kept in this browser. A new draft holds the applied ones, so only
// the tester stays.
const setupEdits = () => {
  let e = null;
  try { e = JSON.parse(localStorage.getItem('setup-edits')); } catch { /* storage unavailable */ }
  const { draft } = setup;
  if (e?.scannedAt !== draft.scannedAt) {
    // The sheet may write the name differently than Jira: take the sheet's when it's clearly the same person.
    const mine = overview.tester?.toLowerCase(), same = draft.testers.find(t => t.toLowerCase() === mine) ?? draft.testers.find(t => t.toLowerCase() === mine?.split(' ')[0]);
    e = { scannedAt: draft.scannedAt, tester: e?.tester || same || '', columns: {}, comments: {}, answers: {} };
  }
  return e;
};
const setSetupEdits = (change) => {
  const e = setupEdits(); change(e);
  try { localStorage.setItem('setup-edits', JSON.stringify(e)); } catch { /* storage unavailable */ }
  drawSetupSave();
};
const setupCorrections = (e = setupEdits()) => ({
  columns: Object.entries(e.columns).map(([k, header]) => { const [tab, field] = JSON.parse(k); return { tab, field, header: header || null }; }),
  comments: Object.entries(e.comments).filter(([, c]) => c.trim()).map(([section, comment]) => ({ section, comment: comment.trim() })),
  answers: Object.entries(e.answers).filter(([, a]) => a?.trim()).map(([question, answer]) => ({ question, answer: answer.trim() })),
});

const SHEET_LINK = /^https:\/\/docs\.google\.com\/spreadsheets\/(?:u\/\d+\/)?d\/[A-Za-z0-9_-]{10,}(?:[/?#]|$)/;
const sheetPage = (title, lede, body) => drawSetup(`${setupHead('Google Sheet add-on')}<div class="main-body narrow setup"><a class="small" href="#/setup">Back to the setup</a><h1>${title}</h1><p class="lede">${lede}</p>${body}</div>`);
// The last scan when it didn't give a new draft: shown above the screen it was started from.
const scanFailure = () => {
  const job = lastJob('setup-scan');
  if (job?.state !== 'failed' || setup.draft?.scannedAt > job.startedAt) return '';
  return `<div class="alert alert-bad" role="alert">${icon('alert')}<div><b>Reading the sheet didn't finish.</b> It failed or was stopped, so nothing changed.${saidBy(job)}</div></div>`;
};
const startSetupScan = async (body) => { try { await post('/api/setup/scan', body); sheetToForm = false; await refresh(); } catch (e) { alert(e.message); } };

const renderSheetSetup = (job) => {
  if (setup.missing.length) return sheetPage('Connect a sheet', 'Connect Jira first: the sheet builds on it.', '<div><a class="button primary big" href="#/setup">To the setup</a></div>');
  if (!overview.sheetless) return sheetPage('Sheet connected', 'TestPilot follows its columns and recording rules.', `
    <section class="next done"><h2>${icon('check')} ${esc(setup.current.sheetTabs.join(', ') || 'Your sheet')}</h2><p class="why">Stories you already have get their sheet row on the next sync. In the setup you choose whether a sync also adds the stories on your name.</p>
      <div class="buttons"><a class="button primary big" href="#/setup">Back to the setup</a><a class="button big" href="${esc(setup.current.sheetUrl)}" target="_blank" rel="noopener">${icon('external')} Open the sheet</a></div></section>
    <p class="small muted">To change the columns or rules, run <code>/setup</code> in Claude Code.</p>`);
  if (job) {
    sheetPage(esc(job.title), 'It only reads, and saves nothing yet. You can leave this page: the run goes on.', `
      <div class="log rundlg-log setup-log" id="setup-log" role="log" aria-label="What the run does"></div><div><button type="button" id="setup-stop">${icon('stop')} Stop</button></div>`);
    return followLog(job, refresh);
  }
  if (setup.draft && !sheetToForm) return renderSheetReview();
  const c = setupConn, sheets = c?.sheets;
  sheetPage('Connect a sheet', 'TestPilot reads the sheet and proposes which columns and rules to use. You review them before anything is saved.', `
    ${scanFailure()}
    <form id="setup-form" class="setup-form">
      <div class="setup-field"><label for="setup-url">Sheet link</label>
        <input type="text" inputmode="url" id="setup-url" autocomplete="off" spellcheck="false" placeholder="https://docs.google.com/spreadsheets/d/…" value="${esc(sheetForm.url)}" aria-describedby="setup-why"></div>
      <div class="setup-field"><label for="setup-ranges">Tabs that explain how to record results <span class="muted">(optional)</span></label>
        <textarea id="setup-ranges" rows="3" placeholder="How to test&#10;'Charters'!A1:H30" aria-describedby="setup-ranges-help">${esc(sheetForm.ranges)}</textarea>
        <span class="small muted" id="setup-ranges-help">One tab or range per line. Leave it empty to let TestPilot find them.</span></div>
      <div class="setup-server"><span>Google Sheets</span>${!c || c === 'checking' ? '<span class="small muted" role="status">Checking…</span>' : c.error ? `<span class="small setup-bad">${esc(c.error)}</span>` : connPill(sheets)}<button type="button" class="small-btn quiet" id="setup-check">${icon('refresh')} Check again</button></div>
      ${sheets && sheets !== 'connected' ? `<p class="small muted">${sheets === 'missing' ? 'Add the Google Sheets connector on claude.ai (Settings &gt; Connectors), with an account that can edit your sheet.' : 'Run <code>/mcp</code> in Claude Code, select Google Sheets and sign in with an account that can edit your sheet.'}</p>` : ''}
      <div class="setup-go"><button type="submit" class="primary big" id="setup-go">${icon('review')} Read the sheet</button><span class="small muted" id="setup-why" role="status"></span></div>
      ${setup.draft ? '<div><button type="button" class="linkish" id="setup-review">Back to the review</button></div>' : ''}
    </form>`);
  const check = () => {
    const url = sheetForm.url.trim(), valid = SHEET_LINK.test(url);
    const why = url && !valid ? 'That isn\'t a Google Sheets link. Copy it from the address bar of the sheet.' : !url ? 'Paste the link of the sheet.' : sheets !== 'connected' ? 'Google Sheets isn\'t connected yet.' : '';
    $('setup-url').setAttribute('aria-invalid', String(Boolean(url) && !valid));
    $('setup-why').textContent = why; $('setup-go').disabled = Boolean(why);
  };
  $('setup-url').oninput = (e) => { sheetForm.url = e.target.value; check(); };
  $('setup-ranges').oninput = (e) => { sheetForm.ranges = e.target.value; };
  $('setup-check').onclick = checkConnections;
  $('setup-review')?.addEventListener('click', () => { sheetToForm = false; render(); });
  $('setup-form').onsubmit = (e) => { e.preventDefault(); startSetupScan({ sheetUrl: sheetForm.url, ranges: sheetForm.ranges.split('\n') }); };
  check();
};

const FIELD_LABEL = { storyKey: 'Story key', caseId: 'Case id', testData: 'Test data', expected: 'Expected result', neverWrite: 'Never written', skip: 'Skip rows by',
  'result.state': 'Result: state', 'result.date': 'Result: date', 'result.tester': 'Result: tester', 'result.notes': 'Result: notes', 'result.defect': 'Result: defect' };
const fieldLabel = (f) => FIELD_LABEL[f] ?? f.replace(/^result\./, 'Result: ').replace(/([a-z])([A-Z])/g, '$1 $2').replace(/^./, c => c.toUpperCase());
// A tab's mapping as rows: field, header, and what comes with it. The same order as the draft.
const setupColumns = (columns) => Object.entries(columns).flatMap(([field, v]) =>
  field === 'result' ? Object.entries(v ?? {}).map(([f, h]) => ({ field: `result.${f}`, header: h ?? '' }))
  : field === 'neverWrite' ? []
  : field === 'skip' ? [{ field, header: v?.column ?? '', extra: v?.testWhen ? `Tested when it says "${v.testWhen}"` : '' }]
  : [{ field, header: v ?? '' }]);
// context.md in its parts: the title block, then one per "## " heading.
const ruleSections = (md) => md.split(/^(?=## )/m).map(part => {
  const m = part.match(/^## (.*)\n?([\s\S]*)$/);
  return m ? { title: m[1].trim(), body: m[2] } : { title: null, body: part };
});
const withProposed = (html) => html.replace(/(<b>|<code>)?\(proposed\)(<\/b>|<\/code>)?/gi, '<span class="pill warn">Proposed</span>');
const changeBox = (section, e) => {
  const value = e.comments[section] ?? '';
  return `<details class="setup-change"${value ? ' open' : ''}><summary>Change this</summary>
    <textarea class="answer" rows="2" data-comment="${esc(section)}" aria-label="What should change in ${esc(section)}?" placeholder="What should change?">${esc(value)}</textarea></details>`;
};

const renderSheetReview = () => {
  const d = setup.draft, e = setupEdits();
  const wrong = new Set(d.columnProblems.map(p => JSON.stringify([p.tab, p.field])));
  sheetPage('Review the sheet', `Read ${esc(fmt(d.scannedAt))} from <a href="${esc(d.form.sheetUrl)}" target="_blank" rel="noopener">your sheet</a>. Nothing is saved yet.`, `
    ${scanFailure()}
    ${d.outdated ? `<div class="alert alert-warn">${icon('alert')}<div><b>The setup changed since this draft was made.</b> Make a new one before you save.<div class="buttons"><button type="button" data-setup-form>Back to the form</button></div></div></div>` : ''}
    ${d.notes ? `<div class="alert alert-info">${icon('info')}<div>${inline(d.notes)}</div></div>` : ''}
    <section aria-labelledby="setup-who"><div class="sec-head"><h2 id="setup-who">Tester</h2></div>
      <div class="setup-card">
        <div class="setup-field"><label for="setup-tester">Your name in the sheet</label>
          <input type="text" id="setup-tester" list="setup-testers" autocomplete="off" maxlength="100" value="${esc(e.tester)}" aria-describedby="setup-tester-help">
          <datalist id="setup-testers">${d.testers.map(t => `<option value="${esc(t)}"></option>`).join('')}</datalist>
          ${d.testers.length ? `<div class="chips" role="group" aria-label="Names in the sheet">${d.testers.slice(0, 12).map(t => `<button type="button" class="chip" data-tester="${esc(t)}">${esc(t)}</button>`).join('')}</div>` : ''}
          <span class="small muted" id="setup-tester-help">Exactly as the sheet writes it. Jira reports use it too.</span></div>
      </div></section>
    ${d.openQuestions.length ? `<section aria-labelledby="setup-questions-title"><div class="sec-head"><h2 id="setup-questions-title">Open questions</h2><span class="small faint">${plural(d.openQuestions.length, 'question')}</span></div>
      <div class="questions-list" id="setup-questions">${d.openQuestions.map((q, i) => questionCard(q, i, e.answers[qText(q)] ?? '')).join('')}</div></section>` : ''}
    <section aria-labelledby="setup-columns"><div class="sec-head"><h2 id="setup-columns">Columns</h2><span class="small muted">Which header holds what</span></div>
      ${d.config.sheet.tabs.map(tab => `<div class="setup-card"><h3>${esc(tab.title)}</h3>
        <div class="setup-map">${setupColumns(tab.columns).map(({ field, header, extra }) => {
          const id = JSON.stringify([tab.title, field]), value = e.columns[id] ?? header;
          const options = [...new Set([...d.headers[tab.title].filter(h => h.trim()), ...(header ? [header] : [])])];
          return `<label class="setup-col"><span>${esc(fieldLabel(field))}${extra ? `<span class="small muted">${esc(extra)}</span>` : ''}${wrong.has(id) ? `<span class="small setup-bad">"${esc(header)}" isn't in this tab</span>` : ''}</span>
            <select data-col="${esc(id)}" data-was="${esc(header)}"><option value="">Not in the sheet</option>${options.map(h => `<option value="${esc(h)}" ${h === value ? 'selected' : ''}>${esc(h)}</option>`).join('')}</select></label>`;
        }).join('')}</div>
        ${tab.columns.neverWrite?.length ? `<p class="small muted">Never written: ${esc(tab.columns.neverWrite.join(', '))}</p>` : ''}
        ${d.columnProblems.some(p => p.tab === tab.title && p.field === 'neverWrite') ? '<p class="small setup-bad">A column that is never written isn\'t in this tab: say below what it should be.</p>' : ''}
        ${changeBox(`Columns of ${tab.title}`, e)}</div>`).join('')}</section>
    <section aria-labelledby="setup-rules"><div class="sec-head"><h2 id="setup-rules">Recording rules</h2><span class="small muted">"Proposed" means the sheet doesn't say it</span></div>
      <div class="setup-card"><h3>Read as instructions</h3>
        ${d.config.instructions.ranges.length ? `<ul class="plain">${d.config.instructions.ranges.map(x => `<li><code>${esc(x)}</code></li>`).join('')}</ul>` : '<p class="small muted">No instructions found in the sheet: every rule below is a proposal.</p>'}
        ${changeBox('Instruction ranges', e)}</div>
      ${ruleSections(d.contextMd).filter(s => s.title).map(s => `<div class="setup-card"><h3>${withProposed(inline(s.title))}</h3><div class="md">${withProposed(markdown(s.body))}</div>${changeBox(s.title, e)}</div>`).join('')}</section>
    <section class="next" id="setup-save" aria-label="Save the setup"></section>`);
  const tester = $('setup-tester');
  tester.oninput = () => setSetupEdits(x => { x.tester = tester.value; });
  detailEl.querySelectorAll('[data-tester]').forEach(b => b.onclick = () => { tester.value = b.dataset.tester; tester.oninput(); });
  detailEl.querySelectorAll('[data-col]').forEach(s => s.onchange = () => setSetupEdits(x => { if (s.value === s.dataset.was) delete x.columns[s.dataset.col]; else x.columns[s.dataset.col] = s.value; }));
  detailEl.querySelectorAll('[data-comment]').forEach(t => t.oninput = () => setSetupEdits(x => { x.comments[t.dataset.comment] = t.value; }));
  detailEl.querySelectorAll('[data-setup-form]').forEach(b => b.onclick = setupBackToForm);
  if (d.openQuestions.length) bindQuestions($('setup-questions'), d.openQuestions, () => setupEdits().answers, (all) => setSetupEdits(x => { x.answers = all; }), () => {});
  drawSetupSave();
};
const setupBackToForm = () => { sheetToForm = true; render(); };

const drawSetupSave = () => {
  const box = $('setup-save');
  if (!box) return;
  const d = setup.draft, e = setupEdits(), c = setupCorrections(e);
  const n = c.columns.length + c.comments.length + c.answers.length;
  const busy = overview.jobs.some(j => j.state === 'running' && ![QA_JOB, 'LOOKUP', 'SIGN-IN'].includes(j.key));
  const proposed = /\(proposed\)/i.test(d.contextMd);
  const why = d.outdated ? 'Make a new draft first.' : n ? 'Apply your changes first.' : d.openQuestions.length ? 'Answer the open questions first.'
    : d.columnProblems.length ? 'Correct the columns that aren\'t in the sheet first.' : !e.tester.trim() ? 'Choose the tester first.' : busy ? 'Wait for the run to finish.' : '';
  // Redrawn while the tester types: only when something changed, so the buttons keep their focus.
  const key = JSON.stringify([n, why, busy]);
  if (box.dataset.state === key) return;
  box.dataset.state = key;
  box.innerHTML = `
    <h2>${n ? `${plural(n, 'change')} to apply` : why ? 'Not ready to save yet' : 'Ready to save'}</h2>
    <p class="why" role="status">${n ? 'Your changes go into the columns and the rules together, so the sheet is read once more.' : why ? esc(why) : `Later runs follow this setup.${proposed ? ' Saving accepts the proposed rules.' : ''}`}</p>
    <div class="buttons">
      ${n ? `<button type="button" class="primary big" id="setup-apply" ${busy ? 'disabled' : ''}>${icon('refresh')} Apply ${plural(n, 'change')}</button>` : ''}
      <button type="button" class="${n ? '' : 'primary '}big" id="setup-save-go" ${why ? 'disabled' : ''}>${icon('check')} Connect the sheet</button>
      <button type="button" class="ghost big" id="setup-back">Back to the form</button></div>`;
  $('setup-back').onclick = setupBackToForm;
  const apply = $('setup-apply');
  if (apply) apply.onclick = () => startSetupScan({ scannedAt: d.scannedAt, corrections: setupCorrections() });
  $('setup-save-go').onclick = async () => {
    const { tester } = setupEdits();
    try {
      await post('/api/setup/save', { scannedAt: d.scannedAt, tester });
      try { localStorage.removeItem('setup-edits'); } catch { /* storage unavailable */ }
      await refresh();
    } catch (err) { alert(err.message); }
  };
};

// --- Routing: #/ is the inbox, #/setup the setup (and /sheet its add-on), #/SHOP-123 a ticket, and /run, /manual[/TC01], /report its screens ---

const loadOverview = async () => { overview = await api('/api/overview'); renderNotice(); renderFooter(); };
const loadStory = async (key) => {
  if (!key) { story = null; return; }
  try { story = await api(`/api/stories/${key}`); } catch {
    // On the move list but never collected here: a details page from the Jira check alone.
    const move = overview.jira?.toMove?.find(m => m.key === key);
    story = move ? { key, notCollected: true, move, jobs: [] } : null;
  }
};
const render = () => {
  document.body.classList.toggle('has-story', Boolean(story) && !story.notCollected);
  document.body.classList.toggle('setup-view', view === 'setup');
  document.body.classList.toggle('story-view', Boolean(story) || view === 'setup');
  renderInbox(); renderDetail(); renderSide();
};
const parseHash = () => {
  const [key, screen, id] = location.hash.replace(/^#\/?/, '').split('/');
  if (key === 'setup') return { key: null, view: 'setup', caseId: screen === 'sheet' ? 'sheet' : null };
  return { key: key || null, view: ['run', 'manual', 'report'].includes(screen) ? screen : 'overview', caseId: screen === 'manual' ? decodeURIComponent(id ?? '') || null : null };
};
const route = async () => {
  const h = parseHash();
  if (h.key !== story?.key) { sideTab = null; manualDrafts.clear(); skipFor = null; noRetestFor = null; finishFor = null; }
  if (nextSideTab) { sideTab = nextSideTab; nextSideTab = null; }
  view = h.view; viewCase = h.caseId;
  if (!overview) await loadOverview();
  await loadStory(h.key);
  if (view === 'setup') await openSetup(); else closeSetup();
  render();
};
const refresh = async () => { await loadOverview(); await loadStory(story?.key); if (view === 'setup') await loadSetup(); render(); };
window.addEventListener('hashchange', route);
// Keep the panes current while jobs run; leave a streaming log alone.
setInterval(async () => {
  if (document.hidden) return;
  const before = JSON.stringify(overview?.jobs);
  await loadOverview();
  const streaming = view === 'run' || (view === 'overview' && sideTab === 'activity');
  if (JSON.stringify(overview.jobs) !== before) { if (streaming) renderInbox(); else { await loadStory(story?.key); if (view === 'setup') await loadSetup(); render(); } }
}, 5000);

// Keys: / searches the inbox, [ and ] fold it to the rail and back; the manual runner adds its own.
document.addEventListener('keydown', (e) => {
  if (document.querySelector('dialog[open]')) return;
  const typing = Boolean(e.target.closest?.('input, textarea, select, [contenteditable="true"]'));
  if (view === 'manual' && story?.cases && runnerKey(e, typing)) return;
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === '/') { e.preventDefault(); if (collapsed) setCollapsed(false); $('search')?.focus(); }
  else if (e.key === '[' && !collapsed) setCollapsed(true);
  else if (e.key === ']' && collapsed) setCollapsed(false);
});
route();
