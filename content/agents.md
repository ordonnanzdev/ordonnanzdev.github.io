---
title: Agent guide
sidebar_label: Agent guide
description: How coding agents should read ordonnanz documentation, use llms.txt, validate profiles and verify changes without overclaiming.
---

# Agent guide

This guide is for coding agents and maintainers working with the ordonnanz repository or
its documentation. It explains where the machine-readable context lives, the commands
that give trustworthy answers, and the boundaries an agent must respect.

New here? Read [Compatibility and core choices](project/compatibility.md) and the
[Implementation map](project/implementation.md) for the big picture. The live agent
portal on the deployed site also serves `llms.txt`, `llms-full.txt` and raw rule files.

## Machine-readable context

{{#include media/agent.html}}

On the deployed documentation site:

| Resource | Path | Use it for |
| --- | --- | --- |
| `llms.txt` | `/llms.txt` | Concise index with project facts and links to Markdown copies |
| `llms-full.txt` | `/llms-full.txt` | Single concatenated bundle when one fetch is easier |
| Markdown copies | `/llms/<doc>.md` | One clean document without site chrome |
| Repository rules | `/agents/AGENTS.md` | Operating rules, architecture constraints, verification commands |
| Project skill | `/agents/ordonnanz-agent-SKILL.md` | Step-by-step procedure for non-trivial work |
| Config schema | `spec/schema/config.schema.json` in the repo | Exact profile shape, descriptions and validation reference |

In the repository, the same docs live under `docs/` and `docs/book/src/`, decisions under
`spec/adr/`, and agent instructions in `AGENTS.md` and
`skills/ordonnanz-agent/SKILL.md`.

Prefer `llms.txt` over guessing page URLs, and prefer the specific Markdown copy over
`llms-full.txt` when you only need one topic.

## Repository contract

- **Own core:** protocol codecs, transports, one routing/DNS engine, leak probes, config
  checker/LSP and the control plane are in this workspace in Rust. Foreign cores are
  only pinned test oracles and never ship or run on the product path.
- **Config is data:** profiles are JSONC (`.ordn`), parsed losslessly and validated into
  typed values. Imported hooks, plugins and remote rule-sets are never executed.
- **Fail closed:** no verified tunnel means no traffic, and no "connected" claim before
  required probes pass.
- **Layering:** `core <- protocols <- transport`; client and server cores never depend
  on each other; only apps choose platform implementations; library crates never read
  environment variables or process arguments.
- **Generated artifacts:** schema, OpenAPI, tokens and bindings are source-derived.
  Change the source, run the owning `cargo xtask` command, and never hand-edit outputs.
- **Safety:** no commits, pushes or pull requests without explicit user approval; never
  stash, reset or discard user work; keep secrets and personal data out of files, logs,
  docs and fixtures.

The full repository rules are in `AGENTS.md`; read them before editing code or
configuration.

## Fast validation loop

The CLI, daemon, checker and desktop app share the compiled matcher and schema. Use
them as the source of truth:

```bash
# Validate a profile (human, json or sarif output; exits 0/1/2)
cargo run -p ordonnanz-cli -- check profile.ordn --format json

# Trace a route decision through the real router
cargo run -p ordonnanz-cli -- explain profile.ordn --domain example.com --port 443

# Import a share link and see losses
cargo run -p ordonnanz-cli -- import "vless://..." --output profile.ordn --json

# Format/migrate while preserving comments and unknown fields
cargo run -p ordonnanz-cli -- fmt profile.ordn --check
cargo run -p ordonnanz-cli -- migrate profile.ordn --check

# Workspace gate for code changes
cargo xtask check --strict
```

For UI changes, run `npm --prefix ui/desktop run test:all` or
`npm --prefix ui/panel test` as applicable. Linux-only TUN/helper/firewall suites run in
`tests/e2e/docker-linux.sh`. The docs site can be checked with `npm --prefix website run build`.

## Interfaces worth knowing

- **CLI:** `ordonnanz check`, `fmt`, `migrate`, `template`, `explain`, `import`, `paths`,
  `dns`, `route`, `lsp`, `status`/`up`/`down`/`apply`, `profile`, `logs`, `probe`,
  `events`, `completions`, `tui`, `version`. See [Quick start](guides/quick-start.md) and
  [Operations](guides/operations.md).
- **LSP:** `ordonnanz lsp` serves incremental sync, diagnostics, schema-driven
  completion/hover, quick fixes, symbols and semantic tokens; see
  [Editors](guides/editors.md).
- **MCP:** Use a trusted stdio host for planning, confirmation and changes. Loopback
  HTTP requires a dedicated bearer token and exposes validation and local protocol
  ranking only. A recommendation does not establish a connection. See
  [Architecture](guides/architecture.md) and [Compatibility](project/compatibility.md).
- **Daemon control API:** owner-only local socket/pipe with `/v1/status`, profiles,
  settings, routing, DNS, traffic, logs and tests; see [Operations](guides/operations.md)
  and the [Desktop UI map](project/ui-map.md).
- **Server API:** bearer tokens/scopes or cookie session + CSRF, rate limits, audit,
  generations and `/sub/{sub_id}`; generated OpenAPI lives at
  `spec/openapi/openapi.json`.
- **Config checker schema:** `spec/schema/config.schema.json` is generated from Rust
  types and feeds both the CLI/LSP and editors.

## Verification and honest reporting

An agent must distinguish what was executed from what was assumed:

1. Run targeted checks relevant to the change first, then the project gate when justified.
2. For UI work, run component/type checks and inspect states where possible.
3. Never claim live reference-oracle interop, signed/notarized builds, store packages,
   on-device/emulator tunnel runs or Windows VM evidence from a laptop or cross-compile.
4. If a check fails, read the error and fix the cause; do not weaken the assertion or
   hand-edit a generated file to make the gate green.
5. Update `CHANGELOG.md` and the matching book/docs page for user-visible changes, and
   add or supersede an ADR for boundary/decision changes.

Relevant references: [Configuration](guides/configuration.md),
[Diagnostics](guides/diagnostics.md), [Routing and DNS](guides/routing-and-dns.md),
[End-to-end flows](project/flows.md), [Decisions](project/decisions.md), and the
[Compatibility rationale](project/compatibility.md).
