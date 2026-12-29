// 별도 확장 페이지에서 선택한 파일만 다룬다. 창을 닫거나 비우면 미리보기와 연결을 버린다.
globalThis.PromptShieldLocale.set((await chrome.storage.local.get('language')).language);
globalThis.PromptShieldLocale.bindPage()();
(() => {
  const ui = globalThis.PromptShieldLocale, { t } = ui;
  const { readFile, locator } = globalThis.PromptShieldFiles;
  const { prepare, build } = globalThis.PromptShieldExport;
  const { TYPES } = globalThis.PromptShieldDetector;
  const { record } = globalThis.PromptShieldReview;
  const $ = (id) => document.getElementById(id);
  let result, index = 0;
  function say(text, error = false) {
    $('message').textContent = text;
    $('message').className = error ? 'bad' : '';
  }
  function reset(keepFile = false) {
    index++; result = null;
    $('review').hidden = true; $('confirmed').checked = false; $('download').disabled = true;
    $('preview').textContent = ''; $('locations').replaceChildren(); $('more').onclick = null;
    $('warning').textContent = ''; $('format').replaceChildren(); if (keepFile !== true) $('file').value = '';
    say(t('파일을 선택하면 결과를 여기에서 확인할 수 있습니다.'));
  }
  $('clear').onclick = reset;
  addEventListener('pagehide', reset);
  chrome.storage.onChanged.addListener((changes) => {
    if (changes.vault && result) { reset(); say(t('등록한 말이 바뀌었습니다. 파일을 다시 선택하세요.'), true); }
  });
  $('file').onchange = async () => {
    const [file] = $('file').files;
    reset(true);
    if (!file) return;
    const step = index;
    say(t('이 PC에서 문서를 읽고 있습니다.'));
    try {
      const data = await readFile(file, (s) => { if (index === step) say(s); });
      if (index !== step) return;
      record('files', [], 1);
      if (!data.text.trim()) { say(data.notes.join(' · ') || t('읽은 글자가 없습니다.'), true); return; }
      const vault = await chrome.runtime.sendMessage({ type: 'open' });
      if (index !== step) return;
      if (!vault || vault.lost) throw new Error(t('설정에서 꼭 막을 말을 확인하고 다시 시도하세요.'));
      result = prepare(data, vault.custom);
      const locate = locator(data), { changes, text, remaining } = result;
      let pos = 0;
      $('more').onclick = () => {
        for (const s of changes.slice(pos, pos + 100)) {
          const entry = document.createElement('li');
          entry.textContent = locate(s.start) + ' · ' + t(TYPES[s.type].label) + ' → ' + s.tag;
          $('locations').append(entry);
        }
        pos += 100; $('more').hidden = pos >= changes.length;
      };
      $('more').click();
      $('preview').textContent = text;
      $('warning').textContent = data.notes.join(' · ');
      $('format').add(new Option(t('텍스트 (.txt)'), 'txt'));
      if (data.grids?.length) $('format').add(new Option(t('엑셀 (.xlsx)'), 'xlsx', true, true));
      if (['csv', 'tsv'].includes(data.kind)) $('format').add(new Option(data.kind.toUpperCase(), data.kind, true, true));
      $('review').hidden = false;
      if (remaining.length) say(t('다시 검사했을 때 검출된 값이 남아 있습니다. 원본을 수정한 뒤 다시 검사하세요.'), true);
      else say((ui.english ? `Masked matches: ${changes.length}. Check the preview before saving.` : `${changes.length}곳을 가렸습니다. 저장하기 전에 아래 글을 확인하세요.`));
    } catch (e) { if (step === index) { reset(); say(e.message || t('파일을 읽지 못했습니다.'), true); } }
  };
  $('confirmed').onchange = () => { $('download').disabled = !$('confirmed').checked || !result || !!result.remaining.length; };
  $('download').onclick = () => {
    if (!result || !$('confirmed').checked) return;
    try {
      const format = $('format').value;
      const link = document.createElement('a');
      link.href = URL.createObjectURL(build(result, format)); link.download = t('가린_사본.') + format;
      link.click(); setTimeout(() => URL.revokeObjectURL(link.href), 30000);
      if (result.changes.length) record('mask');
      say(t('사본 저장을 요청했습니다. 다운로드 목록을 확인하세요.'));
    } catch (e) { say(e.message, true); }
  };
})();
