import React from 'react';
import useBaseUrl from '@docusaurus/useBaseUrl';
import DesktopMetadata from '../DesktopMetadata';
import {release} from '../desktopRelease';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import projectData from '../data/project.generated.json';

const paths = [
  {
    label: '01 · Beginner',
    title: 'Make your first connection',
    description: 'Import a profile, choose which apps to include and check one real request before you disconnect.',
    to: '/docs/guides/first-session',
    cta: 'Start the desktop guide',
  },
  {
    label: '02 · Intermediate',
    title: 'Predict where traffic goes',
    description: 'Try three sample destinations. See why one is blocked, another goes direct and the third uses the proxy.',
    to: '/docs/guides/route-lab',
    cta: 'Try the offline routing lab',
  },
  {
    label: '03 · Advanced',
    title: 'Verify a server change',
    description: 'Check management access, confirm a listener started and rehearse a database restore in isolation.',
    to: '/docs/guides/operator-checklist',
    cta: 'Use the operator checklist',
  },
];

const modes = [
  {
    goal: 'One app',
    name: 'Local proxy only',
    setup: 'Copy the local address and port into the proxy settings of the app you want to use.',
    check: 'Make a fresh request in that app. Look for its destination in Connections.',
    limit: 'Other apps keep their own network settings.',
  },
  {
    goal: 'System proxy',
    name: 'System proxy (proxy only)',
    setup: 'Use this when several apps follow the proxy setting of your operating system.',
    check: 'Test each important app separately. Check that the previous setting returns on disconnect.',
    limit: 'Apps that ignore system settings may go direct.',
  },
  {
    goal: 'Whole device',
    name: 'TUN only',
    setup: 'Check Permissions first. The helper sets up a virtual interface to capture device traffic.',
    check: 'Wait for tunnel checks to pass, then inspect the route and DNS result for a test destination.',
    limit: 'Direct rules can still send traffic outside the tunnel.',
  },
];

function ModeGuide(): React.JSX.Element {
  const [choice, setChoice] = React.useState(0);
  const mode = modes[choice];
  return (
    <aside className="oz-start-card" aria-labelledby="mode-title">
      <div className="oz-start-card__head">
        <h2 id="mode-title">Which traffic should use ordonnanz?</h2>
      </div>
      <div className="oz-start-card__body">
        <div className="oz-mode-picker" role="group" aria-labelledby="mode-title">
          {modes.map(({goal}, index) => (
            <button key={goal} type="button" aria-pressed={choice === index}
              onClick={() => setChoice(index)}>{goal}</button>
          ))}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <h3>{mode.name}</h3>
          <p>{mode.setup}</p>
          <p><strong>Check your connection.</strong> {mode.check}</p>
          <p className="oz-mode-limit">{mode.limit}</p>
        </div>
        <Link className="oz-text-link" to="/docs/guides/first-session#3-choose-what-should-use-the-connection">
          Compare available modes →
        </Link>
        <small>Guide only. Your settings stay unchanged.</small>
      </div>
    </aside>
  );
}

const principles = [
  {
    title: 'Proof before traffic',
    body: 'A profile is validated before it can run, and a tunnel is reported active only after the required probes and invariants pass. Failures tear down instead of showing a half-open connection.',
    items: [
      'Fail-closed lifecycle with explicit teardown',
      'Leak probes and live flow ledger from one source of truth',
      'Honest capability flags and error states in the UI',
    ],
  },
  {
    title: 'One engine, two sides',
    body: 'Client and server share the protocol codecs, routing matcher and DNS policy. A trace predicts a decision for the supplied inputs. Compare it with live flows to check what actually happened.',
    items: [
      'Native protocol codecs and transports in Rust',
      'Lossless JSONC config with generated JSON Schema',
      'SQLite control plane with generations and audit',
    ],
  },
  {
    title: 'Local-first control',
    body: 'The desktop app talks to a local daemon over a least-privilege typed bridge. Privileged network changes live behind a narrow helper; platform-specific UI is omitted where it does not apply.',
    items: [
      'Desktop, CLI/TUI, mobile bindings and editor clients',
      'LSP, MCP and a schema-backed checker for configs',
      'Reproducible local checks plus environment-gated release checks',
    ],
  },
];

const explore = [
  ['Troubleshooting', 'Find the first failed step and recover your settings', '/docs/guides/troubleshooting'],
  ['Agent guide', 'Use the local tools and check their evidence', '/agents'],
  ['Documentation hub', 'Start by question or browse every guide', '/docs'],
  ['Configuration', 'JSONC, schema, templates, migrations and diagnostics', '/docs/guides/configuration'],
  ['Routing and DNS', 'Rules, rule-sets, split DNS, blocklists and traces', '/docs/guides/routing-and-dns'],
  ['End-to-end flows', 'Startup, connect, traffic, teardown, server and UI', '/docs/project/flows'],
  ['Compatibility and core choices', 'Why the core is owned and what compatibility means', '/docs/project/compatibility'],
  ['Decisions', 'ADR digest, supersession map and open gates', '/docs/project/decisions'],
  ['Releases and downloads', 'Current version, packages and build-from-source commands', '/releases'],
  ['Blog', 'Engineering notes from the project', '/blog'],
];

