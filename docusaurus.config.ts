import type * as Preset from '@docusaurus/preset-classic';
import type {Config} from '@docusaurus/types';
import {themes as prismThemes} from 'prism-react-renderer';

const fallbackRepo = 'ordonnanzdev/ordonnanzdev.github.io';
const repoSlug = process.env.GITHUB_REPOSITORY || fallbackRepo;
const [repoOwner = 'ordonnanzdev', repoName = 'ordonnanzdev.github.io'] = repoSlug.split('/');
const isUserSite = repoName.toLowerCase() === `${repoOwner.toLowerCase()}.github.io`;

const siteUrl = process.env.SITE_URL || `https://${repoOwner}.github.io`;
const rawBaseUrl = process.env.SITE_BASE_URL || (isUserSite ? '/' : `/${repoName}/`);
const baseUrl = rawBaseUrl.endsWith('/') ? rawBaseUrl : `${rawBaseUrl}/`;
const absoluteFileUrl = (name: string) => `${siteUrl}${baseUrl}${name.replace(/^\/+/, '')}`;
const docsPathPattern = `^${baseUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}docs`;

const config: Config = {
  title: 'ordonnanz',
  tagline: 'A VPN client and server core written from scratch in Rust',
  favicon: 'img/favicon.png',

  url: siteUrl,
  baseUrl,
  organizationName: repoOwner,
  projectName: repoName,
  trailingSlash: false,

  onBrokenLinks: 'throw',
  onBrokenAnchors: 'warn',
  markdown: {
    format: 'detect',
    hooks: {
      onBrokenMarkdownLinks: 'throw',
    },
  },

  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
  },

  presets: [
    [
      'classic',
      {
        docs: {
          path: 'docs',
          routeBasePath: 'docs',
          sidebarPath: './sidebars.ts',
          numberPrefixParser: false,
          breadcrumbs: true,
          showLastUpdateTime: false,
        },
        blog: {
          blogTitle: 'ordonnanz blog',
          blogDescription: 'Engineering notes on the ordonnanz VPN client and server core.',
          postsPerPage: 10,
          showReadingTime: true,
          feedOptions: {
            type: ['rss', 'atom'],
            title: 'ordonnanz blog',
            description: 'Engineering notes on the ordonnanz VPN client and server core.',
            copyright: `Copyright © ${new Date().getFullYear()} Ordonnanz and contributors`,
            language: 'en',
          },
        },
        theme: {
          customCss: './src/css/custom.css',
        },
      } satisfies Preset.Options,
    ],
  ],

  themes: [
    [
      '@easyops-cn/docusaurus-search-local',
      {
        hashed: true,
        language: ['en'],
        indexDocs: true,
        indexBlog: true,
        indexPages: true,
        docsRouteBasePath: '/docs',
        blogRouteBasePath: '/blog',
        highlightSearchTermsOnTargetPage: true,
        explicitSearchResultPath: true,
        searchBarShortcut: true,
        searchBarShortcutHint: true,
      },
    ],
  ],

  themeConfig: {
    image: 'img/ordonnanz-logo.png',
    metadata: [
      {
        name: 'description',
        content:
          'ordonnanz is a VPN client and server core written from scratch in Rust: protocol codecs, one routing and DNS engine, fail-closed leak checks, desktop, CLI, mobile, editor and agent surfaces.',
      },
    ],
    colorMode: {
      defaultMode: 'light',
      disableSwitch: false,
      respectPrefersColorScheme: true,
    },
    navbar: {
      title: 'ordonnanz',
      hideOnScroll: false,
      logo: {
        alt: 'ordonnanz logo',
        src: 'img/ordonnanz-logo.png',
        width: 32,
        height: 32,
      },
      items: [
        {
          to: '/docs',
          activeBaseRegex: `${docsPathPattern}(?:$|/(?!tutorials(?:/|$)|guides/architecture/?$))`,
          position: 'left',
          label: 'Docs',
        },
        {
          to: '/docs/tutorials',
          activeBaseRegex: `${docsPathPattern}/tutorials(?:/|$)`,
          position: 'left',
          label: 'Tutorials',
        },
        {
          to: '/docs/guides/architecture',
          exact: true,
          position: 'left',
          label: 'Architecture',
        },
        {
          to: '/download',
          position: 'left',
          label: 'Download',
        },
        {
          to: '/agents',
          position: 'left',
          label: 'Agents',
        },
        {
          to: '/blog',
          position: 'left',
          label: 'Blog',
        },
        {
          href: 'https://github.com/ordonnanzdev/ordonnanz',
          label: 'GitHub',
          position: 'right',
        },
      ],
    },
    footer: {
      style: 'dark',
      links: [
        {
          title: 'Docs',
          items: [
            {label: 'Getting started', to: '/docs/guides/introduction'},
            {label: 'Connect and use', to: '/docs/guides/connect'},
            {label: 'Configuration', to: '/docs/guides/configuration'},
            {label: 'Routing and DNS', to: '/docs/guides/routing-and-dns'},
            {label: 'Operations', to: '/docs/guides/operations'},
          ],
        },
        {
          title: 'Learn',
          items: [
            {label: 'Tutorials', to: '/docs/tutorials'},
            {label: 'Architecture', to: '/docs/guides/architecture'},
            {label: 'Implementation map', to: '/docs/project/implementation'},
            {label: 'Blog', to: '/blog'},
            {label: 'Download', to: '/download'},
            {label: 'Release guide', to: '/releases'},
          ],
        },
        {
          title: 'Architecture and decisions',
          items: [
            {label: 'End-to-end flows', to: '/docs/project/flows'},
            {label: 'Compatibility and core choices', to: '/docs/project/compatibility'},
            {label: 'Decisions', to: '/docs/project/decisions'},
            {label: 'Desktop UI map', to: '/docs/project/ui-map'},
            {label: 'Documentation hub', to: '/docs'},
          ],
        },
        {
          title: 'Agents and project',
          items: [
            {label: 'Agent portal', to: '/agents'},
            {label: 'Agent guide', to: '/docs/agents'},
            {label: 'llms.txt', href: absoluteFileUrl('llms.txt')},
            {label: 'llms-full.txt', href: absoluteFileUrl('llms-full.txt')},
            {label: 'GitHub', href: 'https://github.com/ordonnanzdev/ordonnanz'},
            {label: 'License and warranty', to: '/docs/guides/license'},
            {label: 'Security', href: 'https://github.com/ordonnanzdev/ordonnanz/blob/main/SECURITY.md'},
          ],
        },
      ],
      copyright: `Copyright © ${new Date().getFullYear()} Ordonnanz and contributors. AGPL-3.0-or-later.`,
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: [
        'bash',
        'json',
        'yaml',
        'rust',
        'toml',
        'nginx',
        'powershell',
        'swift',
        'kotlin',
      ],
    },
    tableOfContents: {
      minHeadingLevel: 2,
      maxHeadingLevel: 4,
    },
  } satisfies Preset.ThemeConfig,
};

export default config;
