const ui = globalThis.PromptShieldLocale, { t } = ui;
const { TYPES, clean } = globalThis.PromptShieldDetector, { hasher } = globalThis.PromptShieldHash;
const $ = (id) => document.getElementById(id);
const { defaults, policy } = globalThis.PromptShieldReview;
const settings = await chrome.storage.local.get({ ...defaults, badgePosition: 'br' });
const renderPage = ui.bindPage();
ui.set(settings.language);
renderPage();
$('language').value = ui.language;
if (await chrome.tabs.getCurrent()) document.body.classList.add('tab'); // 팝업이 아니라 설정 탭으로 열렸을 때
$('version').textContent = 'v' + chrome.runtime.getManifest().version;
let vault = null; const editable = () => { for (const id of ['custom', 'word', 'add', 'drop', 'clear']) $(id).disabled = !vault; };
editable(); // 등록한 말을 읽기 전에 고치면 예전 목록을 덮어쓰게 된다

for (const [id, { label }] of Object.entries(TYPES)) {
  if (['custom', 'careId', 'caseId'].includes(id)) continue;
  const box = Object.assign(document.createElement('input'), { type: 'checkbox', value: id, checked: !settings.off.includes(id) });
  const row = document.createElement('label'); row.append(box, t(label)); $('types').append(row);
}
function drawSettings() {
  const effective = policy(settings);
  document.querySelector('input[name=mode][value=' + settings.mode + ']').checked = true;
  $('allowSend').checked = effective.allowSend; $('allowSend').disabled = effective.strict;
  $('sensitiveAlone').checked = effective.sensitiveAlone; $('sensitiveAlone').disabled = effective.welfare;
  for (const id of ['aiFilter', 'fileReview', 'showBadge', 'countStats']) $(id).checked = settings[id];
  for (const box of document.querySelectorAll('#types input')) {
    box.checked = !effective.off.includes(box.value);
    box.disabled = effective.strict || (effective.welfare && box.value === 'sensitive');
  }
  $('typeCount').textContent = (12 - effective.off.length + (effective.welfare ? 2 : 0)) + t('종');
  $('description').textContent = effective.strict ? t('모든 종류를 검사합니다. 예외 등록을 무시하고, 검사가 불완전한 파일도 차단합니다.') :
    effective.welfare ? t('사례·요양번호, 건강·수급 정보를 추가로 보호합니다. 이 정보는 그대로 보낼 수 없습니다.') :
    t('건강·수급 정보는 기본적으로 이름 등 식별 정보와 함께 있을 때 알립니다.');
}
drawSettings();

function drawPosition(value) {
  settings.badgePosition = value;
  $('badgePosition').value = Array.isArray(value) ? 'custom' : value;
}
drawPosition(settings.badgePosition);
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.badgePosition) drawPosition(changes.badgePosition.newValue ?? 'br');
  let changed = false;
  for (const k of ['aiFilter', 'fileReview', 'disabledSites']) {
    if (changes[k]) { settings[k] = changes[k].newValue ?? defaults[k]; changed = true; }
  }
  if (changed) { drawSettings(); checkTab(); }
});
$('badgePosition').onchange = async event => {
  try {
    await chrome.storage.local.set({ badgePosition: event.target.value });
    say(t('저장했습니다'));
  } catch {
    drawPosition(settings.badgePosition);
    say(t('저장하지 못했습니다.'), true);
  }
};

let timer;
function say(text, bad = false) { $('saved').textContent = text; $('saved').className = bad ? 'bad' : ''; clearTimeout(timer); if (!bad) timer = setTimeout(() => { $('saved').textContent = ''; }, 2000); }
const show = () => { $('count').textContent = vault.allow.length; };
for (const pause of [0, 300, 1000]) {
  await new Promise((r) => setTimeout(r, pause)); vault = await chrome.runtime.sendMessage({ type: 'open' }).catch(() => null); if (vault) break;
}
editable();
if (vault) { $('custom').value = vault.custom.join('\n'); show(); } else { say(t('등록한 말을 읽지 못해 전송을 막고 있습니다. 크롬을 다시 시작해도 같으면 아래 단추로 비워 주세요.'), true); $('reset').hidden = false; }
if (vault?.lost) { say(t('저장해 둔 말을 읽을 수 없어 비웠습니다. 다시 등록해 주세요.'), true); chrome.runtime.sendMessage({ type: 'seen' }).catch(() => {}); }

