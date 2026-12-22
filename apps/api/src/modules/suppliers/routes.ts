import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { apiError, requirePermission, toMoney, validationError } from "../common.js";

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().max(40).optional().nullable(),
});

export async function supplierRoutes(app: FastifyInstance) {
  app.get("/api/v1/suppliers", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "purchases.read");
    if (!member) return;
    const suppliers = await app.prisma.supplier.findMany({ where: { businessId: member.businessId }, orderBy: { name: "asc" } });
    return { success: true, data: suppliers };
  });

  app.post("/api/v1/suppliers", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "purchases.write");
    if (!member) return;
    const parsed = supplierSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));
    const supplier = await app.prisma.supplier.create({
      data: { businessId: member.businessId, name: parsed.data.name, phone: parsed.data.phone || null },
    });
    return reply.code(201).send({ success: true, data: supplier });
  });
}

const purchaseSchema = z.object({
  supplierId: z.string().min(1).optional(),
  reference: z.string().trim().max(120).optional(),
  paidAmount: z.coerce.number().nonnegative().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.coerce.number().positive(),
    unitCost: z.coerce.number().nonnegative(),
  })).min(1),
});

export async function purchaseRoutes(app: FastifyInstance) {
  app.get("/api/v1/purchases", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "purchases.read");
    if (!member) return;
    const query = request.query as { from?: string; to?: string };
    const createdAt = query.from && query.to
      ? { gte: new Date(`${query.from}T00:00:00.000Z`), lte: new Date(`${query.to}T23:59:59.999Z`) }
      : undefined;
    const purchases = await app.prisma.purchase.findMany({
      where: { businessId: member.businessId, ...(createdAt ? { createdAt } : {}) },
      include: { supplier: { select: { id: true, name: true } }, items: { include: { product: { select: { id: true, name: true } } } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { success: true, data: purchases };
  });

  app.post("/api/v1/purchases", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "purchases.write");
    if (!member) return;
    const parsed = purchaseSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));
    const input = parsed.data;

    const productIds = [...new Set(input.items.map((i) => i.productId))];
    const products = await app.prisma.product.findMany({ where: { businessId: member.businessId, id: { in: productIds } } });
    if (products.length !== productIds.length) return reply.code(400).send(apiError("PRODUCT_NOT_FOUND", "One or more products were not found"));
    const byId = new Map(products.map((p) => [p.id, p]));

    let total = 0;
    const items = input.items.map((item) => {
      const lineTotal = toMoney(item.quantity * item.unitCost);
      total = toMoney(total + lineTotal);
      const product = byId.get(item.productId)!;
      return { ...item, lineTotal, balance: Number(product.quantity) + item.quantity };
    });
    const paidAmount = toMoney(Math.min(input.paidAmount ?? total, total));

    const purchase = await app.prisma.$transaction(async (tx) => {
      const created = await tx.purchase.create({
        data: {
          businessId: member.businessId,
          supplierId: input.supplierId,
          reference: input.reference,
          total,
          paidAmount,
          items: { create: items.map((i) => ({ productId: i.productId, quantity: i.quantity, unitCost: i.unitCost, lineTotal: i.lineTotal })) },
        },
      });

      for (const item of items) {
        await tx.product.update({ where: { id: item.productId }, data: { quantity: item.balance, buyingPrice: item.unitCost } });
        await tx.inventoryMovement.create({
          data: {
            businessId: member.businessId,
            productId: item.productId,
            type: "PURCHASE",
            quantity: item.quantity,
            balance: item.balance,
            reference: created.reference ?? created.id,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          businessId: member.businessId,
          actorId: request.user.sub,
          action: "PURCHASE_RECORDED",
          entityType: "Purchase",
          entityId: created.id,
          metadata: { total, paidAmount },
        },
      });

      return tx.purchase.findUnique({
        where: { id: created.id },
        include: { supplier: { select: { id: true, name: true } }, items: { include: { product: { select: { id: true, name: true } } } } },
      });
    });

    return reply.code(201).send({ success: true, data: purchase });
  });

  app.patch("/api/v1/purchases/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "purchases.write");
    if (!member) return;
    const { id } = request.params as { id: string };
    const parsed = z.object({
      reason: z.string().trim().min(5).max(300),
      supplierId: z.string().min(1).optional().nullable(),
      reference: z.string().trim().max(120).optional().nullable(),
      paidAmount: z.coerce.number().nonnegative().optional(),
      items: z.array(z.object({
        productId: z.string().min(1),
        quantity: z.coerce.number().positive(),
        unitCost: z.coerce.number().nonnegative(),
      })).min(1),
    }).safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(validationError(parsed.error.flatten()));

    const purchase = await app.prisma.purchase.findFirst({
      where: { id, businessId: member.businessId },
      include: { items: true },
    });
    if (!purchase) return reply.code(404).send(apiError("PURCHASE_NOT_FOUND", "Purchase not found"));
    const elapsed = Date.now() - new Date(purchase.createdAt).getTime();
    if (elapsed > 24 * 60 * 60 * 1000) {
      return reply.code(403).send(apiError("PURCHASE_EDIT_WINDOW_EXPIRED", "Purchase editing is limited to 24 hours"));
    }

    const productIds = [...new Set(parsed.data.items.map((item) => item.productId))];
    const products = await app.prisma.product.findMany({ where: { businessId: member.businessId, id: { in: productIds } } });
    if (products.length !== productIds.length) return reply.code(400).send(apiError("PRODUCT_NOT_FOUND", "One or more products were not found"));
    const productById = new Map(products.map((product) => [product.id, product]));

    const oldByProduct = new Map<string, number>();
    purchase.items.forEach((item) => oldByProduct.set(item.productId, (oldByProduct.get(item.productId) ?? 0) + Number(item.quantity)));
    const newByProduct = new Map<string, number>();
    parsed.data.items.forEach((item) => newByProduct.set(item.productId, (newByProduct.get(item.productId) ?? 0) + item.quantity));

    for (const [productId, newQuantity] of newByProduct) {
      const product = productById.get(productId)!;
      const reconciled = Number(product.quantity) - (oldByProduct.get(productId) ?? 0) + newQuantity;
      if (reconciled < 0) return reply.code(400).send(apiError("INSUFFICIENT_STOCK", `Stock reconciliation would make ${product.name} negative`));
    }

    const total = toMoney(parsed.data.items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0));
    const paidAmount = toMoney(Math.min(parsed.data.paidAmount ?? Number(purchase.paidAmount), total));

    const updated = await app.prisma.$transaction(async (tx) => {
      await tx.purchaseItem.deleteMany({ where: { purchaseId: purchase.id } });
      await tx.purchase.update({
        where: { id: purchase.id },
        data: {
          supplierId: parsed.data.supplierId === undefined ? purchase.supplierId : parsed.data.supplierId,
          reference: parsed.data.reference === undefined ? purchase.reference : parsed.data.reference,
          total,
          paidAmount,
          items: {
            create: parsed.data.items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitCost: item.unitCost,
              lineTotal: toMoney(item.quantity * item.unitCost),
            })),
          },
        },
      });

      const allProductIds = new Set([...oldByProduct.keys(), ...newByProduct.keys()]);
      for (const productId of allProductIds) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) continue;
        const reconciled = Number(product.quantity) - (oldByProduct.get(productId) ?? 0) + (newByProduct.get(productId) ?? 0);
        await tx.product.update({ where: { id: productId }, data: { quantity: reconciled } });
        await tx.inventoryMovement.create({
          data: {
            businessId: member.businessId,
            productId,
            type: "ADJUSTMENT",
            quantity: (newByProduct.get(productId) ?? 0) - (oldByProduct.get(productId) ?? 0),
            balance: reconciled,
            reference: `Purchase edit ${purchase.reference ?? purchase.id}`,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          businessId: member.businessId,
          actorId: request.user.sub,
          action: "PURCHASE_EDITED",
          entityType: "Purchase",
          entityId: purchase.id,
          metadata: {
            reason: parsed.data.reason,
            original: { total: Number(purchase.total), paidAmount: Number(purchase.paidAmount), items: purchase.items },
            updated: { total, paidAmount, items: parsed.data.items },
          },
        },
      });

      return tx.purchase.findUnique({
        where: { id: purchase.id },
        include: { supplier: true, items: { include: { product: true } } },
      });
    });

    return { success: true, data: updated };
  });
}
