import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import useBaseUrl from '@docusaurus/useBaseUrl';
import projectData from '../data/project.generated.json';

const workflow = [
  {
    title: 'Load the contract',
    body: 'Read the agent guide, AGENTS.md and the relevant ADR or specification before proposing a change or a config.',
  },
  {
    title: 'Validate as a typed value',
    body: 'Check JSONC profiles with human, JSON or SARIF output. Diagnostics carry stable ORD codes and JSON Pointers.',
  },
  {
    title: 'Trace the route decision',
    body: 'Use ordonnanz explain, Network Testing → Route trace on desktop, or GET /v1/routes/trace to see the matched rule, stage and outbound.',
  },
  {
    title: 'Change the source of truth',
    body: 'Edit Rust/UI/docs source, regenerate schema, OpenAPI, tokens or bindings with cargo xtask, then run the relevant checks.',
  },
  {
    title: 'Report only verified results',
    body: 'State what actually ran. Live oracle interop, signed builds, device tunnels and store packages stay explicitly gated.',
  },
];

const guardrails = [
  'Fail closed: never report a tunnel active before required probes pass.',
  'No foreign core on the shipping path; reference implementations are pinned test oracles only.',
  'Configuration is data: no imported shell hooks, plugins or remote rule-sets are executed.',
  'Never put secrets, credentials or payloads in logs, errors, docs, fixtures or commits.',
  'Generated artifacts are source-derived; edit the source and regenerate; never hand-edit outputs.',
  'Do not commit, push or create a pull request without explicit approval; never stash or discard user work.',
];