/** 등록한 말은 background.js만 저장한다. */
async function change(message, done) {
  const answer = await chrome.runtime.sendMessage(message).catch(() => null);
  if (!answer) { say(t('저장하지 못했습니다.'), true); return; }
  vault = answer; show(); say(done);
}
document.addEventListener('change', async ({ target }) => {
  if (target.closest('#choices, #basicSites')) return;
  if (target.name === 'mode') settings.mode = target.value;
  else if (target.closest('#types')) {
    settings.off = settings.off.filter((type) => type !== target.value);
    if (!target.checked) settings.off.push(target.value);
  } else if (target.type === 'checkbox' && Object.hasOwn(defaults, target.id)) settings[target.id] = target.checked;
  else return;
  drawSettings();
  const { off, allowSend, sensitiveAlone } = settings;
  const patch = target.name === 'mode' ? { mode: settings.mode } :
    ['aiFilter', 'fileReview', 'countStats', 'showBadge'].includes(target.id) ? { [target.id]: target.checked } : { off, allowSend, sensitiveAlone };
  try { await chrome.storage.local.set(patch); say(t('저장했습니다')); if (['aiFilter', 'fileReview'].includes(target.id)) { await new Promise((r) => setTimeout(r, 40)); await checkTab(); } } catch { say(t('저장하지 못했습니다. 창을 다시 여세요.'), true); }
});
// 적자마자 창을 닫아도 남도록 기다리지 않고 저장한다
$('custom').addEventListener('input', () => {
  if (!vault) return;
  const words = [...new Set($('custom').value.split('\n').map((t) => t.trim()).filter(Boolean))];
  const custom = words.filter((t) => clean(t).trim().length >= 2);
  change({ type: 'custom', custom }, custom.length < words.length ? t('두 글자 이상인 말만 저장했습니다.') : t('저장했습니다'));
});
$('reset').addEventListener('click', async () => { if (await chrome.runtime.sendMessage({ type: 'reset' }).catch(() => null)) location.reload(); else say(t('비우지 못했습니다. 확장을 지우고 다시 설치해 주세요.'), true); });

const mark = () => { const word = clean($('word').value).trim(); return word && vault ? hasher(vault.secret)(word) : null; };
$('exception').addEventListener('submit', async (event) => { event.preventDefault(); const hash = mark(); if (hash) { await change({ type: 'allow', hash }, t('추가했습니다')); $('word').value = ''; } });
$('drop').addEventListener('click', async () => { const hash = mark(); if (!hash) return; if (!vault.allow.includes(hash)) { say(t('등록되지 않은 말입니다.'), true); return; } await change({ type: 'disallow', hash }, t('뺐습니다')); $('word').value = ''; });
$('clear').addEventListener('click', () => change({ type: 'clear' }, t('모두 지웠습니다')));

const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });
let active;
const send = (message) => active?.id != null ? chrome.tabs.sendMessage(active.id, message, { frameId: 0 }).catch(() => null) : null;
let session;
async function checkTab() {
  [active] = await chrome.tabs.query({ active: true, currentWindow: true });
  session = await send({ type: 'status' });
  $('state').className = session?.ready && !session.disabled && ((session.aiFilter && session.editor) || (!session.aiFilter && session.fileReview)) ? 'ready' : '';
  $('state').textContent = !session ? t('지원 사이트 탭에서 열거나 새로고침하세요.') :
    session.disabled ? t('이 사이트는 보호가 꺼져 있습니다.') :
    !session.aiFilter && !session.fileReview ? t('AI 필터와 파일 검토가 모두 꺼져 있습니다.') :
    !session.ready ? t('보호 상태를 확인할 수 없습니다. 탭을 새로고침하세요.') :
    !session.aiFilter ? t('현재 탭에서 파일 검토만 켜져 있습니다.') :
    !session.editor ? t('현재 탭에서 입력칸을 찾지 못했습니다.') :
    session.fileReview ? t('현재 탭에서 입력칸 검사 중') : t('현재 탭에서 AI 필터만 켜져 있습니다.');
  $('availability').textContent = session?.count ? (ui.english ? `Linked placeholders: ${session.count} · Reloading this tab clears them.` : `연결된 가명 ${session.count}개 · 이 탭을 새로고침하면 지워집니다.`) : t('현재 대화에서 가린 글을 적용하거나 복사하면 복원할 수 있습니다.');
  $('restore').disabled = $('forget').disabled = !session?.count;
}
function erase() { $('original').value = ''; $('result').hidden = true; }
$('reply').oninput = erase;
$('erase').onclick = () => { erase(); $('reply').value = ''; };
$('restore').onclick = async () => {
  erase();
  const text = $('reply').value;
  const data = await send({ type: 'restore', text, generation: session?.generation });
  if (!data?.count || text !== $('reply').value) { say(t('이 대화와 일치하는 가명이 없습니다.'), true); return; }
  $('result').hidden = false; $('original').value = data.result;
  say((ui.english ? `Restored matches: ${data.count}` : `${data.count}곳을 복원했습니다.`));
};
$('forget').onclick = async () => {
  $('erase').click();
  if (await send({ type: 'forget' })) say(t('대화 연결을 지웠습니다.'));
  await checkTab();
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText($('original').value); say(t('복원한 글을 복사했습니다.')); }
  catch { $('original').select(); say(t('선택한 글을 직접 복사하세요.'), true); }
};
$('openFiles').onclick = () => chrome.runtime.sendMessage({ type: 'filesPage' });

