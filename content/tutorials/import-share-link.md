---
title: Import and inspect a share link
sidebar_label: 2. Import a share link
description: Import a share link through the CLI or desktop app, understand the loss report, validate and trace it, and export it again.
---

# Tutorial: import and inspect a share link

A share link carries one endpoint plus credentials and transport settings. ordonnanz
parses supported schemes as data, maps them into the typed configuration model and reports
anything it cannot apply faithfully.

## Supported input

Share-link import accepts:

- `vless://`
- `trojan://`
- `ss://` (Shadowsocks; supported subset)
- `vmess://`
- `hysteria2://` and `hy2://`

File import also accepts selected text and JSON formats. Imported hooks are inert.
Read the [import limits](../project/compatibility.md) before replacing a working profile.

## Option A — desktop import

{{#include media/import.html}}

1. Open **Profiles**, select a local group and choose **Import profile**.
2. Paste the link (avoid pasting credentials into chats, tickets or logs).
3. Use the name suggested by the link or edit it.
4. Press **Import & validate** and read the result.
   - validation diagnostics point at the exact field;
   - the loss report lists severities such as `lossy`, `approximated`, `ignored` and
     `rejected`.
5. Open **Edit profile** from the imported row’s **⋮** menu to inspect fields in
   **Normal** mode or the full document in **Advanced JSON**.

Use **Export profile** from the row menu for the share link and QR code. The editor
can import a replacement link and check or format the document before saving.
A rejected field means that endpoint cannot be applied
faithfully; fix the source or use a supported protocol variant.

For VLESS, the editor shows the imported **UDP forwarding** choice. Keep
**Automatic** unless your provider specifies another mode. Automatic uses
XUDP for Vision and ordinary UDP framing for other VLESS profiles. See
[VLESS share-link settings](../guides/configuration.md#importing-share-links)
for the accepted values.

## Option B — CLI import

{{#include media/link.html}}

Use this fictional endpoint in a directory with no existing `demo.ordn`. Never put
a real link in a command argument on a shared system. Shell variables can still
expand into visible process arguments. Use desktop import for live credentials.

```bash
cargo run --locked -p ordonnanz-cli -- import 'trojan://example-only@edge.example.com:443#demo' --output demo.ordn --json
cargo run --locked -p ordonnanz-cli -- check demo.ordn
cargo run --locked -p ordonnanz-cli -- fmt demo.ordn --check
cargo run --locked -p ordonnanz-cli -- explain demo.ordn --domain example.com --port 443 --network tcp
```

The JSON import report contains `path`, `tag` and `losses`. The profile itself goes
into the output file. The example should validate with zero errors and warnings,
and the trace should choose `demo` through the final fallback. Do not connect to
this example. A real profile file can contain credentials.

## Loss severities

| Severity | Meaning |
| --- | --- |
| `lossy` | Semantics are preserved, presentation or an unapplied display option is not |
| `approximated` | Behaviour may differ at the edges; review before connecting |
| `ignored` | Inert by policy and not applied (unknown parameter, duplicate, hook) |
| `rejected` | That endpoint/import is refused rather than partially applied |

Unsafe certificate-validation flags are reported and not applied. Unknown parameters are
named, not silently dropped.

## Export and round-trip

The importer/exporter supports the same five outbound kinds. A supported share link
should survive an import → export → re-import fixed point with no new losses; the test
fixtures pin this behavior. Exporting from the desktop Profiles screen produces a
copyable link and local QR panel with a credential warning.

## What to do next

- Edit the profile in **Profiles → Edit profile**.
- [Connect and use](../guides/connect.md) to choose a mode and verify traffic.
- [Configuration](../guides/configuration.md) for JSONC fields and schema.
- [Diagnostics](../guides/diagnostics.md) for `ORD` codes.
