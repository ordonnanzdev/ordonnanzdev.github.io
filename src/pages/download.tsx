import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import DesktopMetadata from '../DesktopMetadata';
import {release, releasesUrl} from '../desktopRelease';
import project from '../data/project.generated.json';

const platforms = [
  {id: 'windows', name: 'Windows', formats: 'EXE',
    hint: 'Open Settings → System → About. Look under System type for x64 or ARM64.'},
  {id: 'macos', name: 'macOS', formats: 'PKG',
    hint: 'Open About This Mac. Choose Apple silicon for an M-series chip or Intel for an Intel processor.'},
  {id: 'linux', name: 'Linux', formats: 'DEB / RPM / AppImage',
    hint: 'Choose DEB for Debian or Ubuntu, a matching RPM for your RPM-based distribution, or the portable AppImage. Run uname -m to check your processor.'},
  {id: 'android', name: 'Android', formats: 'APK',
    hint: 'Use the universal APK or match your device architecture. Android asks you to confirm the update installation.'},
];

export default function Download(): React.JSX.Element {
  const macosPreparationScript = useBaseUrl('/downloads/macos/prepare-installer.sh');
  const macosUpdateScript = useBaseUrl('/downloads/macos/update-installer.sh');
  return (
    <Layout title="Download ordonnanz for Windows, macOS, Linux and Android"
      description="Choose the ordonnanz VPN installer for Windows, macOS, Linux or Android. Find x64, ARM64 and universal packages, release notes and installation steps.">
      <DesktopMetadata />
      <main className="oz-page">
        <header className="oz-page-header">
          <div className="oz-container">
            <p className="oz-kicker">Desktop VPN</p>
            <h1>Download ordonnanz</h1>
            <p className="oz-lead">For a first installation, choose your operating system and processor.</p>
            <p className="oz-lead">Installed copies check this page for signed update manifests under <code>/download/stable/&lt;target&gt;.json</code>.</p>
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
            <p>Already connected through a desktop TUN? Check <Link to="/docs/guides/desktop-distribution#live-update">Live Update requirements</Link> and use <strong>Install and restart</strong> in the app. Opening a downloaded installer skips the handoff.</p>
            <div className="oz-downloads">
              {platforms.map(({id, name, formats, hint}) => {
                const files = release?.packages.filter(file => file.platform === id) ?? [];
                return (
                  <article key={id} className="oz-panel oz-download">
                    <div className="oz-download__title"><h2>{name}</h2><span className="oz-badge">{formats}</span></div>
                    <p>{hint}</p>
                    {id === 'windows' && <p>Setup registers the network helper and waits for it to start. The desktop shortcut is optional.</p>}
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
            <div className="oz-download__help" id="macos-installation">
              <h2>Install on macOS</h2>
              <p>Ordonnanz for macOS comes as an unsigned PKG. Use the script below to prepare it before opening it.</p>
              <ol>
                <li>Check your chip or processor in About This Mac, then download the matching Apple silicon or Intel PKG.</li>
                <li><a href={macosPreparationScript} download="prepare-installer.sh">Download prepare-installer.sh</a> and put it in the same folder as your downloaded PKG.</li>
                <li>Open Terminal, type <code>bash</code> followed by a space, then drag the script from Finder into Terminal and press Return. It finds Ordonnanz PKGs in that folder regardless of version, clears any macOS quarantine flag, and confirms when the PKG is ready to open.</li>
                <li>Open the PKG, read <strong>Prepare your Mac</strong> and approve the administrator prompt for the network helper. Open Ordonnanz from Applications.</li>
              </ol>
              <h3>Update an installed copy</h3>
              <p>For an update, <a href={macosUpdateScript} download="update-installer.sh">download update-installer.sh</a> instead and put it in the same folder as the PKG. Run it from Terminal in that folder. It verifies the checksum when <code>SHA256SUMS.txt</code> lists the PKG, clears download quarantine, and opens the PKG in Installer. On an active supported tunnel with the background agent running, it uses Live Update so the connection stays up while Installer runs, then reopens the updated app. Otherwise it closes the old app and core, opens Installer, and reopens the new app afterward.</p>
              <p>Without a live handoff, closing the old app ends an active connection; reopening restores it when <strong>Reconnect automatically</strong> is on. If a separate or background core remains running, the new app shows <strong>Update app core</strong> on <strong>Connection</strong>.</p>
              <p>For a first native VPN connection, approve the macOS permissions shown by the app. For an active tunnel, use <Link to="/docs/guides/desktop-distribution#live-update">Live Update</Link>.</p>
            </div>
            <div className="oz-download__help" id="linux-package-formats">
              <h2>Linux package formats</h2>
              <p>Use DEB on Debian and Ubuntu, RPM on Fedora, RHEL and openSUSE, a pacman package on Arch, or a signed APK with OpenRC on Alpine.</p>
              <p>The project provides a flake for NixOS and a package feed definition for OpenWrt. The <Link to="/docs/guides/desktop-distribution#linux-distribution-packaging-and-services">Linux distribution guide</Link> lists the available package definitions and service setup.</p>
            </div>
            <div className="oz-download__help">
              <h2>Before you install</h2>
              <p>Your system may ask for administrator approval to set up the network helper. Read the <Link to="/docs/guides/license">license and warranty terms</Link>.</p>
              <div className="oz-button-row">
                <Link className="button button--primary" to="/docs/guides/install">Installation guide</Link>
                <Link className="oz-text-link" to="/releases">Build from source →</Link>
                <Link className="oz-text-link" to="/docs/guides/first-session">Choose a mode and connect →</Link>
                <Link className="oz-text-link" to="/blog/first-desktop-profile">Set up a profile →</Link>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
