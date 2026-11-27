import amqplib from "amqplib";

const QUEUE = "auth_notification_queue"; // Queue name

const connection = await amqplib.connect(process.env.RABBITMQ_URL); // Connect to RabbitMQ server

const channel = await connection.createChannel(); // Create a channel

channel.assertQueue(QUEUE, { durable: true }); // Assert the queue exists, if not create it

export default channel;