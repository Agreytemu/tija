import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { apiError, requirePermission, toMoney, validationError } from "../common.js";

const schema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().nullable(),
});

export async function customerRoutes(app: FastifyInstance) {
  app.get("/api/v1/customers", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "customers.read");
    if (!member) return;
    const customers = await app.prisma.customer.findMany({
      where: { businessId: member.businessId },
      orderBy: { name: "asc" },
    });

    // attach outstanding debt
    const sales = await app.prisma.sale.findMany({
      where: { businessId: member.businessId, customerId: { not: null }, paymentStatus: { in: ["UNPAID", "PARTIAL"] } },
      select: { id: true, customerId: true, total: true, payments: { select: { amount: true } } },
    });
    const debtByCustomer = new Map<string, number>();
    for (const sale of sales) {
      if (!sale.customerId) continue;
      const paid = sale.payments.reduce((s, p) => s + Number(p.amount), 0);
      const remaining = Math.max(Number(sale.total) - paid, 0);
      debtByCustomer.set(sale.customerId, toMoney((debtByCustomer.get(sale.customerId) ?? 0) + remaining));
    }

    return {
      success: true,
      data: customers.map((c) => ({ ...c, outstandingDebt: debtByCustomer.get(c.id) ?? 0 })),
    };
  });

  app.post("/api/v1/customers", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "customers.write");
    if (!member) return;
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));
    const customer = await app.prisma.customer.create({
      data: { businessId: member.businessId, name: parsed.data.name, phone: parsed.data.phone || null },
    });
    return reply.code(201).send({ success: true, data: customer });
  });

  app.get("/api/v1/customers/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "customers.read");
    if (!member) return;
    const { id } = request.params as { id: string };
    const customer = await app.prisma.customer.findFirst({ where: { id, businessId: member.businessId } });
    if (!customer) return reply.code(404).send(apiError("CUSTOMER_NOT_FOUND", "Customer not found"));

    const sales = await app.prisma.sale.findMany({
      where: { businessId: member.businessId, customerId: id },
      include: { payments: true },
      orderBy: { createdAt: "desc" },
    });
    const mapped = sales.map((s) => {
      const paid = toMoney(s.payments.reduce((sum, p) => sum + Number(p.amount), 0));
      return { ...s, amountPaid: paid, balance: toMoney(Math.max(Number(s.total) - paid, 0)) };
    });
    const outstandingDebt = toMoney(mapped.reduce((sum, s) => sum + s.balance, 0));

    return { success: true, data: { ...customer, outstandingDebt, sales: mapped } };
  });

  app.patch("/api/v1/customers/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "customers.write");
    if (!member) return;
    const { id } = request.params as { id: string };
    const parsed = schema.partial().safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));
    const existing = await app.prisma.customer.findFirst({ where: { id, businessId: member.businessId } });
    if (!existing) return reply.code(404).send(apiError("CUSTOMER_NOT_FOUND", "Customer not found"));
    const customer = await app.prisma.customer.update({ where: { id }, data: { ...parsed.data, phone: parsed.data.phone ?? undefined } });
    return { success: true, data: customer };
  });

}

export async function debtRoutes(app: FastifyInstance) {
  app.get("/api/v1/debts", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "customers.read");
    if (!member) return;
    const sales = await app.prisma.sale.findMany({
      where: { businessId: member.businessId, paymentStatus: { in: ["UNPAID", "PARTIAL"] } },
      include: { customer: { select: { id: true, name: true, phone: true } }, payments: true },
      orderBy: { createdAt: "desc" },
    });
    const debts = sales.map((s) => {
      const amountPaid = toMoney(s.payments.reduce((sum, p) => sum + Number(p.amount), 0));
      return {
        saleId: s.id,
        saleNumber: s.saleNumber,
        customer: s.customer,
        total: Number(s.total),
        amountPaid,
        balance: toMoney(Number(s.total) - amountPaid),
        paymentStatus: s.paymentStatus,
        createdAt: s.createdAt,
      };
    }).filter((d) => d.balance > 0);
    const totalOutstanding = toMoney(debts.reduce((sum, d) => sum + d.balance, 0));
    return { success: true, data: { totalOutstanding, debts } };
  });
}
