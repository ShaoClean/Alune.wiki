const fs = require('node:fs');
const path = require('node:path');
module.exports = async ({ window, origin, id, wait }) => {
  const wc = window.webContents;
  const { element, button, click } = require(path.join(process.cwd(), 'dist/app/candidate-ui-driver.cjs'))(wc, wait);
  const page = async (route, selector) => { await window.loadURL(origin + route); await wait(wc, element(selector)); };
  const capture = async (name) => {
    await wc.executeJavaScript(`(async () => {
      await document.fonts.ready;
      const frame = () => new Promise(r => requestAnimationFrame(r));
      await frame(); await frame();
      await Promise.allSettled(document.getAnimations().filter(a => Number.isFinite(a.effect?.getComputedTiming().endTime)).map(a => a.finished));
      await frame(); await frame();
    })()`);
    await new Promise(resolve => setTimeout(resolve, 350));
    const image = await wc.capturePage();
    if (image.isEmpty()) throw Error('Empty screenshot');
    fs.writeFileSync(path.join(process.env.ALUNE_CANDIDATE_EVIDENCE, name + '.png'), image.resize({width:1440}).toPNG());
  };
  for (const theme of ['light','dark']) {
    await page('/settings/appearance', `input[value=${theme}]`);
    await wc.executeJavaScript(`document.querySelector('input[value=${theme}]').click()`);
    await wait(wc, `document.documentElement.dataset.theme === '${theme}' && document.querySelector('input[value=${theme}]').checked`);
    await capture('settings-' + theme);
    await page('/repositories/' + id, '.repository-toolbar');
    await click(button('查看差异 candidate.txt（已暂存）'));
    await wait(wc, element('.diff-code-row--add'));
    await capture('workspace-' + theme);
    if(theme==='light') {
      await click(element('.branch-pill')); await wait(wc, element('.branch-picker__option')); await capture('branch-picker');
    } else {
      wc.setZoomFactor(2); await wait(wc, 'innerWidth < 900'); await capture('workspace-zoom');
      if (await wc.executeJavaScript('document.documentElement.scrollWidth > innerWidth + 1')) throw Error('Document overflows at 200%');
      wc.setZoomFactor(1);
      await click(button('提交历史')); await wait(wc, element('.history-row__message')); await capture('history');
      await click(button('分支')); await wait(wc, element('.branch-list')); await capture('branches');
      await page('/repositories', '.repository-card'); await capture('repositories');
      await page('/connections', '.stat-card'); await capture('connections');
      await page('/pull-requests', '.pr-center-header');
      await click(element('.pr-center-header .pr-center-actions button')); await wait(wc, element('.pr-center-drawer[open]')); await capture('pr-center');
    }
  }
};
