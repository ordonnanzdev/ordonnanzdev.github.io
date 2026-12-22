import {createHash} from 'node:crypto';
import {mkdirSync, rmSync, writeFileSync} from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';

const repository = 'ordonnanzdev/ordonnanz';
const api = 'https://api.github.com/repos/' + repository;
const releases = 'https://github.com/' + repository + '/releases';
const formats = {
  windows: ['exe'],
  macos: ['pkg'],
  linux: ['deb', 'rpm', 'AppImage'],
  android: ['apk'],
};
const arches = {
  windows: ['x86_64', 'aarch64'],
  macos: ['x86_64', 'aarch64'],
  linux: ['x86_64', 'aarch64'],
  android: ['universal', 'aarch64', 'x86_64'],
};
const updateTargets = new Set([
  'linux-x86_64', 'linux-aarch64',
  ...['deb', 'rpm', 'apk', 'appimage', 'arch'].flatMap(format =>
    ['linux-x86_64', 'linux-aarch64'].map(base => `${base}-${format}`)),
  'macos-x86_64', 'macos-aarch64',
  'windows-x86_64', 'windows-aarch64',
  'android-universal', 'android-x86_64', 'android-aarch64',
]);
const formatExtensions = {
  deb: '.deb', rpm: '.rpm', apk: '.apk', appimage: '.appimage', arch: '.pkg.tar.zst',
};
const manifestName = /^ordonnanz-update-([a-z0-9._-]+)\.json$/;
const MAX_MANIFEST_BYTES = 32 * 1024;

function releaseAsset(raw, name, tag, maxSize = Infinity) {
  const url = `${releases}/download/${tag}/${name}`;
  const matches = raw.assets.filter(asset => asset.name === name);
  if (!matches.length) return null;
  const [asset] = matches;
  if (matches.length !== 1 || asset.state !== 'uploaded' || asset.browser_download_url !== url ||
      !Number.isSafeInteger(asset.size) || asset.size <= 0 || asset.size > maxSize ||
      (asset.digest != null && !/^sha256:[a-f0-9]{64}$/.test(asset.digest))) {
    throw new Error('Invalid release asset metadata');
  }
  return {url, size: asset.size, sha256: asset.digest?.slice(7) ?? null};
}

function parseRelease(raw) {
  const tag = raw.tag_name;
  if (raw.draft !== false || raw.prerelease !== false ||
      typeof tag !== 'string' || !/^v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(tag) ||
      !Array.isArray(raw.assets) || typeof raw.published_at !== 'string' ||
      !Number.isFinite(Date.parse(raw.published_at))) {
    throw new Error('Expected a published stable desktop release');
  }
  const packages = [];
  for (const [platform, extensions] of Object.entries(formats)) {
    for (const arch of arches[platform]) {
      for (const extension of extensions) {
        const name = `ordonnanz-${tag.slice(1)}-${platform}-${arch}.${extension}`;
        const asset = releaseAsset(raw, name, tag);
        if (!asset) continue;
        packages.push({platform, arch, extension, ...asset});
      }
    }
  }
  const manifests = [];
  const seenTargets = new Set();
  for (const asset of raw.assets) {
    const match = typeof asset.name === 'string' ? manifestName.exec(asset.name) : null;
    if (!match) continue;
    const target = match[1];
    if (!updateTargets.has(target)) throw new Error('Unknown update manifest target');
    if (seenTargets.has(target)) throw new Error('Duplicate update manifest');
    seenTargets.add(target);
    const metadata = releaseAsset(raw, asset.name, tag, MAX_MANIFEST_BYTES);
    manifests.push({target, name: asset.name, ...metadata});
  }
  manifests.sort((first, second) => first.target.localeCompare(second.target));
  return {
    snapshot: {
      tag,
      date: new Date(raw.published_at).toISOString().slice(0, 10),
      url: `${releases}/tag/${tag}`,
      packages,
      updates: manifests.map(manifest => manifest.target),
    },
    manifests,
  };
}

export function selectRelease(raw) {
  if (raw === null) return null;
  return parseRelease(raw).snapshot;
}

