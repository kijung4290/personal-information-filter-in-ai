const { TYPES, detect, tagFor, clean } = globalThis.PromptShieldDetector;
const { hasher } = globalThis.PromptShieldHash;
const $ = (id) => document.getElementById(id);

const DEFAULTS = { off: [], sensitiveAlone: false, allowSend: true, showBadge: true, theme: 'auto' };
const settings = await chrome.storage.local.get(DEFAULTS);
let vault = null;

const editable = () => {
  for (const id of ['custom', 'word', 'add', 'drop', 'clear']) $(id).disabled = !vault;
};
editable(); // 등록한 말을 읽기 전에 고치면 예전 목록을 덮어쓰게 된다

// ── 테마 적용 (낮/밤/자동) ──
const darkMedia = matchMedia('(prefers-color-scheme: dark)');
const THEME_LABELS = { auto: '자동', light: '낮', dark: '밤' };
function applyTheme(mode) {
  settings.theme = mode;
  const dark = mode === 'dark' || (mode === 'auto' && darkMedia.matches);
  document.body.classList.toggle('night-mode', dark);
  $('themeToggle').textContent = THEME_LABELS[mode] ?? '자동';
}
applyTheme(settings.theme);
darkMedia.addEventListener('change', () => { if (settings.theme === 'auto') applyTheme('auto'); });
$('themeToggle').addEventListener('click', async () => {
  const next = settings.theme === 'auto' ? 'dark' : settings.theme === 'dark' ? 'light' : 'auto';
  applyTheme(next);
  await chrome.storage.local.set({ theme: next });
  say(`화면 모드를 ‘${THEME_LABELS[next]}’으로 바꿨습니다`);
});

// ── 세그먼트 탭 전환 ──
for (const btn of document.querySelectorAll('.seg-btn')) {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    for (const b of document.querySelectorAll('.seg-btn')) {
      const on = b.dataset.tab === tab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    }
    for (const panel of document.querySelectorAll('.tab-panel')) {
      panel.hidden = panel.dataset.panel !== tab;
    }
    if (tab === 'sandbox') runSandbox();
  });
}

// ── 찾을 정보(12종) 클레이 체크박스 ──
const TYPE_IDS = Object.keys(TYPES).filter((id) => id !== 'custom');
for (const id of TYPE_IDS) {
  const { label, hard } = TYPES[id];
  const box = Object.assign(document.createElement('input'), {
    type: 'checkbox',
    className: 'clay-check',
    value: id,
    checked: !settings.off.includes(id),
  });
  const name = Object.assign(document.createElement('span'), { className: 'type-name', textContent: label });
  const row = Object.assign(document.createElement('label'), { className: 'type-item' });
  row.append(box, name);
  if (hard) row.append(Object.assign(document.createElement('span'), { className: 'hard-dot', title: '고위험 필수 가림' }));
  $('types').append(row);
}

$('allowSend').checked = settings.allowSend;
$('sensitiveAlone').checked = settings.sensitiveAlone;
$('showBadge').checked = settings.showBadge !== false;

function updateSummary() {
  const onCount = document.querySelectorAll('#types input:checked').length;
  const badge = $('activeSummary');
  badge.textContent = `${onCount}/${TYPE_IDS.length} 보호`;
  badge.className = `badge num ${onCount === 0 ? 'badge-red' : onCount < TYPE_IDS.length ? 'badge-yellow' : 'badge-green'}`;
}
updateSummary();

let timer;
function say(text, bad = false) {
  $('saved').textContent = text;
  $('saved').className = bad ? 'bad' : '';
  clearTimeout(timer);
  if (!bad) timer = setTimeout(() => { $('saved').textContent = ''; }, 2000);
}

const show = () => {
  $('count').textContent = vault.allow.length;
  $('customCount').textContent = `${vault.custom.length}개`;
};

for (const pause of [0, 300, 1000]) {
  await new Promise((r) => setTimeout(r, pause));
  vault = await chrome.runtime.sendMessage({ type: 'open' }).catch(() => null);
  if (vault) break;
}
editable();
if (vault) {
  $('custom').value = vault.custom.join('\n');
  show();
} else {
  say('등록한 말을 읽지 못해 전송을 막고 있습니다. 크롬을 다시 시작해도 같으면 아래 단추로 비워 주세요.', true);
  $('reset').hidden = false;
}
if (vault?.lost) {
  say('저장해 둔 말을 읽을 수 없어 비웠습니다. 다시 등록해 주세요.', true);
  chrome.runtime.sendMessage({ type: 'seen' }).catch(() => {});
}

async function saveToggles() {
  const off = [...document.querySelectorAll('#types input:not(:checked)')].map((b) => b.value);
  settings.off = off;
  settings.allowSend = $('allowSend').checked;
  settings.sensitiveAlone = $('sensitiveAlone').checked;
  settings.showBadge = $('showBadge').checked;
  updateSummary();
  await chrome.storage.local.set({
    off,
    allowSend: settings.allowSend,
    sensitiveAlone: settings.sensitiveAlone,
    showBadge: settings.showBadge,
  });
  say('저장했습니다');
  runSandbox();
}

