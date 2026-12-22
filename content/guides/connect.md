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

To send Iranian destinations directly while the VPN is connected, select
**Routing Core → Bypass lists → Bypass Iran**. The app keeps the supplemental
domain list up to date while the preset is applied. Local devices use Direct
by default. [Bypass Iran](routing-and-dns.md#bypass-iran) ·
[Private destinations](routing-and-dns.md#private-destinations)

## 4. Connect and verify

{{#include media/flows.html}}

Press **Connect** (or run `ordonnanz up`). TUN sessions show **Active** after the
required startup checks for that connection mode pass. If a check fails, the app
reports which check or setup step failed. When **Active** is shown, a network
operator may still be able to identify or block the tunnel traffic.

Useful checks after connecting:

- **Connection → Test** shows profile TCP ping and HTTP timing. For the active
  profile, choose **Use current VPN** to check traffic through the connected
  session. **Use direct internet**, when available, checks whether the physical
  network can open a separate connection to the profile server. Open the test
  details to see the selected path and stage. For more test kinds, job history
  and cancellation, open **Network → Network Testing → Connection tests**.
- **Connection → Advanced · Connection tests** checks short downloads and uploads.
  TCP uses one transfer of up to 4 KiB. UDP sends three probes and passes on the
  first matching reply. If a check reports **Unknown**, see
  [Transfer test timeouts](troubleshooting.md#transfer-test-timeouts).
- To check UDP before connecting, choose **Profiles → Test profile → Test all**.
  For Vision, leave **UDP forwarding** on **Automatic** or select **XUDP** when
  the server supports it. [Read the UDP results](desktop.md#test-vless-vision-udp)
  before relying on the profile for applications that need UDP.
- **Profiles** lets you test one profile from its row menu or use **Test profiles**
  for the selected group. Return to the **Test result** column for progress and
  details.
- **Connections** shows the daemon-owned flow ledger: direct/proxy/blocked counts,
  session and monthly traffic, per-app usage where attribution is supported, active
  flows and recent closed/blocked flows with search/filter. Scroll to
  **Recommendations** for destinations with recent two-way Direct traffic.
- **Routing Core → Recommendations** lets you preview Direct and Block rules
  beside Bypass lists. Choose individual rules to control what leaves the VPN.
  [Select, verify and undo a recommendation](../tutorials/split-routing.md#choose-recommendations).
- **System → Logs & events** shows core/app logs, routing logs and state-change events.
  Export one or all three sources as TXT, CSV or JSON. Copy an individual row or all
  matching rows from the active tab.
- **Network Testing → Route trace** asks the shared router how a target is routed
  (`GET /v1/routes/trace`) and lists the rules it evaluated.
- **Routing Core → DNS → Edit DNS choices** lets you select **Automatic** for
  Local and Remote DNS independently. In helper-based TUN, Local Automatic
  follows the country of an applied bypass. Remote Automatic checks encrypted
  resolvers through the VPN. Use **Refresh status** to see the current choices
  and **Test sites** to verify the resolver that answered each name.
  [Choose and verify DNS resolvers](desktop.md#routing-core-dns-tab-ui-31)
- **Diagnostics** summarizes recent connection failures and reconnects.
- **Settings → Backup & restore** exports a portable settings backup. Secrets are
  excluded unless you explicitly choose to include them.

Tests continue while you visit other desktop pages. When you return, you can
review the result, clear it or run the check again. For the controls on each page,
see [Background tests and results](desktop.md#background-tests-and-results).

If the VPN works while the URL test fails, follow
[Profile test fails while connected](troubleshooting.md#profile-test-fails-while-connected).

If a test fails, check state and logs before changing rules: `no active tunnel outbound`
means no profile is connected; `not connected; failing invariants` means probes failed;
an unavailable mode means the helper/capability is missing.

On macOS, if **Installing tunnel routes, firewall rules and DNS capture**
takes a long time, look for `connection startup` in **Logs & events → Core & app**.
The `routes` entry covers helper setup. The `readiness` entry covers the
subsequent server check. See
[Diagnose a slow macOS TUN connection](troubleshooting.md#diagnose-a-slow-macos-tun-connection)
for what to record.

If video pauses after you jump forward or back in TUN mode, check whether
the player is receiving data over TCP or UDP before increasing the buffer.
Follow [Video playback in TUN mode](troubleshooting.md#video-playback-in-tun-mode)
to compare settings and test the same jump again.

### Prioritize calls and work

Open **System → Optimizer** with TUN connected. Choose **Communication**
to find Telegram or WhatsApp, or **AI & Agents** to inspect an assistant.
Start with **Auto**. Choose **Developer** to favor short tool responses
while a larger transfer continues. The [preset guide](gaming.md#traffic-presets)
explains each choice and how to save a custom selection.

### Check an Optimizer match

1. Choose a title in **App & game library**. The check or pencil on its
   icon identifies the [artwork source](gaming.md#icon-sources). The same
   labels appear in the searchable [application list](gaming.md#supported-applications)
   and [game list](gaming.md#supported-games).
2. In **Live connections → Advanced connection view**, switch **Source**
   between **App** and **Web**. A background browser request can appear
   here even after you close the desktop app.
3. For supported services, expand **Title settings → Browser detection lists**.
   [GeoSite and GeoIP](gaming.md#browser-detection-lists) can help identify
   additional browser requests. **Load missing lists** contacts a mirror
   and stores the files locally. An IP estimate keeps standard priority
   and can disappear when the domain becomes known.

To send a service outside the VPN, review **Service routes** separately.
Loading a detection list leaves your routing rules unchanged.

### Check a slow first request

With a desktop TUN connected, open **System → Optimizer** and choose a supported
title. Run **Test latency** twice within 20 seconds. If the second result
says **Reused HTTPS connection**, the client requested fresh headers over
the existing encrypted connection. After 20 seconds idle or 30 seconds total,
the next test verifies the server again on a new connection. A faster second result can explain why a page opens faster
on a repeat visit. Check [what the timings mean](troubleshooting.md#slow-first-request-or-repeated-tls-setup)
before drawing conclusions about match ping.

For ordinary VPN traffic, [connection reuse](desktop.md#reusing-tunnel-connections)
works automatically on eligible TLS and XHTTP profiles. Game priority can
stay off. The service test label describes only the test connection.

To focus on a title while launchers and chat are open, select **Games**,
then **More filters** for publisher, running or saved titles. Browse
[supported games](gaming.md#supported-games) by edition or check
[supported applications](gaming.md#supported-applications) for launchers
and voice chat. Each entry shows the host used for the service test.

For [Genshin Impact and related games](gaming.md#genshin-impact-and-related-games),
choose **Games → More filters → Publisher group** and select **HoYoverse** or
**Kuro Games**. Open the game itself. If only the launcher appears or the
live table stays empty, check [desktop game detection](gaming.md#desktop-game-detection)
for Windows, macOS and Linux. A website test can work even when the game
process is hidden.

For [fighting and strategy games](gaming.md#fighting-and-strategy-games),
search by edition in **Game or app**. For example, `Civ 7` selects
Civilization VII. Use **Live connections** for the selected game's peers.
The service test can reach a website shared by several editions.

### Check a download separately from a game

For [Discord service routes](gaming.md#discord-service-routes), check invite
links separately from the gateway and regional voice signaling. Direct
domain rules leave UDP calls on their current path.

If a store fails to load but downloads still work, open **Optimizer → Service
routes** for the selected title. If no address has appeared, choose
**Add by domain** to check which host and subdomains would bypass the
VPN. Confirm for the current TUN session or queue for the next one.
Switching titles keeps earlier results in the same session.

Use **Compare with direct** to inspect a domain or **Test address** for
one observed endpoint. **Start comparison** exposes
your public IP to that host. Comparing leaves the route unchanged. Choose
**Use direct** only if you want new connections from any app to that
matching host and address to bypass the tunnel. See [eligibility and
removal](desktop.md#service-routes) and the [Gaming walkthrough](gaming.md#desktop-workflow).

## 5. Disconnect, quit and background behavior

{{#include media/core.html}}

Press **Disconnect** (or run `ordonnanz down`). The daemon stops TUN and/or the local
proxy, restores any OS proxy snapshot it applied, deactivates traffic accounting and
returns to idle. When system proxy is active the desktop asks for confirmation because
other apps may depend on it.

On macOS, desktop TUN updates DNS in one system transaction. The helper keeps
the previous DNS addresses so it can restore them after disconnecting or after
a helper restart. If macOS is temporarily busy, the core retries cleanup and
keeps **Disconnecting** visible while it waits for confirmation.

If disconnecting stalls, select **Emergency recovery** on the **Connection**
screen. Wait for **Ready to connect** and check network access before
reconnecting. See [Recover a stalled connection](troubleshooting.md#recover-a-stalled-connection)
if recovery reports a core or helper error.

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
