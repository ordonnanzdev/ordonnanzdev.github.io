import React from 'react';
import {release, releasesUrl} from '../desktopRelease';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import projectData from '../data/project.generated.json';

const formatDetails: Record<string, string> = {
  deb: 'Debian and Ubuntu family packages (dpkg/apt).',
  rpm: 'Fedora and RHEL-family, openSUSE packages (rpm/dnf/zypper).',
  apk: 'Alpine Linux package (apk, OpenRC).',
  arch: 'Arch Linux package definition (PKGBUILD/pacman).',
  nix: 'Nix flake / NixOS package definition.',
  static: 'Deterministic static archives for generic Linux builds.',
};

const platformRows = [
  {
    platform: 'macOS',
    desktop: 'Tauri desktop app, privileged utun helper, tray/window',
    network: 'Standard TUN, system proxy, local proxy; native Network Extension profile and widgets are signed/gated builds',
    note: 'Signing, notarization and live extension activation require your own Apple credentials and are not claimed from a local check.',
  },
  {
    platform: 'Linux',
    desktop: 'Tauri desktop app where the distribution supports it; CLI and TUI everywhere',
    network: 'Helper/TUN with nftables, resolver integration on runtime-detected backends, GNOME/KDE system proxy',
    note: 'Distribution packages cover Debian/Ubuntu, Fedora/RHEL family, openSUSE, Arch and Alpine (musl/OpenRC). Alpine desktop GUI remains unverified.',
  },
  {
    platform: 'Windows',
    desktop: 'Helper service / IPC foundation and control transport are implemented and cross-compiled',
    network: 'Standard TUN, WFP hardening, DNS/proxy parity, native VPN plug-in and Windows 11 widgets are tracked in the Windows specification and gates',
    note: 'Windows 10 1809+ and Windows 11 are the target tiers; real VM evidence is required per row and is never inferred from a cross-build.',
  },
  {
    platform: 'Mobile and editors',
    desktop: 'UniFFI bindings with Android Compose and iOS SwiftUI shells; VS Code and Neovim LSP clients',
    network: 'iOS packet tunnel provider and mobile bindings are implemented at the source level; device/emulator runs are environment-gated',
    note: 'See the mobile and editors chapters for build and verification prerequisites.',
  },
];

