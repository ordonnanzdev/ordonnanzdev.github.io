---
title: First connection
sidebar_label: 1. First connection
description: Build the desktop app, import a profile, approve the helper if needed, connect and verify traffic with ordonnanz.
---

# Tutorial: first connection

In this tutorial you will start the desktop app from source, import a real profile,
check the helper/capability readiness, connect in a mode your platform supports and
verify that the daemon reports truthful state.

The desktop app is a Tauri host around the React webview and supervises `ordonnanzd`;
you do not need to start the daemon manually for the normal app flow.

If the app is already installed, go straight to [Your first desktop session](../guides/first-session.md).
Use [Troubleshooting](../guides/troubleshooting.md) if startup stops at any step.

## Prerequisites

- The pinned Rust toolchain (see [Install](../guides/install.md)) and Node.js 20+.
- Platform prerequisites for Tauri/WebKit are listed in
  [Desktop client](../guides/desktop.md#build-prerequisites).
- A valid profile: a share link from your provider, a `.ordn`/JSONC file, or a supported
  foreign config. A shipped template like `template bypass` is a fixture with a
  placeholder server and does not connect until you put real outbound details in it.

## 1. Start the app from source

{{#include media/launch.html}}

Terminal 1 — Vite dev server for the webview:

```bash
npm --prefix ui/desktop ci
npm --prefix ui/desktop run dev
```

Terminal 2 — Tauri host:

```bash
cargo run -p ordonnanz-desktop
```

The host checks for an existing app instance, finds or starts the managed daemon beside
the control socket, waits for the control API to answer, then shows the window. You can
check the host without opening a window with:

```bash
cargo run -p ordonnanz-desktop -- --smoke
```

If you already have a built/installed app bundle, launch that instead and skip this step.

When **Welcome** opens, check the mode shown on the button. Choose **Use**
with that mode to save it, or **Review options** to inspect the available
modes. If you want all traffic on this computer to use the VPN, check that
**TUN only** is available. **Local proxy only** covers just the apps you
configure to use the proxy. You can reopen setup from **Settings → Onboarding**.

## 2. Import a profile

{{#include media/import.html}}

In the app:

1. Open **Profiles** and select a local group.
2. Press **Import profile** and paste your share link or JSONC configuration.
3. Press **Import & validate** and review the **loss report**. A field that cannot be applied
   is reported with a pointer and reason; certificate-validation flags are never applied
   silently.
4. Confirm the imported profile appears in the list.

Double-click the local profile or use **Edit profile** in the row’s **⋮** menu. Use **Normal** mode for
protocol-aware fields with hints, or **Advanced JSON** for the full JSONC document.
**Check** and **Format** run the same checker and formatter as the CLI.

For a CLI exercise with a fictional link, see [Import and inspect a share link](import-share-link.md).
Keep real credentials out of command arguments, terminal recordings and support tickets.

## 3. Check permissions and backend readiness

{{#include media/permissions.html}}

Open **Permissions**.

- **macOS:** install or verify the persistent utun helper once (administrator
  authorization is requested). Native macOS VPN mode additionally requires the signed
  system extension to be approved in System Settings; if it is unavailable, keep using
  the standard TUN or proxy modes.
- **Linux:** verify the helper and distribution readiness checks. If the helper is not
  installed or authorized, use a supported proxy mode or install the helper from your
  distribution package.
- **Windows:** look at the capability flags. Unavailable modes stay disabled with a
  plain-language reason; do not treat a cross-build as live TUN support.

If a mode is unavailable, the connection screen explains why. Do not try to force it by
editing configuration around the capability gate.

## 4. Pick a profile and connect

{{#include media/session.html}}

Open **Connection**:

1. Choose its group, then select your profile under **Active profile**.
2. Pick a mode. On a platform with a working helper, start with **TUN only** (or
   **TUN + local proxy** if you also want a manual HTTP/SOCKS5 listener). Without a helper,
   use **Local proxy only** or **System proxy (proxy only)** if supported.
3. Press **Connect**.

For TUN-family and Native macOS modes, the UI moves from `starting` to `active` only after
the required probes/invariants pass. If setup or probes fail, the session is torn down
and the reason is recorded. For proxy-only modes, the local mixed listener and optional
OS proxy snapshot are started without a tunnel probe gate.

## 5. Verify what is happening

{{#include media/testing.html}}

Use the app's own evidence rather than guessing:

- **Connection → Test:** check the profile's TCP ping and HTTP timing. Open
  **Network → Network Testing → Connection tests** for the test job list and more
  test kinds.
- **Connections:** check direct/proxy/blocked counts, traffic totals and the live/recent
  flow tables. At the bottom, **Recommendations** shows recent evidence of
  Direct access. To review rules for downloads, ads or telemetry, follow
  [Choose recommendations](split-routing.md#choose-recommendations).
- **System → Logs & events:** inspect core/app logs, routing logs and state-change
  events. Copy a row or all matching entries from the current tab, or export one or
  all three sources as TXT, CSV or JSON.
- **Network Testing → Route trace:** enter a domain/IP, TCP/UDP and port to see the matched rule and
  outbound under the active profile.
- **Routing Core → DNS:** inspect the active pipeline, query A/AAAA through it or
  edit the saved remote and local resolvers.

You can leave a test running and return to check its result. For example, start
**Test profile** from a row in **Profiles**, visit **Connections**, then return
to the **Test result** column. When you want a fresh check, use **Clear test
result** from the row menu and run the test again. See
[Background tests and results](../guides/desktop.md#background-tests-and-results)
for the corresponding controls in other screens.

To check the profile you are using, choose **Use current VPN** and test a URL.
**Use direct internet** checks a separate connection to the profile server from
your physical network. The result details show which path you chose.
If the VPN works while a check fails, use the stage in the result to
[diagnose the profile test](../guides/troubleshooting.md#profile-test-fails-while-connected).

## 6. Disconnect and inspect lifecycle settings

{{#include media/core.html}}

Press **Disconnect**. The daemon stops TUN/proxy, restores any system-proxy snapshot,
deactivates traffic accounting and returns to idle. A system-proxy disconnect asks for
confirmation because other apps may rely on that setting.

Open **Core → Core behavior** if you want the app-managed core to keep running after the
window closes or to reconnect the last profile when the app opens again. Both settings
are explained in plain language in the app.

## Troubleshooting quick reference

{{#include media/diagnostics.html}}

| Symptom | What it means | Next step |
| --- | --- | --- |
| No valid profiles | The profile list is empty or every profile failed validation | Import a profile and review diagnostics/losses |
| Helper unavailable / disabled mode | Required helper/service or platform capability is missing | Open Permissions, install/authorize the helper, or pick a supported proxy mode |
| `not connected; failing invariants` | A TUN probe failed or was inconclusive and teardown ran | Check Logs & events / Diagnostics and your network path |
| `no active tunnel outbound` | A test/action ran while no profile was connected | Connect a profile first |
| macOS TUN spends a long time installing routes and DNS | Tunnel setup is still in progress | Check [the startup timings](../guides/troubleshooting.md#diagnose-a-slow-macos-tun-connection) |
| **Disconnecting** stays on screen | Session cleanup is still pending. macOS TUN retries automatically. | Wait for **Ready to connect**. If it stays stuck, use [Emergency recovery](../guides/troubleshooting.md#recover-a-stalled-connection). |
| Validation diagnostics (`ORD…`) | The config does not satisfy the schema/semantics | Fix the pointed field or use the LSP diagnostics in the editor |

## Next

- [Connect and use](../guides/connect.md) for every mode and setting.
- [Tutorial: import a share link](import-share-link.md).
- [Tutorial: split routing](split-routing.md).
- [Diagnostics](../guides/diagnostics.md) for codes and failure evidence.
