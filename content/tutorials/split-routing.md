---
title: Split routing and bypass lists
sidebar_label: 3. Split routing
description: Use rules, bypass lists and traces so selected destinations go direct, proxy or reject, and prove the decision before sending traffic.
---

# Tutorial: split routing and bypass lists

Start with the [offline routing lab](../guides/route-lab.md) if you have no rule-set
files. It includes a complete profile and the expected output for direct, proxy and
reject decisions. Use this tutorial to move from that example to a policy you maintain.

## Routes are ordered rules plus a final fallback

{{#include media/trace.html}}

A profile has:

- named **outbounds** (for example `proxy`),
- ordered **route rules** with match fields and an `outbound` action,
- an internal `direct` outbound (physical path) and `reject` action,
- a `final` outbound used when no rule matches.

Reserved outbound tags: `direct` leaves outside the tunnel, `reject` blocks the flow, and
DNS can refer to `local` as the operating-system resolver. First-match order matters:
put specific exclusions before broader rules.

## Start from a template and inspect it

```bash
cargo run -p ordonnanz-cli -- template bypass > bypass.ordn
cargo run -p ordonnanz-cli -- check bypass.ordn
```

The template contains example rules for private CIDRs direct, geosite/geoip `ir` direct,
an ad rule-set reject and `final: "proxy"`. Its outbound server and DNS settings are
placeholders: it is a fixture, not a working credential. To use it, keep the rules while
you put your real outbound/credentials in place (for example by importing your own
profile and copying the route rules, or editing in the desktop).

## Load the matching rule sets

{{#include media/lists.html}}

The bypass template references three external catalogs. Place reviewed text files
named `geosite.ir.txt`, `geoip.ir.txt` and `geosite.category-ads-all.txt` in a
directory named `rules`. Use the same data revision as the intended deployment.
A template alone cannot tell the matcher which names and addresses belong to a list.

```bash
cargo run --locked -p ordonnanz-cli -- check bypass.ordn --rule-sets rules
cargo run --locked -p ordonnanz-cli -- explain bypass.ordn --ip 192.168.1.10 --port 443 --rule-sets rules
```

The private address should select `direct` at the IP stage. A warning such as
`ORD4105` means freshness metadata is missing. Verify the source and revision
before using these lists in a live policy. For a domain test, use a name you
have verified in the relevant list. A country suffix alone does not prove membership.
If a rule set is missing, supply the matching catalog or return to the offline lab.
`explain` evaluates the query fields you supply. Check DNS results separately.

## Edit in Routing Core

{{#include media/routing.html}}

Open **Routing Core** in the desktop app:

- In **Visual** mode, select a node in **Routing flow preview** to inspect its
  details and available actions. Open the **⋮** menu of an outbound, group or
  rule to edit it or use its other actions.
- **Advanced JSON** edits the raw JSONC document; switching modes validates the document
  first.
- Field controls offer field-aware suggestions and syntax checks for domains, suffixes,
  keywords, regex, IP/CIDR, geosite/geoip, process, protocol, port and outbound detours.
- **Apply** validates and commits a new configuration generation; invalid documents are
  reported instead of applied.
- The **Bypass lists** panel downloads a preset or custom source, expands its
  geosite/geoip rule-sets, merges the rules into the current document and can apply it
  when validation passes.
- **Outbound** dialog lets you add/edit an outbound and run a live reachability test.

## Choose recommendations

Open **Routing Core → Routing** and find **Recommendations** beside
**Bypass lists**. Expand a description to see the exact tags, hosts or IP
range and transport. GeoSite matches known hostnames. GeoIP matches IP ranges.

| Goal | Choose | Effect |
| --- | --- | --- |
| Block Google ads | Google Ads | Blocks domains in `geosite-google@ads`. Sponsored links may fail. |
| Cover more ads | Other ad networks and Broad ad blocking | Adds selected shopping and social lists or the wider `geosite-category-ads-all` list. |
| Reduce reporting | App telemetry and any relevant system option | Limits listed analytics and diagnostic uploads. |
| Block listed addresses | Phishing addresses or Malware addresses | Uses GeoIP. Shared addresses can affect unrelated sites. |
| Save VPN data | Windows Update, Apple software downloads or a Linux distribution’s package hosts | Sends matching traffic over your regular connection. Check direct access first. |
| Reach public torrent trackers directly | Public torrent trackers | Trackers see your public IP. Peer connections follow separate rules. |

For example, to block Google ads while keeping downloads on the VPN,
select **Google Ads** alone. **Select all** also includes Direct rules.

1. Choose **Add to draft**. Look for **In document** and review the new
   entries at the end of **Routing rules**.
2. Choose **Validate route** to check the document. Choose **Apply** and
   confirm to activate it. Missing lists download at this step. If a list
   fails, retry or remove that rule and validate again.
3. Check a matching hostname in **Network Testing → Route trace**. For the
   Google Ads example, try `doubleclick.net` over TCP on port 443. Look for
   the expected rule and `reject`. Lists can change. If another rule wins,
   review its priority before moving any rules.
4. To undo a saved change, remove the rule and apply again. **Reset changes**
   discards all unsaved edits.

At the bottom of **Connections**, Direct hints use flows that started in the
last five minutes and exchanged data both ways over Direct. The check sends
no additional requests. Routing Core can also offer one observed torrent IP
and transport. That rule covers all apps and ports using the same address
and transport. Peers can see your public IP outside the VPN.

## Use Automatic DNS with a country bypass

1. In **Routing Core → Bypass lists**, choose and apply **Bypass Iran**,
   **Bypass China** or **Bypass Russia**.
2. Open **Routing Core → DNS → Edit DNS choices** and select **Automatic**
   for **Local DNS**. In helper-based TUN, the applied bypass country takes
   priority over IP-based country detection. Local DNS can fall back to
   another resolver on the direct connection when the regional ones fail.
3. Select **Automatic** for **Remote DNS** to measure encrypted resolvers
   through the VPN independently. The **Global DNS** list also offers manual
   public resolvers, including IPv6 addresses where available. With **Bypass
   Iran** applied, the **Iran DNS** group provides manual local options.
4. Save with **Apply DNS choices**. After connecting, choose **Refresh status**
   under **Active DNS pipeline**. Compare a direct and a proxied name using
   **Test sites**. Check **Path** for the route each query used and **Resolver**
   for the server that supplied the result.

[Desktop DNS controls and verification](../guides/desktop.md#routing-core-dns-tab-ui-31)

## Prove it after connecting

{{#include media/flows.html}}

1. Connect a profile that uses your rules.
2. Open **Network → Network Testing → Route trace**, enter a target and see the rule
   chain, stage and decision.
3. Open **Routing System** to inspect the live OS map, detected conflicts/orphans and the
   network path overview.
4. Open **Connections** to see direct/proxy/blocked counts and per-flow decisions; reject
   decisions show as zero-byte blocked records, not active connections.
5. Use **Routing Core → DNS** to confirm how names are resolved under the split
   policy or choose a custom resolver for either path.

## Safety reminders

- Adding `direct` rules changes what bypasses the tunnel; verify DNS and IPv6 policy too.
- Rule-set sources are downloaded and validated; do not point at untrusted sources you do
  not intend to import.
- A static trace explains the configuration and matcher; it does not prove live routing
  without connecting and observing probes/flows.

See [Routing and DNS](../guides/routing-and-dns.md) for all fields, precedence, DNS
matching and rule-set catalogs.
