import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { apiError, requirePermission, validationError } from "../common.js";

const expenseSchema = z.object({
  expenseCategoryId: z.string().min(1),
  amount: z.coerce.number().positive(),
  description: z.string().trim().max(255).optional(),
  expenseDate: z.string().datetime().optional(),
});

const expenseTypeSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export async function expenseRoutes(app: FastifyInstance) {
  app.get("/api/v1/expense-categories", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "expenses.read");
    if (!member) return;
    const categories = await app.prisma.expenseCategory.findMany({
      where: { businessId: member.businessId },
      orderBy: { name: "asc" },
    });
    return { success: true, data: { categories, canManage: member.role === "OWNER" } };
  });

  app.post("/api/v1/expense-categories", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "expenses.types.write");
    if (!member) return;
    const parsed = expenseTypeSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));

    const duplicate = await app.prisma.expenseCategory.findFirst({
      where: {
        businessId: member.businessId,
        name: { equals: parsed.data.name, mode: "insensitive" },
      },
    });
    if (duplicate) return reply.code(409).send(apiError("EXPENSE_TYPE_EXISTS", "That expense type already exists"));

    try {
      const category = await app.prisma.expenseCategory.create({
        data: { businessId: member.businessId, name: parsed.data.name },
      });
      return reply.code(201).send({ success: true, data: category });
    } catch (error) {
      if (typeof error === "object" && error !== null && "code" in error && error.code === "P2002") {
        return reply.code(409).send(apiError("EXPENSE_TYPE_EXISTS", "That expense type already exists"));
      }
      throw error;
    }
  });

  app.get("/api/v1/expenses", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "expenses.read");
    if (!member) return;
    const query = request.query as { from?: string; to?: string };
    const expenseDate = query.from && query.to
      ? { gte: new Date(`${query.from}T00:00:00.000Z`), lte: new Date(`${query.to}T23:59:59.999Z`) }
      : undefined;
    const expenses = await app.prisma.expense.findMany({
      where: { businessId: member.businessId, ...(expenseDate ? { expenseDate } : {}) },
      include: { expenseCategory: { select: { id: true, name: true } } },
      orderBy: { expenseDate: "desc" },
      take: 200,
    });
    return { success: true, data: expenses };
  });

  app.post("/api/v1/expenses", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "expenses.write");
    if (!member) return;
    const parsed = expenseSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));

    const category = await app.prisma.expenseCategory.findFirst({
      where: { id: parsed.data.expenseCategoryId, businessId: member.businessId },
      select: { id: true },
    });
    if (!category) {
      return reply.code(400).send(apiError("EXPENSE_TYPE_NOT_FOUND", "Choose an expense type created for this business"));
    }

    const expense = await app.prisma.expense.create({
      data: {
        businessId: member.businessId,
        expenseCategoryId: category.id,
        amount: parsed.data.amount,
        description: parsed.data.description,
        expenseDate: parsed.data.expenseDate ? new Date(parsed.data.expenseDate) : new Date(),
      },
      include: { expenseCategory: { select: { id: true, name: true } } },
    });
    return reply.code(201).send({ success: true, data: expense });
  });
}
