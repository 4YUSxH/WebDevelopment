import express, { urlencoded } from "express";
import morgan from "morgan";
import { v7 as uuid } from "uuid";
import { createPod } from "./kubernetes/pod.js";
import { createService } from "./kubernetes/service.js";
import { k8sCoreV1Api } from "./kubernetes/config.js";
import { createSandboxKey } from "./config/redis.js";

const app = express();

app.use(express.json());
app.use(urlencoded({ extended: true }));
app.use(morgan("dev"));

app.get("/api/sandbox/health", (req, res) => {
  res.status(200).json({
    status: "Ok",
  });
});
app.get("/api/sandbox/ready", (req, res) => {
  res.status(200).json({
    status: "Ready",
  });
});

const sleep = (milliseconds) =>
  new Promise((resolve) => setTimeout(resolve, milliseconds));

async function waitForPodReady(sandboxId, timeoutMilliseconds = 120000) {
  const podName = `sandbox-pod-${sandboxId}`;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMilliseconds) {
    const pod = await k8sCoreV1Api.readNamespacedPodStatus({
      name: podName,
      namespace: "default",
    });
    const status = pod.status;
    const containerStatuses = status?.containerStatuses || [];

    if (status?.phase === "Failed" || status?.phase === "Succeeded") {
      throw new Error(`Sandbox pod entered unexpected phase: ${status.phase}`);
    }

    if (
      status?.phase === "Running" &&
      containerStatuses.length === 2 &&
      containerStatuses.every((container) => container.ready)
    ) {
      return;
    }

    await sleep(1000);
  }

  throw new Error(
    `Sandbox pod did not become ready within ${timeoutMilliseconds / 1000} seconds`,
  );
}

async function waitForServiceEndpoints(sandboxId, timeoutMilliseconds = 30000) {
  const serviceName = `sandbox-service-${sandboxId}`;
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMilliseconds) {
    const endpoints = await k8sCoreV1Api.readNamespacedEndpoints({
      name: serviceName,
      namespace: "default",
    });
    const hasReadyAddress = endpoints.subsets?.some(
      (subset) => (subset.addresses?.length || 0) > 0,
    );

    if (hasReadyAddress) {
      return;
    }

    await sleep(500);
  }

  throw new Error(
    `Sandbox service did not receive endpoints within ${timeoutMilliseconds / 1000} seconds`,
  );
}

app.post("/api/sandbox/start", async (req, res) => {
  const sandboxId = uuid();

  try {
    await Promise.all([
      await createPod(sandboxId),
      await waitForPodReady(sandboxId),
      await createService(sandboxId),
      await waitForServiceEndpoints(sandboxId),
      await createSandboxKey(sandboxId), // Create a key in Redis with sandboxId
    ]);
  } catch (error) {
    console.error(`Failed to start sandbox ${sandboxId}:`, error);
    return res.status(503).json({
      message: "Sandbox environment is not ready",
      error: error.message,
    });
  }

  return res.status(201).json({
    message: "Sandbox environment created successfully",
    sandboxId,
    previewUrl: `http://${sandboxId}.preview.localhost`,
  });
});

export default app;
