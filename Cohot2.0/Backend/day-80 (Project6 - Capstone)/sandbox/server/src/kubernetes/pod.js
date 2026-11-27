// Pod creation code that we used to write in yml

import { k8sCoreV1Api } from "./config.js";

export async function createPod(sandboxId) {
  // Consider this like deployment.yml
  const podManifest = {
    metadata: {
      name: `sandbox-pod-${sandboxId}`,
      labels: {
        // app: "sandbox", Remove this label because sandbox-service.yml will transfer traffic to this sandbox which we don't want to do
        sandboxId: sandboxId,
      },
    },
    spec: {
      volumes: [
        // It creates a folder name workspace-volume in pod
        {
          // Now we have to sync this folder with vite and agent workspace folder
          name: "workspace-volume",
          emptyDir: {}, // Default: It is empty directory
        },
      ],
      initContainers: [
        {
          name: "init-container",
          image: "template",
          imagePullPolicy: "IfNotPresent",
          command: ["sh", "-c", "cp -r /workspace/. /seed/"], // Action2 - Copy: workspace -> seed folder
          volumeMounts: [
            // Action 1
            {
              name: "workspace-volume",
              mountPath: "/seed",
            },
          ],
        },
      ],
      containers: [
        {
          image: "template",
          imagePullPolicy: "IfNotPresent",
          name: "sandbox-container",
          ports: [
            {
              containerPort: 5173,
              name: "http",
            },
          ],
          readinessProbe: {
            httpGet: {
              path: "/",
              port: 5173,
            },
            initialDelaySeconds: 1,
            periodSeconds: 2,
            timeoutSeconds: 2,
            failureThreshold: 30,
          },
          resources: {
            limits: {
              cpu: "500m",
              memory: "1Gi",
            },
            requests: {
              cpu: "250m",
              memory: "500Mi",
            },
          },
          volumeMounts: [
            // It will sync workspace-volume folder to vite server /workspace
            {
              name: "workspace-volume",
              mountPath: "/workspace",
            },
          ],
        },
        {
          image: "agent",
          imagePullPolicy: "IfNotPresent",
          name: "agent-container",
          ports: [
            {
              containerPort: 3000,
              name: "http",
            },
          ],
          readinessProbe: {
            httpGet: {
              path: "/",
              port: 3000,
            },
            initialDelaySeconds: 1,
            periodSeconds: 2,
            timeoutSeconds: 2,
            failureThreshold: 30,
          },
          resources: {
            limits: {
              cpu: "500m",
              memory: "1Gi",
            },
            requests: {
              cpu: "250m",
              memory: "500Mi",
            },
          },
          volumeMounts: [
            {
              name: "workspace-volume",
              mountPath: "/workspace",
            },
          ],
        },
      ],
    },
  };

  // Consider this like kubectl apply command
  const response = await k8sCoreV1Api.createNamespacedPod({
    namespace: "default",
    body: podManifest,
  });

  return response;
}

export async function deletePod(sandboxId) {
  const response = await k8sCoreV1Api.deleteNamespacedPod({
    namespace: "default",
    name: `sandbox-pod-${sandboxId}`
  }, {
    graciousPeriodSeconds: 0, // Force delete the pod immediately
    force: true, // Force delete the pod even if it is not responding
  });

  return response;
}
