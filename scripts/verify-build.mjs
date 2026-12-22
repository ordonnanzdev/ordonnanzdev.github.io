#!/usr/bin/env node
/**
 * Post-build verification for the Docusaurus docs site.
 *
 * Checks:
 *  - required landing/docs/blog/release/agent routes exist in build output
 *  - llms.txt / llms-full.txt / Markdown copies and agent files exist
 *  - local links in built HTML respect the configured baseUrl
 *  - links inside llms.txt resolve to generated files
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(scriptDir, '..');
const buildDir = path.join(websiteRoot, 'build');

const repoSlug = process.env.GITHUB_REPOSITORY || 'ordonnanzdev/ordonnanzdev.github.io';
const [owner = 'ordonnanzdev', repoName = 'ordonnanzdev.github.io'] = repoSlug.split('/');
const isUserSite = repoName.toLowerCase() === `${owner.toLowerCase()}.github.io`;
const rawBase = process.env.SITE_BASE_URL || (isUserSite ? '/' : `/${repoName}/`);
const baseUrl = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}

function exists(...parts) {
  return fs.existsSync(path.join(buildDir, ...parts));
}

function pageExists(route) {
  const clean = route.replace(/^\/+|\/+$/g, '');
  if (!clean) return exists('index.html');
  return (
    exists(`${clean}.html`) ||
    exists(clean, 'index.html') ||
    exists('index.html') && route === '/'
  );
}

function walkHtml(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkHtml(full));
    else if (entry.isFile() && entry.name.endsWith('.html')) out.push(full);
  }
  return out;
}

const requiredFiles = [
  'index.html',
  '404.html',
  'sitemap.xml',
  'llms.txt',
  'llms-full.txt',
  'agents/AGENTS.md',
  'agents/ordonnanz-agent-SKILL.md',
  'llms/index.md',
  'llms/guides/introduction.md',
  'llms/guides/connect.md',
  'llms/guides/first-session.md',
  'llms/guides/troubleshooting.md',
  'llms/guides/route-lab.md',
  'llms/guides/operator-checklist.md',
  'llms/tutorials/index.md',
  'llms/tutorials/first-connection.md',
  'llms/project/compatibility.md',
  'llms/project/implementation.md',
  'llms/adr/0001-language.md',
  'llms/agents.md',
];

for (const file of requiredFiles) {
  check(exists(file), `missing required file: ${file}`);
}

const demos = JSON.parse(fs.readFileSync(path.join(buildDir, 'llms/demos.json'), 'utf8'));
const pages = new Map();
for (const demo of demos) {
  const asset = 'llms/guides/media/' + demo.id;
  check(exists(asset + '.mp4') && exists(asset + '.webp'), 'missing media for ' + demo.id);
  for (const {source} of demo.locations) {
    const route = source.replace(/^docs\/book\/src\//, 'guides/')
      .replace(/^website\/content\//, '').replace(/\.md$/, '').replace(/\/index$/, '');
    if (!pages.has(route)) pages.set(route, []);
    pages.get(route).push(demo);
  }
}

for (const name of fs.readdirSync(path.join(websiteRoot, '../docs/book/src/media'))) {
  if (name.endsWith('.mp4')) {
    check(demos.some(demo => demo.id + '.mp4' === name), 'unused recording ' + name);
  }
}

for (const [route, clips] of pages) {
  const page = path.join(buildDir, 'docs', route);
  const file = fs.existsSync(page + '.html') ? page + '.html' : path.join(page, 'index.html');
  const html = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const figures = html.match(/<figure class="demo">[\s\S]*?<\/figure>/g) ?? [];
  check(figures.length === clips.length, 'demo count mismatch in ' + route);
  for (const {id, version, date} of clips) {
    const asset = baseUrl + 'llms/guides/media/' + id;
    check(figures.some(tag =>
      tag.includes('src="' + asset + '.mp4"') && tag.includes('poster="' + asset + '.webp"') &&
      tag.includes('controls') && tag.includes('preload="none"') && !tag.includes('autoplay') &&
      tag.includes('<figcaption>') && tag.includes('ordonnanz v' + version) && tag.includes(date)
    ), 'missing demo or caption for ' + id + ' in ' + route);
  }
}

for (const route of [
  '/',
  '/docs',
  '/docs/guides/connect',
  '/docs/guides/first-session',
  '/docs/guides/troubleshooting',
  '/docs/guides/route-lab',
  '/docs/guides/operator-checklist',
  '/docs/guides/configuration',
  '/docs/guides/architecture',
  '/docs/tutorials',
  '/docs/tutorials/first-connection',
  '/docs/project/compatibility',
  '/docs/project/decisions',
  '/docs/adr/0001-language',
  '/releases',
  '/download',
  '/agents',
  '/blog',
]) {
  check(pageExists(route), `missing built route: ${route}`);
}

for (const [file, expected] of [
  ['index.html', []],
  ['docs.html', ['Docs']],
  ['docs/guides/connect.html', ['Docs']],
  ['docs/tutorials.html', ['Tutorials']],
  ['docs/tutorials/first-connection.html', ['Tutorials']],
  ['docs/guides/architecture.html', ['Architecture']],
]) {
  if (!exists(file)) continue;
  const html = fs.readFileSync(path.join(buildDir, file), 'utf8');
  const links = [...html.matchAll(/<a\b[^>]*\bclass="[^"]*\bnavbar__link--active\b[^"]*"[^>]*>(Docs|Tutorials|Architecture)<\/a>/g)];
  const active = links.map(([, label]) => label);
  check(active.join(',') === expected.join(','), `unexpected active documentation links in ${file}: ${active.join(', ')}`);
}

if (exists('llms.txt')) {
  const llms = fs.readFileSync(path.join(buildDir, 'llms.txt'), 'utf8');
  check(llms.startsWith('# ordonnanz\n'), 'llms.txt must start with # ordonnanz');
  check(llms.includes(`Base URL: `), 'llms.txt must include Base URL');
  check(llms.includes('llms/guides/introduction.md'), 'llms.txt must link docs');
  check(llms.includes('llms/agents.md'), 'llms.txt must link agents.md');

  const linkRegex = /\]\(([^)\s]+)\)/g;
  let match;
  while ((match = linkRegex.exec(llms)) !== null) {
    const target = match[1];
    if (/^[a-z][a-z0-9+.-]*:/i.test(target) || target.startsWith('#')) continue;
    const clean = target.split('#')[0];
    if (!clean) continue;
    check(exists(clean), `llms.txt link target missing in build: ${target}`);
  }
}

if (exists('llms/index.md')) {
  const hub = fs.readFileSync(path.join(buildDir, 'llms/index.md'), 'utf8');
  for (const source of [
    'ordonnanz-docs/blob/main/diagrams/system-overview.excalidraw.json',
    'ordonnanz/blob/main/tests/e2e/README.md',
  ]) {
    check(hub.includes(`https://github.com/ordonnanzdev/${source}`), `missing source link: ${source}`);
  }
  for (const kind of ['blob', 'tree']) {
    const prefix = `https://github.com/ordonnanzdev/ordonnanz/${kind}/main/examples`;
    check(!hub.includes(prefix), 'documentation links to local-only examples');
  }
}

const origin = process.env.SITE_URL || `https://${owner}.github.io`;
const rootUrl = origin + baseUrl;
const project = JSON.parse(fs.readFileSync(path.join(websiteRoot, 'src/data/project.generated.json'), 'utf8'));
for (const target of project.release?.updates ?? []) {
  const rel = `download/stable/${target}.json`;
  check(exists(rel), `missing update manifest: ${rel}`);
  if (!exists(rel)) continue;
  try {
    const manifest = JSON.parse(fs.readFileSync(path.join(buildDir, rel), 'utf8'));
    check(
      manifest.schema_version === 2 && manifest.channel === 'stable' &&
      manifest.target === target && manifest.version === project.release.tag.slice(1),
      `invalid update manifest: ${rel}`,
    );
  } catch {
    check(false, `invalid update manifest JSON: ${rel}`);
  }
}
const sitemap = fs.readFileSync(path.join(buildDir, 'sitemap.xml'), 'utf8');
for (const [file, route] of [['index.html', ''], ['download.html', 'download']]) {
  const html = fs.readFileSync(path.join(buildDir, file), 'utf8');
  check(html.includes(`rel="canonical" href="${rootUrl}${route}"`), 'canonical URL missing in ' + file);
  check(html.includes('property="og:description"') && html.includes('name="twitter:card"'), 'missing social metadata in ' + file);
  check(sitemap.includes(`<loc>${rootUrl}${route}</loc>`), 'missing sitemap URL for ' + file);
  const graph = JSON.parse(html.match(/<script[^>]*type="application\/ld\+json">([^<]+)<\/script>/)?.[1] ?? '{}')['@graph'] ?? [];
  const app = graph.find(item => item['@type'] === 'SoftwareApplication');
  check(app?.url === rootUrl + 'download', 'missing desktop metadata in ' + file);
  check(app?.softwareVersion === project.release?.tag.slice(1), 'incorrect release version in ' + file);
  if (!route) {
    const media = 'llms/guides/media/session';
    const video = graph.find(item => item['@type'] === 'VideoObject');
    check(video?.contentUrl === rootUrl + media + '.mp4' && video.thumbnailUrl === rootUrl + media + '.webp', 'invalid video metadata');
    check(html.includes(`poster="${baseUrl}${media}.webp"`) && html.includes(`src="${baseUrl}${media}.mp4"`), 'missing homepage preview');
    check(html.includes('Where Data Takes Flight,') && html.includes('human dignity, ethical responsibility'), 'missing homepage copy');
  } else {
    const links = [...html.matchAll(/href="([^"]+\/releases\/download\/[^"]+)"/g)].map(match => match[1]).sort();
    const expected = (project.release?.packages ?? []).map(item => item.url).sort();
    check(JSON.stringify(links) === JSON.stringify(expected), 'download links differ from GitHub snapshot');
  }
}

const gamingPage = fs.readFileSync(path.join(buildDir, 'docs/guides/gaming.html'), 'utf8');
const gamingGuide = fs.readFileSync(path.join(buildDir, 'llms/guides/gaming.md'), 'utf8');
for (const kind of ['games', 'applications']) {
  check(gamingPage.includes('aria-label="Search ' + kind + '"'), 'Missing catalogue search for ' + kind);
  const section = gamingGuide.split('## Supported ' + kind + '\n')[1].split('\n## ')[0];
  const rows = section.trim().split('\n').slice(2);
  const count = rows.length;
  const rendered = gamingPage.split('id="supported-' + kind + '"')[1]?.split('</ul>')[0] ?? '';
  const cards = rendered.split('<li>').slice(1);
  check(count > 0 && cards.length === count, 'Incomplete catalogue for ' + kind);
  rows.forEach((row, i) => {
    const source = row.includes(' · Unofficial') ? 'Unofficial' : 'Original';
    const id = row.split('|')[2].replaceAll('`', '').trim();
    const card = cards[i] ?? '';
    check(card.includes('<code>' + id + '</code>') && card.includes('data-source="' + source + '"') &&
      card.includes('<img ') && card.includes('<a ') && card.includes('Web only') === row.includes(' · Web only'),
      'Incomplete Optimizer card for ' + id);
  });
}
for (const [, icon] of gamingGuide.matchAll(/!\[\]\((media\/gaming-icons\/[a-z0-9-]+\.png)\)/g)) {
  check(fs.existsSync(path.join(buildDir, 'llms/guides', icon)), 'Missing catalogue icon ' + icon);
}

let htmlFiles = [];
const violations = [];
for (const file of walkHtml(buildDir)) {
  htmlFiles.push(file);
  const html = fs.readFileSync(file, 'utf8');
  const attrRegex = /(href|src)="(\/(?!\/)[^"]*)"/g;
  let match;
  while ((match = attrRegex.exec(html)) !== null) {
    const value = match[2];
    if (value.startsWith(baseUrl)) continue;
    violations.push(`${path.relative(buildDir, file)}: ${match[1]}="${value}"`);
  }
}

// Docusaurus may emit /assets paths already prefixed; report only real misses.
for (const violation of violations) {
  failures.push(`baseUrl mismatch (${baseUrl}): ${violation}`);
}

if (failures.length > 0) {
  console.error(`docs verify failed (${failures.length} issue(s)):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}

console.log(
  `docs verify ok: ${htmlFiles.length} HTML pages, llms.txt/llms-full.txt, agent files, baseUrl ${baseUrl}`,
);
