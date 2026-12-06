import { TicketStatus } from "@prisma/client";
import { TicketRepository } from "./repository";
import { redis, pushNotificationJob } from "./redis";

const STATS_CACHE_KEY = "dashboard:ticket_stats";

export class TicketService {
  private repo = new TicketRepository();

  async getAllTickets() {
    return this.repo.findAll();
  }

  async createTicket(title: string, description: string) {
    if (!title || title.trim().length < 5) {
      throw new Error("Ticket title must be at least 5 characters long");
    }

    const { org, user } = await this.repo.getOrCreateDefaultUser();

    const metadata = {
      source: "Web Dashboard",
      auditLog: [
        {
          action: "CREATED (OPEN)",
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const ticket = await this.repo.create({
      title: title.trim(),
      description: description.trim() || "No additional details provided",
      organizationId: org.id,
      createdById: user.id,
      metadata,
    });

    await redis.del(STATS_CACHE_KEY);
    await pushNotificationJob(ticket.id, `New Ticket: ${ticket.title}`);

    return ticket;
  }

  async updateStatus(id: string, status: TicketStatus) {
    const existing = await this.repo.findById(id);
    if (!existing) throw new Error("Ticket not found");

    const currentMeta = (existing.metadata as Record<string, unknown>) || {
      source: "Web API",
      auditLog: [],
    };
    const existingLogs = Array.isArray(currentMeta.auditLog) ? currentMeta.auditLog : [];

    const updatedMeta = {
      ...currentMeta,
      auditLog: [
        ...existingLogs,
        {
          action: `STATUS -> ${status}`,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    const updated = await this.repo.updateStatus(id, status, updatedMeta);
    await redis.del(STATS_CACHE_KEY);
    await pushNotificationJob(updated.id, `Status Updated to ${status}: ${updated.title}`);

    return updated;
  }

  async deleteTicket(id: string) {
    await this.repo.delete(id);
    await redis.del(STATS_CACHE_KEY);
  }

  async flushCache() {
    await redis.del(STATS_CACHE_KEY);
  }

  async getStats() {
    const cachedStats = await redis.get(STATS_CACHE_KEY);
    if (cachedStats) {
      return {
        ...JSON.parse(cachedStats),
        source: "redis_cache",
      };
    }

    const stats = await this.repo.countStats();
    await redis.set(STATS_CACHE_KEY, JSON.stringify(stats), "EX", 60);

    return {
      ...stats,
      source: "postgresql_db",
    };
  }
}