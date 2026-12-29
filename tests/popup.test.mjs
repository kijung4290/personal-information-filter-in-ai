// 단추를 눌렀을 때 뜨는 진짜 팝업의 크기를 잰다. popup.html을 탭으로 열면 창이 쪼그라드는 문제가 보이지 않는다.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { launch, sleep, until } from './browser.mjs';

const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ps-popup-')), shots = process.argv[2];
const browser = launch(path.join(root, 'profile'), ['--window-size=1280,900']);
const guard = setTimeout(() => { console.log('실패: 1분 초과'); browser.kill(); process.exit(1); }, 60000);
try {
  const { id } = await browser.cdp('Extensions.loadUnpacked', { path: path.join(import.meta.dirname, '../extension') });
  const tab = await browser.open(`chrome-extension://${id}/popup.html`);
  await until(() => tab.run('document.body.classList.contains("tab") && !document.getElementById("custom").disabled').catch(() => false), '설정 탭', 20000);
  const targets = async () => (await browser.cdp('Target.getTargets')).targetInfos.filter((t) => t.url.endsWith('/popup.html'));
  const before = (await targets()).map((t) => t.targetId);
  await tab.run('chrome.action.openPopup()');
  const { targetId } = await until(async () => (await targets()).find((t) => !before.includes(t.targetId)), '팝업');
  const { sessionId } = await browser.cdp('Target.attachToTarget', { targetId, flatten: true });
  const run = async (expression) => (await browser.cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }, sessionId)).result.value;
  await until(() => run('document.querySelector("nav button")?.onclick && !document.getElementById("custom").disabled'), '팝업 준비', 20000);
  for (const language of ['ko', 'en']) {
    await run(`document.querySelector("#language").value="${language}"; document.querySelector("#language").dispatchEvent(new Event("change"))`);
    await until(() => run(`document.documentElement.lang === "${language}"`), '팝업 언어');
    for (const view of ['home', 'work', 'sites', 'stats']) {
      await run(`document.querySelector('[data-view=${view}]').click()`); await sleep(400);
      const size = await run('({ main: document.querySelector("main").offsetWidth, view: innerWidth, over: document.documentElement.scrollWidth > innerWidth, tab: document.body.classList.contains("tab") })');
      assert.deepEqual([size.main, size.over, size.tab], [580, false, false], view); assert.ok(size.view >= 580 && size.view <= 800, view + ' 창 폭 ' + size.view);
      if (shots) { fs.mkdirSync(shots, { recursive: true }); fs.writeFileSync(path.join(shots, `팝업-${language}-${view}.png`), Buffer.from((await browser.cdp('Page.captureScreenshot', {}, sessionId)).data, 'base64')); }
    }
  }
  console.log('통과 한국어·영어 팝업 네 화면의 폭이 580px로 일정하고 가로로 넘치지 않음');
  for (const width of [1280, 420]) {
    await tab.call('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
    assert.equal(await tab.run('document.querySelector("main").offsetWidth'), Math.min(760, width)); assert.equal(await tab.run('document.documentElement.scrollWidth > innerWidth'), false);
  }
  assert.deepEqual(tab.errors, []); console.log('통과 설정 탭은 760px, 좁은 창에서는 창 폭에 맞춤');
} finally {
  clearTimeout(guard); await browser.close();
  fs.rm(root, { recursive: true, force: true }, () => {});
}
