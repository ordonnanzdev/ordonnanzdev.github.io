import React from 'react';
import Head from '@docusaurus/Head';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import {release} from './desktopRelease';
import project from './data/project.generated.json';

export default function DesktopMetadata({home = false}: {home?: boolean}): React.JSX.Element {
  const {siteConfig: {url, baseUrl}} = useDocusaurusContext();
  const root = url + baseUrl;
  const media = root + 'llms/guides/media/session';
  const app = {
    '@type': 'SoftwareApplication',
    '@id': root + '#desktop',
    name: 'ordonnanz',
    applicationCategory: 'SecurityApplication',
    operatingSystem: ['Windows', 'macOS', 'Linux', 'Android'],
    url: root + 'download',
    ...(release && {softwareVersion: release.tag.slice(1), releaseNotes: release.url}),
    ...(release?.packages.length && {downloadUrl: release.packages.map(item => item.url)}),
  };
  const video = {
    '@type': 'VideoObject',
    name: 'Connect and disconnect with ordonnanz',
    description: 'Select a sample profile and try local proxy mode in a simulated desktop session.',
    thumbnailUrl: media + '.webp',
    contentUrl: media + '.mp4',
    uploadDate: project.preview.date,
    duration: `PT${project.preview.seconds}S`,
    about: {'@id': app['@id']},
  };
  const graph = {'@context': 'https://schema.org', '@graph': home ? [app, video] : [app]};
  return (
    <Head>
      <script type="application/ld+json">{JSON.stringify(graph).replace(/</g, '\\u003c')}</script>
    </Head>
  );
}
