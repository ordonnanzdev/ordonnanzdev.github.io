# ordonnanz documentation site

Static documentation, tutorials, blog, releases and agent resources for the
ordonnanz project, built with [Docusaurus](https://docusaurus.io/) and configured for
manual GitHub Pages deployment.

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
npm --prefix website run start      # http://127.0.0.1:4173, runs sync first
npm --prefix website run build      # production build + post-build verification
npm --prefix website run serve      # http://127.0.0.1:4174
npm --prefix website run typecheck
```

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

`.github/workflows/pages.yml`:

- builds on pushes to `main` and pull requests. Only a manual dispatch uploads
  the artifact and deploys it. Verify the intended site audience before dispatch.
- checks out the workspace at the selected revision with repository read access;
- uses `actions/checkout@v7.0.1`, `actions/setup-node@v7.2.0` (Node 24),
  `actions/configure-pages@v6.0.0`, `actions/upload-pages-artifact@v5.0.1` and
  `actions/deploy-pages@v5.0.1`;
- builds with the Pages-provided `SITE_URL`/`SITE_BASE_URL`, uploads `website/build`
  and deploys through the `github-pages` environment.

The site derives its canonical fallback URL from `GITHUB_REPOSITORY` (default
`ordonnanzdev/ordonnanz`), producing `https://ordonnanzdev.github.io/ordonnanz/` and base path
`/ordonnanz/`. For a custom domain or a repository rename, override `SITE_URL` and
`SITE_BASE_URL` in the build environment (and configure the domain in GitHub Pages).
`static/.nojekyll` disables Jekyll processing; `sitemap.xml`/robots come from Docusaurus.

Before the first deploy, repository Settings → Pages → Source must be **GitHub Actions**.
If the repository is private, GitHub Pages availability depends on the repository plan.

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

Run `node --test website/scripts/github-release.test.mjs` to check the feed.
Local builds without `RELEASE_SNAPSHOT` and pull requests show a link to GitHub
without claiming a release. To preview published data, run
`node website/scripts/github-release.mjs SNAPSHOT_FILE` with a read-only
`GH_TOKEN` available to that process. Keep the snapshot outside the checkout.
Set `RELEASE_SNAPSHOT` to the absolute filename for the site build only.

A release event checks a fresh build from main. Run the Pages workflow manually
on main after approval to deploy the current snapshot. The workflow stops on
authentication errors, broken release metadata and unavailable GitHub APIs.
