# Private sync Worker — setup guide

This little Cloudflare Worker lets Deutsch Daily sync your review progress
between your laptop and phone automatically. It is **your own** free
Cloudflare account and **your own** storage — nobody else can see your
progress, and your private sync code is the password.

You only do this setup **once** (about 10 minutes). After that, syncing is
automatic on both devices.

## How it works, in simple words

- The website sends your progress to your Worker, together with your
  private sync code.
- The Worker stores it in a small database (Cloudflare KV) under a
  scrambled version of your code (a SHA-256 hash). The real code is never
  stored anywhere.
- On your phone, the same code fetches the same progress. The two copies
  merge word by word — whichever device reviewed a word later wins.

## Route A — Cloudflare dashboard (recommended, no installs)

### 1. Create a free Cloudflare account

1. Go to <https://dash.cloudflare.com/sign-up>.
2. Sign up with your email and a password, then verify your email if asked.
3. You do **not** need to add a website/domain, and you do not need a
   credit card for the free Workers plan. If it asks about plans, choose
   the **Free** plan.

### 2. Create the Worker

1. In the left sidebar, click **Workers & Pages**.
2. Click **Create** (or **Create application**).
3. Choose **Create Worker** / **Start with Hello World!** (wording changes
   sometimes — you want a plain Worker, not a Pages site).
4. Name it `deutsch-daily-sync` and click **Deploy**. (This first deploy is
   just the sample code; you will replace it next.)
5. After it deploys, Cloudflare shows your Worker URL, like
   `https://deutsch-daily-sync.your-name.workers.dev`. **Copy this URL** —
   you will paste it into the website later. You can also find it any time
   on the Worker's page under **Settings → Domains & Routes** (the
   `workers.dev` address).

### 3. Paste the sync code into the Worker

1. On the Worker's page, click **Edit code** (top right).
2. Delete everything in the editor.
3. Open `sync-worker/worker.js` from this repo (on GitHub, open the file
   and click the copy/raw button), copy **all** of it, and paste it into
   the editor.
4. Click **Deploy** (top right) and confirm.

### 4. Create the storage (KV namespace) and connect it

1. In the left sidebar, go to **Storage & Databases → KV**
   (on some accounts it is under **Workers & Pages → KV**).
2. Click **Create a namespace**, name it `deutsch-daily-sync`, and create it.
3. Go back to **Workers & Pages** and open your `deutsch-daily-sync` Worker.
4. Open **Settings → Bindings** (on some accounts: **Settings → Variables
   and Secrets**, then look for **KV Namespace Bindings**).
5. Click **Add binding** / **Add** and choose **KV namespace**.
6. Set **Variable name** to exactly: `SYNC_KV`
   (capital letters, underscore — the code looks for this exact name).
7. For **KV namespace**, select `deutsch-daily-sync`.
8. Click **Save** / **Deploy** if asked.

### 5. Check the Worker is alive

Open your Worker URL in a browser tab:

```text
https://deutsch-daily-sync.your-name.workers.dev/
```

You should see:

```json
{"ok":true,"service":"deutsch-daily-sync"}
```

If you see that, the Worker works. (Visiting `/progress` in the browser
will show an error about the sync code — that is normal, the website
sends the code in a header, a browser address bar cannot.)

### 6. Connect the website (laptop first)

1. Open the site's **Review** page and scroll to
   **Sync phone ↔ laptop → Automatic sync (private code)**.
2. Paste your Worker URL.
3. Click **Generate my sync code**. Write the code down somewhere safe
   (password manager or notebook). **This code is the password** — anyone
   with the code and URL can read/overwrite your progress.
4. Click **Connect & sync now**. You should see “Synced ✓”.

### 7. Connect your phone

1. Open the same Review page on your phone.
2. Paste the **same Worker URL** and the **same sync code**.
3. Tap **Connect & sync now**. Your laptop progress appears, merged with
   anything already on the phone.

From now on both devices sync automatically when the Review page opens
and a few seconds after you grade cards. If you are offline, nothing is
lost — it syncs next time.

## Route B — Wrangler CLI (if you prefer the terminal)

Needs Node.js on your computer.

```powershell
npm install -g wrangler
wrangler login
cd sync-worker
npx wrangler kv namespace create SYNC_KV
```

Copy the `id` it prints into `wrangler.toml` (replace
`REPLACE_WITH_YOUR_KV_NAMESPACE_ID`), then:

```powershell
npx wrangler deploy
```

It prints your Worker URL. Then continue from **step 5** above.

## Troubleshooting

- **“Could not reach your Worker”** — check the URL has no typo and starts
  with `https://`. Open the URL in a browser; you should see the
  `{"ok":true,...}` message.
- **“sync storage is not configured (missing SYNC_KV binding)”** — step 4
  was missed or the variable name is not exactly `SYNC_KV`. Fix the
  binding, save/deploy, and try again.
- **Progress does not appear on the other device** — the sync code must be
  *exactly* the same on both (dashes included is fine either way; the site
  tidies it up). A different code = a different, empty storage slot.
- **I lost my sync code** — it cannot be recovered (only its hash is
  stored, by design). Generate a new code on the device that has your
  progress, connect, and use the new code on the other device. Your
  progress itself is never lost because each device keeps its own copy.
- **Costs** — one person syncing review progress is far inside
  Cloudflare's free Workers/KV limits.

## API reference (for future me)

| Request | Headers | Result |
| --- | --- | --- |
| `GET /` | — | `200 {"ok":true,"service":"deutsch-daily-sync"}` |
| `GET /progress` | `X-Sync-Code: <code>` | `200 {"payload": ..., "updatedAt": ...}` or `404 {"error":"not found"}` |
| `PUT /progress` | `X-Sync-Code: <code>`, JSON body `{"payload": ...}` | `200 {"ok":true,"updatedAt": ...}` |

- Sync codes must be at least 12 characters (the site generates 20).
- Payloads must be Deutsch Daily progress exports, max 1 MB.
- CORS only allows `https://faraz-ibrar.github.io` and localhost.
- KV key is `progress:<sha256 of code>`; codes/payloads are never logged.
