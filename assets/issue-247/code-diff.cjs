const path = require('node:path');
const fs = require('node:fs');
const assert = require('node:assert/strict');
module.exports = async ({ window, origin, id, wait }) => {
  const wc = window.webContents, ev = code => wc.executeJavaScript(code);
  const {element,button,click} = require(path.join(process.cwd(),'dist/app/candidate-ui-driver.cjs'))(wc,wait);
  await require(path.join(process.cwd(),'dist/app/code-appearance-smoke.cjs'))({window,origin,restore:false});
  await window.loadURL(origin+'/repositories/'+id);
  await click(button('查看差异 candidate.txt（已暂存）'));
  await wait(wc, element('.diff-code-row--add'));
  async function colors(selector) {
    const values = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(selector)});return {size:getComputedStyle(e).fontSize,color:getComputedStyle(e).color,selection:getComputedStyle(e,'::selection').color,bg:getComputedStyle(document.querySelector('.code-diff')).backgroundColor}})()`);
    assert.equal(values.bg,'rgb(17, 34, 51)'); assert.equal(values.size,'18px'); assert.equal(values.selection,values.color); console.log(selector,values);
  }
  await colors('.diff-code-row--add code');
  await ev(`Array.from(document.querySelectorAll('.diff-view-switch label')).find(e=>e.textContent.includes('分栏视图')).click()`);
  await wait(wc,element('.diff-split-cell--add code'));
  await colors('.diff-split-cell--add code');
  assert.deepEqual(await ev(`['add','remove'].map(k=>getComputedStyle(document.querySelector('.diff-split-cell--'+k+' code'),'::before').content)`),['"+"','"-"']);
  await click(button('在整个文件中查看差异'));
  await wait(wc,element('[aria-label="在整个文件中查看差异"][aria-pressed="true"]'));
  await click(button('全屏查看差异')); await wait(wc,element('.diff-shell--fullscreen .code-diff'));
  await wait(wc, "document.querySelector('.code-diff')?.textContent.includes('changed in the workspace')");
  await new Promise(r=>setTimeout(r,450));
  fs.writeFileSync(path.join(process.env.ALUNE_CANDIDATE_EVIDENCE,'custom-fullscreen.png'),(await wc.capturePage()).resize({width:1440}).toPNG());
  await click(button('退出全屏查看')); await wait(wc,"!document.querySelector('.diff-shell--fullscreen')");
};
