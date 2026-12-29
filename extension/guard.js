// 전송 막이 본체(격리된 세계). 전송 버튼·엔터, 붙여넣기, 파일, 나가는 요청을 검사한다.
// 입력한 글과 찾은 값은 이 탭의 메모리에만 두고 저장하지 않는다. 등록한 말은 background.js가 암호화해 둔다.
(() => {
  const ui = globalThis.PromptShieldLocale, { t } = ui;
  const { TYPES, detect, tagFor, clean } = globalThis.PromptShieldDetector;
  const { readFile } = globalThis.PromptShieldFiles;
  const { hasher } = globalThis.PromptShieldHash;
  const { defaults, policy, mayPass, plan, replace, restore, rememberTags, record } = globalThis.PromptShieldReview;
  const { ask, toast, isOpen, status, close: closeDialog } = globalThis.PromptShieldDialog;

  const EDITOR = 'textarea, [contenteditable="true"], [contenteditable=""], [contenteditable="plaintext-only"]';
  const SEND = /send|submit|save|\bask\b|\brun\b|보내기|전송|제출|저장|질문하기|실행/i, NOT_SEND = /stop|cancel|feedback|중지|중단|취소|닫기/i;
  const LONG_PASTE = 1000;     // 이보다 긴 글은 사이트가 첨부 파일로 바꿔 바로 올릴 수 있다
  const APPROVED_FOR = 60_000; // t('그대로 보내기')가 유효한 시간
  const REMEMBER_FOR = 5_000;  // 보낸 직후 입력칸이 비워져도 기억하는 시간

  // 설정을 읽기 전에는 모두 검사하는 기본값으로 움직인다.
  let settings = { ...defaults }, loaded = false;
  const offSite = () => settings.disabledSites.includes(location.hostname);
  const aiOn = () => !offSite() && settings.aiFilter !== false;
  const fileOn = () => !offSite() && settings.fileReview !== false;
  const connected = () => !!vault && loaded && !!chrome.runtime?.id &&
    !document.dispatchEvent(new CustomEvent('prompt-shield:probe', { cancelable: true }));
  const prefs = chrome.storage.local.get(defaults).then((s) => {
    settings = s; ui.set(s.language); loaded = true; cache.clear(); refresh();
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    let dirty = false;
    for (const k in changes) if (Object.hasOwn(defaults, k)) {
      settings[k] = changes[k].newValue ?? defaults[k]; dirty = true;
    }
    if (!dirty && !changes.vault) return;
    ui.set(settings.language);
    if (changes.disabledSites) clearSession();
    cache.clear(); approved.clear(); if (dirty) closeDialog();
    if (changes.vault) { vault = null; openVault().catch(() => {}); }
    refresh();
  });

  // 등록한 말. 받기 전에는 '꼭 막을 말'을 놓칠 수 있으므로 전송을 막는다.
  let vault = null, hash;
  async function openVault() {
    await prefs;
    const answer = await chrome.runtime.sendMessage({ type: 'open' });
    if (!answer?.secret) throw new Error(t('등록한 말을 읽지 못함'));
    hash = hasher(answer.secret); vault = { custom: answer.custom, allow: new Set(answer.allow) }; cache.clear();
    refresh(); return answer;
  }
  const opening = (async () => {
    for (const pause of [200, 800, 2000]) { try { return await openVault(); } catch { await new Promise((r) => setTimeout(r, pause)); } }
    return openVault();
  })();
  opening.then(({ lost }) => { if (lost) toast(t('저장해 둔 ‘꼭 막을 말’을 읽을 수 없어 비웠습니다. 설정에서 다시 등록해 주세요.')); }, () => {});
  const allowed = (value) => settings.mode !== 'strict' && vault.allow.size > 0 && vault.allow.has(hash(value));
  /** 막았다고 알리고, 다음번에는 되도록 다시 읽어 본다. */
  function notReady() { toast(t('등록한 말을 아직 읽지 못해 막았습니다. 잠시 뒤 다시 해 보세요. 계속되면 Personal Information Filter in AI 설정을 열어 주세요.')); openVault().catch(() => {}); }

  const approved = new Map(), recent = new Map(), cache = new Map(), restored = new Map();
  let tags = new Map(), generation = 0, route = location.pathname + location.search + location.hash, sentAt = 0;
  function clearSession() {
    generation++; tags.clear(); restored.clear(); cache.clear(); recent.clear(); approved.clear();
    closeDialog(); sentAt = 0;
  }
  function checkRoute() {
    const next = location.pathname + location.search + location.hash;
    if (next === route) return;
    // 첫 질문 뒤 새 대화 주소가 생길 때만 현재 번호표를 이어 간다.
    const initial = /^(?:\/|\/new|\/app)\/?$/.test(route);
    const firstReply = initial && Date.now() - sentAt < 15000 && /^\/(?:c|chat|app)\/[\w-]+/.test(next);
    if (!firstReply) clearSession();
    route = next; sentAt = 0;
  }
  addEventListener('pagehide', clearSession);
  chrome.runtime.onMessage.addListener((m, sender, reply) => {
    if (sender.id !== chrome.runtime.id || sender.url !== chrome.runtime.getURL('popup.html')) return;
    checkRoute();
    if (m.type === 'forget') { clearSession(); refresh(); reply(true); }
    if (m.type === 'status') reply({ ready: connected(), disabled: offSite(), aiFilter: aiOn(), fileReview: fileOn(), editor: !!editors().length, count: restored.size, generation });
    if (m.type === 'restore' && typeof m.text === 'string' && generation === m.generation) reply(restore(m.text, restored));
  });
  const alive = (map, value) => map.get(value) > Date.now();
  const flat = (s) => clean(s).replace(/\s+/g, ' ').trim();

  /** 아직 허락받지 않은 개인정보 */
  function inspect(text) {
    checkRoute();
    if (offSite() || !text.trim()) return [];
    let found = cache.get(text);
    if (!found) { found = detect(text, { ...policy(settings), ...(vault && { custom: vault.custom, allowed }) }); if (cache.size > 20) cache.clear(); cache.set(text, found); }
    const open = found.filter((s) => !alive(approved, flat(s.value)));
    // 남은 것이 민감정보뿐이면 이미 허락한 사람에 대한 것이다
    return !policy(settings).sensitiveAlone && open.every((s) => s.type === 'sensitive') ? [] : open;
  }
  const remember = (found) => {
    for (const [key, end] of recent) if (end <= Date.now()) recent.delete(key);
    for (const s of found) if (s.type !== 'sensitive' || policy(settings).sensitiveAlone) recent.set(flat(s.value), Date.now() + REMEMBER_FOR);
  };
  const approve = (found) => { for (const s of found) approved.set(flat(s.value), Date.now() + APPROVED_FOR); };
  async function ignore({ value }) {
    if (!vault || policy(settings).strict) return false;
    const mark = hash(clean(value).trim());
    try {
      const saved = await chrome.runtime.sendMessage({ type: 'allow', hash: mark });
      if (!saved?.allow.includes(mark)) return false;
      vault?.allow.add(mark); recent.delete(flat(value)); cache.clear(); refresh(); return true;
    } catch { return false; }
  }
  function itemsOf(found, note, preview = false) {
    const seen = new Map();
    for (const s of found) {
      const key = s.type + ':' + s.value;
      if (!seen.has(key)) seen.set(key, []);
      seen.get(key).push(s);
    }
    return [...seen.values()].map((group) => {
      const { type, value } = group[0];
      const where = typeof note === 'function' ? note(group) : note;
      const required = !mayPass(settings, group);
      return {
        type, value, kind: t(TYPES[type].label), note: [where, group.length > 1 && (ui.english ? `×${group.length}` : `${group.length}번`)].filter(Boolean).join(' · '),
        ignorable: !required && type !== 'custom', required, changes: preview ? group : null,
      };
    });
  }

  // ── 입력칸 읽고 고치기 ──
  const editors = () => [...document.querySelectorAll(EDITOR)].filter((e) => !e.parentElement?.closest(EDITOR) && e.checkVisibility());
  const editorOf = (target) => { let e = target instanceof Element ? target.closest(EDITOR) : null; while (e?.parentElement?.closest(EDITOR)) e = e.parentElement.closest(EDITOR); return e; };

  function read(editor) {
    if (editor instanceof HTMLTextAreaElement) return { text: editor.value, nodes: [] };
    let text = ''; const nodes = [];
    (function walk(node) {
      if (node.nodeType === Node.TEXT_NODE) { nodes.push([text.length, node]); text += node.data; return; }
      if (node.nodeName === 'BR') { text += '\n'; return; }
      const block = node !== editor && /^(?:P|DIV|LI|UL|OL|PRE|BLOCKQUOTE|H\d|TR|TD)$/.test(node.nodeName);
      if (block && text && !text.endsWith('\n')) text += '\n';
      node.childNodes.forEach(walk);
      if (block && !text.endsWith('\n')) text += '\n';
    })(editor);
    return { text, nodes };
  }
  const textOf = (editor) => read(editor).text;

  function select(editor, { nodes }, start, end) {
    if (editor instanceof HTMLTextAreaElement) { editor.setSelectionRange(start, end); return; }
    const at = (offset, last) => { const hit = nodes.findLast(([from, n]) => (last ? from < offset : from <= offset) && offset <= from + n.length); return [hit[1], offset - hit[0]]; };
    const range = document.createRange(); range.setStart(...at(start, false)); range.setEnd(...at(end, true));
    const selection = getSelection(); selection.removeAllRanges(); selection.addRange(range);
  }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));

  /** 편집기를 다시 읽고, 미리 본 글에서 바뀐 부분이 있으면 덮어쓰지 않는다. */
  async function applyReview({ editor, text, changes }, undo = false) {
    const masked = replace(text, changes), chosen = changes.filter((s) => s.use);
    let offset = 0;
    const edits = chosen.map((s) => {
      const at = s.start + offset;
      offset += s.tag.length - s.value.length;
      return undo ? { start: at, end: at + s.tag.length, tag: s.value } : s;
    });
    let expected = undo ? masked : text;
    if (!editor.isConnected || textOf(editor) !== expected) return false;
    editor.focus();
    for (const { start, end, tag } of edits.reverse()) {
      const view = read(editor);
      if (view.text !== expected) return false;
      try { select(editor, view, start, end); document.execCommand('insertText', false, tag); }
      catch { return false; }
      expected = expected.slice(0, start) + tag + expected.slice(end);
    }
    await wait(60);
    return textOf(editor) === expected;
  }

  // ── 1. 전송 버튼·엔터 ──
  const stop = (event) => { event.preventDefault(); event.stopImmediatePropagation(); };
  const namesOf = (b) => ['aria-label', 'title', 'data-testid', 'id', 'class'].map((n) => b.getAttribute(n) || '').join(' ');
  const isSend = (b) => { const label = namesOf(b) + ' ' + b.textContent.trim().slice(0, 20); return SEND.test(label) && !NOT_SEND.test(label); };
  /** 대신 눌러 줄 전송 버튼. 입력칸을 감싼 상자 안에서만 찾는다(화면 전체에서 찾으면 상관없는 버튼을 누를 수 있다). */
  function sendButtonFor(editor) {
    const limit = (editor?.getBoundingClientRect().height ?? 0) + 240;
    for (let scope = editor?.parentElement; scope && scope.getBoundingClientRect().height < limit; scope = scope.parentElement) {
      const hit = [...scope.querySelectorAll('button, [role="button"]')].findLast((b) => !b.disabled && b.checkVisibility() && /send|submit|보내기|전송|제출/i.test(namesOf(b)) && !NOT_SEND.test(namesOf(b)));
      if (hit) return hit;
    }
    return null;
  }

  function holdSend(event, list, button) {
    if (!aiOn()) return;
    if (!vault) { if (list.some((e) => textOf(e).trim())) { stop(event); sendWhenReady(list, button); } return; }
    if (check(list, button)) stop(event);
  }
  /** 개인정보가 있으면 확인 창을 띄우고 true */
  function check(list, button) {
    const blocked = list.map((editor) => [editor, inspect(textOf(editor))]).filter(([, found]) => found.length);
    if (!blocked.length) return false;
    const found = blocked.flatMap(([, f]) => f); remember(found);
    askSend(found, blocked.map(([e]) => e), button);
    return true;
  }
  function press(editor, button) {
    const target = button?.isConnected ? button : sendButtonFor(editor);
    if (target) target.click(); else { editor?.focus(); toast(t('전송을 한 번 더 눌러 주세요.')); }
  }
  let holding = false;
  /** 페이지가 열리자마자 전송하면 등록한 말을 읽을 때까지 기다렸다가 검사하고 이어서 보낸다. */
  async function sendWhenReady(list, button) {
    if (holding) return; holding = true;
    const before = list.map(textOf).join('\n');
    await opening.catch(() => {}); if (!vault) await openVault().catch(() => {});
    holding = false;
    if (!vault) { notReady(); return; }
    if (list.map(textOf).join('\n') !== before) { toast(t('기다리는 동안 글이 바뀌어 보내지 않았습니다. 다시 전송해 주세요.')); return; }
    if (!check(list, button)) press(list[0], button);
  }

  async function askSend(found, list, button, manual = false) {
    if (isOpen()) return;
    const session = generation, result = plan(found, tags);
    if (!manual) record('blocked', found);
    let cursor = 0;
    const reviews = list.map((editor) => {
      const text = textOf(editor), size = inspect(text).length;
      return { editor, text, changes: result.changes.slice(cursor, cursor += size) };
    });
    const unchanged = () => { checkRoute(); return generation === session && reviews.every((r) => r.editor.isConnected && textOf(r.editor) === r.text); };
    const save = () => {
      tags = new Map(result.book);
      rememberTags(result.changes, restored); record('mask');
    };
    const answer = await ask({
      title: manual ? t('보내기 전에 가릴 내용을 확인하세요') : t('개인정보가 들어 있어 전송을 멈췄습니다'),
      text: t('선택한 항목만 가립니다. 적용한 뒤 글을 확인하고 직접 전송하세요.') + (!mayPass(settings, found) ? t(' 필수 항목은 가리거나 지워야 합니다.') : ''),
      items: itemsOf(result.changes, '', true), onIgnore: ignore, reviews,
      onCopy: async () => {
        if (!unchanged()) throw new Error(t('입력 내용 변경'));
        await navigator.clipboard.writeText(reviews.map((r) => replace(r.text, r.changes)).join('\n'));
        if (session === generation) save();
      },
      actions: [{ id: 'cancel', label: t('돌아가서 고치기') }, { id: 'mask', label: t('가린 글로 바꾸기'), main: true }, ...(!manual && mayPass(settings, found) ? [{ id: 'send', label: t('그대로 보내기') }] : [])],
    });
    const [editor] = list;
    if (answer === 'cancel') { editor?.focus(); return; }
    if (!unchanged()) { toast(t('입력 내용이 바뀌어 중단했습니다. 다시 확인하세요.')); return; }
    if (answer === 'mask') {
      if (!result.changes.some((s) => s.use)) { toast(t('가릴 항목이 선택되지 않았습니다.')); return; }
      for (const review of reviews) {
        if (session !== generation || !await applyReview(review)) {
          toast(t('다 바꾸지 못했습니다. 남은 개인정보를 직접 고쳐 주세요.')); return;
        }
      }
      if (generation !== session) return;
      save(); refresh();
      const left = reviews.some((r) => inspect(textOf(r.editor)).length);
      toast(left ? t('일부만 바꿨습니다. 나머지는 직접 고쳐 주세요.') : t('가린 글로 바꿨습니다. 확인하고 다시 전송하세요.'), false, async () => {
        checkRoute();
        for (const r of reviews) if (session !== generation || !await applyReview(r, true)) { toast(t('내용이 바뀌어 되돌리지 못했습니다.')); return; }
        refresh(); toast(t('원문으로 되돌렸습니다.'));
      });
    }
    if (answer === 'send' && vault && mayPass(settings, found)) { approve(found); press(editor, button); }
  }

  addEventListener('keydown', (event) => {
    if (isOpen()) { event.stopImmediatePropagation(); if (event.repeat && event.key === 'Enter') event.preventDefault(); return; }
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing || event.keyCode === 229) return;
    const editor = editorOf(event.composedPath()[0]);
    if (editor) holdSend(event, [editor]);
  }, true);
  for (const type of ['keyup', 'keypress']) addEventListener(type, (event) => { if (isOpen()) event.stopImmediatePropagation(); }, true);
  addEventListener('click', (event) => {
    if (isOpen()) return;
    const target = event.composedPath()[0], button = target instanceof Element && target.closest('button, [role="button"]');
    if (button && isSend(button)) holdSend(event, editors(), button);
  }, true);
  addEventListener('submit', (event) => { if (!isOpen()) holdSend(event, editors()); }, true);

  // 입력 중에는 짧게 기다렸다가 검사하고, 주소·입력칸이 바뀌어도 다시 확인한다.
  function refresh() {
    if (window !== top || !document.documentElement) return;
    checkRoute();
    if (!settings.showBadge) { status(''); return; }
    if (offSite()) {
      status(t('보호 꺼짐'), 'idle', () => toast(t('설정의 사이트 탭에서 이 사이트의 보호를 켤 수 있습니다.'))); return;
    }
    const ai = aiOn(), file = fileOn();
    if (!ai && !file) {
      status(t('검사 꺼짐'), 'idle', () => toast(t('설정에서 AI 필터나 파일 검토를 켤 수 있습니다.'))); return;
    }
    const ready = connected();
    if (!ai) {
      const [label, tone] = !ready ? [t('보호 확인 필요'), 'idle'] : [t('파일 검토 중'), ''];
      status(label, tone, () => {
        if (!ready) { if (!vault) notReady(); else toast(t('요청 감시 상태를 확인할 수 없습니다. 새로고침하세요.')); return; }
        toast(t('파일 검토만 켜져 있습니다. AI 필터는 설정에서 켤 수 있습니다.'));
      });
      return;
    }
    const visible = editors();
    const blocked = visible.flatMap((e) => inspect(textOf(e)));
    const limited = !mayPass(settings, blocked);
    const [label, tone] = !ready ? [t('보호 확인 필요'), 'idle'] :
      !visible.length ? [t('입력칸 확인 필요'), 'idle'] :
      blocked.length ? [(ui.english ? `${limited ? 'Restricted' : 'Matches'}: ${blocked.length}` : `${limited ? '전송 제한' : '개인정보'} ${blocked.length}건`), limited ? 'danger' : 'warn'] :
      file ? [t('입력칸 검사 중'), ''] : [t('AI 필터 중 · 파일 꺼짐'), ''];
    status(label, tone, () => {
      if (!ready) { if (!vault) notReady(); else toast(t('요청 감시 상태를 확인할 수 없습니다. 새로고침하세요.')); return; }
      const list = editors().filter((e) => inspect(textOf(e)).length);
      if (list.length) askSend(list.flatMap((e) => inspect(textOf(e))), list, null, true);
      else toast(visible.length ? (file ? t('현재 입력한 글에서 개인정보를 찾지 못했습니다.') : t('현재 입력한 글에서 개인정보를 찾지 못했습니다. 파일 검토는 꺼져 있습니다.')) : t('입력칸을 찾지 못했습니다. 새로고침하고 다시 확인하세요.'));
    });
  }
  if (window === top) {
    addEventListener('pageshow', refresh);
    addEventListener('popstate', refresh);
    setInterval(() => { if (!document.hidden) refresh(); }, 1800);
  }
  let typing;
  addEventListener('input', (event) => {
    if (passing || offSite()) return;
    if (isFileInput(event.target)) { if (fileOn()) event.stopImmediatePropagation(); return; } // change에서 처리한다
    if (!aiOn()) return;
    const editor = editorOf(event.target); clearTimeout(typing);
    if (editor) typing = setTimeout(() => { remember(inspect(textOf(editor))); refresh(); }, 250);
  }, true);

  // ── 2. 붙여넣기·파일 ──
  const isFileInput = (e) => e instanceof HTMLInputElement && e.type === 'file';
  let passing = false, busyUpload = false, lastDragTarget = null, dragCount = 0;
  const pass = (target, event) => { passing = true; try { return target.dispatchEvent(event); } finally { passing = false; } };
  const carry = (files, text) => { const data = new DataTransfer(); if (text) data.setData('text/plain', text); for (const f of files) data.items.add(f); return data; };
  const dropFiles = (data) => {
    const direct = [...data?.files ?? []];
    if (direct.length) return direct;
    return [...data?.items ?? []].filter((i) => i.kind === 'file').map((i) => i.getAsFile()).filter(Boolean);
  };
  addEventListener('dragenter', (event) => {
    if (passing || !fileOn()) return;
    if (event.dataTransfer?.types && ![...event.dataTransfer.types].includes('Files')) return;
    lastDragTarget = event.target;
    dragCount = Math.min(dragCount + 1, 20);
  }, true);
  addEventListener('dragleave', () => {
    if (passing) return;
    dragCount = Math.max(0, dragCount - 1);
    if (!dragCount) lastDragTarget = null;
  }, true);
  addEventListener('dragend', () => {
    if (passing) return;
    dragCount = 0;
    lastDragTarget = null;
  }, true);
  const accepts = (input, file) => {
    const raw = (input.accept || '').trim();
    if (!raw) return true;
    const ext = file.name.includes('.') ? '.' + file.name.split('.').pop().toLowerCase() : '';
    const mime = (file.type || '').toLowerCase();
    return raw.split(',').map((s) => s.trim().toLowerCase()).filter(Boolean).some((rule) =>
      rule === '*/*' || (rule.startsWith('.') ? ext === rule : rule.endsWith('/*') ? mime.startsWith(rule.slice(0, -1)) : mime === rule));
  };
  function chatFileInputs() {
    const host = location.hostname;
    if (host === 'claude.ai') {
      return [...document.querySelectorAll('input#chat-input-file-upload-onpage[type="file"], input#chat-input-file-upload-bottom[type="file"], input[type="file"][data-testid="file-upload"]')];
    }
    if (host === 'gemini.google.com') {
      return [...document.querySelectorAll('uploader > input[type="file"].hidden-file-input, images-files-uploader input[type="file"].hidden-file-input, uploader input[type="file"].hidden-file-input')];
    }
    if (host === 'chatgpt.com' || host === 'chat.openai.com') {
      const inForm = [...document.querySelectorAll('form input[type="file"]')];
      return inForm.length ? inForm : [...document.querySelectorAll('input[type="file"].hidden')];
    }
    return [];
  }
  function pickUploadInput(files, preferred = null) {
    const candidates = [...new Set([
      ...(preferred?.isConnected && isFileInput(preferred) ? [preferred] : []),
      ...chatFileInputs(),
    ])].filter((el) => el.isConnected && !el.disabled);
    if (!candidates.length) return null;
    const score = (input) => {
      let s = 0;
      if (input === preferred) s += 100;
      if (input.id === 'chat-input-file-upload-onpage' || input.id === 'chat-input-file-upload-bottom') s += 15;
      if (files.length <= 1 || input.multiple) s += 40;
      if (!input.accept) s += 30;
      const matched = files.filter((f) => accepts(input, f)).length;
      s += matched === files.length ? 25 : matched * 5;
      const mediaOnly = /^(?:image|video|audio)\//i.test(input.accept) && !input.accept.includes('.');
      if (mediaOnly && !files.every((f) => /^(?:image|video|audio)\//i.test(f.type))) s -= 50;
      if (input.parentElement?.tagName === 'UPLOADER') s += 10;
      return s;
    };
    return candidates.sort((a, b) => score(b) - score(a))[0];
  }
  function deliverToInput(input, files) {
    try {
      input.value = '';
      input.files = carry(files).files;
    } catch { return false; }
    pass(input, new Event('input', { bubbles: true, composed: true }));
    pass(input, new Event('change', { bubbles: true, composed: true }));
    return true;
  }
  function finishDrag(target) {
    const last = lastDragTarget, count = Math.max(1, dragCount);
    lastDragTarget = null; dragCount = 0;
    const live = (n) => n instanceof EventTarget && (!(n instanceof Node) || n.isConnected) ? n : null;
    if (location.hostname === 'gemini.google.com') {
      // Gemini는 페이지 세계에서 [file-drop-zone](.xap-uploader-dropzone)에 빈 drop을 보내야 오버레이와 drag 카운터(aSa)가 음수 없이 정확히 0으로 초기화된다.
      const dz = document.querySelector('[file-drop-zone], .xap-uploader-dropzone');
      if (dz) {
        pass(document, new CustomEvent('prompt-shield:reset-drag'));
        return;
      }
    }
    const primary = live(last) || live(target) || document.body || document.documentElement;
    for (let i = 0; i < count; i++) {
      const dest = live(primary) || live(target) || document.body || document.documentElement;
      if (dest) pass(dest, new DragEvent('dragleave', { bubbles: true, cancelable: true, composed: true, relatedTarget: null }));
    }
    const extra = live(target);
    if (extra && extra !== primary) {
      pass(extra, new DragEvent('dragleave', { bubbles: true, cancelable: true, composed: true, relatedTarget: null }));
    }
    const endTarget = live(primary) || live(target) || document.body || document.documentElement;
    if (endTarget) pass(endTarget, new DragEvent('dragend', { bubbles: true, cancelable: true, composed: true }));
    // Claude 등은 window의 dragend로 전체 화면 드롭 오버레이를 idle 상태로 되돌린다.
    pass(window, new DragEvent('dragend', { bubbles: true, cancelable: true, composed: true }));
  }

  // 원문에서 찾은 모든 결과로 업로드 여부를 판단한다. 화면 표시만 같은 값끼리 묶는다.
  async function mayUpload(files) {
    if (busyUpload || isOpen()) return false;
    busyUpload = true;
    try {
      const say = (more) => toast(t('파일을 이 PC 안에서 검사하고 있습니다.') + (more ? ` (${more})` : ''), true);
      say();
      await opening.catch(() => {}); if (!vault) await openVault().catch(() => {});
      if (!vault) { notReady(); return false; }
      const UNSURE = t('직접 확인');
      const found = [], items = [], snapshot = generation, activeVault = vault, activeSettings = JSON.stringify(settings);
      for (const file of files) {
        const data = await readFile(file, say);
        const inName = inspect(file.name.normalize('NFC').replaceAll('_', ' ')), inText = inspect(data.text);
        for (const s of inName) found.push(s);
        for (const s of inText) found.push(s);
        items.push(...itemsOf(inName, (ui.english ? `File name: ${file.name}` : `파일 이름 ${file.name}`)));
        const locate = globalThis.PromptShieldFiles.locator(data);
        for (const item of itemsOf(inText, (group) => file.name + ' · ' + locate(group[0].start))) items.push(item);
        if (data.notes.length) items.push({ kind: UNSURE, value: file.name, note: data.notes.join(', ') });
      }
      record('files', [], files.length);
      const stillValid = async () => {
        checkRoute();
        if (!vault) await openVault().catch(() => {});
        return fileOn() && snapshot === generation && !!vault && JSON.stringify(settings) === activeSettings &&
          (vault === activeVault || (JSON.stringify(vault.custom) === JSON.stringify(activeVault.custom) &&
            [...activeVault.allow].every((v) => vault.allow.has(v))));
      };
      if (!await stillValid()) { toast(t('검사 조건이 바뀌었습니다. 파일을 다시 선택하세요.')); return false; }
      if (!items.length) { toast(t('개인정보를 찾지 못했습니다. 파일을 올립니다.')); return true; }
      if (found.length) record('blocked', found);
      const unsure = items.some((i) => i.kind === UNSURE);
      toast(t('검사를 마쳤습니다.'));
      const answer = await ask({
        title: found.length ? t('파일에 개인정보가 있어 올리지 않았습니다') : t('파일을 직접 확인해 주세요'),
        text: t('파일은 고르는 순간 올라가므로 먼저 멈췄습니다.') + (found.length ? '' : t(' 읽은 글자에서는 개인정보를 찾지 못했습니다.')) + (unsure ? (policy(settings).strict ? t(' 엄격 모드에서는 읽지 못한 부분이 있으면 올릴 수 없습니다.') : t(' ‘직접 확인’ 파일은 눈으로 봐 주세요.')) : ''),
        items, onIgnore: ignore,
        actions: [{ id: 'cancel', label: t('올리지 않기'), main: true }, { id: 'export', label: t('사본 만들기 열기') }, ...(mayPass(settings, found, unsure) ? [{ id: 'send', label: found.length ? t('그대로 올리기') : t('확인했음, 올리기') }] : [])],
      });
      if (answer === 'export') await chrome.runtime.sendMessage({ type: 'filesPage' });
      if (answer !== 'send' || !await stillValid() || !mayPass(settings, found, unsure)) return false;
      approve(found);
      return true;
    } finally {
      busyUpload = false;
    }
  }

  addEventListener('change', async (event) => {
    const input = event.target;
    if (passing || !fileOn() || !isFileInput(input) || !input.files.length) return;
    event.stopImmediatePropagation();
    const selected = input.files, files = [...selected];
    const ok = await mayUpload(files);
    if (input.isConnected && input.files !== selected && input.files.length) return;
    if (!ok) { if (input.isConnected && input.files === selected) input.value = ''; return; }
    if (input.isConnected && input.files.length) {
      pass(input, new Event('input', { bubbles: true, composed: true }));
      pass(input, new Event('change', { bubbles: true }));
      return;
    }
    const replacement = pickUploadInput(files);
    if (replacement) deliverToInput(replacement, files);
  }, true);

  addEventListener('drop', async (event) => {
    const files = dropFiles(event.dataTransfer);
    if (passing || !fileOn() || !files.length) return;
    stop(event);
    const { clientX, clientY } = event, target = event.composedPath()[0];
    const hasChatInput = chatFileInputs().length > 0;
    if (hasChatInput) finishDrag(target);
    if (!await mayUpload(files)) { finishDrag(target); return; }
    const input = pickUploadInput(files);
    if (input && deliverToInput(input, files)) { finishDrag(target); return; }
    const dropTarget = target instanceof EventTarget && (!(target instanceof Node) || target.isConnected) ? target : (document.body || document.documentElement);
    if (dropTarget) pass(dropTarget, new DragEvent('drop', { bubbles: true, cancelable: true, composed: true, clientX, clientY, dataTransfer: carry(files) }));
  }, true);

  addEventListener('paste', async (event) => {
    if (passing || offSite()) return;
    const data = event.clipboardData, files = [...data?.files ?? []], text = data?.getData('text/plain') ?? '', target = event.composedPath()[0];
    // 파일을 복사하면 글자가 없거나 파일 이름만 글자로 함께 온다
    if (files.length && (!text.trim() || files.every((f) => text.includes(f.name)))) {
      if (!fileOn()) return;
      stop(event);
      if (await mayUpload(files)) {
        const pasteTarget = target instanceof EventTarget && (!(target instanceof Node) || target.isConnected) ? target : (editors()[0] || document.activeElement || document.body);
        if (pasteTarget) pass(pasteTarget, new ClipboardEvent('paste', { bubbles: true, cancelable: true, composed: true, clipboardData: carry(files, text) }));
      }
      return;
    }
    if (files.length && !fileOn()) return;
    if (!files.length && (!aiOn() || text.length <= LONG_PASTE)) return;
    const found = aiOn() && (text.length > LONG_PASTE || files.length) ? inspect(text) : [];
    if (!found.length && !files.length) return;
    // 첨부로 바뀌거나 함께 복사된 그림(엑셀 표 등)이 올라가지 않도록 입력칸에 글자만 넣는다. 전송할 때 다시 검사한다.
    stop(event); remember(found);
    const editor = editorOf(target) ?? editors()[0];
    if (!editor) { toast(t('입력칸을 누른 뒤 붙여 넣어 주세요.')); return; }
    if (!editor.contains(document.activeElement)) editor.focus();
    document.execCommand('insertText', false, text);
    toast(found.length ? t('개인정보가 있어 첨부로 올리지 않고 입력칸에만 넣었습니다. 전송할 때 확인합니다.') : t('글자만 넣었습니다. 그림이 필요하면 그림만 따로 붙여 넣어 주세요.'));
  }, true);

  // ── 3. 나가는 요청(network.js가 보내기 직전에 물어본다) ──
  const SKIP = /^(?:tools?|personalized_styles|input_schema|model|timezone|locale|uuid|.*_?ids?)$/i;
  function leaves(value, out, depth = 0) {
    if (depth > 12) return out;
    if (typeof value === 'string') {
      if (/^\s*[[{]/.test(value)) { try { return leaves(JSON.parse(value), out, depth + 1); } catch { /* 보통 글 */ } }
      if (!/^[\w+/=.:%-]{24,}$/.test(value)) out.push(value); // 띄어쓰기 없는 긴 영문·숫자는 식별자로 본다
    } else if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) if (!SKIP.test(k)) leaves(v, out, depth + 1);
    return out;
  }
  const fields = (body) => (/^[\w.-]+=\S*$/.test(body) ? [...new URLSearchParams(body).values()] : [body]); // Gemini는 주소 형식으로 보낸다
  const unescape = (s) => { try { return decodeURIComponent(s.replaceAll('+', ' ')); } catch { return s; } };

  const UNREAD = '\0unread'; // 읽지 못한 요청을 허용했다는 표시
  let lastNotice = 0;
  document.addEventListener('prompt-shield:out', (event) => {
    document.dispatchEvent(new CustomEvent('prompt-shield:ack'));
    if (!aiOn()) return;
    const { prompt, query, bodies, unread } = JSON.parse(event.detail);
    if (!vault && prompt) { event.preventDefault(); notReady(); return; } // 다른 요청은 기본 규칙으로 아래에서 검사한다
    const unknown = prompt && unread && !alive(approved, UNREAD); // 질문인데 읽지 못하면 보내지 않는다
    if (!query && !bodies.length && !unknown) return;
    // 지금 입력칸에 있거나 방금까지 있던 개인정보가 섞여 나가는지 본다.
    for (const e of editors()) remember(inspect(textOf(e)));
    const raw = [unescape(query), ...bodies].join('\n'), whole = flat(raw.replace(/\\+[nrt]/g, ' ')), decoded = /%[\dA-F]{2}/i.test(raw) ? flat(unescape(raw).replace(/\\+[nrt]/g, ' ')) : '';
    const leaking = [...recent.keys()].filter((v) => alive(recent, v) && !alive(approved, v) && (whole.includes(v) || decoded.includes(v)));
    // 질문을 보내는 주소라면 본문도 직접 검사한다(입력칸을 알아보지 못했을 때의 마지막 확인).
    const found = prompt ? bodies.flatMap(fields).flatMap((b) => leaves(b, [])).flatMap(inspect) : [];
    if (!leaking.length && !found.length && !unknown) {
      if (prompt) sentAt = Date.now();
      return;
    }
    event.preventDefault();
    if (isOpen()) return;
    if (found.length || unknown) askPrompt(found, unknown);
    else if (Date.now() - lastNotice > 15_000) { lastNotice = Date.now(); toast(t('입력 중인 개인정보를 사이트가 미리 보내려 해서 막았습니다.')); }
  });

  async function askPrompt(found, unknown) {
    if (found.length) record('blocked', found);
    const answer = await ask({
      title: found.length ? t('개인정보가 든 요청을 막았습니다') : t('검사할 수 없는 요청을 막았습니다'),
      text: (found.length ? t('사이트가 보내려던 내용에 개인정보가 있어') : t('사이트가 질문을 읽을 수 없는 형식으로 보내려 해서')) + t(' 나가기 직전에 막았습니다. 오류 표시가 보일 수 있습니다.'),
      items: [...itemsOf(found), ...(unknown ? [{ kind: t('검사 못 함'), value: t('질문 본문') }] : [])], onIgnore: ignore,
      actions: [{ id: 'cancel', label: t('닫기'), main: true }, ...(mayPass(settings, found, unknown) && policy(settings).allowSend ? [{ id: 'send', label: t('1분 동안 허용') }] : [])],
    });
    if (answer === 'send') { approve(found); if (unknown) approved.set(UNREAD, Date.now() + APPROVED_FOR); toast(t('1분 안에 다시 전송하세요.')); }
  }
})();