export default function Home(): React.JSX.Element {
  const media = useBaseUrl('/llms/guides/media/session');
  const {preview} = projectData;
  return (
    <Layout
      title="VPN client and server for private networking"
      description="Explore ordonnanz, a Rust VPN client and server. Watch a desktop connection, download the app and learn how to control routing, DNS and leak checks."
    >
      <DesktopMetadata home />
      <main className="oz-home">
        <section className="oz-hero">
          <div className="oz-container oz-hero__grid">
            <div>
              <p className="oz-kicker">Rust VPN client &amp; server</p>
              <h1>Where Data Takes Flight, <span>Freedom Knows No Boundaries.</span></h1>
              <p className="oz-hero__lead">
                Connect one app or your whole device. See how ordonnanz routes each request and check which traffic uses your VPN.
              </p>
              <div className="oz-button-row">
                <Link className="button button--primary button--lg" to="/download">
                  Download{release ? ' ' + release.tag : ' ordonnanz'}
                </Link>
                <Link className="oz-text-link" to="/docs/guides/first-session">First connection →</Link>
              </div>
            </div>
            <figure className="oz-preview">
              <video controls playsInline muted preload="none" width="1240" height="840"
                poster={media + '.webp'} src={media + '.mp4'} aria-label="Connect and disconnect with a local proxy"
                aria-describedby="preview-caption" />
              <figcaption id="preview-caption">
                <strong>Desktop preview · {preview.seconds} s</strong>
                <span>Simulated session on macOS · v{preview.version} · <time dateTime={preview.date}>{preview.date}</time></span>
                <Link to="/docs/guides/first-session#watch-a-desktop-session">Read the steps →</Link>
              </figcaption>
            </figure>
          </div>
        </section>

        <section className="oz-section" aria-labelledby="philosophy-title">
          <div className="oz-container oz-split oz-philosophy">
            <div>
              <h2 className="oz-kicker" id="philosophy-title">Our philosophy</h2>
              <blockquote>We believe in a world where information flows freely, barriers are broken, and the freedom of access goes hand in hand with human dignity, ethical responsibility, and respect for privacy.</blockquote>
            </div>
            <ModeGuide />
          </div>
        </section>

        <section className="oz-section" aria-labelledby="path-title">
          <div className="oz-container">
            <div className="oz-section__header">
              <p className="oz-kicker">Learning paths</p>
              <h2 id="path-title">What do you want to try?</h2>
              <p className="oz-lead">
                No server credentials yet? The <Link to="/docs/guides/quick-start">first profile check</Link> and routing lab work offline once the CLI is installed.
              </p>
            </div>
            <div className="oz-path-grid">
              {paths.map((path) => (
                <Link key={path.to} className="oz-path-card" to={path.to}>
                  <span className="oz-path-card__label">{path.label}</span>
                  <h3>{path.title}</h3>
                  <p>{path.description}</p>
                  <span className="oz-path-card__arrow">{path.cta} →</span>
                </Link>
              ))}
            </div>
          </div>
        </section>

        <section className="oz-section oz-section--tinted" aria-labelledby="principles-title">
          <div className="oz-container">
            <div className="oz-section__header">
              <p className="oz-kicker">How the system is built</p>
              <h2 id="principles-title">A core with explicit boundaries.</h2>
              <p className="oz-lead">
                Follow a request from the desktop to the daemon, through the routing rules and out to the network.
              </p>
            </div>
            <div className="oz-principles">
              {principles.map((principle) => (
                <article key={principle.title} className="oz-principle">
                  <h3>{principle.title}</h3>
                  <p>{principle.body}</p>
                  <ul>
                    {principle.items.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="oz-section" aria-labelledby="explore-title">
          <div className="oz-container oz-split">
            <div>
              <p className="oz-kicker">Documentation map</p>
              <h2 id="explore-title">Explore the guide</h2>
              <p className="oz-lead">
                The site brings the operator book, project reference, architecture records and
                tutorials together. The documentation hub gives the full map.
              </p>
              <ul className="oz-explore-list">
                {explore.map(([label, description, to]) => (
                  <li key={to}>
                    <Link to={to}>
                      <span className="oz-explore-list__text">
                        <strong>{label}</strong>
                        <small>{description}</small>
                      </span>
                      <span className="oz-explore-list__arrow" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="oz-button-row" style={{alignItems: 'stretch', flexDirection: 'column'}}>
              <div className="oz-callout">
                <h3>Why build the core here?</h3>
                <p>
                  The client and server can share routing decisions and report which imported settings were lost. Importing a profile and proving that two endpoints can exchange traffic are separate tests.
                </p>
                <p>
                  <Link className="oz-text-link" to="/docs/project/compatibility">
                    Read why the core is owned →
                  </Link>
                </p>
              </div>
              <div className="oz-callout">
                <h3>Current release status</h3>
                <p>
                  {release ? `The latest stable release listed here is ${release.tag}.` : 'Check GitHub Releases for published builds.'}
                  {' '}The source documentation covers version {projectData.version}.
                </p>
                <p>
                  <Link className="oz-text-link" to="/releases">
                    See releases, packages and build steps →
                  </Link>
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
