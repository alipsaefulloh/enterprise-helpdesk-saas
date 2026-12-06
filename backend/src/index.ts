import "dotenv/config";
import express from "express";
import cors from "cors";
import { TicketController } from "./controller";
import { startNotificationWorker } from "./redis";

const app = express();
const controller = new TicketController();

app.use(cors());
app.use(express.json());

app.get("/api/tickets", (req, res) => controller.list(req, res));
app.post("/api/tickets", (req, res) => controller.create(req, res));
app.patch("/api/tickets/:id/status", (req, res) => controller.updateStatus(req, res));
app.delete("/api/tickets/:id", (req, res) => controller.remove(req, res));
app.post("/api/cache/flush", (req, res) => controller.flushCache(req, res));
app.get("/api/tickets/stats", (req, res) => controller.stats(req, res));

app.listen(4000, () => {
  console.log("🚀 API Server running at http://localhost:4000");
  startNotificationWorker();
});