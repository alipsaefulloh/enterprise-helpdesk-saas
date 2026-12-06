import { PrismaClient, TicketStatus } from "@prisma/client";

const prisma = new PrismaClient();

export class TicketRepository {
  async getOrCreateDefaultUser() {
    let org = await prisma.organization.findFirst();
    if (!org) {
      org = await prisma.organization.create({
        data: { name: "Acme Enterprise Corp" },
      });
    }

    let user = await prisma.user.findFirst({
      where: { organizationId: org.id },
    });
    if (!user) {
      user = await prisma.user.create({
        data: {
          email: "client@acme-corp.com",
          passwordHash: "secret123",
          role: "CLIENT",
          organizationId: org.id,
        },
      });
    }
    return { org, user };
  }

  async findAll() {
    return prisma.ticket.findMany({
      include: { organization: true, createdBy: true },
      orderBy: { createdAt: "desc" },
    });
  }

  async findById(id: string) {
    return prisma.ticket.findUnique({ where: { id } });
  }

  async create(data: {
    title: string;
    description: string;
    organizationId: string;
    createdById: string;
    metadata: object;
  }) {
    return prisma.ticket.create({ data });
  }

  async updateStatus(id: string, status: TicketStatus, metadata: object) {
    return prisma.ticket.update({
      where: { id },
      data: { status, metadata },
    });
  }

  async delete(id: string) {
    return prisma.ticket.delete({ where: { id } });
  }

  async countStats() {
    const total = await prisma.ticket.count();
    const open = await prisma.ticket.count({ where: { status: TicketStatus.OPEN } });
    const inProgress = await prisma.ticket.count({ where: { status: TicketStatus.IN_PROGRESS } });
    const resolved = await prisma.ticket.count({ where: { status: TicketStatus.RESOLVED } });
    return { total, open, inProgress, resolved };
  }
}