# ordonnanz documentation site

Static documentation, tutorials, blog, releases and agent resources for the
ordonnanz project, built with [Docusaurus](https://docusaurus.io/) and configured for
GitHub Pages deployment.

## What lives here

| Path | Role |
| --- | --- |
| `docusaurus.config.ts` | Site metadata, URL/baseUrl resolution, nav/footer, docs/blog config, local search theme |
| `sidebars.ts` | Explicit docs navigation for getting started, tutorials, guides, architecture/project and ADRs |
| `content/` | Hand-authored site-only Markdown: connection guide, agent guide and tutorials |
| `blog/` | Blog posts and `authors.yml` |
| `src/pages/` | Landing page, `/download`, `/releases` and `/agents` portals |
| `src/css/custom.css` | Token-based theme using the project palette and typography |
| `scripts/sync-docs.mjs` | Syncs canonical repo docs into `docs/` and generates `llms.txt`, `llms-full.txt` and raw agent assets |
| `scripts/verify-build.mjs` | Post-build route/file/baseUrl verification |
| `static/` | Committed images, `.nojekyll`; generated `llms/`, `agents/` and `llms*.txt` live here when built |
| `docs/` | **Generated** Docusaurus docs directory (gitignored; rebuilt by `npm run sync`) |

## Sources of truth

The site does not fork the main documentation:

- `docs/README.md` → `docs/index.md` (documentation hub, slug `/docs`)
- `docs/book/src/*.md` (except `SUMMARY.md`) → `docs/guides/*.md`
- `docs/IMPLEMENTATION.md`, `FLOWS.md`, `COMPATIBILITY.md`, `DECISIONS.md`,
  `UI-MAP.md` → `docs/project/*.md` with links rewritten
- `spec/adr/0*.md` → `docs/adr/*.md`
- `packaging/artifacts.json` → `src/data/project.generated.json` (version, license,
  formats, binaries)
- `AGENTS.md` and `skills/ordonnanz-agent/SKILL.md` → `static/agents/`
- Generated `static/llms.txt`, `static/llms-full.txt`, `static/llms/**/*.md`

Links to files that are not part of the site (specs, task ledgers, research dossier,
source files, tests) point to the owning repository. Build the site inside a
recursive checkout of the Ordonnanz workspace so the sync can read its docs and package definitions.

## Local development

Requires Node.js 20+ (CI uses Node 24). The site uses high ports so it does not collide
with the desktop/panel dev servers:

```bash
npm --prefix website ci
npm --prefix website run start      # http://127.0.0.1:4173/, runs sync first
npm --prefix website run build      # production build + post-build verification
npm --prefix website run serve      # http://127.0.0.1:4174/
npm --prefix website run typecheck
```

Local runs use `/` when `GITHUB_REPOSITORY` and `SITE_BASE_URL` are unset. If
you previously built with a different base path, rebuild before serving. To
preview a custom base path, set the same `SITE_BASE_URL` for `build` and `serve`.

`npm run sync` regenerates `website/docs`, `website/src/data/project.generated.json`,
`website/static/agents/`, `website/static/llms/` and `website/static/llms*.txt`.

Generated paths are gitignored. Do not edit `website/docs/` directly; edit the source
document under `docs/`, `docs/book/src/`, `spec/adr/` or `website/content/`.

### Review tutorial videos

Run `npm --prefix website run sync` and search `website/static/llms/demos.json`
for a screen name or clip ID. Each entry lists the original version, date and
every source page and section using that clip. Sync warns when the packaged
version changes. Also review clips when a control moves within the same version.

1. In `docs/book/src/media/`, update the matching MP4, WebP poster and HTML
   figure together. Use fictional data, a visible demo label and on-screen
   instructions. Check the frames and file metadata before sharing.
2. Set the actual version shown, creation date, duration and accessible title in
   the figure. Preserve those values until the recording itself changes.
3. Place `{{#include media/session.html}}` on its own line between blank lines
   in a book chapter or site tutorial, substituting the desired filename.
4. Run `npm --prefix website run build`. Check the caption, poster, playback and
   nearby instructions on each affected page. Keep the original recording
   version visible if the walkthrough still applies to a newer build.

## Writing content

- **Canonical docs/ADRs:** edit the Markdown under the repository `docs/` or `spec/adr/`;
  the next `sync`/`start`/`build` updates the site.
- **Site-only guide/tutorial:** add Markdown under `website/content/` using the same
  relative layout as the output docs (`guides/...`, `tutorials/...`, root docs). Add a
  sidebar entry in `sidebars.ts` if it should appear in navigation.
- **Blog post:** add `website/blog/YYYY-MM-DD-slug.md` using `authors: [ordonnanz]`.
- **Route/site page:** add/edit files in `website/src/pages/` and import
  `src/data/project.generated.json` for version/binary metadata.
- **Design tokens:** colors, radii, spacing and typography mirror
  `ui/tokens/tokens.json`. Update both if the product palette changes; keep light and
  dark contrast readable.

## GitHub Pages deployment

The site is published at [ordonnanzdev.github.io](https://ordonnanzdev.github.io/).
Set **Settings → Pages → Source** to **GitHub Actions** in the website repository.
A push to the workspace's `main` branch runs **Check documentation** and then
triggers **Deploy documentation** in the website repository if the build passes.
Push website changes to its `main` branch before pushing the workspace commit
that pins them. The deployment builds that exact workspace commit and checks
that its website submodule matches the deployment workflow revision.

Set the workspace Actions secret `PAGES_DEPLOY_TOKEN` to a fine-grained token
scoped to the website repository with **Actions: Read and write** permission.
For a manual deployment, run **Deploy documentation** on the website's `main`
branch with the reviewed workspace commit SHA.

The canonical base path is `/`. You can override `SITE_URL` and
`SITE_BASE_URL` when testing a different origin.
`static/.nojekyll` disables Jekyll processing.

## Agent resources

`sync` emits `static/llms.txt` following the [llms.txt proposal](https://llmstxt.org/):

- concise project facts and Base URL;
- sections linking to Markdown copies under `/llms/`;
- links to `/agents/AGENTS.md`, `/agents/ordonnanz-agent-SKILL.md` and the repository.

`static/llms-full.txt` is the single-file concatenated bundle. The `/agents` portal and
`/docs/agents` guide explain how coding agents should use them.

## Verification

`npm --prefix website run build` runs:

1. `sync-docs.mjs` (generated docs/data/static files);
2. `docusaurus build` with `onBrokenLinks: 'throw'` and broken Markdown link throwing;
3. `verify-build.mjs`: required routes, `llms.txt` targets, required static files and
   that local `href`/`src` values start with the configured `baseUrl`.

A rendered-browser visual review and live GitHub Pages deployment still depend on the
host/browser and repository permissions; report them when not run.

## Desktop release data

The Pages workflow reads the latest stable release from the workspace
repository in a separate read-only step. Only the tag, publication date, release
link and recognized installer metadata reach the static site. Private downloads
require repository access. Do not expose private release metadata to an
unapproved site audience.

The same step copies the release's signed `ordonnanz-update-<target>.json`
assets into `UPDATE_FEED_DIR`. The sync script validates and copies them to
`static/download/<channel>/<target>.json`, which is served at
`https://ordonnanzdev.github.io/download/<channel>/<target>.json`. The post-build
check verifies every manifest target listed in the release snapshot. If the
workflow runs without a release snapshot, the generated feed directory is
removed; no update offer is invented.

Run `node --test website/scripts/github-release.test.mjs` to check the feed.
Local builds without `RELEASE_SNAPSHOT` and pull requests show a link to GitHub
without claiming a release. To preview published data, run
`node website/scripts/github-release.mjs SNAPSHOT_FILE UPDATE_FEED_DIR` with a
read-only `GH_TOKEN` available to that process. Keep both paths outside the
checkout. Set `RELEASE_SNAPSHOT` and `UPDATE_FEED_DIR` to those absolute paths
for the site build only.

A release event checks a fresh build from main. Run the Pages workflow manually
on main after approval to deploy the current snapshot. The workflow stops on
authentication errors, broken release metadata and unavailable GitHub APIs.
