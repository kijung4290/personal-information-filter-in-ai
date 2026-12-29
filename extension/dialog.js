// 페이지에 검사 결과가 보이지 않도록 닫힌 shadow DOM 안에서만 그린다.
(() => {
  const ui = globalThis.PromptShieldLocale, { t } = ui;
  const CSS = `
    :host { all: initial; color-scheme: light dark; --ink: light-dark(#172d47,#eef5ff); --paper: light-dark(#fff,#172335); --sub: light-dark(#50647c,#c4d0de); --line: light-dark(#d9e3ef,#45556b); --tint: light-dark(#eff6ff,#203654); --blue: light-dark(#1d4ed8,#9ebeff); --good: light-dark(#087567,#8de2ce); --red: light-dark(#a32d39,#ffb8bc); }
    * { box-sizing:border-box; font:14px/1.55 Pretendard,"Malgun Gothic",system-ui,sans-serif; }
    dialog,.toast,.dock { color:var(--ink); background:var(--paper); border:1px solid var(--line); box-shadow:0 15px 56px #06183b38; }
    dialog { width:min(680px,calc(100vw - 24px)); max-height:calc(100dvh - 32px); padding:0; border-radius:18px; }
    dialog::backdrop { background:#0c203c80; }
    header { padding:20px 24px 10px; }
    .strap { color:var(--blue); font-weight:800; display:flex; align-items:center; gap:8px; font-size:13px; }
    .shield { display:inline-block; width:19px; height:22px; background:#1d4ed8; clip-path:polygon(50% 0,98% 18%,94% 65%,77% 86%,50% 100%,23% 86%,6% 65%,2% 18%); }
    .shield:before,.shield:after { display:block; content:""; width:10px; height:2px; background:white; margin:7px 0 0 5px; border-radius:2px; }
    .shield:after { width:6px; margin-top:3px; }
    h2 { margin:9px 0 4px; font-size:21px; line-height:1.4; font-weight:800; letter-spacing:-.035em; }
    p { margin:0; color:var(--sub); }
    .body { padding:0 24px 14px; }
    .groups { max-height:min(32vh,305px); overflow:auto; }
    details { border-top:1px solid var(--line); padding:5px 0; }
    summary { cursor:pointer; font-weight:700; color:var(--sub); padding:3px 0; font-size:13px; }
    .row,label { display:flex; align-items:center; gap:8px; }
    .row { padding:4px 0; flex-wrap:wrap; }
    label { flex:1; min-width:120px; overflow-wrap:anywhere; }
    input { accent-color:#1d4ed8; width:17px; height:17px; flex:none; }
    small { font-size:12px; color:var(--sub); }
    select { max-width:100%; }
    .preview { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:12px; }
    .pane { border:1px solid var(--line); border-radius:10px; min-width:0; padding:9px 12px; }
    .pane:last-child { background:var(--tint); border-color:transparent; }
    strong { display:block; font-size:12px; font-weight:800; color:var(--sub); margin-bottom:4px; }
    pre { white-space:pre-wrap; overflow-wrap:anywhere; margin:0; max-height:18vh; overflow:auto; }
    mark { background:light-dark(#ffe5e7,#532834); color:var(--red); font-weight:700; border-radius:3px; }
    .pane:last-child mark { color:var(--blue); background:transparent; }
    footer { display:flex; flex-wrap:wrap; gap:7px; padding:13px 24px 17px; position:sticky; bottom:0; border-top:1px solid var(--line); background:var(--paper); }
    button,select { min-height:38px; padding:0 12px; border:1px solid var(--line); border-radius:9px; background:var(--paper); color:inherit; font-weight:650; cursor:pointer; }
    button:hover { background:var(--tint); }
    :focus-visible { outline:3px solid var(--blue); outline-offset:1px; }
    button.main { background:#1d4ed8; border-color:#1d4ed8; color:white; }
    button.main:hover { background:#153ca9; }
    button.send { color:var(--red); margin-left:auto; }
    button.compact { font-size:12px; min-height:29px; padding:0 9px; color:var(--sub); }
    button:disabled { opacity:.5; cursor:default; }
    .toast { position:fixed; inset:auto 12px 60px auto; margin:0; max-width:min(420px,90vw); padding:12px 16px; border-radius:12px; }
    .toast button { margin-left:10px; }
    .dock { position:fixed; z-index:2147483646; display:flex; align-items:center; width:max-content; max-width:calc(100vw - 24px); border-radius:18px; box-shadow:0 2px 10px #06183b1a; user-select:none; direction:ltr; }
    .dock button { border:none; background:transparent; border-radius:18px; font-size:12px; min-height:32px; padding:4px 10px; }
    .dock button:hover { background:var(--tint); }
    .dock .options { color:var(--blue); white-space:nowrap; }
    .dock::before { content:""; order:1; width:1px; height:16px; background:var(--line); }
    .options { order:2; }
    .badge { color:var(--good); display:flex; align-items:center; gap:5px; cursor:grab; touch-action:none; overflow-wrap:anywhere; }
    .badge:active { cursor:grabbing; }
    .badge .shield { background:currentColor; width:19px; transform:scale(.82); }
    .warn { color:light-dark(#975600,#ffd388); }
    .danger { color:var(--red); }
    .idle { color:var(--sub); }
    @media (max-width:540px) { .preview { grid-template-columns:1fr; } header,.body,footer { padding-inline:14px; } pre { max-height:12vh; } }
  `;
  const make = (tag, props = {}, ...children) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children); return e;
  };
  const icon = () => make('span', { className: 'shield' });
  const button = (textContent, onclick, className = '') => make('button', { type: 'button', textContent, onclick, className });
  let host, root, current = null, timer, badge;
  function mount() {
    if (!host) {
      host = document.createElement('prompt-shield');
      root = host.attachShadow({ mode: 'closed' });
      const sheet = new CSSStyleSheet(); sheet.replaceSync(CSS); root.adoptedStyleSheets = [sheet];
    }
    host.lang = ui.language;
    if (!host.isConnected) document.documentElement.append(host);
  }

  let dock, options, position = 'br';
  const corners = { br: [1, 1], bl: [0, 1], tr: [1, 0], tl: [0, 0] };
  const clamp = n => Math.max(0, Math.min(1, n));

  // 여백과 방패 크기를 뺀 이동 가능 영역의 비율로 저장해 창 크기와 문구가 바뀌어도 화면 안에 둔다.
  function place(value) {
    const [x, y] = Array.isArray(value) && value.length === 2 && value.every(Number.isFinite)
      ? value.map(clamp) : Object.hasOwn(corners, value) ? corners[value] : corners.br;
    dock.style.left = `calc(${x * 100}% + ${12 - 24 * x}px)`;
    dock.style.top = `calc(${y * 100}% + ${12 - 24 * y}px)`;
    dock.style.transform = `translate(${-100 * x}%, ${-100 * y}%)`;
  }

  function makeDock() {
    badge = button('', () => {});
    options = button('', async () => {
      try {
        if (await chrome.runtime.sendMessage({ type: 'openSettings' })) return;
      } catch { /* 확장이 업데이트된 뒤에는 기존 탭에서 연결이 끊길 수 있다. */ }
      toast(t('설정을 열 수 없습니다. 페이지를 새로고침하세요.'));
    }, 'options');
    dock = make('div', { className: 'dock' }, badge, options);
    let drag, moved = false;
    place(position);
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local' || !changes.badgePosition) return;
      position = changes.badgePosition.newValue ?? 'br';
      if (!drag) place(position);
    });
    chrome.storage.local.get('badgePosition').then(data => {
      position = data.badgePosition ?? 'br';
      if (!drag) place(position);
    });

    badge.onpointerdown = e => {
      if (!e.isPrimary || e.button !== 0) return;
      moved = false;
      const rect = dock.getBoundingClientRect();
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY, left: rect.left, top: rect.top };
      badge.setPointerCapture(e.pointerId);
    };
    badge.onpointermove = e => {
      if (drag?.id !== e.pointerId) return;
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      const { clientWidth, clientHeight } = document.documentElement;
      drag.value = [
        clamp((drag.left + dx - 12) / Math.max(1, clientWidth - dock.offsetWidth - 24)),
        clamp((drag.top + dy - 12) / Math.max(1, clientHeight - dock.offsetHeight - 24)),
      ];
      place(drag.value);
    };
    badge.onpointerup = async e => {
      if (drag?.id !== e.pointerId) return;
      const value = drag.value;
      drag = null;
      if (!value) return;
      try { await chrome.storage.local.set({ badgePosition: value }); }
      catch { place(position); toast(t('저장하지 못했습니다.')); }
    };
    badge.onlostpointercapture = badge.onpointercancel = e => {
      if (drag?.id === e.pointerId) { drag = null; place(position); }
    };
    // 끌기를 끝낸 직후 브라우저가 발생시키는 클릭은 미리보기를 열지 않는다.
    badge.addEventListener('click', e => {
      if (moved && e.detail) { e.preventDefault(); e.stopImmediatePropagation(); }
      moved = false;
    }, true);
  }

  function status(title, level, open) {
    if (!title) { dock?.remove(); return; }
    mount();
    if (!dock) makeDock();
    badge.className = 'badge ' + level;
    badge.title = t('클릭하여 검사 · 드래그하여 이동');
    badge.onclick = open;
    const label = t('설정');
    if (options.textContent !== label) options.textContent = label;
    if (badge.textContent !== title) badge.replaceChildren(icon(), title);
    if (!dock.isConnected) root.append(dock);
  }

  /** 선택한 항목을 바꾸면 두 문단에서 같은 지점을 표시한다. */
  function comparison(reviews, container) {
    const panes = [t('원문'), t('가린 글')].map((title) => {
      const body = make('pre');
      container.append(make('div', { className: 'pane' }, make('strong', { textContent: title }), body));
      return body;
    });
    return () => {
      for (const [i, pane] of panes.entries()) {
        const block = document.createDocumentFragment();
        for (const { text, changes } of reviews) {
          if (block.childNodes.length) block.append('\n');
          let pos = 0;
          for (const s of changes) {
            if (!s.use) continue;
            block.append(text.slice(pos, s.start), make('mark', { textContent: i ? s.tag : s.value }));
            pos = s.end;
          }
          block.append(text.slice(pos));
        }
        pane.replaceChildren(block);
      }
    };
  }
  function ask({ title, text, items, actions, onIgnore, reviews, onCopy }) {
    if (current?.open) return Promise.resolve('busy');
    mount();
    return new Promise((resolve) => {
      const dialog = make('dialog');
      const finish = (id) => {
        if (current !== dialog) return;
        current = null; dialog.close(); dialog.remove(); resolve(id);
      };
      const groups = make('div', { className: 'groups' }), previews = make('div', { className: 'preview' });
      const render = reviews ? comparison(reviews, previews) : () => {};
      const sections = new Map();
      for (const item of items) {
        if (!sections.has(item.kind)) sections.set(item.kind, []);
        sections.get(item.kind).push(item);
      }
      function row(item) {
        const label = make('label'), line = make('div', { className: 'row' }, label);
        if (item.changes) {
          const toggle = make('input', { type: 'checkbox', checked: true, disabled: item.required });
          toggle.onchange = () => { for (const s of item.changes) s.use = toggle.checked; render(); };
          label.append(toggle);
        }
        const value = make('span', { textContent: item.value });
        if (item.note) value.append(make('small', { textContent: ' · ' + item.note }));
        label.append(value);
        for (const s of item.changes ?? []) if (s.choices.length) {
          const select = make('select', { title: t('같은 이름을 구분해 주세요') });
          select.setAttribute('aria-label', t('같은 이름 구분'));
          select.append(new Option(t('별도 인물로 가리기 ') + s.separate, s.separate));
          for (const c of s.choices) select.append(new Option(c.value + ' ' + c.tag, c.tag));
          select.onchange = () => { s.tag = select.value; render(); };
          line.append(select);
        }
        if (item.ignorable) {
          const ignore = button(t('개인정보 아님'), async () => {
            ignore.disabled = true;
            const ok = await onIgnore(item);
            finish('cancel');
            toast(ok ? t('예외로 등록했습니다. 전송하지 않았습니다.') : t('예외를 저장하지 못했습니다. 전송하지 않았습니다.'));
          }, 'compact');
          ignore.title = t('앞으로 이 값은 검사하지 않고, 지금은 전송하지 않습니다');
          line.append(ignore);
        }
        return line;
      }
      for (const [kind, entries] of sections) {
        const section = make('details', { open: true }, make('summary', { textContent: (ui.english ? `${kind} · ${entries.length}` : `${kind} · ${entries.length}개`) }));
        let shown = 0;
        const more = button(t('더 보기'), () => show(), 'compact');
        function show() {
          more.remove();
          for (const item of entries.slice(shown, shown + 100)) section.append(row(item));
          shown += 100;
          if (shown < entries.length) { more.textContent = (ui.english ? `Show 100 more (${entries.length - shown} left)` : `100개씩 더 보기 (${entries.length - shown}개 남음)`); section.append(more); }
        }
        show(); groups.append(section);
      }
      const buttons = actions.map((a) => button(a.label, () => finish(a.id), a.main ? 'main' : a.id));
      if (onCopy) buttons.splice(1, 0, button(t('가린 글 복사'), async (event) => {
        const b = event.currentTarget;
        try { await onCopy(); b.textContent = t('복사 완료'); } catch { b.textContent = t('복사 실패'); }
      }));
      const body = make('div', { className: 'body' }, groups);
      if (reviews) { body.append(previews); render(); }
      dialog.append(make('header', {}, make('div', { className: 'strap' }, icon(), 'Personal Information Filter in AI'),
        make('h2', { textContent: title, id: 'title' }), make('p', { textContent: text })), body, make('footer', {}, ...buttons));
      dialog.setAttribute('aria-labelledby', 'title');
      dialog.addEventListener('cancel', () => finish('cancel'));
      dialog.addEventListener('close', () => finish('cancel'));
      root.append(dialog); current = dialog; dialog.showModal(); buttons[0].focus({ preventScroll: true });
    });
  }

  function toast(message, stay = false, undo) {
    mount(); clearTimeout(timer); root.querySelector('.toast')?.remove();
    const box = make('div', { className: 'toast', textContent: message, popover: 'manual' });
    if (undo) box.append(button(t('되돌리기'), () => { box.remove(); undo(); }, 'compact'));
    box.setAttribute('role', 'status'); root.append(box); box.showPopover();
    if (!stay) timer = setTimeout(() => box.remove(), undo ? 12000 : 6000);
  }

  globalThis.PromptShieldDialog = { ask, toast, status, isOpen: () => !!current?.open, close: () => current?.close() };
})();
