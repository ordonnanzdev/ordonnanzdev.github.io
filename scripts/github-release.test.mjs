import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync, readFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fetchPublishedRelease, fetchRelease, selectRelease, writeUpdateFeed} from './github-release.mjs';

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

test('publishes signed update manifests under the download page feed', async () => {
  const target = 'linux-x86_64-deb';
  const manifestBytes = Buffer.from(JSON.stringify({
    schema_version: 2, version: '1.2.3', channel: 'stable', target,
    url: `https://github.com/ordonnanzdev/ordonnanz/releases/download/${tag}/ordonnanz-1.2.3-linux-x86_64.deb`,
    sha256: 'a'.repeat(64), signature: 'b'.repeat(128), notes: 'Update notes',
  }));
  const manifestName = `ordonnanz-update-${target}.json`;
  const manifestAsset = {
    name: manifestName, size: manifestBytes.length, state: 'uploaded',
    digest: 'sha256:' + createHash('sha256').update(manifestBytes).digest('hex'),
    browser_download_url: `https://github.com/ordonnanzdev/ordonnanz/releases/download/${tag}/${manifestName}`,
  };
  const raw = {...stable, assets: [...stable.assets, manifestAsset]};
  const request = async url => {
    if (url === 'https://api.github.com/repos/ordonnanzdev/ordonnanz/releases/latest') return Response.json(raw);
    if (url === manifestAsset.browser_download_url) return new Response(manifestBytes, {status: 200});
    throw new Error('Unexpected request ' + url);
  };
  const {snapshot, manifests} = await fetchPublishedRelease('fixture', request);
  assert.deepEqual(snapshot.updates, [target]);
  assert.equal(manifests.length, 1);
  const directory = mkdtempSync(path.join(tmpdir(), 'ordonnanz-feed-'));
  try {
    assert.equal(await writeUpdateFeed(manifests, snapshot.tag, directory, request), 1);
    assert.deepEqual(readFileSync(path.join(directory, 'stable', `${target}.json`)), manifestBytes);
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

test('rejects unsupported update targets and invalid manifest contents', async () => {
  const name = 'ordonnanz-update-linux-private.json';
  const unknown = {...stable, assets: [{name, size: 10, state: 'uploaded', digest: null,
    browser_download_url: `https://github.com/ordonnanzdev/ordonnanz/releases/download/${tag}/${name}`}]};
  assert.throws(() => selectRelease(unknown));
  const bad = Buffer.from(JSON.stringify({schema_version: 2, version: '9.9.9', channel: 'stable',
    target: 'linux-x86_64-deb', url: 'https://github.com/example/package.deb',
    sha256: 'a'.repeat(64), signature: 'b'.repeat(128)}));
  const manifest = {target: 'linux-x86_64-deb', url: 'https://example.org/manifest.json',
    size: bad.length, sha256: createHash('sha256').update(bad).digest('hex')};
  const directory = mkdtempSync(path.join(tmpdir(), 'ordonnanz-feed-'));
  try {
    await assert.rejects(writeUpdateFeed([manifest], tag,
      directory, async () => new Response(bad, {status: 200})));
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

test('binds Linux target formats to matching package extensions', async () => {
  const appimageName = 'ordonnanz-update-linux-x86_64-appimage.json';
  const assetEntry = {
    name: appimageName, size: 10, state: 'uploaded', digest: null,
    browser_download_url: `https://github.com/ordonnanzdev/ordonnanz/releases/download/${tag}/${appimageName}`,
  };
  assert.deepEqual(
    selectRelease({...stable, assets: [assetEntry]}).updates,
    ['linux-x86_64-appimage'],
  );
  const bytes = Buffer.from(JSON.stringify({
    schema_version: 2, version: '1.2.3', channel: 'stable', target: 'linux-x86_64-deb',
    url: 'https://github.com/example/package.rpm',
    sha256: 'a'.repeat(64), signature: 'b'.repeat(128),
  }));
  const manifest = {
    target: 'linux-x86_64-deb', url: 'https://example.org/manifest.json',
    size: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex'),
  };
  const directory = mkdtempSync(path.join(tmpdir(), 'ordonnanz-feed-'));
  try {
    await assert.rejects(writeUpdateFeed([manifest], tag, directory,
      async () => new Response(bytes, {status: 200})));
  } finally {
    rmSync(directory, {recursive: true, force: true});
  }
});

test('desktop and Android package formats are discovered when present', () => {
  const android = asset('android', 'universal', 'apk');
  const appimage = asset('linux', 'x86_64', 'AppImage');
  const snapshot = selectRelease({...stable, assets: [...stable.assets, android, appimage]});
  assert(snapshot.packages.some(item => item.platform === 'android' && item.arch === 'universal'));
  assert(snapshot.packages.some(item => item.platform === 'linux' && item.extension === 'AppImage'));
});
