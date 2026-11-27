# Deployment guide: Cloudflare Pages, Render, and a local sandbox host

This deployment keeps the browser-facing UI on Cloudflare Pages, the Auth API
on Render, and the Kubernetes-based AI and sandbox services on your own
always-on computer. It avoids AWS, but the split needs code and configuration
changes: this repository is currently set up as one Kubernetes deployment,
not as separate Cloudflare, Render, and local services.

## Target architecture

```text
Browser
  ├── UI assets ───────────────────> Cloudflare Pages
  ├── Auth API requests ───────────> Render
  ├── AI API requests ─────────────> local Kubernetes ingress
  └── Sandbox API, preview, shell ─> Cloudflare Tunnel ─> local Kubernetes ingress
                                                           ├── sandbox controller
                                                           ├── AI orchestration
                                                           ├── router
                                                           ├── agent
                                                           └── template pods

Auth data ──> MongoDB Atlas
Sandbox TTL ─> Redis (for example, Upstash)
```

Keep the sandbox controller and router in the local Kubernetes cluster. The
controller uses the machine's Kubernetes configuration, and the router reaches
per-sandbox services by Kubernetes-only names such as
`sandbox-service-<id>`. A Render service cannot resolve those names or use the
local machine's Kubernetes configuration automatically. The AI agent tools
also call `sandbox-service-<id>` directly, so AI orchestration must remain in
the cluster unless you change its tool transport to a secured, reachable
sandbox API. Do not expose the Kubernetes API server to the internet.

## Important prerequisites and limitations

- **A public sandbox needs a domain you control.** The current routing uses
  `*.preview.localhost` and `*.agent.localhost`. For public use, replace these
  with real hostnames such as `<sandbox-id>.preview.example.com` and
  `<sandbox-id>.agent.example.com`, and route them to the local ingress through
  Cloudflare Tunnel. A Pages `*.pages.dev` address does not give you wildcard
  DNS for these sandbox hostnames. If you have no domain, keep the sandbox
  local/LAN-only or redesign it to use path-based routing.
- The local computer must stay on, connected to the internet, and running
  Kubernetes and the Cloudflare Tunnel connector. Sleeping, shutting down, or
  losing internet takes the sandbox offline.
- The sandbox offers terminal access. Do not expose it publicly until
  authentication, authorization, resource limits, and container isolation are
  appropriate for untrusted users.
