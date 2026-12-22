---
title: Connect and use ordonnanz
sidebar_label: Connect and use
description: How to add a profile, choose a connection mode, connect, verify real traffic and disconnect safely in ordonnanz.
---

# Connect and use ordonnanz

This guide is the shortest path from a built checkout to a connected, verified session.
It follows what the desktop app and daemon actually do: validate the profile, choose a
mode your platform supports, connect, then check status, traffic and tests instead of
guessing.

For a first-time walkthrough with commands, start with
[Tutorial: first connection](../tutorials/first-connection.md). For every option, see
[Desktop client](desktop.md), [Configuration](configuration.md) and
[Routing and DNS](routing-and-dns.md).

For help with a specific failure, use [Troubleshooting](troubleshooting.md).

Prefer to watch first? Try the short desktop demos with fictional data.

- [Choose a profile, connect and disconnect](first-session.md#watch-a-desktop-session)
- [Find a request in Connections](first-session.md#4-test-one-request-you-recognize)
- [Compare two route trace results](route-lab.md#compare-two-decisions-on-desktop)

## What you need

- A checkout or installed build of ordonnanz. See [Install and build](install.md).
- The `ordonnanz-desktop` Tauri host plus the built webview
  (`ui/desktop/dist`), or the CLI and daemon for headless use.
- A profile supplied by your administrator, such as a share link or a JSONC `.ordn` file.
- For TUN/full-device modes, the privileged helper for your platform. On Linux and
  macOS this is a one-time setup; when it is missing or unauthorized, use a proxy mode
  that the capability flags allow instead of forcing TUN.

## 1. Add or import a profile

{{#include media/import.html}}

In the desktop app, open **Profiles** and select a local group:

- Use **Import profile** and paste a share link or JSONC configuration. Supported links are
  `vless://`, `trojan://`, `ss://`, `vmess://` and `hysteria2://`/`hy2://`.
- Press **Import & validate**. The import dialog shows validation diagnostics and a
  loss report for fields that were approximated, ignored or rejected. Unsafe flags are
  reported rather than silently applied. You can edit the name suggested by the link.
- Double-click a local profile or choose **Edit profile** from its **⋮** menu. **Normal**
  exposes protocol-aware fields with plain-language hints; **Advanced JSON** edits the
  full JSONC document with comments preserved.
- Run **Check** and **Format** before **Save**. Use **Export profile** from the row
  menu to view a share link with QR code or copy the configuration text.

For a safe CLI exercise, try [Import a fictional link](../tutorials/import-share-link.md).
Keep working profiles separate from exercise files. A template command redirected
to an existing file replaces its contents.

`check` exits with 0 when there are no errors and 1 for a validation or file read failure. Review warnings even after exit 0. Use the [routing lab](route-lab.md)
to understand what `explain` predicts.

## 2. Check permissions and capabilities

{{#include media/permissions.html}}

Open **Permissions** before blaming a connection for failing. It reports capability flags
from the daemon for the current session and platform:

- **macOS**: the persistent utun helper can be installed/ensured here (one administrator
  authorization, then reused). Native macOS VPN profiles additionally need the signed
  system extension to be activated and approved in System Settings.
- **Linux**: the helper must be installed and running with polkit/tool permissions; the
  package/init setup is described in [Desktop distribution](desktop-distribution.md#linux-distribution-packaging-and-services).
- **Windows**: the workspace currently implements the helper/service and IPC foundation
  and control transport; standard TUN/WFP/native VPN parity is tracked by the Windows
  specification and is capability-gated until live VM evidence exists.
- **No helper?** Proxy-only modes remain usable where the daemon supports them. The UI
  disables unavailable modes with an explicit reason and never reports a fake tunnel.

The app also shows which settings are platform-specific. Sections that do not apply to
the current operating system are omitted rather than shown as disabled.

## 3. Choose a connection mode

{{#include media/session.html}}

Open **Connection**, choose the group first, then select the active profile and a mode.
Modes are capability-checked at
selection and connect time.

| Mode | What it does | Best for |
| --- | --- | --- |
| **TUN only** | Full-device tunnel capture; no local mixed proxy listener and no OS proxy changes | Apps that should all follow the routing rules without per-app configuration |
| **TUN + system proxy** | Starts TUN capture and the local mixed proxy, and applies OS system-proxy settings | Compatibility with apps that honor the system proxy while TUN catches the rest |
| **TUN + local proxy** | Starts TUN capture and a local mixed HTTP/SOCKS5 listener you point apps at manually | Selective apps alongside full-device capture |
| **System proxy (proxy only)** | Starts the local mixed proxy and applies OS system-proxy settings without TUN | No helper available, or you only want proxy-aware apps routed |
| **Local proxy only** | Starts only the local mixed HTTP/SOCKS5 listener; no TUN or OS changes | Manual app configuration or development/testing |
| **Native macOS VPN profile (TUN)** | Uses the signed Network Extension provider/profile; macOS only | The OS-native VPN flow where the extension is available and approved |

TUN-family modes use the helper to install a fail-closed drop rule before routes, DNS
capture and the server permit. If the session fails or probes do not pass, it is torn
down rather than left half-open. System-proxy modes snapshot and restore OS proxy
settings; **Local proxy only** leaves them untouched.

Proxy modes listen on the configured local port (loopback unless **Allow LAN** is
enabled). See [Routing and DNS](routing-and-dns.md) for rule, DNS and bypass behavior.

## 4. Connect and verify

{{#include media/flows.html}}

Press **Connect** (or run `ordonnanz up`). The daemon moves through `starting`,
`active`, or `error`. **Active** is not a decoration: TUN sessions only reach it after
the required leak probes pass. A failure names the failing invariant or setup step.

Useful checks after connecting:

- **Connection → Test** shows profile TCP ping and HTTP timing. For more test kinds,
  job history and cancellation, open **Network → Network Testing → Connection tests**.
- **Connections** shows the daemon-owned flow ledger: direct/proxy/blocked counts,
  session and monthly traffic, per-app usage where attribution is supported, active
  flows and recent closed/blocked flows with search/filter.
- **System → Logs & events** shows core/app logs, routing logs and state-change events.
  Export one or all three sources as TXT, CSV or JSON. Copy an individual row or all
  matching rows from the active tab.
- **Network Testing → Route trace** asks the shared router how a target is routed
  (`GET /v1/routes/trace`) and lists the rules it evaluated.
- **Routing Core → DNS** shows the active pipeline and lets you query A/AAAA, flush
  the cache or configure the remote and local resolvers. **Diagnostics** summarizes
  recent connection failures and reconnects.
- **Settings → Backup & restore** exports a portable settings backup. Secrets are
  excluded unless you explicitly choose to include them.

If a test fails, check state and logs before changing rules: `no active tunnel outbound`
means no profile is connected; `not connected; failing invariants` means probes failed;
an unavailable mode means the helper/capability is missing.

## 5. Disconnect, quit and background behavior

{{#include media/core.html}}

Press **Disconnect** (or run `ordonnanz down`). The daemon stops TUN and/or the local
proxy, restores any OS proxy snapshot it applied, deactivates traffic accounting and
returns to idle. When system proxy is active the desktop asks for confirmation because
other apps may depend on it.

Two Core behavior settings affect app lifecycle:

- **Keep core running in background** (default off): with it on, quitting the desktop
  leaves the app-managed daemon and an active tunnel running so reopening the app
  attaches to the same process and live state.
- **Reconnect automatically** (default on): when the core was not kept and a profile was
  active, the next app launch reconnects it; stale OS proxy state is restored first.

Closing the desktop host unexpectedly also closes a watched stdin pipe; the daemon
performs normal teardown and exits unless background keep was requested.

## 6. Where state lives

{{#include media/monitoring.html}}

Default paths follow XDG rules and are printed by `ordonnanz paths`:

| Purpose | Default |
| --- | --- |
| Profiles | `~/.config/ordonnanz/profiles` |
| State and counters | `~/.local/state/ordonnanz` |
| Control socket | `$XDG_RUNTIME_DIR/ordonnanz/control.sock` or the state-directory fallback |
| Daemon state | `daemon-state.json` in the state directory (mode 0600, atomic write) |

Logs, errors and diagnostics are redacted; payloads and credentials are never written
to logs. See [Operations](operations.md) and [Diagnostics](diagnostics.md) for details.

## Next steps

- [Tutorial: first connection](../tutorials/first-connection.md)
- [Tutorial: split routing](../tutorials/split-routing.md)
- [Tutorial: self-hosted server](../tutorials/self-hosted-server.md)
- [Configuration](configuration.md)
- [Routing and DNS](routing-and-dns.md)
- [Diagnostics](diagnostics.md)
