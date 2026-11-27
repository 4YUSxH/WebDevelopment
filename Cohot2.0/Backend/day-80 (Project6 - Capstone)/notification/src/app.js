import express from "express";
import morgan from "morgan";
import { sendEmail } from "./email.js";
import channel from "./mq.js";

const app = express();

app.use(morgan("dev"));

app.get("/_status/healthz", (req, res) => {
  res.status(200).json({ status: "ok" });
});
app.get("/_status/readyz", (req, res) => {
  res.status(200).json({ status: "ok" });
});

// Consume messages from the auth_notification_queue, means reading and performing operations on the auth_notification_queue
channel.consume("auth_notification_queue", async (msg) => {
  if (msg !== null) {
    const messageContent = msg.content.toString();
    console.log(
      "Received message from auth_notification_queue:",
      messageContent,
    );

    try {
      const {userId, timestamp, email} = JSON.parse(messageContent);
      
      const subject = "Authentication Notification";
      const text = `A new login attempt was made for user ID: ${userId} at ${timestamp}. If this was not you, please take appropriate action.`;
      const html = `<p>A new login attempt was made for user ID: <strong>${userId}</strong> at <strong>${timestamp}</strong>. If this was not you, please take appropriate action.</p>`;

      await sendEmail(email, subject, text, html);
      console.log("Email sent successfully to:", email);

      channel.ack(msg); // Acknowledge the message after processing, since we durable: true, we need to acknowledge the message after processing, otherwise it will be requeued and sent again and again
    } catch (error) {
      console.error("Received null message, Error processing message:", error);
      channel.nack(msg, false, false); // Reject the message and do not requeue
    }
  }
});

export default app;