export function selectManifests(raw) {
  if (raw === null) return [];
  return parseRelease(raw).manifests;
}

async function fetchLatestRaw(token, request) {
  if (!token) throw new Error('Missing GitHub release reader');
  const get = suffix => request(api + suffix, {
    headers: {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + token},
    redirect: 'error', signal: AbortSignal.timeout(15000),
  });
  const result = await get('/releases/latest');
  if (result.status === 404) {
    // A private repository can also return 404 when the reader lacks access.
    const list = await get('/releases?per_page=1');
    if (list.ok) {
      const entries = await list.json();
      if (Array.isArray(entries) && entries.every(entry => entry.draft || entry.prerelease)) return null;
    }
  }
  if (!result.ok) throw new Error(`GitHub release lookup failed (HTTP ${result.status})`);
  return await result.json();
}

export async function fetchRelease(token, request = fetch) {
  const raw = await fetchLatestRaw(token, request);
  return raw === null ? null : selectRelease(raw);
}

export async function fetchPublishedRelease(token, request = fetch) {
  const raw = await fetchLatestRaw(token, request);
  if (raw === null) return {snapshot: null, manifests: []};
  const {snapshot, manifests} = parseRelease(raw);
  return {snapshot, manifests};
}

function validateManifest(data, target, tag) {
  const allowed = new Set(['schema_version', 'version', 'channel', 'target', 'url', 'sha256', 'signature', 'notes']);
  if (!data || typeof data !== 'object' || Array.isArray(data) ||
      Object.keys(data).some(key => !allowed.has(key))) {
    throw new Error('Invalid signed update manifest');
  }
  if (data.schema_version !== 2 || data.version !== tag.slice(1) || data.channel !== 'stable' ||
      data.target !== target || typeof data.url !== 'string' ||
      !/^https:\/\/[^\s]+$/.test(data.url) || data.url.length > 512 ||
      typeof data.sha256 !== 'string' || !/^[a-fA-F0-9]{64}$/.test(data.sha256) ||
      typeof data.signature !== 'string' || !/^[a-fA-F0-9]{128}$/.test(data.signature) ||
      (data.notes !== undefined && typeof data.notes !== 'string')) {
    throw new Error('Invalid signed update manifest');
  }
  const format = target.split('-')[2];
  if (format && !new URL(data.url).pathname.toLowerCase().endsWith(formatExtensions[format])) {
    throw new Error('Invalid signed update manifest');
  }
}

export async function writeUpdateFeed(manifests, tag, directory, request = fetch) {
  const stableDir = path.join(directory, 'stable');
  mkdirSync(stableDir, {recursive: true});
  for (const manifest of manifests) {
    const response = await request(manifest.url, {
      headers: {Accept: 'application/octet-stream'},
      redirect: 'follow',
      signal: AbortSignal.timeout(15000),
    });
    if (!response.ok) throw new Error(`Update manifest download failed (HTTP ${response.status})`);
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length !== manifest.size || bytes.length > MAX_MANIFEST_BYTES) {
      throw new Error('Invalid update manifest size');
    }
    if (manifest.sha256 !== null &&
        createHash('sha256').update(bytes).digest('hex') !== manifest.sha256) {
      throw new Error('Update manifest digest mismatch');
    }
    let data;
    try {
      data = JSON.parse(bytes.toString('utf8'));
    } catch {
      throw new Error('Invalid update manifest JSON');
    }
    validateManifest(data, manifest.target, tag);
    writeFileSync(path.join(stableDir, `${manifest.target}.json`), bytes, {mode: 0o644});
  }
  return manifests.length;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const {snapshot, manifests} = await fetchPublishedRelease(process.env.GH_TOKEN);
  writeFileSync(process.argv[2], JSON.stringify(snapshot), {mode: 0o600});
  if (process.argv[3]) {
    rmSync(process.argv[3], {recursive: true, force: true});
    if (snapshot) {
      await writeUpdateFeed(manifests, snapshot.tag, process.argv[3]);
    } else {
      mkdirSync(process.argv[3], {recursive: true});
    }
  }
}
