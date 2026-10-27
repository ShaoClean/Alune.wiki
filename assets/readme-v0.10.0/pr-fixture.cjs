// Screenshot-only: PR/MR fixture with three demo tokens linked to the SSH repository.
const project = process.argv[2];
const { startPullRequestsFixture } = require(project + '/apps/web/tests/pull-requests-fixture.cjs');
(async () => {
  const fixture = await startPullRequestsFixture();
  const base = `${fixture.url}/api`;
  const request = async (path, body, method = 'POST') => {
    const r = await fetch(base + path, { method, headers: { 'Content-Type': 'application/json' }, ...(body ? { body: JSON.stringify(body) } : {}) });
    if (!r.ok) throw new Error(path + ' ' + r.status + ' ' + (await r.text()));
    return r.json();
  };
  let settings = await request('/access-tokens', null, 'GET');
  for (const [name, remote, provider, target] of [
    ['GitHub 演示令牌', 'origin', 'github', 'https://github.com/fixture/alune'],
    ['GitLab 演示令牌', 'gitlab', 'gitlab', 'https://gitlab.com/team/alune'],
    ['自建 GitLab 演示令牌', 'upstream', 'gitlab', 'https://gitlab.example.com/team/sub/alune'],
  ]) {
    settings = await request('/access-tokens', { name, value: 'isolated-test-token', revision: settings.revision });
    const tokenId = settings.tokens.find((t) => t.name === name).id;
    settings = await request(`/repositories/${fixture.main.id}/pull-requests/token`, { remote, provider, target, tokenId, revision: settings.revision });
  }
  console.log('PR_FIXTURE ' + fixture.url);
  const close = async () => { await fixture.close(); process.exit(0); };
  process.once('SIGINT', close);
  process.once('SIGTERM', close);
})().catch((e) => { console.error(e); process.exit(1); });
