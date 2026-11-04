import express from "express";
import morgan from "morgan";
import { createProxyMiddleware } from "http-proxy-middleware";

const app = express();

app.use(morgan("dev"));

// Is server live or not
app.get("/api/status/healthz", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Is server ready to serve or not
app.get("/api/status/readyz", (req, res) => {
  res.status(200).json({ status: "ready" });
});

// Performing caching for proxies
const proxies = {};
const agentProxies = {};

function getProxy(sandboxId) {
  const target = `http://sandbox-service-${sandboxId}`; // Traffic transfer target

  if (!proxies[sandboxId]) {
    proxies[sandboxId] = createProxyMiddleware({
      target,
      changeOrigin: true,
      ws: true,
    });
  }

  return proxies[sandboxId];
}

function getAgentProxy(sandboxId) {
  const target = `http://sandbox-service-${sandboxId}:3000`; // port 3000 we mentioned this in /server/src/kubernetes/service.js file

  if (!agentProxies[sandboxId]) {
    agentProxies[sandboxId] = createProxyMiddleware({
      target,
      changeOrigin: true,
    });
  }

  return agentProxies[sandboxId]
}

app.use((req, res, next) => {
  const host = req.headers.host;
  const sandboxId = host.split(".")[0]; // Extracting id from pod.preview.localhost url

  /**
   * podxyz.preview.localhost
   * podxyz.agent.localhost
   */
  if (host.split(".")[1] === "agent") {
    return getAgentProxy(sandboxId)(req, res, next);
  } else if (host.split(".")[1] === "preview") {
    return getProxy(sandboxId)(req, res, next);
  }
});

export default app;
