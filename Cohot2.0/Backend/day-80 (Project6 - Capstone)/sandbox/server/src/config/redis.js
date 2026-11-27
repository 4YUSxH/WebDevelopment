import Redis from "ioredis";
import { deletePod } from "../kubernetes/pod.js";
import { deleteService } from "../kubernetes/service.js";

const redis = new Redis(process.env.REDIS_URL); // This instance writing data in Redis
const subscriber = new Redis(process.env.REDIS_URL); // This instance is used listening to Redis events

// This function will create a key in Redis with sandboxId
export async function createSandboxKey(sandboxId) {
  await redis.set(
    `sandbox:${sandboxId}`, // key
    JSON.stringify({ status: "active" }), // value
    "EX",
    1800, // Set the key with an expiration time(TTL) in seconds
  );
}

subscriber.config("SET", "notify-keyspace-events", "Ex"); // Enable keyspace notifications for expired events in Redis

subscriber.subscribe("__keyevent@0__:expired"); // Subscribe to the key expiration events in Redis

subscriber.on("message", async (channel, key) => {
  console.log(`Key expired: ${key}`);

  // sandbox:01a21295-283c-73b2-9f64-db75825d7a48
  const sandboxId = key.split(":")[1]; // Extract the sandboxId from the key

  // Delete the pod and service associated with the expired sandboxId
  await Promise.all([deletePod(sandboxId), deleteService(sandboxId)]);
});

export default { subscriber };
