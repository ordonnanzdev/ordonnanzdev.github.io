---
title: "From download to your first verified request"
slug: first-desktop-profile
authors: [ordonnanz]
tags: [desktop, configuration, tutorials]
date: 2026-12-20
description: Choose a desktop installer, import a VPN profile without connecting and check how ordonnanz handles a request from one app.
---

Suppose you want one browser to use a proxy while the rest of your device keeps
its usual connection. How can you tell whether the browser actually used it?
The desktop app can show you the decision for a single request. Start with a
profile from someone you trust and a destination you have permission to test.

<!-- truncate -->

## Choose a package

Open [Download](/download) and match the operating system and processor to your
device. On a Mac, check **About This Mac**. On Windows, open **Settings → System
→ About**. On Linux, `uname -m` tells you the architecture. Choose DEB for
Debian or Ubuntu and RPM for Fedora.

The version in a source checkout can be ahead of the published installers.
If your package is missing, check the release notes or follow the
[source build guide](/docs/guides/install#from-source). Before opening an
installer, [verify the signature](/docs/guides/release#signing). The system may
ask for approval to install a network helper. Open the app as your usual user.

## Check the profile before connecting

1. Open **Profiles**, select a local group and choose **Import profile**.
2. Paste the supplied link or configuration. Compare the server and port with
   the details your administrator gave you. Keep the link out of screenshots
   and support requests because it can contain credentials.
3. Choose **Import & validate**. Read the loss report. If a certificate, DNS
   rule or authentication setting you rely on is missing, stop and confirm the
   configuration with the sender.

Importing a profile leaves your connection unchanged. If you have no server
yet, try the [offline profile check](/docs/guides/quick-start).

## Follow one browser request

Select the profile on **Connection**, choose **Local proxy only** and press
**Connect**. Once the listener is active, enter its address and port in the
browser’s proxy settings. Keep a copy of the previous settings.

Open **Connections**, then load a new page in the browser. Search for its
destination. A **Proxy** decision with bytes moving in both directions shows
that the request used the selected outbound. **Direct** means it went outside
the proxy route. If there is no row, check that the browser used the listener
and that the page came from the network rather than its cache.

When you finish, disconnect and restore the browser’s previous proxy settings.
For a visual walkthrough, [watch the simulated desktop session](/docs/guides/first-session#watch-a-desktop-session).
