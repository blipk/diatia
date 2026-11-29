# Deploy to Cloudflare

Diatia is a static site: the browser does all the work, so the host only
serves the files of the web build. This guide puts the site on Cloudflare
Workers with **static assets**. There is no Worker script. Cloudflare serves
the files from its edge, and requests to static assets are free and
unlimited.

## Contents

- [Files of the configuration](#files-of-the-configuration)
- [Before you start](#before-you-start)
- [Option A: deploy from your computer](#option-a-deploy-from-your-computer)
- [Option B: deploy on each Git push](#option-b-deploy-on-each-git-push)
- [Change the workers.dev subdomain](#change-the-workersdev-subdomain)
- [Use your own domain](#use-your-own-domain)
- [Change the headers](#change-the-headers)
- [Notes about the installation](#notes-about-the-installation)
- [Remove the site](#remove-the-site)

## Files of the configuration

| File | Purpose |
| ---- | ------- |
| [`wrangler.jsonc`](../wrangler.jsonc) | The Worker `diatia`. It serves the files in `packages/web/dist`. An unknown path gets a 404. |
| [`packages/web/public/_headers`](../packages/web/public/_headers) | The response headers: a Content-Security-Policy, other security headers, and a one-year cache for the hashed files in `/assets/`. Vite copies the file to `dist/`. Cloudflare reads it and does not serve it. |
| [`packages/web/public/color-scheme.js`](../packages/web/public/color-scheme.js) | The script that applies the stored colour scheme before the first paint. It is a file, not an inline script, so the policy allows only scripts from the site (`script-src 'self'`). |
| [`package.json`](../package.json) | The scripts below, and Wrangler (the Cloudflare CLI) as a dev dependency. |

| Command | What it does |
| ------- | ------------ |
| `pnpm preview:cf` | Build, then serve the build at <http://localhost:8787> with the Cloudflare runtime and the `_headers` rules. |
| `pnpm deploy:cf` | Build, then deploy. The new version gets all the traffic. |
| `pnpm deploy:cf:preview` | Build, then upload a new version that gets no traffic. Wrangler gives a preview URL for it. |

Do not use `pnpm deploy`: it is a built-in pnpm command, not these scripts.

## Before you start

1. Get a Cloudflare account. The free plan is sufficient.
2. Install the tools of the project: Node.js 24 and pnpm (see the
   [project README](../README.md#start-the-app)).
3. Install the dependencies:

   ```sh
   pnpm install
   ```

4. Optional: make sure that the site works with the Cloudflare runtime and
   headers before you deploy it:

   ```sh
   pnpm preview:cf
   ```

   Open <http://localhost:8787> and look at the browser console. It must
   show no "Content-Security-Policy" errors.

## Option A: deploy from your computer

Use this option first, and when the project is not in a Git repository.

1. Log in to Cloudflare. This opens the browser to give Wrangler access to
   your account:

   ```sh
   pnpm exec wrangler login
   ```

   Wrangler waits for the browser at `http://localhost:8976` for 2 minutes
   only. If the browser shows "connection refused" after you authorize
   (the wait ended, or the browser and Wrangler use different addresses for
   `localhost`), log in with a device code. This needs no local callback:

   ```sh
   pnpm exec wrangler login --device
   ```

   Wrangler shows a URL and a code. Open the URL, type the code, and
   authorize. Then check the login with `pnpm exec wrangler whoami`.

   To deploy from a script or a CI job instead, do not log in. Set these
   environment variables:
   - `CLOUDFLARE_API_TOKEN`: make a token in the dashboard (My Profile →
     API Tokens → Create Token) from the **Edit Cloudflare Workers**
     template.
   - `CLOUDFLARE_ACCOUNT_ID`: copy it from the Workers & Pages overview page.

2. Deploy:

   ```sh
   pnpm deploy:cf
   ```

   For the first deploy, Wrangler can ask you to register a `workers.dev`
   subdomain for your account. When the deploy is complete, Wrangler gives
   the URL, for example `https://diatia.<your-subdomain>.workers.dev`.

3. Open the URL and check the site: the diet shows, and the colour toggle
   and the live exchange rates work.

To test a change before it gets traffic, run `pnpm deploy:cf:preview` and
open the preview URL that Wrangler gives. To send the traffic to that
version, run `pnpm exec wrangler versions deploy`, or use the **Deployments**
tab of the Worker in the dashboard.

## Option B: deploy on each Git push

With Workers Builds, Cloudflare builds and deploys the site each time you
push to the production branch. The project folder must be in a Git
repository on GitHub or GitLab. Now it is not a Git repository, so do this
first:

Each Git commit records the author email, and a push publishes it with the
repository. To keep your email private, set a no-reply address before the
first commit (GitHub shows yours in **Settings → Emails**, with **Keep my
email addresses private** on):

```sh
git init
git config user.email "<your no-reply address>"
git add .
git commit -m "Initial commit"
# Make an empty repository on GitHub or GitLab, then:
git remote add origin <repository URL>
git push -u origin main
```

Then connect the repository. If you already deployed with Option A, the
Worker exists: open **Workers & Pages**, select `diatia`, then **Settings →
Builds → Connect**, and continue at step 2. Otherwise:

1. In the Cloudflare dashboard, open **Workers & Pages** and click **Create
   application**.
2. Select **GitHub** or **GitLab**, and give Cloudflare access to the
   repository if it asks.
3. Select the repository.
4. Set the project:

   | Setting | Value |
   | ------- | ----- |
   | Project name | `diatia`. It must be the same as `name` in `wrangler.jsonc`, or the build fails. |
   | Build command | `pnpm run build` |
   | Deploy command | `pnpm exec wrangler deploy` |
   | Non-production branch deploy command | `pnpm exec wrangler versions upload` |
   | Root directory | `/` (the repository root, where `wrangler.jsonc` is) |

5. Click **Save and Deploy**.

You do not need build variables:

- Node.js: the build reads `.nvmrc` (24).
- pnpm: the build runs the version of the `packageManager` field in
  `package.json` (pnpm 12.23.0) through Corepack.
- Wrangler: the build uses the version in `package.json`.

A push to another branch uploads a version that gets no traffic and makes a
preview URL for it.

## Change the workers.dev subdomain

Cloudflare can make the account subdomain from the account email, so the
site URL can show your email name. The subdomain is public: it is in the
site URL and in the preview (version) URLs. To change it:

1. In the dashboard, open **Build → Compute → Workers & Pages** (the
   overview page with the list of Workers).
2. Find the **Account details** panel. It is on the right side; in a narrow
   window it is below the list, so scroll down.
3. Select the pencil icon (✎) next to **Subdomain**.
4. Type a neutral name that does not identify you, for example
   `diatia-app`, and confirm.

If the panel has no pencil, use the API. You need an API token with the
**Workers Scripts Write** permission (the **Edit Cloudflare Workers**
template has it) and your account ID (`pnpm exec wrangler whoami` shows
it):

```sh
curl -X PUT \
  "https://api.cloudflare.com/client/v4/accounts/<account ID>/workers/subdomain" \
  -H "Authorization: Bearer <API token>" \
  -H "Content-Type: application/json" \
  --data '{"subdomain":"diatia-app"}'
```

If the dashboard and the API both refuse the change (for example error
10036, "Account already has an associated subdomain"), ask Cloudflare
support to change it.

The site URL becomes `https://diatia.<new-name>.workers.dev`. All Workers of
the account use the new subdomain, and links to the old URL stop working.
The change can take some minutes. Until Cloudflare issues the TLS
certificate for the new subdomain, the browser shows
`ERR_SSL_VERSION_OR_CIPHER_MISMATCH` (the TLS handshake fails, but DNS
works). Wait, then open the URL in a new tab. If the site does not open at
the new URL after that, deploy again with `pnpm deploy:cf`. A new subdomain stops new
exposure of the old name, but outside services (for example certificate
logs, search engines and browser histories) can keep records of a URL that
was public.

To have no `workers.dev` URL at all, use your own domain (see below), then
add these keys to `wrangler.jsonc` and deploy again:

```jsonc
"workers_dev": false,   // no https://diatia.<subdomain>.workers.dev
"preview_urls": false   // no version URLs (they always use workers.dev)
```

Set both keys explicitly: when a key is not in the file, Wrangler does not
change the current setting. With `"preview_urls": false`,
`pnpm deploy:cf:preview` uploads versions without a preview URL.

## Use your own domain

The domain must be a zone in the same Cloudflare account. Use one of these
methods:

- **Dashboard**: open the Worker, then **Settings → Domains & Routes → Add →
  Custom domain**, and type the host name, for example `diet.example.com`.
  Cloudflare makes the DNS record and the certificate.
- **Configuration**: add the route to `wrangler.jsonc` (an example is in a
  comment in the file), then deploy again:

  ```jsonc
  "routes": [ { "pattern": "diet.example.com", "custom_domain": true } ]
  ```

## Change the headers

The policy in [`_headers`](../packages/web/public/_headers) allows only:

- scripts, styles and images from the site;
- `fetch` calls to the site, the Frankfurter API (live exchange rates) and
  the DBnomics API (live INSEE prices).

So:

- When the app gets data from a new host, add the host to `connect-src`.
- Do not add inline `<script>` or `<style>` elements to `index.html`; put
  the code in a file. React `style` props are not affected: React sets them
  through the DOM, which the policy permits.
- After a change, run `pnpm preview:cf` and look for policy errors in the
  browser console.

Only the files in `/assets/` get the one-year cache, because Vite puts a
content hash in their names. All other files (`index.html`,
`color-scheme.js`, `favicon.svg`) get the default Cloudflare cache rule: the
browser checks for a new version on each load.

## Notes about the installation

- The workspace accepts only packages that are older than its minimum
  release age, so Wrangler is a version from before that limit (4.166).
  Update it with `pnpm update wrangler` from time to time.
- `pnpm-workspace.yaml` does not allow the install scripts of `esbuild` and
  `workerd` (`allowBuilds: false`). Their native binaries come from
  optional platform packages, so `wrangler dev` and `wrangler deploy` work
  without the scripts.
- Wrangler sends anonymous usage data to Cloudflare. To stop it, run
  `pnpm exec wrangler telemetry disable`, or set
  `WRANGLER_SEND_METRICS=false`.
- `wrangler dev` keeps local state in `.wrangler/`. Git ignores this folder.

## Remove the site

This deletes the Worker and its URLs from your account:

```sh
pnpm exec wrangler delete
```
