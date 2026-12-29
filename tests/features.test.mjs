// 기능 시험은 격리된 프로필과 가상 화면에서만 실행한다. 실제 서비스에 접속하지 않는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { launch, sleep, until } from './browser.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-features-'));
const browser = launch(path.join(root, 'profile'));
const here = path.join(import.meta.dirname, '../extension');
const shots = process.argv[2];
const screenshot = async (tab, file) => {
  if (shots) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, file + '.png'), await tab.photo()); }
};
const mock = async (origin) => {
  const page = await browser.open(origin, (r) => r.url === origin ? { type: 'text/html', body:
    '<!doctype html><meta charset="utf-8"><title>시험용 대화</title><textarea rows="5" cols="45"></textarea><button aria-label="Send" onclick="window.sent++">전송</button><input type="file"><script>window.sent=0;window.uploaded=0;document.querySelector("input").onchange=()=>window.uploaded++</script>' } : { body: '{}' });
  await until(() => page.run('!!document.querySelector("button")').catch(() => false), '입력칸');
  const shadow = async (expr) => {
    const { root } = await page.call('DOM.getDocument', { depth: -1, pierce: true });
    const find = (n) => n.nodeName === 'PROMPT-SHIELD' ? n.shadowRoots[0] : n.children?.map(find).find(Boolean);
    const host = find(root);
    if (!host) return undefined;
    const { object } = await page.call('DOM.resolveNode', { backendNodeId: host.backendNodeId });
    const data = await page.call('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: 'function(){return ' + expr + '}', returnByValue: true });
    if (data.exceptionDetails) throw new Error(data.exceptionDetails.exception?.description);
    return data.result.value;
  };
  const run = (expr) => page.run(expr);
  const open = () => until(() => shadow('!!this.querySelector("dialog[open]")'), '확인 창 ' + origin);
  const press = (label) => shadow(`[...this.querySelectorAll("button")].find(b=>b.textContent===${JSON.stringify(label)}).click()`);
  const write = (text) => run(`document.querySelector("textarea").value=${JSON.stringify(text)}; document.querySelector("button").click()`);
  return { page, shadow, run, open, press, write };
};
const choose = async (tab, name, text) => {
  const file = path.join(root, name); fs.writeFileSync(file, text);
  const { result } = await tab.call('Runtime.evaluate', { expression: 'document.querySelector("input[type=file]")' });
  await tab.call('DOM.setFileInputFiles', { objectId: result.objectId, files: [file] });
};
const timeout = setTimeout(() => { browser.kill(); process.exit(1); }, 90000);
try {
  const { id } = await browser.cdp('Extensions.loadUnpacked', { path: here });
  const popup = await browser.open(`chrome-extension://${id}/popup.html`);
  const panel = (expr) => popup.run(expr);
  await until(() => panel('!document.getElementById("custom").disabled').catch(() => false), '설정', 20000);
  const msg = (type) => panel(`chrome.runtime.sendMessage({type:"${type}"})`);
  assert.deepEqual(await msg('sites'), []);
  const target = await mock('https://chatgpt.com/c/one');
  const { page, run, shadow, write, press, open } = target;
  await until(() => shadow('this.querySelector(".badge")?.textContent === "입력칸 검사 중"'), '보호 표시');
  const setSize = (tab) => tab.call('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await setSize(page);
  const shield = tab => tab.shadow('this.querySelector(".dock")?.getBoundingClientRect().toJSON()');
  const corner = await shield(target);
  assert.equal(corner.right, 1268);
  assert.equal(corner.bottom, 788);
  assert.equal(await shadow('this.querySelector(".options").textContent'), '설정');
  const dragShield = async (x, y) => {
    const rect = await shield(target);
    for (const [type, px, py] of [['mousePressed', rect.x + 15, rect.y + 15], ['mouseMoved', x, y], ['mouseReleased', x, y]]) {
      await page.call('Input.dispatchMouseEvent', { type, x: px, y: py, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1 });
    }
  };
  await run('document.querySelector("textarea").value="test@example.com"');
  await dragShield(315, 215);
  await until(() => panel('document.querySelector("#badgePosition").value==="custom"'), '직접 이동한 위치 표시');
  assert.ok(Math.abs((await shield(target)).x - 300) < 2);
  assert.equal(await shadow('!!this.querySelector("dialog[open]")'), false);
  const second = await mock('https://claude.ai/new');
  await setSize(second.page);
  await until(async () => Math.abs((await shield(second))?.x - 300) < 5, '새 탭에 저장 위치 복원');
  await dragShield(1, 1);
  await until(async () => (await shield(second))?.x === 12, '이동 범위와 열린 탭 동기화');
  const choosePosition = value => panel(`document.querySelector("#badgePosition").value="${value}";document.querySelector("#badgePosition").dispatchEvent(new Event("change",{bubbles:true}))`);
  await choosePosition('bl');
  await until(async () => (await shield(target)).left === 12 && (await shield(target)).bottom === 788, '왼쪽 아래');
  await choosePosition('tl');
  await until(async () => (await shield(target)).left === 12 && (await shield(target)).top === 12, '왼쪽 위');
  await choosePosition('tr');
  await until(async () => (await shield(target)).right === 1268 && (await shield(target)).top === 12, '오른쪽 위');
  await choosePosition('br');
  await until(async () => (await shield(target)).bottom === 788, '기본 위치 복원');
  await run('document.querySelector("textarea").value=""');
  await page.call('Page.bringToFront');
  const settingsActive = () => panel('chrome.tabs.query({active:true,currentWindow:true}).then(tabs => tabs[0]?.url === chrome.runtime.getURL("popup.html"))');
  assert.equal(await settingsActive(), false);
  const gear = await shadow('this.querySelector(".options").getBoundingClientRect().toJSON()');
  await page.click(gear.x + 10, gear.y + 10);
  await until(settingsActive, '방패에서 설정 탭 열기');
  console.log('통과 기본 위치·드래그·화면 경계·설정 위치 복원·다른 탭 동기화');
  const text = '김민수 씨와 박민수 씨, 민수가 먼저 왔습니다. 치매 진단';
  await write(text); await open();
  assert.equal(await shadow('this.activeElement.textContent'), '돌아가서 고치기');
  assert.equal(await shadow('this.querySelectorAll("select option").length'), 3);
  await shadow('(()=>{const s=this.querySelector("select");s.selectedIndex=2;s.dispatchEvent(new Event("change"))})()');
  assert.match(await shadow('this.querySelector(".pane:last-child pre").textContent'), /\[이름2\]가 먼저/);
  await shadow('[...this.querySelectorAll("input")].at(-1).click()');
  assert.match(await shadow('this.querySelector(".pane:last-child pre").textContent'), /치매 진단/);
  await screenshot(page, '선택');
  await press('가린 글로 바꾸기');
  await until(() => shadow('!!this.querySelector(".toast button")'), '되돌리기');
  assert.equal(await run('sent'), 0);
  assert.match(await run('document.querySelector("textarea").value'), /\[이름2\]가 먼저/);
  await press('되돌리기'); await sleep(150);
  assert.equal(await run('document.querySelector("textarea").value'), text);
  await page.call('Page.bringToFront');
  const view = (name) => panel(`document.querySelector('[data-view="${name}"]').click()`);
  await view('work');
  await until(() => panel('!document.getElementById("restore").disabled'), '가명 복원');
  await panel('document.getElementById("reply").value="[이름2] 씨"; document.getElementById("restore").click()');
  await until(() => panel('document.getElementById("original").value==="박민수 씨"'), '복원한 결과');
  assert.equal(await run('sent'), 0);
  await run('history.pushState(null,"","/c/two")');
  await view('home'); await view('work');
  await until(() => panel('document.getElementById("restore").disabled'), '다른 대화와 분리');
  console.log('통과 실시간 표시·성명 선택·가린 글 미리보기·되돌리기·설정 창 복원·대화 분리');

  await view('home');
  const mode = async (name) => { await panel(`document.querySelector('input[value="${name}"]').click()`); await sleep(250); };
  await mode('welfare');
  await write('사례번호 WJ-2026-000123 / 치매'); await open();
  assert.doesNotMatch(await shadow('this.querySelector("dialog").innerText'), /그대로 보내기/);
  await press('가린 글로 바꾸기'); await sleep(200);
  assert.equal(await run('document.querySelector("textarea").value'), '사례번호 [사례번호1] / [민감정보1]');
  await mode('strict');
  await choose(page, '문서.rtf', '문서'); await open();
  assert.doesNotMatch(await shadow('this.querySelector("dialog").innerText'), /확인했음|그대로 올리기/);
  await press('올리지 않기');
  const numbers = Array.from({ length: 103 }, (_, i) => '010-0000-' + String(i).padStart(4, '0'));
  await choose(page, '연락처.txt', [...numbers, '033-0000-0000'].join('\n')); await open();
  assert.equal(await shadow('this.querySelectorAll(".row").length'), 100);
  await shadow('this.querySelector("details button").click()');
  assert.equal(await shadow('this.querySelectorAll(".row").length'), 104);
  await press('올리지 않기');
  assert.equal(await run('uploaded'), 0);
  await view('stats');
  await until(() => panel('document.querySelectorAll("#distribution .meter").length>1'), '통계');
  await until(() => panel('document.querySelector("#totals div:last-child b").textContent === "2"'), '첨부 파일 두 건 집계');
  await panel('document.querySelector("#clearStats").click()');
  await until(() => panel('chrome.storage.local.get("stats").then(s=>!s.stats)'), '집계 지움');
  assert.doesNotMatch(await panel('chrome.storage.local.get().then(JSON.stringify)'), /김민수|박민수|WJ-|010-0000/);
  assert.deepEqual(popup.errors, []); assert.deepEqual(page.errors, []);
  console.log('통과 사회복지·엄격 모드, 104건 표시, 통계와 초기화');
  await view('sites');
  await until(() => panel('document.querySelectorAll("#choices input").length === 5'), '선택 사이트');
  const toggle = () => panel('document.querySelector("#basicSites input").click()');
  await toggle();
  await until(() => shadow('this.querySelector(".badge")?.textContent === "보호 꺼짐"'), '보호 끄기');
  await write('김민수 씨');
  assert.equal(await run('sent'), 1);
  await toggle();
  await until(() => shadow('this.querySelector(".badge")?.textContent.includes("전송 제한")'), '보호 켜기');
  await write('김민수 씨'); await open(); await press('돌아가서 고치기');
  assert.equal(await run('sent'), 1);
  console.log('통과 사이트별 끄기·켜기');

  const files = await browser.open(`chrome-extension://${id}/files.html`);
  await setSize(files);
  await until(() => files.run('!!globalThis.PromptShieldExport').catch(() => false), '파일 창');
  await choose(files, '명단.csv', '성명,연락처\n김민수,010-0000-0000\n박영희,033-0000-0000');
  await until(() => files.run('!document.getElementById("review").hidden'), '파일 미리보기');
  assert.match(await files.run('document.getElementById("preview").textContent'), /\[이름2\],\[전화번호2\]/);
  assert.equal(await files.run('document.getElementById("format").value'), 'csv');
  await files.run('document.getElementById("confirmed").click()');
  await screenshot(files, '사본');
  await browser.cdp('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: root });
  await files.run('document.getElementById("download").click()');
  const saved = path.join(root, '가린_사본.csv');
  await until(() => fs.existsSync(saved), '사본 저장');
  assert.doesNotMatch(fs.readFileSync(saved, 'utf8'), /민수|영희|0000/);
  const paper = await browser.open('about:blank');
  await paper.run('document.body.textContent="010-0000-0000"');
  const pdf = await paper.call('Page.printToPDF', {});
  await choose(files, '시험.pdf', Buffer.from(pdf.data, 'base64'));
  await until(() => files.run('document.querySelector("#locations li")?.textContent.includes("1쪽")'), '파일 창의 PDF 위치', 18000);
  assert.match(await files.run('document.getElementById("preview").textContent'), /\[전화번호1\]/);
  assert.deepEqual(files.errors, []);
  console.log('통과 확장 전용 창에서 CSV 미리보기와 사본 다운로드');

  // 새 언어로 바꿔도 열린 대화의 보호와 복원 기능이 유지되어야 한다.
  const changeLanguage = (value) => panel(`document.querySelector('#language').value='${value}'; document.querySelector('#language').dispatchEvent(new Event('change', {bubbles:true}))`);
  await changeLanguage('en');
  await until(() => panel('document.documentElement.lang === "en"'), '영어 설정');
  assert.equal(await panel('document.querySelector("h1").textContent'), 'Personal Information Filter in AI');
  await until(() => panel('document.querySelector("#availability").textContent.match(/[a-z]/) !== null'), '영어 복원 안내');
  assert.doesNotMatch(await panel('document.querySelector("main").textContent.replace("한국어","")'), /[가-힣]/);
  await write('test@example.com');
  await open();
  assert.match(await shadow('this.querySelector("dialog").textContent'), /Sending paused/);
  await press('Apply masks');
  await until(() => run('document.querySelector("textarea").value.includes("[Email1]")'), '영문 가림');
  const englishFiles = await browser.open(`chrome-extension://${id}/files.html`);
  await until(() => englishFiles.run('document.documentElement.lang === "en"'), '영어 파일 창');
  await choose(englishFiles, 'sample.txt', 'test@example.com');
  await until(() => englishFiles.run('document.querySelector("#preview").textContent.includes("[Email1]")'), '영문 파일 가림');
  assert.match(await englishFiles.run('document.querySelector("#locations").textContent'), /Line 1 · Email/);
  await popup.call('Page.reload');
  await until(() => panel('document.documentElement.lang === "en" && !document.querySelector("#language").disabled').catch(() => false), '영어 유지');
  await changeLanguage('ko');
  await until(() => panel('document.documentElement.lang === "ko" && document.querySelector("nav button").textContent === "보호 설정"'), '한국어 복귀');
  console.log('통과 언어 저장·열린 탭 전환·영어 경고와 파일 가림·한국어 복귀');

  // AI 필터와 파일 검토 분리 토글 검증(기본 둘 다 켬, 독립 동작, 열린 탭·방패 안내, 수동 사본 유지)
  await view('home');
  await mode('normal');
  await run('document.querySelector("textarea").value=""; window.sent=0; window.uploaded=0; window.dropped=[]; window.pasted=[]; document.addEventListener("drop",e=>{e.preventDefault();for(const f of e.dataTransfer.files)window.dropped.push(f.name)}); document.addEventListener("paste",e=>{for(const f of e.clipboardData?.files??[])window.pasted.push(f.name)})');
  assert.equal(await panel('document.querySelector("#aiFilter").checked && document.querySelector("#fileReview").checked'), true);
  // 1) AI 필터 끄기, 파일 검토 켜기
  await panel('document.querySelector("#aiFilter").click()');
  await until(() => shadow('this.querySelector(".badge")?.textContent === "파일 검토 중"'), '방패 파일 검토 중');
  await until(() => second.shadow('this.querySelector(".badge")?.textContent === "파일 검토 중"'), '다른 탭 파일 검토 중');
  await write('성명: 김민수 010-1234-5678');
  assert.equal(await run('sent'), 1);
  assert.equal(await run('fetch("/draft",{method:"POST",body:"김민수 010-1234-5678"}).then(()=>true,()=>false)'), true);
  await choose(page, '분리테스트.txt', '성명: 김민수 010-1234-5678');
  await open();
  await press('올리지 않기');
  assert.equal(await run('uploaded'), 0);
  // 2) AI 필터 켜기, 파일 검토 끄기
  await panel('document.querySelector("#aiFilter").click(); document.querySelector("#fileReview").click()');
  await until(() => shadow('this.querySelector(".badge")?.textContent.includes("AI 필터 중") || this.querySelector(".badge")?.textContent.includes("개인정보")'), '방패 AI 필터만 켬');
  await run('document.querySelector("textarea").value=""');
  await until(() => shadow('this.querySelector(".badge")?.textContent === "AI 필터 중 · 파일 꺼짐"'), '방패 파일 꺼짐 안내');
  await write('성명: 김민수 010-1234-5678');
  await open();
  await press('돌아가서 고치기');
  assert.equal(await run('sent'), 1);
  await choose(page, '파일통과.txt', '성명: 김민수 010-1234-5678');
  await until(() => run('uploaded === 1'), '파일 검토 꺼짐 시 선택 통과');
  await run('(()=>{const d=new DataTransfer();d.items.add(new File(["성명: 김민수 010-1234-5678"],"드롭통과.txt",{type:"text/plain"}));document.body.dispatchEvent(new DragEvent("drop",{dataTransfer:d,bubbles:true,cancelable:true}))})()');
  await until(() => run('dropped.includes("드롭통과.txt")'), '파일 검토 꺼짐 시 드롭 통과');
  await run('(()=>{const d=new DataTransfer();d.items.add(new File(["성명: 김민수 010-1234-5678"],"붙여넣기통과.txt",{type:"text/plain"}));document.body.dispatchEvent(new ClipboardEvent("paste",{clipboardData:d,bubbles:true,cancelable:true}))})()');
  await until(() => run('pasted.includes("붙여넣기통과.txt")'), '파일 검토 꺼짐 시 붙여넣기 통과');
  // 3) 둘 다 끄기 + 영어 방패 안내 + 수동 파일 사본 유지
  await panel('document.querySelector("#aiFilter").click()');
  await until(() => shadow('this.querySelector(".badge")?.textContent === "검사 꺼짐"'), '방패 검사 꺼짐');
  await changeLanguage('en');
  await until(() => shadow('this.querySelector(".badge")?.textContent === "Checks off"'), '영어 방패 검사 꺼짐');
  await choose(files, '수동사본.csv', '성명,연락처\n박영희,010-9999-8888');
  await until(() => files.run('document.getElementById("preview").textContent.includes("[Name1]") || document.getElementById("preview").textContent.includes("[이름1]")'), '둘 다 꺼도 수동 사본 유지');
  await changeLanguage('ko');
  await panel('document.querySelector("#aiFilter").click(); document.querySelector("#fileReview").click()');
  await run('document.querySelector("textarea").value=""');
  await until(() => shadow('this.querySelector(".badge")?.textContent === "입력칸 검사 중"'), '둘 다 다시 켜기');
  console.log('통과 AI 필터·파일 검토 독립 토글, 열린 탭 동기화, 방패 안내, 수동 파일 사본 유지');

  // Claude·Gemini·ChatGPT 실제 첨부 입력 구조에 맞춘 드래그 첨부 및 입력 교체 검증(모의 DOM)
  const mockHtml = async (origin, html) => {
    const page = await browser.open(origin, (r) => r.url === origin ? { type: 'text/html', body: html } : { body: '{}' });
    await until(() => page.run('document.readyState === "complete"').catch(() => false), '모의 화면 ' + origin);
    const shadow = async (expr) => {
      const { root } = await page.call('DOM.getDocument', { depth: -1, pierce: true });
      const find = (n) => n.nodeName === 'PROMPT-SHIELD' ? n.shadowRoots[0] : n.children?.map(find).find(Boolean);
      const host = find(root); if (!host) return undefined;
      const { object } = await page.call('DOM.resolveNode', { backendNodeId: host.backendNodeId });
      const data = await page.call('Runtime.callFunctionOn', { objectId: object.objectId, functionDeclaration: 'function(){return ' + expr + '}', returnByValue: true });
      return data.result.value;
    };
    const open = () => until(() => shadow('!!this.querySelector("dialog[open]")'), '확인 창 ' + origin);
    const press = (label) => shadow(`[...this.querySelectorAll("button")].find(b=>b.textContent===${JSON.stringify(label)}).click()`);
    const drop = (name, text, type = 'text/plain') => page.run(`(()=>{const d=new DataTransfer();d.items.add(new File([${JSON.stringify(text)}],${JSON.stringify(name)},{type:${JSON.stringify(type)}}));document.body.dispatchEvent(new DragEvent("drop",{dataTransfer:d,bubbles:true,cancelable:true}))})()`);
    await until(() => shadow('this.querySelector(".badge")?.textContent === "입력칸 검사 중"'), '모의 방패 ' + origin);
    return { page, shadow, open, press, drop };
  };

  // Claude 모의 구조: input#chat-input-file-upload-onpage[data-testid=file-upload], window dragend로 오버레이 해제, 합성 drop 수신 시 오류 기록
  const claudeMock = await mockHtml('https://claude.ai/new', '<!doctype html><meta charset="utf-8"><textarea></textarea><input id="chat-input-file-upload-onpage" data-testid="file-upload" type="file" multiple><script>window.got=[];window.rawDrop=0;window.winDragEnd=0;document.getElementById("chat-input-file-upload-onpage").addEventListener("change",e=>{for(const f of e.target.files)window.got.push(f.name)});document.addEventListener("drop",()=>{window.rawDrop++});window.addEventListener("dragend",()=>{window.winDragEnd++});</script>');
  await claudeMock.drop('clean.txt', 'hello world');
  await until(() => claudeMock.page.run('got.length === 1'), 'Claude 깨끗한 드롭 첨부');
  assert.deepEqual(await claudeMock.page.run('[got, rawDrop, winDragEnd > 0]'), [['clean.txt'], 0, true]);
  // 같은 파일을 연속으로 다시 끌어다 놓아도 input.value 초기화로 정상 전달
  await claudeMock.drop('clean.txt', 'hello world');
  await until(() => claudeMock.page.run('got.length === 2'), 'Claude 동일 파일 재드롭 첨부');
  assert.deepEqual(await claudeMock.page.run('[got, rawDrop]'), [['clean.txt', 'clean.txt'], 0]);
  await claudeMock.drop('pii.txt', '연락처 010-2345-6789');
  await claudeMock.open();
  await claudeMock.press('올리지 않기');
  await sleep(150);
  assert.deepEqual(await claudeMock.page.run('[got, rawDrop]'), [['clean.txt', 'clean.txt'], 0]);
  await claudeMock.drop('pii2.txt', '연락처 010-2345-6789');
  await claudeMock.open();
  await claudeMock.press('그대로 올리기');
  await until(() => claudeMock.page.run('got.length === 3'), 'Claude 검토 후 허용 첨부');
  assert.deepEqual(await claudeMock.page.run('[got, rawDrop]'), [['clean.txt', 'clean.txt', 'pii2.txt'], 0]);

  // Gemini 모의 구조: 여러 input.hidden-file-input, [file-drop-zone] 빈 drop 초기화, 검토 도중 메뉴 입력 노드 제거 복구
  const geminiMock = await mockHtml('https://gemini.google.com/app', '<!doctype html><meta charset="utf-8"><div file-drop-zone class="xap-uploader-dropzone"><textarea></textarea><images-files-uploader><input id="menu" class="hidden-file-input" type="file" accept=".txt,.pdf" multiple></images-files-uploader><uploader><input id="media" class="hidden-file-input" type="file" accept="image/*,video/*" multiple><input id="doc" class="hidden-file-input" type="file" accept=".txt,.pdf" multiple></uploader></div><script>window.got=[];window.rawDropWithFiles=0;window.resetDrops=0;for(const id of ["menu","media","doc"])document.getElementById(id).addEventListener("change",e=>{for(const f of e.target.files)window.got.push(id+":"+f.name)});document.querySelector(".xap-uploader-dropzone").addEventListener("drop",e=>{if(e.dataTransfer?.files?.length)window.rawDropWithFiles++;else if(e.dataTransfer)window.resetDrops++});</script>');
  await geminiMock.drop('clean_g.txt', 'normal note');
  await until(() => geminiMock.page.run('got.length === 1'), 'Gemini 깨끗한 드롭 첨부');
  assert.deepEqual(await geminiMock.page.run('[got, rawDropWithFiles, resetDrops > 0]'), [['doc:clean_g.txt'], 0, true]);
  await geminiMock.drop('pii_g.txt', '김민수 010-3333-4444');
  await geminiMock.open();
  await geminiMock.press('그대로 올리기');
  await until(() => geminiMock.page.run('got.length === 2'), 'Gemini 검토 후 그대로 올리기 첨부');
  assert.deepEqual(await geminiMock.page.run('[got, rawDropWithFiles]'), [['doc:clean_g.txt', 'doc:pii_g.txt'], 0]);
  // 파일 선택 도중 menu 입력이 DOM에서 사라져도 live uploader 입력으로 전달
  const detachFile = path.join(root, 'detach_g.txt'); fs.writeFileSync(detachFile, '박영희 010-4444-5555');
  const { result: menuInput } = await geminiMock.page.call('Runtime.evaluate', { expression: 'document.getElementById("menu")' });
  await geminiMock.page.call('DOM.setFileInputFiles', { objectId: menuInput.objectId, files: [detachFile] });
  await geminiMock.open();
  await geminiMock.page.run('document.getElementById("menu").remove()');
  await geminiMock.press('그대로 올리기');
  await until(() => geminiMock.page.run('got.length === 3'), 'Gemini 노드 교체 복구 첨부');
  assert.equal(await geminiMock.page.run('got[2]'), 'doc:detach_g.txt');

  // ChatGPT 모의 구조: form 안의 4개 파일 입력 중 accept="" 다중 입력 선택
  const gptMock = await mockHtml('https://chatgpt.com/', '<!doctype html><meta charset="utf-8"><form><textarea></textarea><input id="cam" class="hidden" type="file" accept="image/*"><input id="vid" class="hidden" type="file" accept="image/*,video/*" multiple><input id="pic" class="hidden" type="file" accept="image/*" multiple><input id="all" class="hidden" type="file" accept="" multiple></form><script>window.got=[];window.rawDrop=0;for(const id of ["cam","vid","pic","all"])document.getElementById(id).addEventListener("change",e=>{for(const f of e.target.files)window.got.push(id+":"+f.name)});document.addEventListener("drop",()=>{window.rawDrop++});</script>');
  await gptMock.drop('clean_c.txt', 'normal note');
  await until(() => gptMock.page.run('got.length === 1'), 'ChatGPT 깨끗한 드롭 첨부');
  await gptMock.drop('pii_c.txt', '이철수 010-5555-6666');
  await gptMock.open();
  await gptMock.press('그대로 올리기');
  await until(() => gptMock.page.run('got.length === 2'), 'ChatGPT 검토 후 허용 첨부');
  assert.deepEqual(await gptMock.page.run('[got, rawDrop]'), [['all:clean_c.txt', 'all:pii_c.txt'], 0]);
  console.log('통과 Claude·Gemini·ChatGPT 모의 구조 드래그 첨부, 중복 방지, 입력 노드 교체 복구');

  // 권한이 이미 주어진 경우를 임시 프로필의 시험용 복사본에서 검증한다.
  const copy = path.join(root, 'optional'); fs.cpSync(here, copy, { recursive: true });
  const file = path.join(copy, 'manifest.json'), manifest = JSON.parse(fs.readFileSync(file));
  manifest.host_permissions = manifest.optional_host_permissions;
  fs.writeFileSync(file, JSON.stringify(manifest));
  const { id: other } = await browser.cdp('Extensions.loadUnpacked', { path: copy });
  const p = await browser.open(`chrome-extension://${other}/popup.html`);
  await until(() => p.run('!!document.getElementById("custom")').catch(() => false), '선택 사이트');
  const enabled = await p.run('chrome.runtime.sendMessage({type:"sites"})');
  assert.deepEqual(enabled, manifest.optional_host_permissions);
  for (const match of enabled) {
    const site = await mock(match.slice(0, -1));
    await site.write('성명: 김민수'); await site.open();
    assert.equal(await site.run('sent'), 0); await site.press('돌아가서 고치기');
    assert.equal(await site.run('fetch("/draft",{method:"POST",body:"김민수"}).then(()=>false,()=>true)'), true);
    assert.deepEqual(site.page.errors, []);
  }
  console.log('통과 선택 사이트 기본 비활성, 권한이 있는 모의 사이트 5곳의 전송·임시 저장 검사');
} finally {
  clearTimeout(timeout);
  await browser.close();
  fs.rm(root, { recursive: true, force: true }, () => {});
}
