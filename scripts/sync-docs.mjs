#!/usr/bin/env node
/**
 * Synchronize the canonical repository documentation into the Docusaurus site.
 *
 * Sources of truth (not edited by this script):
 *   - docs/README.md, docs/IMPLEMENTATION.md, docs/FLOWS.md,
 *     docs/COMPATIBILITY.md, docs/DECISIONS.md, docs/UI-MAP.md
 *   - docs/book/src/*.md (excluding SUMMARY.md)
 *   - spec/adr/*.md (excluding TEMPLATE.md)
 *   - AGENTS.md and skills/ordonnanz-agent/SKILL.md
 *   - packaging/artifacts.json for version/license/binary metadata
 *
 * Generated outputs (gitignored):
 *   - website/docs/
 *   - website/src/data/project.generated.json
 *   - website/static/agents/
 *   - website/static/downloads/macos/prepare-installer.sh and update-installer.sh
 *   - website/static/download/<channel>/<target>.json from UPDATE_FEED_DIR
 *   - website/static/llms/
 *   - website/static/llms.txt and website/static/llms-full.txt
 *
 * Site-only tutorials/guides live in website/content/ and are copied into
 * website/docs/ after the canonical sources.
 */
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const websiteRoot = path.resolve(scriptDir, '..');
const repoRoot = path.resolve(websiteRoot, '..');
const generatedDocsDir = path.join(websiteRoot, 'docs');
const contentDir = path.join(websiteRoot, 'content');
const staticDir = path.join(websiteRoot, 'static');
const generatedDataDir = path.join(websiteRoot, 'src', 'data');
const REPO_URL = 'https://github.com/ordonnanzdev/ordonnanz';
const SOURCE_REPOSITORIES = {
  docs: `${REPO_URL}-docs`,
  website: 'https://github.com/ordonnanzdev/ordonnanzdev.github.io',
  editors: `${REPO_URL}-editors`,
};

const projectFiles = [
  ['docs/IMPLEMENTATION.md', 'project/implementation.md'],
  ['docs/FLOWS.md', 'project/flows.md'],
  ['docs/COMPATIBILITY.md', 'project/compatibility.md'],
  ['docs/DECISIONS.md', 'project/decisions.md'],
  ['docs/UI-MAP.md', 'project/ui-map.md'],
];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function ensureDir(dir) {
  fs.mkdirSync(dir, {recursive: true});
}

function walkFiles(dir, suffix = '.md') {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkFiles(full, suffix));
    else if (entry.isFile() && entry.name.endsWith(suffix)) results.push(full);
  }
  return results.sort();
}

function posixRelative(fromDir, toPath) {
  const rel = path.posix.relative(fromDir, toPath);
  return rel.startsWith('.') ? rel : `./${rel}`;
}

function stripLeadingSlash(value) {
  return value.replace(/^\/+/, '');
}

function repoSiteTarget(repoRelativePath, sourceRel, outputRel) {
  const normalized = stripLeadingSlash(repoRelativePath);
  const sourceToSite = new Map([
    ['docs/README.md', 'index.md'],
    ...projectFiles,
  ]);

  // Book pages and ADRs are mapped from their canonical locations.
  if (normalized.startsWith('docs/book/src/')) {
    const name = normalized.slice('docs/book/src/'.length);
    if (name === 'SUMMARY.md') return 'guides/introduction.md';
    if (!name.includes('/') && name.endsWith('.md')) return `guides/${name}`;
  }
  if (normalized.startsWith('spec/adr/')) {
    const name = normalized.slice('spec/adr/'.length);
    if (name === 'TEMPLATE.md') return 'project/decisions.md';
    if (!name.includes('/') && name.endsWith('.md')) return `adr/${name}`;
  }
  if (normalized === 'spec/adr' || normalized === 'spec/adr/') {
    return 'project/decisions.md';
  }
  if (normalized === 'docs' || normalized === 'docs/') return 'index.md';
  if (normalized === 'docs/book/src' || normalized === 'docs/book/src/') {
    return 'guides/introduction.md';
  }
  if (sourceToSite.has(normalized)) return sourceToSite.get(normalized);
  return null;
}

