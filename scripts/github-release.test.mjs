import assert from 'node:assert/strict';
import test from 'node:test';
import {fetchRelease, selectRelease} from './github-release.mjs';

const tag = 'v1.2.3';
const asset = (os, arch, ext) => {
  const name = `ordonnanz-1.2.3-${os}-${arch}.${ext}`;
  return {name, size: 10000, state: 'uploaded', digest: 'sha256:' + 'a'.repeat(64),
    browser_download_url: `https://github.com/ordonnanzdev/ordonnanz/releases/download/${tag}/${name}`};
};
const stable = {tag_name: tag, draft: false, prerelease: false, published_at: '2026-03-01T10:00:00Z',
  assets: ['x86_64', 'aarch64'].flatMap(arch => [
    asset('windows', arch, 'exe'), asset('macos', arch, 'pkg'),
    asset('linux', arch, 'deb'), asset('linux', arch, 'rpm'),
  ])};

test('reads only stable installers and omits unrelated release fields', async () => {
  const data = await fetchRelease('fixture', async (url, options) => {
    assert.equal(url, 'https://api.github.com/repos/ordonnanzdev/ordonnanz/releases/latest');
    assert.equal(options.redirect, 'error');
    return Response.json({...stable, body: 'private notes', assets: [...stable.assets, {name: 'other.zip'}]});
  });
  assert.equal(data.packages.length, 8);
  assert.equal(data.packages[0].sha256, 'a'.repeat(64));
  assert.equal(data.tag, tag);
  assert.equal(JSON.stringify(data).includes('private notes'), false);
  assert.deepEqual(selectRelease({...stable, assets: []}).packages, []);
});

test('rejects unpublished, malformed and ambiguous assets', () => {
  const first = stable.assets[0];
  for (const change of [{draft: true}, {prerelease: true}, {tag_name: 'v1.2.3-beta'},
    {assets: [first, first]}, ...[{browser_download_url: 'https://example.org'}, {size: 0},
      {state: 'new'}, {digest: 'broken'}].map(fields => ({assets: [{...first, ...fields}]}))]) {
    assert.throws(() => selectRelease({...stable, ...change}));
  }
});

test('distinguishes no release from missing credentials and API failures', async () => {
  const missing = () => new Response(null, {status: 404});
  assert.equal(await fetchRelease('fixture', url => url.endsWith('latest') ? missing() : Response.json([])), null);
  await assert.rejects(fetchRelease('fixture', url => url.endsWith('latest') ? missing() : Response.json([stable])));
  await assert.rejects(fetchRelease('', missing));
  await assert.rejects(fetchRelease('fixture', missing));
  await assert.rejects(fetchRelease('fixture', () => new Response(null, {status: 403})));
});
