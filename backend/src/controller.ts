import type { Request, Response } from "express";
import { TicketService } from "./service";
import { TicketStatus } from "@prisma/client";

const service = new TicketService();

export class TicketController {
  async list(req: Request, res: Response) {
    const tickets = await service.getAllTickets();
    res.json({ status: "success", data: tickets });
  }

  async create(req: Request, res: Response) {
    try {
      const { title, description } = req.body;
      const ticket = await service.createTicket(title, description);
      res.status(201).json({ status: "success", data: ticket });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to create ticket";
      res.status(400).json({ status: "error", message });
    }
  }

  async updateStatus(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      const { status } = req.body as { status: TicketStatus };
      const ticket = await service.updateStatus(id, status);
      res.json({ status: "success", data: ticket });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to update ticket status";
      res.status(400).json({ status: "error", message });
    }
  }

  async remove(req: Request, res: Response) {
    try {
      const id = req.params.id as string;
      await service.deleteTicket(id);
      res.json({ status: "success", message: "Ticket deleted" });
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : "Failed to delete ticket";
      res.status(400).json({ status: "error", message });
    }
  }

  async flushCache(req: Request, res: Response) {
    await service.flushCache();
    res.json({ status: "success", message: "Redis cache flushed" });
  }

  async stats(req: Request, res: Response) {
    const stats = await service.getStats();
    res.json({ status: "success", data: stats });
  }
}