import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';

const repository = 'ordonnanzdev/ordonnanz';
const api = 'https://api.github.com/repos/' + repository;
const releases = 'https://github.com/' + repository + '/releases';
const formats = {windows: ['exe'], macos: ['pkg'], linux: ['deb', 'rpm']};

export function selectRelease(raw) {
  if (raw === null) return null;
  const tag = raw.tag_name;
  if (raw.draft !== false || raw.prerelease !== false ||
      typeof tag !== 'string' || !/^v(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*)){2}$/.test(tag) ||
      !Array.isArray(raw.assets) || typeof raw.published_at !== 'string' ||
      !Number.isFinite(Date.parse(raw.published_at))) {
    throw new Error('Expected a published stable desktop release');
  }
  const packages = [];
  for (const [platform, extensions] of Object.entries(formats)) {
    for (const arch of ['x86_64', 'aarch64']) {
      for (const extension of extensions) {
        const name = `ordonnanz-${tag.slice(1)}-${platform}-${arch}.${extension}`;
        const url = `${releases}/download/${tag}/${name}`;
        const matches = raw.assets.filter(asset => asset.name === name);
        if (!matches.length) continue;
        const [asset] = matches;
        if (matches.length !== 1 || asset.state !== 'uploaded' || asset.browser_download_url !== url ||
            !Number.isSafeInteger(asset.size) || asset.size <= 0 ||
            (asset.digest != null && !/^sha256:[a-f0-9]{64}$/.test(asset.digest))) {
          throw new Error('Invalid desktop release asset metadata');
        }
        packages.push({platform, arch, extension, url, size: asset.size, sha256: asset.digest?.slice(7) ?? null});
      }
    }
  }
  return {tag, date: new Date(raw.published_at).toISOString().slice(0, 10),
    url: `${releases}/tag/${tag}`, packages};
}

export async function fetchRelease(token, request = fetch) {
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
  return selectRelease(await result.json());
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const snapshot = await fetchRelease(process.env.GH_TOKEN);
  writeFileSync(process.argv[2], JSON.stringify(snapshot), {mode: 0o600});
}