export default function Agents(): React.JSX.Element {
  const llms = useBaseUrl('/llms.txt', {absolute: true});
  const llmsFull = useBaseUrl('/llms-full.txt', {absolute: true});
  const agentsMd = useBaseUrl('/agents/AGENTS.md', {absolute: true});
  const skillMd = useBaseUrl('/agents/ordonnanz-agent-SKILL.md', {absolute: true});
  const schemaUrl = projectData.schemaUrl;

  return (
    <Layout
      title="Agent guide and llms.txt"
      description="Machine-readable ordonnanz documentation, llms.txt, llms-full.txt, AGENTS.md, project skill and the workflows coding agents should follow."
    >
      <main className="oz-page">
        <header className="oz-page-header">
          <div className="oz-container">
            <p className="oz-kicker">For coding agents</p>
            <h1>Give your agent the map, not a guess.</h1>
            <p className="oz-lead">
              The same canonical docs that build this site also produce machine-readable
              context. Start with <code>llms.txt</code>, open only the pages you need, validate
              configurations with the real checker, and report only evidence you actually have.
            </p>
            <div className="oz-button-row" style={{marginTop: '1.5rem'}}>
              <Link className="button button--primary button--lg" to="/docs/agents">
                Open the agent guide
              </Link>
              <a className="button button--secondary button--lg" href={llms}>
                llms.txt
              </a>
              <a className="button button--secondary button--lg" href={llmsFull}>
                llms-full.txt
              </a>
            </div>
            <p className="oz-status-note" style={{marginTop: '1.5rem', marginBottom: 0}}>
              <strong>Generated from source —</strong> these files are rebuilt from the
              repository docs, project guides, ADRs and site content on every build. The full
              Markdown copies live under <code>/llms/</code> on the deployed site.
            </p>
          </div>
        </header>

        <section className="oz-section" aria-labelledby="agent-files-title">
          <div className="oz-container oz-agent-grid">
            <div className="oz-panel">
              <h2 id="agent-files-title">Machine-readable entry points</h2>
              <ul className="oz-check-list">
                <li>
                  <a href={llms}><code>llms.txt</code></a> — concise index with Base URL,
                  key facts, sections and links to Markdown copies.
                </li>
                <li>
                  <a href={llmsFull}><code>llms-full.txt</code></a> — full concatenated bundle
                  when a single file is easier to fetch.
                </li>
                <li>
                  <a href={agentsMd}><code>agents/AGENTS.md</code></a> — repository rules,
                  architecture constraints and verification commands.
                </li>
                <li>
                  <a href={skillMd}><code>agents/ordonnanz-agent-SKILL.md</code></a> — the
                  project procedure skill for agents.
                </li>
                <li>
                  <a href={schemaUrl}><code>config.schema.json</code></a> — generated JSON
                  Schema for profiles, also used by the checker and LSP.
                </li>
              </ul>
              <p style={{marginTop: '1rem'}}>
                Prefer the per-page Markdown copies linked from <code>llms.txt</code> when you
                need one topic; fetch the full bundle only when you need broad context.
              </p>
            </div>

            <div className="oz-panel">
              <h2>Recommended workflow</h2>
              <div>
                {workflow.map((step, index) => (
                  <div className="oz-agent-step" key={step.title}>
                    <span className="oz-agent-step__num" aria-label={`Step ${index + 1}`}>
                      {index + 1}
                    </span>
                    <div>
                      <h3>{step.title}</h3>
                      <p>{step.body}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="oz-section oz-section--tinted" aria-labelledby="guardrails-title">
          <div className="oz-container oz-agent-grid">
            <div className="oz-panel">
              <h2 id="guardrails-title">Guardrails that do not bend</h2>
              <ul className="oz-check-list">
                {guardrails.map((guardrail) => (
                  <li key={guardrail}>{guardrail}</li>
                ))}
              </ul>
            </div>

            <div className="oz-panel">
              <h2>Fast validation loop</h2>
              <p>
                Use the same CLI and daemon the desktop app uses. The checker and explain
                command share the compiled matcher with the data plane.
              </p>
              <pre className="oz-code" aria-label="Agent validation commands">
                <code>{`# Validate a profile and get stable diagnostics
cargo run -p ordonnanz-cli -- check profile.ordn --format json

# Explain where a target goes under the profile
cargo run -p ordonnanz-cli -- explain profile.ordn \\
  --domain example.com --port 443

# Workspace gate before proposing code changes
cargo xtask check --strict`}</code>
              </pre>
              <p>
                Interface docs: <Link to="/docs/guides/configuration">Configuration</Link>,{' '}
                <Link to="/docs/guides/diagnostics">Diagnostics</Link>,{' '}
                <Link to="/docs/guides/editors">Editors and LSP</Link>,{' '}
                <Link to="/docs/guides/architecture">Architecture and MCP</Link>.
              </p>
            </div>
          </div>
        </section>

        <section className="oz-section" aria-labelledby="more-agent-title">
          <div className="oz-container">
            <div className="oz-section__header">
              <p className="oz-kicker">More context</p>
              <h2 id="more-agent-title">Read next</h2>
            </div>
            <div className="oz-path-grid">
              <Link className="oz-path-card" to="/docs/agents">
                <span className="oz-path-card__label">Guide</span>
                <h3>Agent guide</h3>
                <p>
                  Repository rules, validation commands, artifact regeneration, MCP/API
                  surfaces and honest reporting.
                </p>
                <span className="oz-path-card__arrow">Open guide →</span>
              </Link>
              <Link className="oz-path-card" to="/docs/project/compatibility">
                <span className="oz-path-card__label">Boundary</span>
                <h3>Compatibility</h3>
                <p>
                  Why the core is owned, how foreign configs are imported as data and what
                  compatibility does not claim.
                </p>
                <span className="oz-path-card__arrow">Read boundary →</span>
              </Link>
              <Link className="oz-path-card" to="/docs/project/decisions">
                <span className="oz-path-card__label">Decisions</span>
                <h3>ADR digest</h3>
                <p>
                  One-line decisions, supersession map, non-ADR operating rules and open gates.
                </p>
                <span className="oz-path-card__arrow">Review decisions →</span>
              </Link>
              <Link className="oz-path-card" to="/docs/project/implementation">
                <span className="oz-path-card__label">Code map</span>
                <h3>Implementation map</h3>
                <p>
                  Where each capability lives, its entry points, state paths, APIs and
                  verification limits.
                </p>
                <span className="oz-path-card__arrow">Open map →</span>
              </Link>
            </div>
          </div>
        </section>
      </main>
    </Layout>
  );
}