- Render's free services have usage limits and can sleep when idle. Check the
  [current Render free plan](https://render.com/docs/free) before relying on
  them for a live demo.
- Keep secrets out of Git. The local `k8s/secrets.yml` is excluded by
  [`.gitignore`](./.gitignore); do not commit or apply it as a shared
  deployment manifest. Add `.env` files to `.gitignore` if they are not
  already ignored. If a secret is ever committed or shared, rotate it.

## 1. Prepare the application for separate hosts

Do these changes before deploying. The current frontend and Kubernetes
configuration use local-only URLs:

- The Vite proxy in [`frontend/vite.config.js`](./frontend/vite.config.js)
  targets `127.0.0.1:80`; that proxy is for local development and is not
  available in the built Cloudflare site.
- The UI uses relative `/api/...` requests and constructs `.localhost` URLs in
  [`frontend/src/App.jsx`](./frontend/src/App.jsx),
  [`frontend/src/components/SplashScreen.jsx`](./frontend/src/components/SplashScreen.jsx),
  [`frontend/src/components/AiChat.jsx`](./frontend/src/components/AiChat.jsx),
  and [`frontend/src/components/Terminal.jsx`](./frontend/src/components/Terminal.jsx).
- The sandbox controller generates a `.localhost` preview URL in
  [`sandbox/server/src/app.js`](./sandbox/server/src/app.js), while
  [`sandbox/router/src/app.js`](./sandbox/router/src/app.js) routes using the
  requested hostname. Update both sides to use the chosen HTTPS domain.
- The current ingress rules in [`k8s/ingress.yml`](./k8s/ingress.yml) also
  match `.localhost`. Replace them with the public preview and agent hostnames.

Use explicit frontend configuration for the Render Auth URL and the local AI,
sandbox API, and hostname suffix. For example, names such as
`VITE_AUTH_API_URL`, `VITE_AI_API_URL`, `VITE_SANDBOX_API_URL`, and
`VITE_SANDBOX_BASE_DOMAIN` can be used after the frontend is updated to read
them. Vite variables are included in browser assets: **never put credentials
or private API keys in `VITE_*` variables.**

The browser will make cross-origin requests to multiple services. Configure
each service's CORS allowlist for the Pages origin, use HTTPS/WSS for public
traffic, and test the Google OAuth redirect and cookie behavior on the final
domains. The callback configured in the auth service is
`/api/auth/google/callback`; register the full Render callback URL with Google.

## 2. Deploy the frontend to Cloudflare Pages

1. Push the project to a Git provider only after confirming secret files are
   ignored and not tracked.
2. In Cloudflare, create a Pages project and connect the repository.
3. Configure the monorepo build:
   - Root directory: `frontend`
   - Build command: `npm run build`
   - Build output directory: `dist`
4. Add the public API and sandbox URL variables needed by the updated frontend.
   These are public addresses only, not secrets.
5. Deploy and open the Pages URL. Verify the page loads before testing APIs.

See Cloudflare's [build configuration guide](https://developers.cloudflare.com/pages/configuration/build-configuration/).

## 3. Deploy the Auth API to Render

The Auth service can run as a Render web service. Keep the AI orchestration,
sandbox controller, and router in the local cluster with the current
implementation.

### Auth service

- Root directory: `auth`
- Build command: `npm ci`
- Start command: `node server.js`
- Configure Render environment variables for `AUTH_MONGO_URI`,
  `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, and `JWT_SECRET`.

Before deploying, update the Auth service to listen on Render's `PORT`
environment variable, with `3000` as a local-development fallback. Its current
`server.js` hard-codes port `3000`. Use Render's environment/secrets settings
rather than uploading `.env` or Kubernetes secret files. See
[Render environment variables](https://render.com/docs/configure-environment-variables)
and [Render's port configuration](https://render.com/docs/environment-variables).

After deployment, configure the frontend's Auth URL, CORS, and Google OAuth
for the actual Pages domain. Keep the frontend's AI URL pointed at the local
ingress/tunnel. To move AI orchestration to Render later, replace the
Kubernetes-only service calls in `ai-orchestration/src/ai-agents/tools.js`
with authenticated calls to a sandbox API reachable from Render; do not make
the Kubernetes API public. Check the Auth health endpoint `/_status/healthz`
and the local AI health endpoint `/api/status/healthz`.

## 4. Run the sandbox on your local computer

The following is a local-development outline for Windows. Install Docker
Desktop, `kubectl`, Minikube, Skaffold, and `cloudflared` first.

1. Start a local cluster and its ingress controller:

   ```powershell
   minikube start --driver=docker
   minikube addons enable ingress
   kubectl config current-context
   ```

   On Windows, make sure the ingress address is reachable from the host before
   configuring the tunnel. Depending on the Minikube driver, you may need
   `minikube tunnel` or a local `kubectl port-forward`.

2. Create the Kubernetes `database` secret locally with the `REDIS_URL` key
   required by the sandbox and router deployments. Create it from your local
   secret store or environment; do not put its value in this document or in a
   committed YAML file.

3. Apply the sandbox controller's least-privilege permissions:

   ```powershell
   kubectl apply -f k8s/rbac.yml
   ```

4. Make a **local-only Skaffold configuration** before running Skaffold.
   [`skaffold.yml`](./skaffold.yml) currently includes Auth and AI images and
   Kubernetes manifests. For this split deployment, retain AI orchestration,
   sandbox, router, agent, and template resources locally; remove only the
   Auth artifact/deployment. In [`k8s/ingress.yml`](./k8s/ingress.yml), keep
   the AI and sandbox routes, remove the Auth route, and route Auth browser
   requests directly to Render. Keep AI tool calls inside the cluster.

5. Build and deploy the local sandbox stack against the selected local
   Kubernetes context:

   ```powershell
   skaffold dev
   ```

   Confirm the local images are available to that cluster and check readiness:

   ```powershell
   kubectl get pods
   kubectl get services
   kubectl get ingress
   ```

   Skaffold's [local-cluster guide](https://skaffold.dev/docs/environment/local-cluster/)
   explains image loading for Minikube and Docker Desktop.

## 5. Route public sandbox traffic to the local ingress

If you have a Cloudflare-managed domain:

1. Create a Cloudflare Tunnel and run its connector on the local computer.
2. Publish only the local **ingress** through the tunnel. Add routes for the
   sandbox API hostname and the preview/agent hostnames, all targeting the
   host-reachable local ingress address.
3. Configure DNS and ingress rules for the exact hostnames used by the
   frontend and router.
4. Confirm the tunnel can reach the local ingress before testing from the
   public Pages URL.

Cloudflare Tunnel maps public hostnames to local services; see its
[routing documentation](https://developers.cloudflare.com/tunnel/concepts/routing/).
Do not create a tunnel route to the Kubernetes API server. For a LAN-only
demonstration, skip the public tunnel and use local hostnames instead.

## 6. Deployment smoke test

Test in this order:

1. Open the Cloudflare Pages URL over HTTPS.
2. Sign in and verify the Google OAuth callback returns to the application.
3. Confirm the browser can reach the Render Auth and AI URLs (check CORS and
   browser console errors).
4. Create a sandbox and confirm the local cluster creates the pod and service.
5. Open its preview and terminal; verify preview traffic and the WebSocket
   connection use HTTPS/WSS and the correct sandbox hostnames.
6. Send an AI request and verify its streaming response.
7. Leave the sandbox idle and confirm the configured Redis TTL cleanup works.
8. Stop the local computer or tunnel and verify the UI reports that the
   sandbox is unavailable rather than appearing healthy.

This setup has a free-hosted frontend and potentially free backend/database
tiers, but the local sandbox is available only while your own machine is
running. A public custom domain may cost money, and free service quotas can
change.
