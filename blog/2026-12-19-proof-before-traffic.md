---
title: "Proof before traffic: how a connection earns \"active\""
slug: proof-before-traffic
authors: [ordonnanz]
tags: [architecture, security, tunnel]
date: 2026-12-19T16:40:00+03:30
description: A tunnel is not reported active because a process started. It earns that state after validation, helper ordering and leak probes — and every byte is accounted in one ledger.
---

# Proof before traffic: how a connection earns “active”

A VPN UI that says "connected" while traffic leaks is worse than one that says "failed".
ordonnanz treats "active" as an evidence-backed state: first the profile is validated,
then privileged network state is installed in fail-closed order, then the required probes
pass. On any failure the session is torn down instead of left half-open.

<!-- truncate -->

## The ordering that matters

For TUN-family modes the helper installs a drop guard before routes, DNS capture and the
single server-endpoint permit. Direct-egress and transport sockets use explicit binding,
interfaces and marks so they stay on the physical path instead of looping back into the
tunnel. On teardown, the guard remains until the other state is removed.

The guard is designed to prevent unintended DNS, IPv6 and source-address egress
while the helper sets up or removes tunnel routes.

## Probes gate the status

For TUN sessions the session orchestration collects DNS, STUN and canary evidence under
one timeout; strict platforms fail the session when a probe fails or is inconclusive.
The UI shows `starting` until that gate completes, and a failed activation reports the
failing check or setup step. The probes check routing and egress for that
session. A network operator may still be able to identify or block tunnel traffic.

## One daemon-owned flow ledger

The Connections screen is not built from a browser-side guess. TCP and UDP terminators,
routed dialers and the local mixed proxy all report to the daemon's bounded flow ledger:
decision, outbound, rule/stage, domain snapshot, attribution and byte counters. Live and
recent closed flows, per-decision totals and session traffic reconcile with the same
records. Rejected flows stay as zero-byte recent entries and are not counted as active.

Logs, errors and spans are redacted; payloads and credentials never enter them.

## What we do not claim

A local test proves the parts it ran; it does not prove live reference-oracle interop,
signed/notarized builds or device tunnel runs. The documentation keeps those categories
separate so an operator can see exactly what was verified.

Read [End-to-end flows](/docs/project/flows), [Implementation map](/docs/project/implementation)
and [Connect and use](/docs/guides/connect) for the detailed path.
