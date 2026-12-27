// 확인 창, 짧은 알림, 플로팅 쉴드·원문 복원기.
// 페이지가 내용을 볼 수 없도록 닫힌 shadow DOM 안에 그리며, 클레이 디자인 토큰을 적용한다.
(() => {
  const CSS = `
    :host {
      all: initial;
      --bg-canvas: #ECEEF2;
      --surface-card: #F8F9FB;
      --surface-sub: #E5E8EE;
      --surface-paper: #FFFDF6;
      --clay-blue: #3B86F7;
      --clay-blue-btn: #2A6FE0;
      --clay-blue-btn-dark: #1C4FAE;
      --clay-blue-dark: #2568CF;
      --clay-blue-soft: #DCE9FE;
      --clay-blue-text: #2063C7;
      --clay-red: #EE5864;
      --clay-red-btn: #C63B47;
      --clay-red-btn-dark: #982832;
      --clay-red-soft: #FDE2E4;
      --clay-red-text: #B8303D;
      --clay-green: #22B573;
      --clay-green-soft: #D7F5E7;
      --clay-green-text: #0F7547;
      --clay-yellow: #F5B82E;
      --clay-yellow-soft: #FEF1D1;
      --clay-yellow-text: #8A5B00;
      --ink-primary: #191F28;
      --ink-secondary: #4E5968;
      --ink-muted: #5E6876;
      --ink-disabled: #8B95A1;
      --shadow-drop: rgba(25, 35, 52, 0.14);
      --shadow-deep: rgba(25, 35, 52, 0.26);
      --inner-light: rgba(255, 255, 255, 0.85);
      --inner-shade: rgba(140, 152, 172, 0.28);
      color-scheme: light;
    }
    @media (prefers-color-scheme: dark) {
      :host(:not([data-theme="light"])) {
        --bg-canvas: #1B1F27;
        --surface-card: #262B36;
        --surface-sub: #1F242E;
        --surface-paper: #32312D;
        --clay-blue: #4A90F8;
        --clay-blue-btn: #2F70DE;
        --clay-blue-btn-dark: #1F4E9E;
        --clay-blue-dark: #2862BA;
        --clay-blue-soft: #243754;
        --clay-blue-text: #84B6FF;
        --clay-red: #E85D68;
        --clay-red-btn: #C4414C;
        --clay-red-btn-dark: #8A2B35;
        --clay-red-soft: #44262B;
        --clay-red-text: #FF959E;
        --clay-green: #2CC27E;
        --clay-green-soft: #1E3A2F;
        --clay-green-text: #5EE8A8;
        --clay-yellow: #EAB338;
        --clay-yellow-soft: #413720;
        --clay-yellow-text: #FFD470;
        --ink-primary: #F2F4F8;
        --ink-secondary: #B4BDCB;
        --ink-muted: #9CA6B4;
        --ink-disabled: #7C8594;
        --shadow-drop: rgba(5, 8, 14, 0.48);
        --shadow-deep: rgba(5, 8, 14, 0.68);
        --inner-light: rgba(255, 224, 185, 0.14);
        --inner-shade: rgba(8, 10, 16, 0.54);
        color-scheme: dark;
      }
    }
    :host([data-theme="dark"]) {
      --bg-canvas: #1B1F27;
      --surface-card: #262B36;
      --surface-sub: #1F242E;
      --surface-paper: #32312D;
      --clay-blue: #4A90F8;
      --clay-blue-btn: #2F70DE;
      --clay-blue-btn-dark: #1F4E9E;
      --clay-blue-dark: #2862BA;
      --clay-blue-soft: #243754;
      --clay-blue-text: #84B6FF;
      --clay-red: #E85D68;
      --clay-red-btn: #C4414C;
      --clay-red-btn-dark: #8A2B35;
      --clay-red-soft: #44262B;
      --clay-red-text: #FF959E;
      --clay-green: #2CC27E;
      --clay-green-soft: #1E3A2F;
      --clay-green-text: #5EE8A8;
      --clay-yellow: #EAB338;
      --clay-yellow-soft: #413720;
      --clay-yellow-text: #FFD470;
      --ink-primary: #F2F4F8;
      --ink-secondary: #B4BDCB;
      --ink-muted: #9CA6B4;
      --ink-disabled: #7C8594;
      --shadow-drop: rgba(5, 8, 14, 0.48);
      --shadow-deep: rgba(5, 8, 14, 0.68);
      --inner-light: rgba(255, 224, 185, 0.14);
      --inner-shade: rgba(8, 10, 16, 0.54);
      color-scheme: dark;
    }

    * { box-sizing: border-box; font-family: Pretendard, "Pretendard Variable", "Malgun Gothic", system-ui, sans-serif; -webkit-tap-highlight-color: transparent; }
    [hidden] { display: none !important; }
    .num { font-variant-numeric: tabular-nums; letter-spacing: -0.02em; }

    /* 공통 점토 표면 */
    .clay-surface {
      background: var(--surface-card);
      color: var(--ink-primary);
      border: none;
      border-radius: 24px 26px 23px 25px / 25px 23px 26px 24px;
      box-shadow:
        10px 16px 34px var(--shadow-deep),
        inset 3px 4px 7px var(--inner-light),
        inset -4px -6px 10px var(--inner-shade);
    }
    .clay-sunken {
      background: var(--surface-sub);
      border-radius: 16px 18px 15px 17px;
      box-shadow:
        inset 3px 4px 8px var(--inner-shade),
        inset -3px -3px 6px var(--inner-light);
    }

    /* 점토 방패 마크 (CSS 전용, 외부 리소스 없음) */
    .shield-mark {
      flex: none;
      width: 38px;
      height: 38px;
      border-radius: 44% 56% 48% 52% / 50% 46% 54% 50%;
      background: var(--clay-blue);
      box-shadow:
        3px 5px 10px rgba(49, 130, 246, 0.30),
        inset 2px 3px 5px rgba(255, 255, 255, 0.46),
        inset -3px -4px 6px var(--clay-blue-dark);
      display: grid;
      place-items: center;
      position: relative;
    }
    .shield-mark.warn {
      background: var(--clay-red);
      box-shadow:
        3px 5px 10px rgba(238, 88, 100, 0.30),
        inset 2px 3px 5px rgba(255, 255, 255, 0.42),
        inset -3px -4px 6px var(--clay-red-btn-dark);
    }
    .shield-mark.safe {
      background: var(--clay-green);
      box-shadow:
        3px 5px 10px rgba(34, 181, 115, 0.28),
        inset 2px 3px 5px rgba(255, 255, 255, 0.42),
        inset -3px -4px 6px rgba(12, 102, 62, 0.55);
    }
    .shield-mark::before {
      content: "";
      width: 15px;
      height: 17px;
      background: #FFFFFF;
      clip-path: polygon(50% 0%, 100% 20%, 100% 56%, 50% 100%, 0% 56%, 0% 20%);
      opacity: 0.96;
    }
    .shield-mark.sm { width: 22px; height: 22px; }
    .shield-mark.sm::before { width: 9px; height: 11px; }

    /* 점토 배지 */
    .badge {
      flex: none;
      display: inline-flex;
      align-items: center;
      gap: 4px;
      padding: 4px 10px;
      border-radius: 10px 11px 9px 11px;
      font-size: 12px;
      font-weight: 700;
      line-height: 1.2;
      box-shadow: inset 1px 1.5px 3px var(--inner-light), inset -1.5px -2px 3px var(--inner-shade);
    }
    .badge-red { background: var(--clay-red-soft); color: var(--clay-red-text); }
    .badge-blue { background: var(--clay-blue-soft); color: var(--clay-blue-text); }
    .badge-yellow { background: var(--clay-yellow-soft); color: var(--clay-yellow-text); }
    .badge-green { background: var(--clay-green-soft); color: var(--clay-green-text); }

    /* 점토 버튼 */
    button {
      font-family: inherit;
      font-weight: 700;
      border: none;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-height: 42px;
      padding: 0 18px;
      border-radius: 15px 17px 14px 16px;
      font-size: 14px;
      background: var(--surface-card);
      color: var(--ink-primary);
      box-shadow:
        4px 6px 12px var(--shadow-drop),
        inset 2px 3px 5px var(--inner-light),
        inset -3px -4px 6px var(--inner-shade);
      transition: transform 0.1s steps(2, end), box-shadow 0.1s steps(2, end), filter 0.12s ease;
    }
    button:hover:not(:disabled) { filter: brightness(0.98); }
    button:active:not(:disabled) { transform: translate(1.5px, 2px) scale(0.97); }
    button:focus-visible { outline: 3px solid var(--clay-blue-text); outline-offset: 3px; }
    button:disabled { background: var(--surface-sub); color: var(--ink-disabled); cursor: not-allowed; box-shadow: inset 2px 2px 4px var(--inner-shade); }
    button.main {
      background: var(--clay-blue-btn);
      color: #FFFFFF;
      box-shadow:
        4px 6px 14px rgba(42, 111, 224, 0.34),
        inset 2px 3px 5px rgba(255, 255, 255, 0.34),
        inset -3px -4px 7px var(--clay-blue-btn-dark);
    }
    button.weak {
      background: var(--clay-blue-soft);
      color: var(--clay-blue-text);
      box-shadow:
        3px 5px 10px var(--shadow-drop),
        inset 2px 2px 4px var(--inner-light),
        inset -2px -3px 5px var(--inner-shade);
    }
    button.sm { min-height: 30px; padding: 0 11px; font-size: 12px; border-radius: 11px 12px 10px 12px; }
    button.ghost {
      min-height: 28px;
      padding: 0 8px;
      font-size: 12px;
      background: transparent;
      color: var(--ink-muted);
      box-shadow: none;
    }
    button.ghost:hover { color: var(--ink-primary); background: var(--surface-sub); }

    /* 확인 창 (Dialog) */
    dialog {
      width: min(510px, calc(100vw - 32px));
      max-height: calc(100vh - 48px);
      padding: 24px;
      margin: auto;
      overflow: auto;
    }
    dialog::backdrop {
      background: rgba(17, 26, 46, 0.54);
      backdrop-filter: blur(4px);
    }
    .dlg-head {
      display: flex;
      align-items: flex-start;
      gap: 13px;
      margin-bottom: 12px;
    }
    .dlg-title-wrap { flex: 1; min-width: 0; }
    .dlg-meta {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
      margin-bottom: 6px;
    }
    h2 {
      margin: 0;
      font-size: 18px;
      font-weight: 800;
      line-height: 1.38;
      letter-spacing: -0.025em;
      color: var(--ink-primary);
    }
    .dlg-desc {
      margin: 0 0 14px;
      font-size: 13.5px;
      font-weight: 500;
      line-height: 1.58;
      color: var(--ink-secondary);
    }
    .paper-note {
      background: var(--surface-paper);
      color: var(--ink-primary);
      padding: 11px 14px;
      border-radius: 7px 11px 7px 9px;
      border-left: 4px solid var(--clay-red);
      box-shadow: 3px 5px 10px var(--shadow-drop);
      font-size: 12.5px;
      font-weight: 600;
      line-height: 1.5;
      margin: 0 0 14px;
      transform: rotate(-0.3deg);
    }
    .paper-note.info { border-left-color: var(--clay-yellow); }

    ul.items {
      list-style: none;
      margin: 0 0 18px;
      padding: 8px;
      max-height: 270px;
      overflow: auto;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }
    ul.items li {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border-radius: 14px 16px 13px 15px;
      background: var(--surface-card);
      box-shadow:
        2px 4px 8px var(--shadow-drop),
        inset 1.5px 2px 4px var(--inner-light),
        inset -2px -3px 5px var(--inner-shade);
      font-size: 13.5px;
    }
    .val-col { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
    .value { font-weight: 600; color: var(--ink-primary); overflow-wrap: anywhere; line-height: 1.4; }
    .sub-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; font-size: 12px; color: var(--ink-muted); }
    .preview-tag {
      display: inline-flex;
      align-items: center;
      padding: 1px 7px;
      border-radius: 7px;
      background: var(--clay-blue-soft);
      color: var(--clay-blue-text);
      font-weight: 700;
      font-size: 11.5px;
    }
    .more-row { justify-content: center; color: var(--ink-secondary); font-weight: 600; font-size: 12.5px; }
    .actions { display: flex; flex-wrap: wrap; gap: 9px; justify-content: flex-end; }
    .actions button.main { flex: 1 1 auto; }

    /* 토스트 알림 + 8fps 점토 로더 */
    .toast {
      position: fixed;
      inset: auto auto 22px 50%;
      transform: translateX(-50%);
      margin: 0;
      width: max-content;
      max-width: min(400px, calc(100vw - 32px));
      padding: 11px 18px;
      border: none;
      border-radius: 999px;
      background: var(--surface-card);
      color: var(--ink-primary);
      box-shadow:
        6px 10px 24px var(--shadow-deep),
        inset 2px 3px 5px var(--inner-light),
        inset -3px -4px 7px var(--inner-shade);
      font-size: 13.5px;
      font-weight: 700;
      line-height: 1.45;
      display: flex;
      align-items: center;
      gap: 11px;
    }
    .clay-dots { display: inline-flex; gap: 5px; flex: none; align-items: center; }
    .clay-dot {
      width: 9px;
      height: 9px;
      border-radius: 48% 52% 46% 54%;
      background: var(--clay-blue);
      box-shadow: inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.45), inset -1.5px -2px 3px var(--clay-blue-dark);
      animation: clayBounce 0.75s steps(3, end) infinite;
    }
    .clay-dot:nth-child(2) { animation-delay: 0.15s; background: var(--clay-green); box-shadow: inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.45), inset -1.5px -2px 3px rgba(12, 102, 62, 0.5); }
    .clay-dot:nth-child(3) { animation-delay: 0.3s; background: var(--clay-yellow); box-shadow: inset 1.5px 1.5px 2px rgba(255, 255, 255, 0.45), inset -1.5px -2px 3px rgba(154, 105, 0, 0.5); }
    @keyframes clayBounce {
      0%, 100% { transform: translateY(0) scale(1); }
      50% { transform: translateY(-5px) scale(1.1, 0.9); }
    }

    /* 플로팅 쉴드 칩 & 인탭 복원 패널 */
    .dock {
      position: fixed;
      right: 20px;
      bottom: 18px;
      z-index: 2147483640;
      display: flex;
      flex-direction: column;
      align-items: flex-end;
      gap: 10px;
      pointer-events: none;
    }
    .dock > * { pointer-events: auto; }
    .shield-pill {
      min-height: 38px;
      padding: 6px 14px 6px 9px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 700;
      gap: 8px;
      background: var(--surface-card);
      color: var(--ink-primary);
      box-shadow:
        5px 8px 18px var(--shadow-deep),
        inset 2px 3px 5px var(--inner-light),
        inset -3px -4px 6px var(--inner-shade);
    }
    .shield-pill .dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--clay-green);
      box-shadow: 0 0 0 3px var(--clay-green-soft);
    }
    .shield-pill.warn .dot {
      background: var(--clay-red);
      box-shadow: 0 0 0 3px var(--clay-red-soft);
    }
    .shield-pill.mapped .dot {
      background: var(--clay-blue);
      box-shadow: 0 0 0 3px var(--clay-blue-soft);
    }

    .shield-panel {
      width: min(360px, calc(100vw - 32px));
      max-height: min(520px, calc(100vh - 96px));
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow: auto;
    }
    .shield-panel[hidden] { display: none; }
    .panel-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .panel-brand {
      display: flex;
      align-items: center;
      gap: 9px;
      font-size: 15px;
      font-weight: 800;
      letter-spacing: -0.02em;
    }
    .live-bar {
      padding: 10px 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      font-size: 12.5px;
      font-weight: 600;
    }
    .section-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 6px;
      font-size: 12.5px;
      font-weight: 800;
      color: var(--ink-secondary);
      margin-bottom: 6px;
    }
    .map-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
      padding: 7px;
      max-height: 140px;
      overflow: auto;
    }
    .map-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 7px 10px;
      border-radius: 11px;
      background: var(--surface-card);
      box-shadow: 2px 3px 6px var(--shadow-drop), inset 1px 1.5px 3px var(--inner-light);
      font-size: 12.5px;
    }
    .map-val {
      flex: 1;
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      font-weight: 600;
      color: var(--ink-primary);
    }
    .map-val.blurred { filter: blur(4px); user-select: none; }
    .map-val.blurred:hover { filter: none; }
    .empty-hint {
      padding: 12px 10px;
      text-align: center;
      font-size: 12.5px;
      color: var(--ink-muted);
      line-height: 1.5;
    }
    .clay-input {
      width: 100%;
      border: none;
      outline: none;
      resize: vertical;
      min-height: 68px;
      padding: 10px 12px;
      font-size: 13px;
      font-weight: 500;
      line-height: 1.5;
      color: var(--ink-primary);
      background: var(--surface-sub);
      border-radius: 14px 16px 13px 15px;
      box-shadow: inset 3px 4px 7px var(--inner-shade), inset -2px -2px 5px var(--inner-light);
    }
    .clay-input:focus {
      box-shadow: inset 3px 4px 7px var(--inner-shade), 0 0 0 2.5px var(--clay-blue);
    }
    .unmask-actions {
      display: flex;
      align-items: center;
      gap: 7px;
      margin-top: 7px;
    }
    .unmask-out {
      margin-top: 8px;
      padding: 10px 12px;
      font-size: 13px;
      line-height: 1.55;
      white-space: pre-wrap;
      overflow-wrap: anywhere;
      max-height: 140px;
      overflow: auto;
      color: var(--ink-primary);
    }
    .panel-foot {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      font-size: 11.5px;
      color: var(--ink-muted);
      padding-top: 2px;
    }
    @media (prefers-reduced-motion: reduce) {
      *, *::before, *::after { animation: none !important; transition: none !important; }
    }
  `;

  const make = (tag, props = {}, ...children) => {
    const e = Object.assign(document.createElement(tag), props);
    e.append(...children);
    return e;
  };
  const MANY = 100; // 창에 보일 항목 수
  let host, root, current = null, timer;
  let dock, pill, pillText, panel, panelOpen = false, revealValues = false, hiddenByUser = false;
  let dockState = { enabled: true, liveCount: 0, mappings: [], onMaskNow: null, onUnmask: null, onClearTags: null };
  let currentTheme = 'auto';

  function mount() {
    if (!host) {
      host = document.createElement('prompt-shield');
      applyThemeAttr();
      root = host.attachShadow({ mode: 'closed' });
      const sheet = new CSSStyleSheet();
      sheet.replaceSync(CSS);
      root.adoptedStyleSheets = [sheet];
    }
    if (!host.isConnected) document.documentElement.append(host);
  }

  function applyThemeAttr() {
    if (!host) return;
    if (currentTheme === 'dark' || currentTheme === 'light') host.setAttribute('data-theme', currentTheme);
    else host.removeAttribute('data-theme');
  }

  function setTheme(theme) {
    currentTheme = theme === 'dark' || theme === 'light' ? theme : 'auto';
    applyThemeAttr();
  }

  function toneOf(item) {
    if (item.tone) return item.tone;
    if (item.hard || item.type === 'custom') return 'red';
    if (item.type === 'sensitive' || item.kind === '직접 확인' || item.kind === '검사 못 함') return 'yellow';
    return 'blue';
  }

  /**
   * 고를 때까지 기다린다. 창을 닫으면 'cancel'.
   * items: { kind, value, note?, ignorable?, tone?, preview?, hard? }[], actions: { id, label, main? }[] (첫 번째가 처음 초점)
   * onIgnore(item): '개인정보 아님'을 눌렀을 때. 남은 항목이 없으면 'empty'로 끝난다.
   */
  function ask({ title, text, notice, noticeTone, items, actions, onIgnore }) {
    if (current?.open) return Promise.resolve('busy');
    mount();
    return new Promise((resolve) => {
      let left = items.length;
      const hardCount = items.filter((i) => i.hard).length;
      const dialog = make('dialog', { className: 'clay-surface' });
      const finish = (id) => {
        if (!dialog.open && !dialog.isConnected) return;
        dialog.close();
        dialog.remove();
        resolve(id);
      };

      const meta = make('div', { className: 'dlg-meta' },
        make('span', { className: `badge ${hardCount ? 'badge-red' : 'badge-blue'} num`, textContent: `발견 ${items.length}건` }),
        ...(hardCount ? [make('span', { className: 'badge badge-red num', textContent: `필수 가림 ${hardCount}건` })] : [])
      );
      const head = make('div', { className: 'dlg-head' },
        make('span', { className: `shield-mark${hardCount ? ' warn' : ''}`, ariaHidden: 'true' }),
        make('div', { className: 'dlg-title-wrap' }, meta, make('h2', { textContent: title, id: 'title' }))
      );

      const list = make('ul', { className: 'items clay-sunken' },
        ...items.slice(0, MANY).map((item) => {
          const badge = make('span', { className: `kind badge badge-${toneOf(item)}`, textContent: item.kind });
          const valCol = make('div', { className: 'val-col' },
            make('span', { className: 'value', textContent: item.value + (item.note ? ` · ${item.note}` : '') })
          );
          if (item.preview) {
            valCol.append(make('div', { className: 'sub-row' },
              make('span', { textContent: '가림 미리보기' }),
              make('span', { className: 'preview-tag', textContent: `→ ${item.preview}` })
            ));
          }
          const row = make('li', {}, badge, valCol);
          if (item.ignorable) {
            row.append(make('button', {
              type: 'button',
              className: 'sm',
              textContent: '개인정보 아님',
              title: '앞으로 이 값은 검사하지 않습니다',
              onclick: () => {
                onIgnore(item);
                row.remove();
                if (!--left) finish('empty');
              },
            }));
          }
          return row;
        }),
        ...(items.length > MANY ? [make('li', { className: 'more-row', textContent: `이 밖에 ${items.length - MANY}개가 더 있습니다.` })] : [])
      );

      const buttons = actions.map((a) => make('button', {
        type: 'button',
        className: a.main ? 'main' : (a.id === 'send' ? 'weak' : ''),
        textContent: a.label,
        onclick: () => finish(a.id),
      }));

      dialog.append(head, make('p', { className: 'dlg-desc', textContent: text }));
      if (notice) dialog.append(make('div', { className: `paper-note${noticeTone === 'info' ? ' info' : ''}`, textContent: notice }));
      dialog.append(list, make('div', { className: 'actions' }, ...buttons));
      dialog.setAttribute('aria-labelledby', 'title');
      for (const type of ['cancel', 'close']) dialog.addEventListener(type, () => finish('cancel'));
      root.append(dialog);
      current = dialog;
      dialog.showModal();
      buttons[0].focus();
    });
  }

  /** stay: 다음 알림이 올 때까지 둔다(파일 검사 중에는 점토 로더를 함께 보인다) */
  function toast(message, stay = false) {
    mount();
    clearTimeout(timer);
    root.querySelector('.toast')?.remove();
    const box = make('div', { className: 'toast', popover: 'manual' });
    box.setAttribute('role', 'status');
    if (stay) {
      box.append(make('span', { className: 'clay-dots', ariaHidden: 'true' },
        make('span', { className: 'clay-dot' }),
        make('span', { className: 'clay-dot' }),
        make('span', { className: 'clay-dot' })
      ));
    }
    box.append(make('span', { textContent: message }));
    root.append(box);
    box.showPopover();
    if (!stay) timer = setTimeout(() => box.remove(), 6000);
  }

  function ensureDock() {
    mount();
    if (dock) return;
    panel = make('section', { className: 'shield-panel clay-surface', hidden: true });
    panel.setAttribute('aria-label', '프롬프트 쉴드 상태 및 원문 복원');

    pillText = make('span', { className: 'num', textContent: '쉴드 보호 중' });
    pill = make('button', {
      type: 'button',
      className: 'shield-pill',
      title: '프롬프트 쉴드 패널 열기/닫기',
      onclick: () => {
        panelOpen = !panelOpen;
        panel.hidden = !panelOpen;
        if (panelOpen) renderPanel();
      },
    },
      make('span', { className: 'shield-mark sm', ariaHidden: 'true' }),
      make('span', { className: 'dot', ariaHidden: 'true' }),
      pillText
    );
    dock = make('div', { className: 'dock' }, panel, pill);
    root.append(dock);
  }

  function renderPanel() {
    if (!panel) return;
    const { liveCount, mappings, onMaskNow, onUnmask, onClearTags } = dockState;
    const prevInput = panel.querySelector('.unmask-in')?.value ?? '';
    const prevOut = panel.querySelector('.unmask-out')?.textContent ?? '';
    const prevStatus = panel.querySelector('.unmask-status')?.textContent ?? '';

    panel.replaceChildren();

    const statusBadge = liveCount > 0
      ? make('span', { className: 'badge badge-red num', textContent: `감지 ${liveCount}건` })
      : mappings.length > 0
        ? make('span', { className: 'badge badge-blue num', textContent: `가린 값 ${mappings.length}건` })
        : make('span', { className: 'badge badge-green', textContent: '보호 중' });

    panel.append(make('div', { className: 'panel-head' },
      make('div', { className: 'panel-brand' },
        make('span', { className: `shield-mark sm${liveCount ? ' warn' : ' safe'}`, ariaHidden: 'true' }),
        make('span', { textContent: '프롬프트 쉴드' }),
        statusBadge
      ),
      make('button', {
        type: 'button',
        className: 'ghost',
        textContent: '닫기',
        onclick: () => { panelOpen = false; panel.hidden = true; },
      })
    ));

    if (liveCount > 0) {
      panel.append(make('div', { className: 'live-bar clay-sunken' },
        make('span', { className: 'num', textContent: `입력칸에 개인정보 ${liveCount}건 감지` }),
        make('button', {
          type: 'button',
          className: 'main sm',
          textContent: '지금 가리기',
          onclick: async () => {
            panelOpen = false;
            panel.hidden = true;
            if (onMaskNow) await onMaskNow();
          },
        })
      ));
    }

    // 1) 가린 값 대응표 (탭 메모리 전용)
    const mapWrap = make('div');
    const mapHeadActions = make('div', { className: 'unmask-actions' });
    mapHeadActions.style.marginTop = '0';
    if (mappings.length) {
      mapHeadActions.append(
        make('button', {
          type: 'button',
          className: 'ghost',
          textContent: revealValues ? '원문 숨김' : '원문 보기',
          onclick: () => { revealValues = !revealValues; renderPanel(); },
        }),
        make('button', {
          type: 'button',
          className: 'ghost',
          textContent: '비우기',
          onclick: () => { if (onClearTags) onClearTags(); },
        })
      );
    }
    mapWrap.append(make('div', { className: 'section-head' },
      make('span', { className: 'num', textContent: `가린 값 대응표 (${mappings.length})` }),
      mapHeadActions
    ));

    const mapList = make('div', { className: 'map-list clay-sunken' });
    if (!mappings.length) {
      mapList.append(make('div', {
        className: 'empty-hint',
        textContent: '아직 가린 값이 없습니다. 개인정보를 가린 글로 바꾸면 여기에 대응표가 생깁니다.',
      }));
    } else {
      for (const { tag, value } of mappings) {
        mapList.append(make('div', { className: 'map-row' },
          make('span', { className: 'badge badge-blue', textContent: tag }),
          make('span', {
            className: `map-val${revealValues ? '' : ' blurred'}`,
            textContent: value,
            title: revealValues ? value : '마우스를 올리거나 원문 보기를 누르면 보입니다',
          })
        ));
      }
    }
    mapWrap.append(mapList);
    panel.append(mapWrap);

    // 2) AI 답변 원문 복원기
    const restoreWrap = make('div');
    const statusSpan = make('span', { className: 'unmask-status badge badge-green', textContent: prevStatus, hidden: !prevStatus });
    restoreWrap.append(make('div', { className: 'section-head' },
      make('span', { textContent: 'AI 답변 원문 복원' }),
      statusSpan
    ));
    const input = make('textarea', {
      className: 'clay-input unmask-in',
      placeholder: 'AI 답변을 붙여 넣으면 [이름1] 같은 표시를 원래 값으로 되돌립니다.',
      value: prevInput,
    });
    const outBox = make('div', { className: 'unmask-out clay-sunken', textContent: prevOut, hidden: !prevOut });
    const copyBtn = make('button', {
      type: 'button',
      className: 'sm weak',
      textContent: '복원 결과 복사',
      hidden: !prevOut,
      onclick: async () => {
        if (!outBox.textContent) return;
        try {
          await navigator.clipboard.writeText(outBox.textContent);
          toast('복원된 글을 복사했습니다.');
        } catch {
          toast('복사하지 못했습니다. 결과 상자에서 직접 복사해 주세요.');
        }
      },
    });
    const restoreBtn = make('button', {
      type: 'button',
      className: 'main sm',
      textContent: '원문으로 복원',
      disabled: !mappings.length,
      onclick: () => {
        if (!onUnmask) return;
        const { text, count } = onUnmask(input.value);
        outBox.textContent = text;
        outBox.hidden = !text;
        copyBtn.hidden = !text;
        statusSpan.textContent = count ? `${count}곳 복원됨` : '바꿀 표시 없음';
        statusSpan.className = `unmask-status badge ${count ? 'badge-green' : 'badge-yellow'} num`;
        statusSpan.hidden = false;
      },
    });
    restoreWrap.append(input, make('div', { className: 'unmask-actions' }, restoreBtn, copyBtn), outBox);
    panel.append(restoreWrap);

    panel.append(make('div', { className: 'panel-foot' },
      make('span', { textContent: '탭 메모리에만 보관 · 새로고침 시 삭제' }),
      make('button', {
        type: 'button',
        className: 'ghost',
        textContent: '이 탭에서 숨기기',
        onclick: () => {
          hiddenByUser = true;
          panelOpen = false;
          panel.hidden = true;
          dock.hidden = true;
        },
      })
    ));
  }

  /** 플로팅 쉴드 칩 상태를 갱신한다. */
  function updateDock(next) {
    dockState = { ...dockState, ...next };
    if (!dockState.enabled || hiddenByUser) {
      if (dock) { dock.hidden = true; panelOpen = false; panel.hidden = true; }
      return;
    }
    ensureDock();
    dock.hidden = false;
    const { liveCount, mappings } = dockState;
    pill.className = 'shield-pill' + (liveCount > 0 ? ' warn' : mappings.length > 0 ? ' mapped' : '');
    const mark = pill.querySelector('.shield-mark');
    if (mark) mark.className = 'shield-mark sm' + (liveCount > 0 ? ' warn' : mappings.length > 0 ? '' : ' safe');
    pillText.textContent = liveCount > 0
      ? `개인정보 ${liveCount}건`
      : mappings.length > 0
        ? `가린 값 ${mappings.length}건`
        : '쉴드 보호 중';
    if (panelOpen) renderPanel();
  }

  globalThis.PromptShieldDialog = {
    ask,
    toast,
    updateDock,
    setTheme,
    isOpen: () => !!current?.open,
  };
})();
