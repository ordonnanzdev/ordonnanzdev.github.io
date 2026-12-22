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