async function drawStats() {
  const { stats = {} } = await chrome.storage.local.get('stats'), now = new Date().toLocaleDateString('sv-SE');
  const day = stats.day?.date === now ? stats.day : {}, month = stats.month?.date === now.slice(0, 7) ? stats.month : {};
  $('totals').replaceChildren();
  for (const [label, n] of [[t('오늘 차단'), day.blocked], [t('이번 달 가림'), month.masks], [t('이번 달 파일'), month.files]]) {
    const cell = el('div', label); cell.append(el('b', (n || 0).toLocaleString())); $('totals').append(cell);
  }
  $('distribution').replaceChildren();
  for (const [type, n] of Object.entries(month.types ?? {}).sort((a, b) => b[1] - a[1])) {
    const row = document.createElement('div'); row.className = 'meter'; row.append(el('span', t(TYPES[type].label)), el('b', n + t('건'))); $('distribution').append(row);
  }
  if (!$('distribution').children.length) $('distribution').append(el('p', t('이번 달 기록이 없습니다.')));
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.stats && !$('stats').hidden) drawStats();
});
$('clearStats').onclick = async () => {
  const ok = await chrome.runtime.sendMessage({ type: 'stats', kind: 'clear' });
  await drawStats();
  say(ok ? t('통계를 지웠습니다.') : t('통계를 지우지 못했습니다.'), !ok);
};
const origins = chrome.runtime.getManifest().optional_host_permissions;
async function drawSites() {
  $('basicSites').replaceChildren();
  for (const [name, hosts] of [['ChatGPT', ['chatgpt.com', 'chat.openai.com']], ['Claude', ['claude.ai']], ['Gemini', ['gemini.google.com']]]) {
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: !hosts.some((h) => settings.disabledSites.includes(h)) });
    const row = document.createElement('label');
    row.append(box, name); $('basicSites').append(row);
    box.onchange = async () => {
      const disabledSites = settings.disabledSites.filter((h) => !hosts.includes(h));
      if (!box.checked) disabledSites.push(...hosts);
      try {
        await chrome.storage.local.set({ disabledSites }); settings.disabledSites = disabledSites;
        say(name + (box.checked ? t(' 보호를 켰습니다.') : t(' 보호를 껐습니다.')));
        await checkTab();
      } catch { box.checked = !box.checked; say(t('사이트 설정을 저장하지 못했습니다.'), true); }
    };
  }
  const enabled = await chrome.runtime.sendMessage({ type: 'sites' }).catch(() => null);
  $('choices').replaceChildren();
  if (!Array.isArray(enabled)) { say(t('사이트 설정을 읽지 못했습니다.'), true); return; }
  for (const [name, indexes] of [['Copilot', [0]], ['Perplexity', [1, 2]], ['Google AI Studio', [3]], ['NotebookLM', [4]], ['Grok', [5]]]) {
    const hosts = indexes.map((i) => origins[i]);
    const box = Object.assign(document.createElement('input'), { type: 'checkbox', checked: hosts.every((h) => enabled.includes(h)) });
    const row = document.createElement('label');
    row.append(box, name, el('small', new URL(hosts[0]).hostname)); $('choices').append(row);
    box.onchange = async () => {
      box.disabled = true;
      try {
        const ok = await (box.checked ? chrome.permissions.request({ origins: hosts }) : chrome.permissions.remove({ origins: hosts }));
        say(ok ? t('변경했습니다. 해당 탭을 새로고침하세요.') : t('권한 변경이 취소되었습니다.'), !ok);
      } catch { say(t('권한을 변경하지 못했습니다.'), true); }
      await drawSites();
    };
  }
}
for (const button of document.querySelectorAll('nav button')) button.onclick = () => {
  const view = button.dataset.view;
  for (const tab of document.querySelectorAll('nav button')) tab.setAttribute('aria-pressed', String(tab === button));
  for (const section of document.querySelectorAll('section')) section.hidden = section.id !== view;
  if (view === 'stats') drawStats();
  if (view === 'sites') drawSites();
  if (view === 'work') checkTab(); else $('erase').click();
};
await checkTab();

function setLanguage(value) {
  ui.set(value);
  $('language').value = ui.language;
  renderPage();
  for (const box of document.querySelectorAll('#types input')) {
    box.nextSibling.data = t(TYPES[box.value].label);
  }
  drawSettings();
  if (!$('saved').classList.contains('bad')) $('saved').textContent = '';
  $('totals').replaceChildren();
  $('distribution').replaceChildren();
  checkTab();
  if (!$('stats').hidden) drawStats();
}
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.language) setLanguage(changes.language.newValue);
});
$('language').disabled = false;
$('language').onchange = async () => {
  try {
    await chrome.storage.local.set({ language: $('language').value });
  } catch {
    $('language').value = ui.language;
    say(t('저장하지 못했습니다.'), true);
  }
};
