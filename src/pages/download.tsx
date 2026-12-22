import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import DesktopMetadata from '../DesktopMetadata';
import {release, releasesUrl} from '../desktopRelease';
import project from '../data/project.generated.json';

const platforms = [
  {id: 'windows', name: 'Windows', formats: 'EXE',
    hint: 'Open Settings → System → About. Look under System type for x64 or ARM64.'},
  {id: 'macos', name: 'macOS', formats: 'PKG',
    hint: 'Open About This Mac. Choose Apple silicon for an M-series chip or Intel for an Intel processor.'},
  {id: 'linux', name: 'Linux', formats: 'DEB / RPM',
    hint: 'Choose DEB for Ubuntu or Debian and RPM for Fedora. Run uname -m to check your processor.'},
];

export default function Download(): React.JSX.Element {
  return (
    <Layout title="Download ordonnanz for Windows, macOS and Linux"
      description="Choose the ordonnanz desktop VPN installer for Windows, macOS or Linux. Find x64 and ARM64 packages, GitHub release notes and verification instructions.">
      <DesktopMetadata />
      <main className="oz-page">
        <header className="oz-page-header">
          <div className="oz-container">
            <p className="oz-kicker">Desktop VPN</p>
            <h1>Download ordonnanz</h1>
            <p className="oz-lead">Choose your operating system and processor. Open the installer for your system, then import a profile from a trusted source. If GitHub asks you to sign in, check your repository access.</p>
            <div className="oz-release-summary">
              {release ? <>
                <a className="oz-badge oz-badge--accent" href={release.url}>Stable {release.tag} · Release notes ↗</a>
                <time dateTime={release.date}>Published {release.date}</time>
              </> : <strong>{project.releaseChecked ? 'No stable release has been published yet.' : 'Release availability was not checked for this build.'}</strong>}
              <a className="oz-text-link" href={releasesUrl}>All GitHub releases ↗</a>
            </div>
          </div>
        </header>
        <section className="oz-section" aria-label="Desktop installers">
          <div className="oz-container">
            <div className="oz-downloads">
              {platforms.map(({id, name, formats, hint}) => {
                const files = release?.packages.filter(file => file.platform === id) ?? [];
                return (
                  <article key={id} className="oz-panel oz-download">
                    <div className="oz-download__title"><h2>{name}</h2><span className="oz-badge">{formats}</span></div>
                    <p>{hint}</p>
                    <div className="oz-download__files">
                      {files.map(file => {
                        const arm = file.arch === 'aarch64';
                        const processor = id === 'macos' ? (arm ? 'Apple silicon' : 'Intel') : (arm ? 'ARM64 (aarch64)' : 'x64 (x86_64)');
                        const format = file.extension.toUpperCase();
                        return (
                          <div key={file.url}>
                            <a className="oz-download__file" href={file.url} aria-label={`Download ${name} ${processor} ${format}`}>
                              <span>{processor}<small>{format} · {(file.size / 1048576).toFixed(1)} MiB</small></span>
                              <span aria-hidden="true">↓</span>
                            </a>
                            {file.sha256 && <details><summary>SHA-256</summary><code>{file.sha256}</code></details>}
                          </div>
                        );
                      })}
                      {!files.length && <span className="oz-download__empty">{release
                        ? `No ${name} installer in ${release.tag}.`
                        : project.releaseChecked ? 'Awaiting the first stable release.' : 'Check GitHub for availability.'}</span>}
                    </div>
                  </article>
                );
              })}
            </div>
            <div className="oz-download__help">
              <h2>Before you install</h2>
              <p>Compare the file’s SHA-256 digest with the published value when available. Verify the release signature before opening the installer. Your system may ask for administrator approval to set up the network helper. Read the <Link to="/docs/guides/license">license and warranty terms</Link>.</p>
              <div className="oz-button-row">
                <Link className="button button--primary" to="/docs/guides/install">Installation guide</Link>
                <Link className="oz-text-link" to="/docs/guides/release#signing">Verify a signature →</Link>
                <Link className="oz-text-link" to="/releases">Build from source →</Link>
                <Link className="oz-text-link" to="/blog/first-desktop-profile">Set up a profile →</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