function githubUrlFor(repoRelativePath, hash = '') {
  const normalized = stripLeadingSlash(repoRelativePath).replace(/\/+$/, '');
  const diskPath = path.join(repoRoot, normalized);
  let kind = 'blob';
  if (fs.existsSync(diskPath) && fs.statSync(diskPath).isDirectory()) kind = 'tree';
  else if (repoRelativePath.endsWith('/')) kind = 'tree';
  const directory = normalized.split('/')[0];
  if (Object.hasOwn(SOURCE_REPOSITORIES, directory)) {
    const repository = SOURCE_REPOSITORIES[directory];
    return normalized === directory
      ? repository + hash
      : `${repository}/${kind}/main/${normalized.slice(directory.length + 1)}${hash}`;
  }
  return `${REPO_URL}/${kind}/main/${normalized}${hash}`;
}

function rewriteTarget(rawTarget, sourceRel, outputRel) {
  const target = rawTarget.trim();
  if (
    !target ||
    (sourceRel === 'docs/book/src/gaming.md' && /^media\/gaming-icons\/[a-z0-9-]+\.png$/.test(target)) ||
    target.startsWith('#') ||
    target.startsWith('/') ||
    /^[a-z][a-z0-9+.-]*:/i.test(target)
  ) {
    return rawTarget;
  }

  const splitIndex = target.search(/[?#]/);
  const pathPart = splitIndex === -1 ? target : target.slice(0, splitIndex);
  const suffix = splitIndex === -1 ? '' : target.slice(splitIndex);
  const hashIndex = suffix.indexOf('#');
  const hash = hashIndex === -1 ? '' : suffix.slice(hashIndex);
  const query = hashIndex === -1 ? suffix : suffix.slice(0, hashIndex);

  if (!pathPart) return rawTarget;

  const sourceDir = path.posix.dirname(sourceRel);
  let resolved = path.posix.normalize(path.posix.join(sourceDir, pathPart));
  if (pathPart.endsWith('/') && !resolved.endsWith('/')) resolved += '/';
  if (resolved.startsWith('../')) return rawTarget;
  if (resolved === 'examples' || resolved.startsWith('examples/')) return null;

  const siteRel = repoSiteTarget(resolved, sourceRel, outputRel);
  if (siteRel) {
    const relative = posixRelative(
      path.posix.dirname(outputRel),
      siteRel,
    );
    return `${relative}${query}${hash}`;
  }

  return githubUrlFor(resolved, `${query}${hash}`);
}

function rewriteMarkdownLinks(content, sourceRel, outputRel) {
  const lines = content.split('\n');
  let inFence = false;
  const rewritten = lines.map((line) => {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      return line;
    }
    if (inFence) return line;
    return line.replace(
      /(!?\[[^\]]*\]\()([^)\s]+)(\s+"[^"]*")?(\))/g,
      (_match, prefix, rawTarget, title = '', closing) => {
        const target = rewriteTarget(rawTarget, sourceRel, outputRel);
        if (target === null) return prefix.slice(prefix.startsWith('!') ? 2 : 1, -2);
        return `${prefix}${target}${title}${closing}`;
      },
    );
  });
  return rewritten.join('\n');
}

function writeDoc(outputRel, content, frontMatter = null) {
  const target = path.join(generatedDocsDir, outputRel);
  ensureDir(path.dirname(target));
  let body = content;
  if (frontMatter) {
    const rendered = Object.entries(frontMatter)
      .map(([key, value]) =>
        Array.isArray(value)
          ? `${key}:\n${value.map((item) => `  - ${JSON.stringify(item)}`).join('\n')}`
          : `${key}: ${typeof value === 'boolean' || typeof value === 'number' ? value : JSON.stringify(value)}`,
      )
      .join('\n');
    body = `---\n${rendered}\n---\n\n${body}`;
  }
  fs.writeFileSync(target, body, 'utf8');
}

function cleanGenerated() {
  for (const dir of [generatedDocsDir, generatedDataDir]) {
    fs.rmSync(dir, {recursive: true, force: true});
  }
  for (const rel of ['llms', 'agents']) {
    fs.rmSync(path.join(staticDir, rel), {recursive: true, force: true});
  }
  for (const file of ['llms.txt', 'llms-full.txt']) {
    fs.rmSync(path.join(staticDir, file), {force: true});
  }
}

// The book and site share one dated figure per recording. Only expand media includes.
const demos = new Map();

