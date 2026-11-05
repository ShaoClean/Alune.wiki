const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  p = require("node:path"),
  { execFileSync } = require("node:child_process");
module.exports = async ({ window, origin, wait }) => {
  const repo = process.env.ALUNE_TEST_REVIEW_REPO,
    url = process.env.ALUNE_TEST_REVIEW_URL,
    w = window.webContents;
  assert.equal(new URL(url).hostname, "127.0.0.1");
  assert.equal(
    execFileSync("git", ["-C", repo, "remote", "get-url", "origin"], {
      encoding: "utf8",
    }).trim(),
    url,
  );
  const ev = (x) => w.executeJavaScript(x),
    visible = "e=>e.getClientRects().length&&!e.closest('[inert]')",
    sel = (q) =>
      "[...document.querySelectorAll(" +
      JSON.stringify(q) +
      ")].find(" +
      visible +
      ")",
    aria = (q) => sel('[aria-label="' + q + '"]'),
    btn = (label, scope = "button") =>
      "[...document.querySelectorAll(" +
      JSON.stringify(scope) +
      ")].filter(" +
      visible +
      ').find(e=>e.textContent.replace(/\\s/g,"")===' +
      JSON.stringify(label.replace(/\s/g, "")) +
      ")";
  const click = (x) =>
    wait(
      w,
      `(()=>{const e=(${x});if(!e||e.disabled||e.getAttribute('aria-disabled')==='true'||e.classList.contains('ant-btn-loading'))return false;e.click();return true;})()`,
    );
  const fill = (x, value) =>
    wait(
      w,
      `(()=>{const e=(${x});if(!e||e.disabled||e.readOnly)return false;e.focus();Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)});e.dispatchEvent(new Event('input',{bubbles:true}));return true;})()`,
    );
  const select = async (label, name) => {
    await wait(
      w,
      `(()=>{const e=(${aria(label)})?.closest('.ant-select');if(!e)return false;e.dispatchEvent(new MouseEvent('mousedown',{bubbles:true}));return true})()`,
    );
    await click(btn(name, ".ant-select-item-option"));
  };
  const receipts = [],
    counts = () => ev("Array.from(window.__aluneAudit?.counts??[])");
  let before = new Map(await counts());
  async function record(ui, scenario) {
    const current = new Map(await counts());
    const executed = [...current]
      .filter(([id, n]) => n > (before.get(id) || 0))
      .map((x) => x[0]);
    before = current;
    receipts.push({ ui, scenario, executed });
    fs.writeFileSync(
      p.join(process.env.ALUNE_CANDIDATE_EVIDENCE, "review.json"),
      JSON.stringify(receipts, null, 2),
    );
  }
  await window.loadURL(origin + "/repositories");
  await click(aria("打开本地仓库"));
  await fill(sel("#local-repo-path"), repo);
  await click(btn("检查仓库"));
  await click(btn("打开工作区", ".a-dlg-actions button"));
  await click(aria("PR/MR"));
  await wait(w, sel(".pull-requests-access-toggle"));
  if (
    !(await ev(
      "document.querySelector('.pull-requests-access-toggle').getAttribute('aria-expanded')==='true'",
    ))
  )
    await click(sel(".pull-requests-access-toggle"));
  await select("托管平台", "GitLab（自建）");
  await click(btn('应用到此仓库'));
  await wait(w,btn('已记住选择'));

  await click(sel(".pull-requests-auth summary"));
  await fill(aria("访问令牌"), "local-test-token");
  await click(btn("应用令牌"));
  await wait(
    w,
    "document.querySelector('.pull-requests-auth summary')?.textContent.includes('已应用')",
  );
  const row = "document.querySelector('.pull-request-row__open')";
  // Session-token application posts a read-only status notification. Dismiss
  // it before interacting with controls beneath the modal.
  async function dismiss() {
    for (let i = 0; i < 4; i++) {
      const node = await ev(
        "document.querySelector('.feedback-dialog[open]')?.innerText",
      );
      if (!node) return;
      console.log("Fixture UI notice:", node.slice(0, 220));
      await click(sel('.feedback-dialog[open] [aria-label="关闭提示"]'));
      await new Promise((ok) => setTimeout(ok, 100));
    }
  }
  await dismiss();
  try {
    await wait(w, row);
  } catch (e) {
    await dismiss();
    throw e;
  }
  const title = await ev("(" + row + ").textContent");
  await click(row);
  await wait(
    w,
    "document.querySelector('.pull-request-detail__heading h2')?.textContent===" +
      JSON.stringify(title),
  );
  await wait(w, sel(".pull-request-files__list button[title]"));
  const file = await ev(
    "document.querySelector('.pull-request-files__list button[title]').title",
  );
  await wait(
    w,
    "document.querySelector('.pull-request-files__diff')?.getAttribute('aria-label')===" +
      JSON.stringify("Diff " + file),
  );
  await record(
    ["UI-032", "UI-031"],
    "select the self-hosted GitLab platform, apply a one-session token, open the selected MR and load its real file Diff",
  );
  await click(btn("评论与讨论", '[aria-label="审阅内容"] [role="tab"]'));
  const comment = "A local-only UI acceptance comment";
  await fill(aria("普通评论内容"), comment);
  await click(btn("发表评论"));
  await wait(
    w,
    "[...document.querySelectorAll('.pull-request-thread')].some(e=>e.textContent.includes(" +
      JSON.stringify(comment) +
      "))",
  );
  await record(
    ["UI-030", "UI-031"],
    "post a comment through the discussion composer and see the same text in the resulting thread",
  );
  await click(aria("返回列表"));
  await click(btn("创建 PR/MR"));
  await wait(w, aria("PR/MR 标题"));
  const newTitle = "Controlled draft from UI";
  await fill(aria("PR/MR 标题"), newTitle);
  await fill(aria("PR/MR 描述"), "Only sent to the disposable HTTPS peer.");
  fs.writeFileSync(
    p.join(process.env.ALUNE_CANDIDATE_EVIDENCE, "typed-before-preview"),
    "true",
  );
  const draft =
    "[...document.querySelectorAll('.a-dlg-shell label')].find(e=>e.textContent.includes('创建为草稿'))?.querySelector('input')";
  await wait(w, draft);
  if (!(await ev("(" + draft + ").checked"))) await click(draft);
  await click(btn("创建草稿", ".a-dlg-actions button"));
  await wait(
    w,
    "document.querySelector('.pull-request-detail__heading h2')?.textContent.includes(" +
      JSON.stringify(newTitle) +
      ")",
  );
  await record(
    ["UI-012", "UI-031", "UI-032"],
    "create a draft MR for the previewed source branch and open the returned request",
  );
  await window.loadURL(origin+'/pull-requests');
  const centerList='.pr-center-list .pull-request-row__open',centerRow=`[...document.querySelectorAll('${centerList}')].find(e=>e.textContent.includes(${JSON.stringify(newTitle)}))`;
  await wait(w,centerRow);
  await click(sel('.pr-center-actions button:first-child'));
  await wait(w,"document.querySelector('.pr-center-drawer')?.innerText.includes('team/sub/alune') || [...document.querySelectorAll('[role=dialog]')].some(e=>e.getClientRects().length&&e.textContent.includes('team/sub/alune'))");
  await click(aria('关闭数据来源'));
  await select('筛选平台','GitHub');
  await wait(w,"!document.querySelector('.pr-center-list .pull-request-row__open') && !document.querySelector('.pr-center-actions .ant-btn-loading')");
  await select('筛选平台','GitLab');await wait(w,centerRow);
  await fill(aria('搜索 PR/MR'),'unmatched UI receipt');
  await wait(w,"!document.querySelector('.pr-center-list .pull-request-row__open')");
  await fill(aria('搜索 PR/MR'),newTitle);await wait(w,centerRow);await click(centerRow);
  await wait(w,"document.querySelector('.pr-center-detail h2')?.textContent.includes("+JSON.stringify(newTitle)+")");
  await click(btn('← PR/MR 中心'));await wait(w,centerRow);
  await record(['UI-069','UI-032','UI-031'],'cross-repository center discovers saved source, composes platform and search filters, opens the exact new MR and returns to its filtered list');
};
