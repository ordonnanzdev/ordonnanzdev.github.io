---
title: Tutorials by experience level
sidebar_label: Tutorials overview
description: Choose a desktop walkthrough, a local routing exercise or a server recovery drill. Each path includes prerequisites and a way to check the result.
---

# Tutorials by experience level

Choose the task closest to your goal. If you already have the desktop app, you can start without a compiler, a terminal or a source checkout.

## Beginner · Use the app

{{#include media/session.html}}

**Bring** an installed app and a profile from a trusted administrator.
If you need a build, start with [Install](../guides/install.md).

1. [Your first desktop session](../guides/first-session.md) covers onboarding, mode selection, one real request and disconnecting.
2. [Import a share link](import-share-link.md) explains what to do when a setting cannot be preserved.
3. [First connection from source](first-connection.md) is the alternative for readers building the desktop app.

**Checkpoint.** Can you find a fresh request from the intended app in **Connections** and explain whether the rule sent it direct, through a proxy or blocked it?

## Intermediate · Test a policy

{{#include media/trace.html}}

**Bring** a local CLI. The practice route file uses example names. No server account is required.

1. [Check the sample profile](../guides/quick-start.md) and identify the fallback outbound.
2. [Predict three routing decisions](../guides/route-lab.md) before reading the results.
3. [Split routing and bypass lists](split-routing.md) connects the exercise to a working profile and DNS policy.

**Checkpoint.** Can you explain why supplying only an IP produces a different decision from supplying a name?

## Advanced · Operate a service

{{#include media/restore.html}}

**Bring** a server build, a disposable directory and permission to start a local test service.

1. [Run a local server](self-hosted-server.md) and compare API availability with the number of active listeners.
2. [Verify a server change](../guides/operator-checklist.md) and check client accounting and recovery.
3. [Follow a request through the implementation](../project/flows.md) and read [the decisions behind the core](../project/decisions.md).

**Checkpoint.** Can you restore to a separate database, verify the expected listener and account, and explain what remains untested?

## Stuck at a step?

Start with [Troubleshooting](../guides/troubleshooting.md). For a specific checker code use [Diagnostics](../guides/diagnostics.md). For a complete map of topics visit the [documentation hub](../index.md).
