// Optional live, anonymous, read-only UI acceptance. Run with a disposable
// candidate fixture only; never change an existing registered working tree.
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const { execFileSync } = require("node:child_process");
module.exports = async ({ window, origin, id, repo, wait }) => {
  assert.equal(path.dirname(repo), process.env.ALUNE_SMOKE_DIR);
  const provider = process.env.ALUNE_PUBLIC_PROVIDER;
  assert.ok(["github", "gitlab"].includes(provider));
  const url =
    provider === "github"
      ? "https://github.com/ShaoClean/Alune.git"
      : "https://gitlab.com/gitlab-org/gitlab.git";
  const git = (...args) =>
    execFileSync("git", ["-C", repo, ...args], { encoding: "utf8" }).trim();
  const before = [git("rev-parse", "HEAD"), git("status", "--porcelain")];
  const local = git("remote", "get-url", "origin");
  git("remote", "set-url", "--push", "origin", local);
  git("remote", "set-url", "origin", url);
  const w = window.webContents,
    ev = (x) => w.executeJavaScript(x);
  const visible = "e=>e.getClientRects().length&&!e.closest('[inert]')";
  const select = (s) =>
    "[...document.querySelectorAll(" +
    JSON.stringify(s) +
    ")].find(" +
    visible +
    ")";
  const click = (e) =>
    wait(
      w,
      "(()=>{const e=(" +
        e +
        ");if(!e||e.disabled)return false;e.click();return true})()",
    );
  const cases = [],
    counts = () => ev("Array.from(window.__aluneAudit?.counts??[])");
  let last = new Map(await counts());
  async function record(ui, scenario, observation) {
    const next = new Map(await counts());
    const executed = [...next]
      .filter(([i, n]) => n > (last.get(i) || 0))
      .map(([i]) => i);
    cases.push({ ui, scenario, observation, executed });
    last = next;
    fs.writeFileSync(
      path.join(
        process.env.ALUNE_CANDIDATE_EVIDENCE,
        "public-review-" + provider + ".json",
      ),
      JSON.stringify({ provider, url, cases }, null, 2),
    );
  }
  await window.loadURL(origin + "/repositories/" + id + "?panel=pull-requests");
  const list = ".pull-request-list .pull-request-row",
    row = select(list + "__open");
  await wait(w, row);
  const rows = await ev(
    "[...document.querySelectorAll(" +
      JSON.stringify(list) +
      ")].map(row=>({title:row.querySelector('.pull-request-row__open').textContent,link:row.querySelector('a').href}))",
  );
  let info = rows[0];
  if (provider === "gitlab") {
    info = null;
    for (const candidate of rows.slice(0, 12)) {
      const iid = candidate.link.split("/").pop();
      const res = await fetch(
        "https://gitlab.com/api/v4/projects/gitlab-org%2Fgitlab/merge_requests/" +
          iid +
          "/diffs?per_page=2",
        { signal: AbortSignal.timeout(6000) },
      );
      if (res.ok && (await res.json()).length >= 2) {
        info = candidate;
        break;
      }
    }
    assert.ok(info, "no listed MR with a public Diff");
  }
  assert.ok(info.link.startsWith(url.slice(0, -4) + "/"));
  await click(
    "[...document.querySelectorAll(" +
      JSON.stringify(list) +
      ")].find(e=>e.querySelector('a').href===" +
      JSON.stringify(info.link) +
      ")?.querySelector('button')",
  );
  await wait(
    w,
    "document.querySelector('.pull-request-detail__heading h2')?.textContent===" +
      JSON.stringify(info.title),
  );
  const file = (n) =>
    "document.querySelectorAll('.pull-request-files__list button[title]')[" +
    n +
    "]";
  await wait(w, file(0));
  const available = await ev(
    "document.querySelectorAll('.pull-request-files__list button[title]').length",
  );
  const picked = await ev("(" + file(available >= 2 ? 1 : 0) + ").title");
  await click(file(available >= 2 ? 1 : 0));
  await wait(
    w,
    "document.querySelector('.pull-request-files__diff')?.getAttribute('aria-label')===" +
      JSON.stringify("Diff " + picked),
  );
  await record(
    ["UI-031", "UI-032"],
    "public repository list opens the same request title and selects the matching file diff",
    { ...info, available, picked },
  );
  const tabs = select('[aria-label="审阅内容"]');
  await ev(
    "(" +
      tabs +
      ").dispatchEvent(new KeyboardEvent('keydown',{key:'End',bubbles:true}))",
  );
  await wait(
    w,
    "document.querySelector('[aria-label=审阅内容] [role=tab][aria-selected=true]')?.textContent.includes('概览')",
  );
  await ev(
    "(" +
      tabs +
      ").dispatchEvent(new KeyboardEvent('keydown',{key:'Home',bubbles:true}))",
  );
  await wait(w, file(0));
  await click(select('button[aria-label="返回列表"]'));
  await wait(w, row);
  await record(
    ["UI-031", "UI-032"],
    "review tabs respond to End/Home and Return restores the request list",
    { ...info },
  );
  await window.loadURL(origin + "/pull-requests");
  const center = ".pr-center-list .pull-request-row",
    search = select('input[aria-label="搜索 PR/MR"]');
  await wait(w, select(center + "__open"));
  const value = String(Number(info.link.split("/").pop()));
  assert.ok(/^[1-9]\d*$/.test(value));
  await ev(
    "(()=>{const e=(" +
      search +
      ");Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e," +
      JSON.stringify(value) +
      ");e.dispatchEvent(new Event('input',{bubbles:true}));})()",
  );
  const byLink =
    "[...document.querySelectorAll(" +
    JSON.stringify(center) +
    ")].find(e=>e.querySelector('a')?.href===" +
    JSON.stringify(info.link) +
    ")";
  await wait(w, byLink);
  await click("(" + byLink + ")?.querySelector('button')");
  await wait(
    w,
    "document.querySelector('.pr-center-detail h2')?.textContent===" +
      JSON.stringify(info.title),
  );
  assert.deepEqual(
    [git("rev-parse", "HEAD"), git("status", "--porcelain")],
    before,
  );
  await record(
    ["UI-069", "UI-032"],
    "cross-repository center searches by the same public request number and opens its matching detail; Git state unchanged",
    { ...info },
  );
};
