---
title: Run a local server and verify a restore
sidebar_label: 4. Self-hosted server
description: Provision a loopback listener, confirm the management and traffic paths separately, and restore a disposable database.
---

# Run a local server and verify a restore

This exercise uses one machine, two terminals and a fresh database. You will create
a client, restart the server to load the listener, check a subscription and restore
a second copy. Keep both sockets on loopback. This exercise does not expose a public
server or establish an encrypted tunnel.

## 1. Prepare an isolated directory

{{#include media/access.html}}

Use Bash, curl, jq, OpenSSL and an installed `ordonnanz-server`. From a source
checkout, build with `cargo xtask build --locked -p ordonnanz-server` and put the
resulting binary on PATH in both terminals. See [Install](../guides/install.md)
for source access. Use free TCP ports 8787 and 8443.

In terminal A, create a new directory and token. Keep the terminal private and
disable shell tracing. Use a different directory name if this one already exists.

```bash
umask 077
mkdir ordonnanz-lab && cd ordonnanz-lab
```

Continue only inside the new empty directory.

```bash
ordonnanz-server token create --database control.db --name lab-admin --scopes read,write
```

Save the value following `secret:` privately. The program shows it once. This
token controls the lab API. It is separate from a connection password.

```bash
ordonnanz-server serve --database control.db --listen 127.0.0.1:8787
```

Leave this terminal running. Port 8787 serves the management API. Port 8443 will
accept client connections after provisioning and restarting.

## 2. Check access before writing

In terminal B, change into the same directory. Use this shell for the remaining API
commands. Paste the token at the hidden prompt. The function sends the header to curl
through standard input. Do not enable verbose request logging.

```bash
umask 077
set -o pipefail
base=http://127.0.0.1:8787
curl --noproxy '*' -fsS "$base/healthz"
echo
curl --noproxy '*' -sS -o /dev/null -w '%{http_code}\n' "$base/api/v1/stats"
read -r -s -p 'Lab API token: ' lab_token
echo
lab_api() {
  printf 'Authorization: Bearer %s\n' "$lab_token" |
    curl --noproxy '*' -fsS --header @- "$base/api/v1/$1" "${@:2}"
}
lab_api stats
echo
```

Expect a health response, HTTP 401 without credentials, then an empty JSON array
for authenticated stats. Stop if authentication fails. Confirm that both terminals
use the same database and that you copied only the token value.

## 3. Create an inbound and a client

{{#include media/provision.html}}

An **inbound** tells the server where to accept traffic. This example creates a
Trojan listener with a random shared credential. The client gets its own generated
credential. Omitting the inbound credential would leave that listener unable to start.

```bash
openssl rand -hex 32 | jq -Rce 'select(length == 64) |
  {tag:"lab", protocol:"trojan", listen:"127.0.0.1", port:8443, secret:.}' > inbound.json
lab_api inbounds -H 'Content-Type: application/json' --data-binary @inbound.json > saved.json
jq '{id,tag,listen,port}' saved.json
```

Check the address and port. Both create calls in this exercise should return 201.
The client must reference the returned inbound ID. Never guess the ID from row order.
These commands create a 1 GiB allowance and a limit of four distinct active source
addresses.

```bash
jq -ce 'select(.id != null) | {email:"lab@example.com",inbound_id:.id,total_bytes:1073741824,ip_limit:4}' saved.json > client.json
lab_api clients -H 'Content-Type: application/json' --data-binary @client.json > account.json
jq '{enabled,inbound_id,total_bytes,ip_limit}' account.json
```

Stop on any error. If a request timed out, read the saved rows first to avoid
duplicating a write. Treat `account.json` as sensitive because it includes the
subscription identifier.

## 4. Load the listener and check the feed

In terminal A stop the lab process with Ctrl+C, then repeat the same `serve`
command. It reads the inbound and enabled client credentials at startup. Inspect
any bind or missing-credential messages. In terminal B run the following checks.

```bash
lab_api stats | jq 'length'
jq -er '.subscription_id | select(type == "string" and length > 0) |
  "url = \"http://127.0.0.1:8787/sub/\(.)?format=plain&host=127.0.0.1\""' account.json |
  curl --noproxy '*' -fsS --config - --output lab-feed.txt
grep -q '^trojan://' lab-feed.txt && echo 'Share link received'
```

Expect one stats entry and a link in the private file. The feed URL grants access
to connection details. Avoid displaying it in a recording or posting it in support
requests. The advertised address works only on this machine. A feed response proves
profile delivery. Testing client traffic requires a separate connection and a
controlled destination.

## 5. Restore to a different file

{{#include media/restore.html}}

Stop the server in terminal A. In terminal B run the following commands once.

```bash
ordonnanz-server backup --database control.db --to control.backup.db
ordonnanz-server restore --database rehearsal.db --from control.backup.db
ordonnanz-server token list --database rehearsal.db
```

Look for `lab-admin`. Start terminal A on the restored database only.

```bash
ordonnanz-server serve --database rehearsal.db --listen 127.0.0.1:8787
```

Repeat `lab_api stats | jq 'length'` in terminal B. Expect one entry again. Both
databases refer to the same inbound port, so never run the two instances together.
Stop the rehearsal instance, run `unset lab_token` in B and securely dispose of
the disposable lab directory when finished. Backups and feed files contain secrets.

For a real deployment, review [Operations](../guides/operations.md) for trusted TLS
termination and use the [operator checklist](../guides/operator-checklist.md)
to verify client traffic, access controls, limits and recovery.
