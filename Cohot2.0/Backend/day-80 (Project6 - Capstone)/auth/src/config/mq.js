// See amqplib npm documentation
import amqplib from "amqplib";

const QUEUE = "auth_notification_queue"; // Queue name

// Connecting auth service server to RabbitMQ server
const connection = await amqplib.connect(process.env.RABBITMQ_URL); // Connect to RabbitMQ server

// Creating a channel to communicate with RabbitMQ, Recommended to use single channel per service but we can create multiple channels if needed
const channel = await connection.createChannel(); // Create a channel

// Auth service will send messages to this queue, there could be multiple queues but we want to send data to this queue only, if this queue does not exist, it will create new one, and durable: true means queue wont delete data before having the acknowledgement from the consumer, so if consumer is down, it will not lose the data
// Acknowledgement is sent by the consumer after processing the message
channel.assertQueue(QUEUE, { durable: true }); // Assert the queue exists, if not create it

export async function sendAuthNotification(message) {
  channel.sendToQueue(QUEUE, Buffer.from(JSON.stringify(message)), {
    persistent: true,
  }); // Send message to the queue, persistent: true means message will not be lost if RabbitMQ server restarts

//   By default any queue store data in binary formate hence we are using Buffer
}
