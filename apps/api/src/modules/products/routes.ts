import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";
import { requirePermission } from "../common.js";

const categorySchema = z.object({
  name: z.string().trim().min(2).max(100),
});

const unitSchema = z.object({
  name: z.string().trim().min(1).max(50),
  code: z.string().trim().min(1).max(20).transform((value) => value.toLowerCase()),
});

const productSchema = z.object({
  name: z.string().trim().min(2).max(150),
  sku: z.string().trim().min(1).max(80).optional(),
  categoryId: z.string().min(1).optional(),
  baseUnitId: z.string().min(1).optional(),
  buyingPrice: z.coerce.number().nonnegative(),
  sellingPrice: z.coerce.number().nonnegative(),
  retailPrice: z.coerce.number().nonnegative().optional(),
  wholesalePrice: z.coerce.number().nonnegative().optional(),
  quantity: z.coerce.number().nonnegative().default(0),
  minimumStock: z.coerce.number().nonnegative().default(0),
  active: z.boolean().default(true),
});

const updateProductSchema = productSchema.partial();

const adjustmentSchema = z.object({
  productId: z.string().min(1),
  quantity: z.coerce.number(),
  reason: z.string().trim().min(2).max(200),
});

function error(code: string, message: string) {
  return { success: false, error: { code, message } };
}

async function permittedBusinessId(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  permission: string,
) {
  const member = await requirePermission(app, request, reply, permission);
  return member?.businessId ?? null;
}

export async function productRoutes(app: FastifyInstance) {
  app.get("/api/v1/categories", { onRequest: [app.authenticate] }, async (request, reply) => {
    const id = await permittedBusinessId(app, request, reply, "products.read");
    if (!id) return;
    const categories = await app.prisma.category.findMany({ where: { businessId: id }, orderBy: { name: "asc" } });
    return { success: true, data: categories };
  });

  app.post("/api/v1/categories", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = categorySchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(error("VALIDATION_ERROR", "Invalid request"));
    const id = await permittedBusinessId(app, request, reply, "products.write");
    if (!id) return;
    try {
      const category = await app.prisma.category.create({ data: { businessId: id, name: parsed.data.name } });
      return reply.code(201).send({ success: true, data: category });
    } catch {
      return reply.code(409).send(error("CATEGORY_EXISTS", "Category already exists"));
    }
  });

  app.get("/api/v1/units", { onRequest: [app.authenticate] }, async (request, reply) => {
    const id = await permittedBusinessId(app, request, reply, "products.read");
    if (!id) return;
    return { success: true, data: await app.prisma.unit.findMany({ where: { businessId: id }, orderBy: { name: "asc" } }) };
  });

  app.post("/api/v1/units", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = unitSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(error("VALIDATION_ERROR", "Invalid request"));
    const id = await permittedBusinessId(app, request, reply, "products.write");
    if (!id) return;
    try {
      const unit = await app.prisma.unit.create({ data: { businessId: id, name: parsed.data.name, code: parsed.data.code } });
      return reply.code(201).send({ success: true, data: unit });
    } catch {
      return reply.code(409).send(error("UNIT_EXISTS", "Unit already exists"));
    }
  });

  app.get("/api/v1/products", { onRequest: [app.authenticate] }, async (request, reply) => {
    const id = await permittedBusinessId(app, request, reply, "products.read");
    if (!id) return;
    const query = request.query as { search?: string; active?: string };
    const search = query.search?.trim();
    const products = await app.prisma.product.findMany({
      where: {
        businessId: id,
        ...(query.active !== undefined ? { active: query.active === "true" } : {}),
        ...(search ? { OR: [{ name: { contains: search, mode: "insensitive" } }, { sku: { contains: search, mode: "insensitive" } }] } : {}),
      },
      include: { category: true, baseUnit: true, prices: true },
      orderBy: { name: "asc" },
    });
    return { success: true, data: products };
  });

  app.post("/api/v1/products", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = productSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(error("VALIDATION_ERROR", "Invalid request"));
    const id = await permittedBusinessId(app, request, reply, "products.write");
    if (!id) return;

    const { retailPrice, wholesalePrice, ...product } = parsed.data;
    try {
      const created = await app.prisma.product.create({
        data: {
          businessId: id,
          name: product.name,
          sku: product.sku,
          categoryId: product.categoryId,
          baseUnitId: product.baseUnitId,
          buyingPrice: product.buyingPrice,
          sellingPrice: product.sellingPrice,
          quantity: product.quantity,
          minimumStock: product.minimumStock,
          active: product.active,
          prices: {
            create: [
              { type: "RETAIL", name: "Retail", price: retailPrice ?? product.sellingPrice, active: true },
              ...(wholesalePrice !== undefined ? [{ type: "WHOLESALE", name: "Wholesale", price: wholesalePrice, active: true }] : []),
            ],
          },
        },
        include: { category: true, baseUnit: true, prices: true },
      });
      return reply.code(201).send({ success: true, data: created });
    } catch {
      return reply.code(409).send(error("PRODUCT_CONFLICT", "SKU or product data conflicts"));
    }
  });

  app.patch("/api/v1/products/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id: productId } = request.params as { id: string };
    const parsed = updateProductSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(error("VALIDATION_ERROR", "Invalid request"));
    const businessIdValue = await permittedBusinessId(app, request, reply, "products.write");
    if (!businessIdValue) return;
    const product = await app.prisma.product.findFirst({ where: { id: productId, businessId: businessIdValue } });
    if (!product) return reply.code(404).send(error("PRODUCT_NOT_FOUND", "Product not found"));
    const { retailPrice, wholesalePrice, ...values } = parsed.data;
    const updated = await app.prisma.product.update({ where: { id: productId }, data: values, include: { category: true, baseUnit: true, prices: true } });
    return { success: true, data: updated };
  });

  app.get("/api/v1/inventory/movements", { onRequest: [app.authenticate] }, async (request, reply) => {
    const businessIdValue = await permittedBusinessId(app, request, reply, "stock.read");
    if (!businessIdValue) return;
    const movements = await app.prisma.inventoryMovement.findMany({
      where: { businessId: businessIdValue },
      include: { product: { select: { id: true, name: true, sku: true } } },
      orderBy: { createdAt: "desc" },
      take: 100,
    });
    return { success: true, data: movements };
  });

  app.post("/api/v1/inventory/adjustments", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = adjustmentSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send(error("VALIDATION_ERROR", "Invalid request"));
    const businessIdValue = await permittedBusinessId(app, request, reply, "stock.write");
    if (!businessIdValue) return;
    const product = await app.prisma.product.findFirst({ where: { id: parsed.data.productId, businessId: businessIdValue } });
    if (!product) return reply.code(404).send(error("PRODUCT_NOT_FOUND", "Product not found"));

    const nextQuantity = Number(product.quantity) + parsed.data.quantity;
    if (nextQuantity < 0) return reply.code(400).send(error("INSUFFICIENT_STOCK", "Adjustment cannot make stock negative"));

    const movement = await app.prisma.$transaction(async (tx) => {
      await tx.product.update({ where: { id: product.id }, data: { quantity: nextQuantity } });
      return tx.inventoryMovement.create({
        data: {
          businessId: businessIdValue,
          productId: product.id,
          type: "ADJUSTMENT",
          quantity: parsed.data.quantity,
          balance: nextQuantity,
          reference: parsed.data.reason,
        },
      });
    });
    return reply.code(201).send({ success: true, data: movement });
  });
}