/** 등록한 말은 background.js만 저장한다. */
async function change(message, done) {
  const answer = await chrome.runtime.sendMessage(message).catch(() => null);
  if (!answer) { say('저장하지 못했습니다.', true); return; }
  vault = answer;
  show();
  say(done);
  runSandbox();
}

document.addEventListener('change', ({ target }) => {
  if (target.type !== 'checkbox') return;
  saveToggles();
});

$('presetAll').addEventListener('click', () => {
  for (const box of document.querySelectorAll('#types input')) box.checked = true;
  saveToggles();
});
$('presetHard').addEventListener('click', () => {
  for (const box of document.querySelectorAll('#types input')) box.checked = !!TYPES[box.value]?.hard;
  saveToggles();
});

// 적자마자 창을 닫아도 남도록 기다리지 않고 저장한다
$('custom').addEventListener('input', () => {
  if (!vault) return;
  const list = [...new Set($('custom').value.split('\n').map((t) => t.trim()).filter(Boolean))];
  change({ type: 'custom', custom: list }, '저장했습니다');
});

$('reset').addEventListener('click', async () => {
  if (await chrome.runtime.sendMessage({ type: 'reset' }).catch(() => null)) location.reload();
  else say('비우지 못했습니다. 확장을 지우고 다시 설치해 주세요.', true);
});

const mark = () => {
  const word = clean($('word').value).trim();
  return word && vault ? hasher(vault.secret)(word) : null;
};

$('exception').addEventListener('submit', async (event) => {
  event.preventDefault();
  const hash = mark();
  if (hash) {
    await change({ type: 'allow', hash }, '추가했습니다');
    $('word').value = '';
  }
});

$('drop').addEventListener('click', async () => {
  const hash = mark();
  if (!hash) return;
  if (!vault.allow.includes(hash)) { say('등록되지 않은 말입니다.', true); return; }
  await change({ type: 'disallow', hash }, '뺐습니다');
  $('word').value = '';
});

$('clear').addEventListener('click', () => change({ type: 'clear' }, '모두 지웠습니다'));

// ── 로컬 미리 시험(샌드박스) ──
const SAMPLE_TEXT = '성명: 김민수 (남, 74세)\n연락처: 010-2345-6789\n주민등록번호: 520418-1234567\n김민수 어르신은 장기요양 3등급이며 치매 돌봄 계획이 필요합니다.';
function runSandbox() {
  const text = $('sandboxInput').value;
  const badges = $('sandboxBadges');
  const maskedBox = $('sandboxMasked');
  const countEl = $('sandboxCount');
  const copyBtn = $('copyMasked');
  badges.replaceChildren();

  if (!text.trim()) {
    badges.append(Object.assign(document.createElement('span'), { className: 'empty-msg', textContent: '문장을 입력하면 잡힌 항목이 여기에 표시됩니다.' }));
    maskedBox.textContent = '변환된 글이 여기에 표시됩니다.';
    countEl.textContent = '대기 중';
    countEl.className = 'badge badge-green num';
    copyBtn.hidden = true;
    return;
  }

  const hashFn = vault ? hasher(vault.secret) : null;
  const allowSet = vault ? new Set(vault.allow) : null;
  const found = detect(text, {
    off: settings.off,
    sensitiveAlone: settings.sensitiveAlone,
    custom: vault ? vault.custom : [],
    allowed: (v) => !!(hashFn && allowSet?.size && allowSet.has(hashFn(v))),
  });

  if (!found.length) {
    badges.append(Object.assign(document.createElement('span'), { className: 'empty-msg', textContent: '현재 설정에서는 검출된 개인정보가 없습니다.' }));
    maskedBox.textContent = text;
    countEl.textContent = '안전 (0건)';
    countEl.className = 'badge badge-green num';
    copyBtn.hidden = true;
    return;
  }

  const book = new Map();
  [...found].filter((s) => s.type !== 'sensitive').sort((a, b) => (b.value.length > 2) - (a.value.length > 2)).forEach((s) => tagFor(s, book));
  let masked = text;
  for (const s of [...found].reverse()) {
    if (s.type === 'sensitive') continue;
    masked = masked.slice(0, s.start) + tagFor(s, book) + masked.slice(s.end);
  }

  const seen = new Set();
  for (const s of found) {
    const key = `${s.type}:${s.value}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const tone = TYPES[s.type]?.hard || s.type === 'custom' ? 'red' : s.type === 'sensitive' ? 'yellow' : 'blue';
    badges.append(Object.assign(document.createElement('span'), {
      className: `badge badge-${tone}`,
      textContent: `${TYPES[s.type].label}: ${s.value}`,
    }));
  }

  countEl.textContent = `${seen.size}건 발견`;
  countEl.className = `badge num ${found.some((s) => TYPES[s.type]?.hard) ? 'badge-red' : 'badge-yellow'}`;
  maskedBox.textContent = masked;
  copyBtn.hidden = false;
}

$('sandboxInput').addEventListener('input', runSandbox);
$('fillSample').addEventListener('click', () => {
  $('sandboxInput').value = SAMPLE_TEXT;
  runSandbox();
});
$('clearSample').addEventListener('click', () => {
  $('sandboxInput').value = '';
  runSandbox();
});
$('copyMasked').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText($('sandboxMasked').textContent);
    say('가린 글을 복사했습니다');
  } catch {
    say('복사하지 못했습니다.', true);
  }
});
