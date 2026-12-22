import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { apiError, requirePermission, toMoney, validationError } from "../common.js";

const saleItemSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number().positive(),
  unitPrice: z.coerce.number().nonnegative().optional(),
});

const createSaleSchema = z.object({
  customerId: z.string().min(1).optional(),
  discount: z.coerce.number().nonnegative().default(0),
  paymentMethod: z.enum(["CASH", "MOBILE_MONEY", "BANK_TRANSFER", "CREDIT"]),
  amountPaid: z.coerce.number().nonnegative().optional(),
  reference: z.string().trim().max(120).optional(),
  items: z.array(saleItemSchema).min(1),
});

export async function saleRoutes(app: FastifyInstance) {
  app.get("/api/v1/sales", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "sales.read");
    if (!member) return;
    const query = request.query as { limit?: string; from?: string; to?: string };
    const limit = Math.min(Math.max(Number(query.limit ?? 50) || 50, 1), 200);
    const createdAt = query.from && query.to
      ? { gte: new Date(`${query.from}T00:00:00.000Z`), lte: new Date(`${query.to}T23:59:59.999Z`) }
      : undefined;
    const sales = await app.prisma.sale.findMany({
      where: { businessId: member.businessId, ...(createdAt ? { createdAt } : {}) },
      include: {
        customer: { select: { id: true, name: true } },
        items: { include: { product: { select: { id: true, name: true } } } },
        payments: true,
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
    return { success: true, data: sales };
  });

  app.get("/api/v1/sales/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "sales.read");
    if (!member) return;
    const { id } = request.params as { id: string };
    const sale = await app.prisma.sale.findFirst({
      where: { id, businessId: member.businessId },
      include: {
        customer: true,
        items: { include: { product: { select: { id: true, name: true, sku: true } } } },
        payments: true,
      },
    });
    if (!sale) return reply.code(404).send(apiError("SALE_NOT_FOUND", "Sale not found"));
    return { success: true, data: sale };
  });

  app.post("/api/v1/sales", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "sales.write");
    if (!member) return;
    const parsed = createSaleSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));

    const input = parsed.data;
    if (input.paymentMethod === "CREDIT" && !input.customerId) {
      return reply.code(400).send(apiError("CUSTOMER_REQUIRED", "Credit sale requires a customer"));
    }

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const products = await app.prisma.product.findMany({
      where: { businessId: member.businessId, id: { in: productIds }, active: true },
    });
    if (products.length !== productIds.length) {
      return reply.code(400).send(apiError("PRODUCT_NOT_FOUND", "One or more products were not found"));
    }
    const byId = new Map(products.map((p) => [p.id, p]));

    let subtotal = 0;
    const computedItems = input.items.map((item) => {
      const product = byId.get(item.productId)!;
      const unitPrice = item.unitPrice ?? Number(product.sellingPrice);
      const lineTotal = toMoney(unitPrice * item.quantity);
      subtotal = toMoney(subtotal + lineTotal);
      const nextQty = Number(product.quantity) - item.quantity;
      if (nextQty < 0) {
        throw new Error(`INSUFFICIENT_STOCK:${product.name}`);
      }
      return {
        product,
        quantity: item.quantity,
        unitPrice,
        lineTotal,
        balance: nextQty,
      };
    });

    const total = toMoney(Math.max(subtotal - input.discount, 0));
    let amountPaid = input.amountPaid;
    if (amountPaid === undefined) {
      amountPaid = input.paymentMethod === "CREDIT" ? 0 : total;
    }
    amountPaid = toMoney(Math.min(Math.max(amountPaid, 0), total));

    const paymentStatus = amountPaid >= total ? "PAID" : amountPaid > 0 ? "PARTIAL" : "UNPAID";
    if (input.paymentMethod !== "CREDIT" && amountPaid < total) {
      return reply.code(400).send(apiError("PAYMENT_INCOMPLETE", "Non-credit sale must be fully paid"));
    }

    const saleNumber = `TIJA-${Date.now().toString().slice(-8)}-${Math.floor(Math.random() * 90 + 10)}`;

    try {
      const sale = await app.prisma.$transaction(async (tx) => {
        const created = await tx.sale.create({
          data: {
            businessId: member.businessId,
            customerId: input.customerId,
            saleNumber,
            status: "COMPLETED",
            paymentStatus,
            subtotal,
            discount: toMoney(input.discount),
            total,
            items: {
              create: computedItems.map((item) => ({
                productId: item.product.id,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                buyingPriceSnapshot: Number(item.product.buyingPrice),
                lineTotal: item.lineTotal,
              })),
            },
          },
        });

        for (const item of computedItems) {
          await tx.product.update({
            where: { id: item.product.id },
            data: { quantity: item.balance },
          });
          await tx.inventoryMovement.create({
            data: {
              businessId: member.businessId,
              productId: item.product.id,
              type: "SALE",
              quantity: -item.quantity,
              balance: item.balance,
              reference: created.saleNumber,
            },
          });
        }

        if (amountPaid > 0) {
          await tx.payment.create({
            data: {
              businessId: member.businessId,
              saleId: created.id,
              method: input.paymentMethod === "CREDIT" ? "CASH" : input.paymentMethod,
              amount: amountPaid,
              reference: input.reference,
            },
          });
        }

        await tx.auditLog.create({
          data: {
            businessId: member.businessId,
            actorId: request.user.sub,
            action: "SALE_COMPLETED",
            entityType: "Sale",
            entityId: created.id,
            metadata: { saleNumber: created.saleNumber, total, amountPaid },
          },
        });

        return tx.sale.findUnique({
          where: { id: created.id },
          include: {
            customer: { select: { id: true, name: true } },
            items: { include: { product: { select: { id: true, name: true } } } },
            payments: true,
          },
        });
      });

      return reply.code(201).send({ success: true, data: sale });
    } catch (error) {
      const message = error instanceof Error ? error.message : "";
      if (message.startsWith("INSUFFICIENT_STOCK:")) {
        return reply.code(400).send(apiError("INSUFFICIENT_STOCK", `Insufficient stock for ${message.split(":")[1]}`));
      }
      throw error;
    }
  });

  app.post("/api/v1/sales/:id/payments", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "sales.write");
    if (!member) return;
    const { id } = request.params as { id: string };
    const body = z.object({
      amount: z.coerce.number().positive(),
      method: z.enum(["CASH", "MOBILE_MONEY", "BANK_TRANSFER"]),
      reference: z.string().trim().max(120).optional(),
    }).safeParse(request.body);
    if (!body.success) return reply.code(400).send(validationError(body.error.flatten()));

    const sale = await app.prisma.sale.findFirst({
      where: { id, businessId: member.businessId },
      include: { payments: true },
    });
    if (!sale) return reply.code(404).send(apiError("SALE_NOT_FOUND", "Sale not found"));

    const paid = sale.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const remaining = toMoney(Number(sale.total) - paid);
    if (remaining <= 0) return reply.code(400).send(apiError("SALE_ALREADY_PAID", "Sale is already fully paid"));
    if (body.data.amount > remaining) return reply.code(400).send(apiError("OVERPAYMENT", `Amount exceeds remaining balance (${remaining})`));

    const result = await app.prisma.$transaction(async (tx) => {
      const payment = await tx.payment.create({
        data: {
          businessId: member.businessId,
          saleId: sale.id,
          method: body.data.method,
          amount: toMoney(body.data.amount),
          reference: body.data.reference,
        },
      });
      const newPaid = toMoney(paid + body.data.amount);
      const status = newPaid >= Number(sale.total) ? "PAID" : "PARTIAL";
      await tx.sale.update({ where: { id: sale.id }, data: { paymentStatus: status } });
      await tx.auditLog.create({
        data: {
          businessId: member.businessId,
          actorId: request.user.sub,
          action: "DEBT_PAYMENT_RECORDED",
          entityType: "Sale",
          entityId: sale.id,
          metadata: { amount: body.data.amount, newPaid },
        },
      });
      return payment;
    });

    return reply.code(201).send({ success: true, data: result });
  });
}