function embedDemos(markdown, source) {
  const mediaDir = path.join(staticDir, 'llms/guides/media');
  const mediaBase = new URL(llmsBaseUrl()).pathname + 'llms/guides/media/';
  const folder = path.join(repoRoot, 'docs/book/src/media');
  return markdown.replace(/^\{\{#include media\/([a-z0-9-]+)\.html\}\}$/gm, (_, id, offset) => {
    if (!demos.has(id)) {
      ensureDir(mediaDir);
      const figure = fs.readFileSync(path.join(folder, id + '.html'), 'utf8').trim();
      const title = figure.match(/<strong>([^<]+)<\/strong>/)?.[1];
      const version = figure.match(/ordonnanz v([\w.-]+)/)?.[1];
      const date = figure.match(/<time datetime="(\d{4}-\d{2}-\d{2})"/)?.[1];
      if (!title || !version || !date || !Number.isFinite(Date.parse(date))) {
        throw new Error(`Missing demo caption metadata for ${id}`);
      }
      for (const ext of ['mp4', 'webp']) {
        fs.copyFileSync(path.join(folder, id + '.' + ext), path.join(mediaDir, id + '.' + ext));
      }
      demos.set(id, {id, title, version, date, locations: [], figure});
    }
    const demo = demos.get(id);
    const section = markdown.slice(0, offset).match(/^#{1,3} .+$/gm)?.at(-1);
    demo.locations.push({source, section});
    return demo.figure.replaceAll('="media/', `="${mediaBase}`);
  });
}

// Keep the book, the rendered page and the downloadable Markdown in sync.
function syncGamingCatalogue(raw) {
  const source = fs.readFileSync(path.join(repoRoot, 'crates/ordonnanz-gaming/src/catalog.rs'), 'utf8');
  const titles = new Map();
  for (const [, group, id, name, game, host] of source.matchAll(/title!\((?:"([^"]+)" => )?"([^"]+)","([^"]+)",(true|false),"([^"]*)"/g)) {
    if (id !== 'lan') titles.set(id, {group: group || '—', name, game: game === 'true', host});
  }
  for (const [, group, id] of source.matchAll(/Title \{group:Group::(\w+), \.\.title!\("([^"]+)"/g)) {
    if (titles.has(id)) titles.get(id).group = group;
  }
  // Application entries also declare their detection scope in the book.
  const apps = /app!\((\w+), "([^"]+)", "([^"]+)", \["([^"]+)"[^\]]*\], \[([^\]]*)\]\)/g;
  for (const [, category, id, name, host, aliases] of source.matchAll(apps)) {
    if (titles.has(id)) throw new Error('Duplicate Optimizer ID ' + id);
    const group = category === 'Ai' ? 'AI & Agents' : category;
    titles.set(id, {group, name, game: false, host, webOnly: !aliases});
  }
  const desktop = path.join(repoRoot, 'ui/desktop/src');
  const sources = JSON.parse(fs.readFileSync(path.join(desktop, 'screens/gamingIconSources.json'), 'utf8'));
  const media = 'media/gaming-icons';
  const destinations = [generatedDocsDir, path.join(staticDir, 'llms')].map(dir => path.join(dir, 'guides', media));
  destinations.forEach(dir => ensureDir(dir));
  for (const kind of ['games', 'applications']) {
    const section = raw.split('## Supported ' + kind + '\n')[1]?.split('\n## ')[0];
    if (!section) throw new Error('Missing Gaming section for ' + kind);
    for (const line of section.trim().split('\n').slice(2)) {
      const [, label, id, group, serviceTest] = line.replaceAll('`', '').split('|').map(cell => cell.trim());
      const title = titles.get(id);
      if (!title || title.game !== (kind === 'games') || title.group !== group ||
          serviceTest !== (title.host ? 'Available' : '—') || !label.includes(title.name)) {
        throw new Error('Check Gaming catalogue row for ' + id);
      }
      titles.delete(id);
      if (label.endsWith(' · Web only') !== Boolean(title.webOnly)) {
        throw new Error('Check Optimizer detection scope for ' + id);
      }
      const origin = label.includes(' · Unofficial') ? 'Unofficial' : 'Original';
      if (sources[id] !== origin || !fs.existsSync(path.join(desktop, 'assets/gaming', id + '.webp'))) {
        throw new Error('Desktop icon or source mismatch for ' + id);
      }
      delete sources[id];
      const filename = id + '.png';
      if (!/^[a-z0-9-]+$/.test(id) || !label.startsWith('![](' + media + '/' + filename + ')')) {
        throw new Error('Check Gaming icon for ' + id);
      }
      const bytes = fs.readFileSync(path.join(repoRoot, 'docs/book/src', media, filename));
      for (const dir of destinations) fs.writeFileSync(path.join(dir, filename), bytes);
    }
  }
  if (Object.keys(sources).length) throw new Error('Unlisted desktop artwork in Optimizer catalogue');
  if (titles.size) throw new Error('Missing Gaming entries for ' + [...titles.keys()].join(', '));
}

function copyCanonicalDocs() {
  const written = [];

  const hub = fs.readFileSync(path.join(repoRoot, 'docs/README.md'), 'utf8');
  writeDoc('index.md', rewriteMarkdownLinks(hub, 'docs/README.md', 'index.md'), {
    title: 'Documentation',
    sidebar_label: 'Documentation hub',
    slug: '/',
    description:
      'Start here for ordonnanz documentation, tutorials, architecture, operations and agent resources.',
  });
  written.push('index.md');

  for (const [sourceRel, outputRel] of projectFiles) {
    const raw = fs.readFileSync(path.join(repoRoot, sourceRel), 'utf8');
    writeDoc(
      outputRel,
      rewriteMarkdownLinks(raw, sourceRel, outputRel),
    );
    written.push(outputRel);
  }

  for (const file of walkFiles(path.join(repoRoot, 'docs/book/src'))) {
    const name = path.basename(file);
    if (name === 'SUMMARY.md') continue;
    const sourceRel = path.posix.join('docs/book/src', name);
    const outputRel = `guides/${name}`;
    const raw = embedDemos(fs.readFileSync(file, 'utf8'), sourceRel);
    if (name === 'gaming.md') syncGamingCatalogue(raw);
    writeDoc(
      outputRel,
      rewriteMarkdownLinks(raw, sourceRel, outputRel),
      {description: firstNonHeadingLine(raw)},
    );
    written.push(outputRel);
  }

  for (const file of walkFiles(path.join(repoRoot, 'spec/adr'))) {
    const name = path.basename(file);
    if (name === 'TEMPLATE.md' || !/^\d{4}-.+\.md$/.test(name)) continue;
    const sourceRel = path.posix.join('spec/adr', name);
    const outputRel = `adr/${name}`;
    const raw = fs.readFileSync(file, 'utf8');
    writeDoc(
      outputRel,
      rewriteMarkdownLinks(raw, sourceRel, outputRel),
      {description: `Architecture decision record ${name.replace(/\.md$/, '')}.`},
    );
    written.push(outputRel);
  }

  return written;
}

function firstNonHeadingLine(markdown) {
  for (const line of markdown.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed.startsWith('---')) continue;
    return trimmed.replace(/\s+/g, ' ').slice(0, 180);
  }
  return undefined;
}

function copyCustomContent() {
  const written = [];
  for (const file of walkFiles(contentDir)) {
    const rel = path.posix.relative(contentDir, file);
    const outputRel = rel;
    const target = path.join(generatedDocsDir, outputRel);
    ensureDir(path.dirname(target));
    fs.writeFileSync(target, embedDemos(fs.readFileSync(file, 'utf8'), `website/content/${rel}`));
    written.push(outputRel);
  }
  return written;
}

function writeProjectData() {
  ensureDir(generatedDataDir);
  const artifacts = readJson(path.join(repoRoot, 'packaging/artifacts.json'));
  const session = demos.get('session');
  const seconds = Number(session?.figure.match(/([\d.]+) s<\/figcaption>/)?.[1]);
  if (!session || !(seconds > 0)) throw new Error('Missing desktop preview duration');
  const data = {
    preview: {seconds, date: session.date, version: session.version},
    name: artifacts.name,
    version: artifacts.version,
    license: artifacts.license,
    formats: artifacts.formats,
    binaries: artifacts.binaries,
    services: artifacts.services,
    repoUrl: REPO_URL,
    release: process.env.RELEASE_SNAPSHOT ? readJson(process.env.RELEASE_SNAPSHOT) : null,
    releaseChecked: Boolean(process.env.RELEASE_SNAPSHOT),
    schemaUrl: githubUrlFor('spec/schema/config.schema.json'),
    adrCount: walkFiles(path.join(repoRoot, 'spec/adr')).filter((file) =>
      /\/\d{4}-.+\.md$/.test(file),
    ).length,
  };
  fs.writeFileSync(
    path.join(generatedDataDir, 'project.generated.json'),
    `${JSON.stringify(data, null, 2)}\n`,
    'utf8',
  );
  return data;
}

function writeAgentAssets() {
  const agentsDir = path.join(staticDir, 'agents');
  ensureDir(agentsDir);
  fs.copyFileSync(path.join(repoRoot, 'AGENTS.md'), path.join(agentsDir, 'AGENTS.md'));
  fs.copyFileSync(
    path.join(repoRoot, 'skills/ordonnanz-agent/SKILL.md'),
    path.join(agentsDir, 'ordonnanz-agent-SKILL.md'),
  );
}

function siteBaseUrl() {
  const slug = process.env.GITHUB_REPOSITORY || 'ordonnanzdev/ordonnanzdev.github.io';
  const [owner = 'ordonnanzdev', name = 'ordonnanzdev.github.io'] = slug.split('/');
  const isUserSite = name.toLowerCase() === `${owner.toLowerCase()}.github.io`;
  const raw = process.env.SITE_BASE_URL || (isUserSite ? '/' : `/${name}/`);
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function llmsBaseUrl() {
  const slug = process.env.GITHUB_REPOSITORY || 'ordonnanzdev/ordonnanzdev.github.io';
  const [owner = 'ordonnanzdev'] = slug.split('/');
  const origin = process.env.SITE_URL || `https://${owner}.github.io`;
  return `${origin}${siteBaseUrl()}`;
}

function titleFromMarkdown(content, fallback) {
  const match = content.match(/^#\s+(.+)$/m);
  return match ? match[1].replace(/[*`]/g, '').trim() : fallback;
}

function writeLlms(docFiles, projectData) {
  const llmsDir = path.join(staticDir, 'llms');
  ensureDir(llmsDir);
  const entries = [];
  const fullParts = [];

  for (const rel of docFiles) {
    const source = path.join(generatedDocsDir, rel);
    if (!fs.existsSync(source)) continue;
    const content = fs.readFileSync(source, 'utf8');
    const destination = path.join(llmsDir, rel);
    ensureDir(path.dirname(destination));
    fs.writeFileSync(destination, content, 'utf8');
    const title = titleFromMarkdown(content, rel.replace(/\.md$/, ''));
    entries.push({rel, title, content});
    fullParts.push(`\n\n---\n\n<!-- source: ${rel} -->\n\n${content}`);
  }

  const baseUrl = llmsBaseUrl();
  const section = (heading, matcher) => {
    const matching = entries.filter(({rel}) => matcher.test(rel));
    if (matching.length === 0) return '';
    return `## ${heading}\n\n${matching
      .map(({rel, title}) => `- [${title}](llms/${rel})`)
      .join('\n')}\n`;
  };

  const intro = `# ordonnanz

> ordonnanz is a sovereign VPN client and server core written from scratch in Rust. It implements native protocol codecs and transports, one routing and DNS engine shared by client and server, fail-closed leak verification, a schema-first configuration checker with a language server, an SQLite control plane, a desktop app, CLI/TUI, mobile bindings, editor clients and an MCP layer for agents.

Base URL: ${baseUrl}

Project version: ${projectData.version} · License: ${projectData.license}

Key facts for agents:

- The shipped core is Rust in this workspace. Foreign protocol cores are reference/test oracles only, never runtime dependencies.
- Config is JSONC (\`.ordn\`), validated before apply; diagnostics carry stable \`ORD\` codes and JSON Pointers.
- A tunnel is reported active only after required leak probes pass; failure tears down.
- Generated artifacts (schema, OpenAPI, tokens, bindings) are source-derived; edit the source and regenerate.
- Never put secrets in logs, errors, docs or commits.
- For repository changes, read \`AGENTS.md\` and the relevant ADRs/specs first, then verify with the project commands.

Repository: ${REPO_URL}

## Start here

${entries
  .filter(({rel}) =>
    ['index.md', 'guides/introduction.md', 'guides/install.md', 'guides/quick-start.md', 'guides/first-session.md', 'guides/troubleshooting.md', 'guides/connect.md', 'agents.md'].includes(rel),
  )
  .map(({rel, title}) => `- [${title}](llms/${rel})`)
  .join('\n')}

${section('Tutorials', /^tutorials\//)}
${section('Documentation', /^guides\/(?!connect\.md$).+\.md$/)}
${section('Project and architecture', /^project\//)}
${section('Architecture decision records', /^adr\//)}
## Releases and downloads

- [Download desktop installers](${baseUrl}download): ${projectData.release?.tag ?? 'check GitHub Releases for availability'}.
- [Releases and downloads](${baseUrl}releases): current workspace version ${projectData.version}, packaged format list, build-from-source commands and honest release-gate status.
- Packaged formats recorded in packaging/artifacts.json: ${projectData.formats.join(', ')}.
- Public binary artifacts are not claimed here; check the GitHub Releases page or build from source.

## Agents and raw repository files

- [Agent guide](llms/agents.md): how agents should read docs, validate configs and verify changes.
- [AGENTS.md](agents/AGENTS.md): repository operating rules.
- [ordonnanz-agent skill](agents/ordonnanz-agent-SKILL.md): project procedure skill.
- [GitHub repository](${REPO_URL}): source, issues, releases and the complete research dossier/specs.
`;

  const sections = entries
    .filter(({rel}) => rel !== 'index.md')
    .map(({rel, title}) => `- [${title}](llms/${rel})`)
    .join('\n');
  const full = `# ordonnanz — full documentation bundle

> Version: ${projectData.version} · License: ${projectData.license} · Repository: ${REPO_URL}
> Generated from the canonical docs, book, project notes, ADRs and site content.

${fullParts.join('')}
`;

  fs.writeFileSync(path.join(staticDir, 'llms.txt'), intro, 'utf8');
  fs.writeFileSync(path.join(staticDir, 'llms-full.txt'), full, 'utf8');
  return {entries, intro, full};
}

function syncUpdateFeed() {
  const destination = path.join(staticDir, 'download');
  fs.rmSync(destination, {recursive: true, force: true});
  const source = process.env.UPDATE_FEED_DIR;
  if (!source) return 0;
  let copied = 0;
  for (const channel of ['stable', 'beta']) {
    const from = path.join(source, channel);
    if (!fs.existsSync(from)) continue;
    const to = path.join(destination, channel);
    ensureDir(to);
    for (const file of fs.readdirSync(from).sort()) {
      if (!/^[a-z0-9][a-z0-9._-]*\.json$/.test(file)) {
        throw new Error(`invalid update feed filename: ${file}`);
      }
      const content = fs.readFileSync(path.join(from, file));
      if (!content.length || content.length > 32 * 1024) {
        throw new Error(`invalid update feed size: ${file}`);
      }
      let manifest;
      try {
        manifest = JSON.parse(content.toString('utf8'));
      } catch {
        throw new Error(`invalid update feed JSON: ${file}`);
      }
      if (manifest.schema_version !== 2 || manifest.channel !== channel ||
          `${manifest.target}.json` !== file) {
        throw new Error(`update feed manifest does not match its path: ${file}`);
      }
      fs.writeFileSync(path.join(to, file), content, 'utf8');
      copied += 1;
    }
  }
  return copied;
}

function main() {
  cleanGenerated();
  ensureDir(generatedDocsDir);
  ensureDir(staticDir);

  const canonicalDocs = copyCanonicalDocs();
  const customDocs = copyCustomContent();
  const projectData = writeProjectData();
  const updateFeedFiles = syncUpdateFeed();
  const inventory = Array.from(demos.values(), ({figure, ...entry}) => entry);
  fs.writeFileSync(path.join(staticDir, 'llms/demos.json'), JSON.stringify(inventory, null, 2) + '\n');
  for (const demo of inventory) {
    if (demo.version !== projectData.version) {
      console.warn(`Review ${demo.id}.mp4 from v${demo.version} for v${projectData.version} (see llms/demos.json)`);
    }
  }
  writeAgentAssets();
  const macosDownloads = path.join(staticDir, 'downloads/macos');
  ensureDir(macosDownloads);
  for (const script of ['prepare-installer.sh', 'update-installer.sh']) {
    fs.copyFileSync(
      path.join(repoRoot, 'packaging/macos', script),
      path.join(macosDownloads, script),
    );
  }

  const allDocs = [...new Set([...canonicalDocs, ...customDocs])].sort();
  const {entries} = writeLlms(allDocs, projectData);

  console.log(
    `docs sync: ${canonicalDocs.length} canonical docs + ${customDocs.length} site docs -> website/docs (${allDocs.length} total)`,
  );
  console.log(
    `static: llms.txt, llms-full.txt, ${entries.length} markdown copies, ${updateFeedFiles} update manifests, AGENTS.md and skill copy`,
  );
}

main();