export default function Releases(): React.JSX.Element {
  return (
    <Layout
      title="Release guide and source builds"
      description="Explore ordonnanz package formats, desktop requirements and build commands for the VPN client and server."
    >
      <main className="oz-page">
        <header className="oz-page-header">
          <div className="oz-container">
            <p className="oz-kicker">Release guide</p>
            <h1>Packages and source builds</h1>
            <p className="oz-lead">These details describe the source tree. Published installers depend on the release and your operating system.</p>
            <div className="oz-release-summary">
              <span className="oz-badge oz-badge--accent">Source v{projectData.version}</span>
              <span className="oz-badge">{projectData.license}</span>
              <span className="oz-badge">{projectData.formats.length} package formats defined</span>
              <span className="oz-badge">{projectData.binaries.length} core binaries</span>
            </div>
          </div>
        </header>

        <section className="oz-section" aria-labelledby="release-status-title">
          <div className="oz-container">
            <div className="oz-status-note" role="note">
              <strong id="release-status-title">{release ? `Stable ${release.tag}` : 'Desktop installers'}</strong>
              {' · '}<Link to="/download">Choose a download</Link> or review <a href={releasesUrl}>GitHub Releases</a>.
            </div>

            <div className="oz-release-grid">
              <div className="oz-panel">
                <h2>Build from source</h2>
                <p>
                  Source builds require access to the Ordonnanz repository. For a first profile check, build just the CLI.
                </p>
                <pre className="oz-code" aria-label="Build from source commands">
                  <code>{`git clone --recurse-submodules ${projectData.repoUrl}.git
cd ordonnanz
cargo xtask build --locked -p ordonnanz-cli`}</code>
                </pre>
                <p>
                  Before building the desktop bundle, build the webview:{' '}
                  <code>npm --prefix ui/desktop ci &amp;&amp; npm --prefix ui/desktop run build</code>.
                  Platform prerequisites and signing setup are in the{' '}
                  <Link to="/docs/guides/install">install guide</Link> and{' '}
                  <Link to="/docs/guides/desktop-distribution">distribution guide</Link>.
                </p>
                <div className="oz-button-row">
                  <a className="button button--primary" href={releasesUrl}>
                    Open GitHub Releases
                  </a>
                  <Link className="button button--secondary" to="/docs/guides/release">
                    Release process
                  </Link>
                </div>
              </div>

              <div className="oz-panel">
                <h2>Packaged formats</h2>
                <p>
                  These formats are defined in <code>packaging/artifacts.json</code> and are
                  produced by the packaging pipeline when its host prerequisites are present.
                </p>
                <ul className="oz-tag-list" aria-label="Packaged formats">
                  {projectData.formats.map((format) => (
                    <li key={format} className="oz-badge">
                      {format}
                    </li>
                  ))}
                </ul>
                <div className="oz-table-wrap" style={{marginTop: '1rem'}}>
                  <table className="oz-table">
                    <thead>
                      <tr>
                        <th scope="col">Format</th>
                        <th scope="col">Target</th>
                      </tr>
                    </thead>
                    <tbody>
                      {projectData.formats.map((format) => (
                        <tr key={format}>
                          <td>
                            <code>{format}</code>
                          </td>
                          <td>{formatDetails[format] ?? 'Defined in packaging/artifacts.json.'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="oz-section oz-section--tinted" aria-labelledby="binaries-title">
          <div className="oz-container">
            <div className="oz-section__header">
              <p className="oz-kicker">Inside the packages</p>
              <h2 id="binaries-title">Core binaries and services</h2>
              <p className="oz-lead">
                Packages install the five core binaries below and define the daemon/helper
                services. Backups, verification and release gates are documented in the
                operations and release guides.
              </p>
            </div>
            <div className="oz-table-wrap">
              <table className="oz-table">
                <thead>
                  <tr>
                    <th scope="col">Binary</th>
                    <th scope="col">Package</th>
                    <th scope="col">Path</th>
                  </tr>
                </thead>
                <tbody>
                  {projectData.binaries.map((binary) => (
                    <tr key={binary.name}>
                      <td>
                        <code>{binary.name}</code>
                      </td>
                      <td>
                        <code>{binary.package}</code>
                      </td>
                      <td>
                        <code>{binary.path}</code>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="oz-lead" style={{marginTop: '1rem'}}>
              Services: {projectData.services.map((service) => (
                <code key={service} style={{marginRight: '0.35rem'}}>{service}</code>
              ))}
              . Packages install the service/helper definitions and polkit/init files where
              applicable; the desktop Core page can also install bundled binaries, man pages
              and documentation. macOS signing and Windows MSIX packaging are documented in
              their platform guides.
            </p>
          </div>
        </section>

        <section className="oz-section" aria-labelledby="platform-title">
          <div className="oz-container">
            <div className="oz-section__header">
              <p className="oz-kicker">Platform coverage</p>
              <h2 id="platform-title">What is implemented now, and what needs live evidence</h2>
              <p className="oz-lead">
                The same capabilities are not claimed on every operating system. Missing
                capabilities are shown honestly and never enabled by guessing.
              </p>
            </div>
            <div className="oz-table-wrap">
              <table className="oz-table">
                <thead>
                  <tr>
                    <th scope="col">Platform</th>
                    <th scope="col">Desktop / clients</th>
                    <th scope="col">Network path</th>
                    <th scope="col">Verification note</th>
                  </tr>
                </thead>
                <tbody>
                  {platformRows.map((row) => (
                    <tr key={row.platform}>
                      <th scope="row">{row.platform}</th>
                      <td>{row.desktop}</td>
                      <td>{row.network}</td>
                      <td>{row.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="oz-button-row" style={{marginTop: '1.5rem'}}>
              <Link className="button button--primary" to="/docs/guides/desktop-distribution">
                Platform and distribution guide
              </Link>
              <Link className="button button--secondary" to="/docs/project/compatibility">
                Compatibility and limits
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
