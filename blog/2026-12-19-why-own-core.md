---
title: Why ordonnanz owns its core
slug: why-own-core
authors: [ordonnanz]
tags: [architecture, compatibility]
date: 2026-12-19T16:35:00+03:30
description: Compatibility is a boundary contract, not a reason to embed another runtime. Here is the reasoning behind the from-scratch Rust core.
---

# Why ordonnanz owns its core

The most common question about a new VPN core is simple: why not embed an existing one?
The answer is not that reuse is bad. The project buys audited libraries for crypto, TLS
and QUIC plumbing, HTTP, SQLite, CLI/LSP parsing, FFI and its UI stack. The core itself
is built here because the product's promise spans layers an external runtime does not
own together.

<!-- truncate -->

## The promise is cross-layer

The routing decision, DNS path, fail-closed leak checks, configuration validation, flow
ledger and platform integration have to agree before a byte is sent. If those decisions
live inside a foreign core, the checker, desktop UI, server control plane and agent MCP
layer end up maintaining a second interpretation of the same profile.

One workspace with shared crates gives the product one vocabulary and one compiled
matcher. The checker, `explain`, the desktop Route tester and the data plane answer with
the same rules.

## Compatibility is a boundary, not an embedding

Foreign configurations are still first-class inputs. `ordonnanz-config` reads supported
subsets of sing-box/Xray JSON, `wg-quick` INI and share links into a canonical model, and
returns a structured loss report with pointers for anything it cannot apply faithfully.
What it never does is execute imported shell hooks, plugins or remote rule-sets.

Reference implementations are pinned as test oracles and kept out of shipped artifacts.
Their licences, runtime behaviour and failure modes are not inherited by the product.

## What the core includes

- Native protocol codecs and transports in Rust, including a client-only TLS 1.3 stack
  built to shape ClientHello for REALITY and browser fingerprint profiles.
- One indexed first-match routing engine and shared DNS policy.
- A schema-first JSONC config model with lossless comments, diagnostics, formatting,
  migrations and generated JSON Schema.
- A SQLite control plane with generations, audit, quotas, backups, auth and rate limits.
- A typed local daemon API used by desktop, CLI/TUI, mobile bindings, editors and agents.

The honest limits are recorded too: live reference-oracle interop is proven only where a
recorded run exists; signed/notarized desktop packages, store builds, device tunnel runs
and Windows VM evidence remain environment-gated. A claim that has not passed its gate is
not reported as done.

Read the full reasoning in [Compatibility and core choices](/docs/project/compatibility)
and the [decision digest](/docs/project/decisions).
