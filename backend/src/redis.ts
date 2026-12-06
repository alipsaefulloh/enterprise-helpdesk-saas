import Redis from "ioredis";

export const redis = new Redis({
  host: "localhost",
  port: 6379,
});

const workerRedis = new Redis({
  host: "localhost",
  port: 6379,
});

const QUEUE_NAME = "ticket_notification_queue";

export async function pushNotificationJob(ticketId: string, title: string) {
  const payload = JSON.stringify({
    ticketId,
    title,
    timestamp: new Date().toISOString(),
  });
  await redis.lpush(QUEUE_NAME, payload);
}

export async function startNotificationWorker() {
  console.log("👷 [Redis Worker] Ready to process background notification queue...");
  while (true) {
    try {
      const result = await workerRedis.brpop(QUEUE_NAME, 0);
      if (result) {
        const job = JSON.parse(result[1]);
        console.log(`\n📨 [Worker] Processing notification: "${job.title}"...`);
        await new Promise((resolve) => setTimeout(resolve, 2000));
        console.log(`✅ [Worker] Notification for Ticket ID (${job.ticketId}) dispatched!\n`);
      }
    } catch (error) {
      console.error("Worker error:", error);
    }
  }
}