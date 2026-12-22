import type { FastifyInstance } from "fastify";
import { z } from "zod";
import { permissionsForRole, requirePermission, STAFF_ROLE_OPTIONS } from "../common.js";

const createBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100),
  timezone: z.string().trim().min(1).max(100).default("Africa/Dar_es_Salaam"),
  businessType: z.enum(["RETAIL", "WHOLESALE"]),
  region: z.string().trim().min(2).max(100),
  district: z.string().trim().min(2).max(100),
  ward: z.string().trim().min(1).max(100),
  street: z.string().trim().min(1).max(150).optional(),
  addressDetails: z.string().trim().max(300).optional(),
  requestVerification: z.boolean().default(false),
  license: z.object({
    fileName: z.string().trim().min(1).max(255),
    mimeType: z.string().trim().min(1).max(100),
    base64: z.string().min(1).max(14_000_000),
  }).optional(),
});

const updateBusinessSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  timezone: z.string().trim().min(1).max(100).optional(),
  businessType: z.enum(["RETAIL", "WHOLESALE"]).optional(),
  region: z.string().trim().min(2).max(100).optional(),
  district: z.string().trim().min(2).max(100).optional(),
  ward: z.string().trim().min(1).max(100).optional(),
  street: z.string().trim().min(1).max(150).optional(),
  addressDetails: z.string().trim().max(300).optional(),
}).refine((value) => Object.values(value).some((value) => value !== undefined));

const updateMemberRoleSchema = z.object({
  role: z.enum(["MANAGER", "CASHIER", "SALES_STAFF", "STOCK_MANAGER", "ACCOUNTANT"]),
});

const addMemberSchema = z.object({
  email: z.string().trim().email().transform((value) => value.toLowerCase()),
  role: z.enum(["MANAGER", "CASHIER", "SALES_STAFF", "STOCK_MANAGER", "ACCOUNTANT"]),
});

async function membership(app: FastifyInstance, userId: string, businessId: string) {
  return app.prisma.businessMember.findFirst({
    where: { userId, businessId },
  });
}

export async function businessRoutes(app: FastifyInstance) {
  app.post("/api/v1/businesses", { onRequest: [app.authenticate] }, async (request, reply) => {
    const parsed = createBusinessSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request" } });
    if (parsed.data.requestVerification && !parsed.data.license) {
      return reply.code(400).send({ success: false, error: { code: "LICENSE_REQUIRED", message: "A business license is required for verification" } });
    }

    let licenseData: Uint8Array<ArrayBuffer> | undefined;
    if (parsed.data.license) {
      try {
        const decoded = Buffer.from(parsed.data.license.base64, "base64");
        licenseData = new Uint8Array(new ArrayBuffer(decoded.length));
        licenseData.set(decoded);
      } catch {
        return reply.code(400).send({ success: false, error: { code: "INVALID_LICENSE", message: "The license file is invalid" } });
      }
      if (!licenseData.length || licenseData.length > 10 * 1024 * 1024) {
        return reply.code(400).send({ success: false, error: { code: "INVALID_LICENSE", message: "License must be between 1 byte and 10 MB" } });
      }
    }

    const userId = request.user.sub;
    const business = await app.prisma.business.create({
      data: {
        name: parsed.data.name,
        timezone: parsed.data.timezone,
        businessType: parsed.data.businessType,
        region: parsed.data.region,
        district: parsed.data.district,
        ward: parsed.data.ward,
        street: parsed.data.street,
        addressDetails: parsed.data.addressDetails,
        verificationStatus: parsed.data.requestVerification ? "PENDING" : "UNVERIFIED",
        verificationSubmittedAt: parsed.data.requestVerification ? new Date() : undefined,
        licenseFileName: parsed.data.license?.fileName,
        licenseMimeType: parsed.data.license?.mimeType,
        licenseData,
        licenseSize: licenseData?.length,
        members: {
          create: {
            userId,
            role: "OWNER",
          },
        },
      },
      include: { members: true },
    });

    return reply.code(201).send({ success: true, data: business });
  });

  app.get("/api/v1/businesses/current", { onRequest: [app.authenticate] }, async (request, reply) => {
    const requestedId = request.headers["x-business-id"];
    const where = typeof requestedId === "string"
      ? { userId: request.user.sub, businessId: requestedId }
      : { userId: request.user.sub };

    const member = await app.prisma.businessMember.findFirst({
      where,
      orderBy: { createdAt: "asc" },
      include: { business: true, user: { select: { id: true, name: true, email: true } } },
    });
    if (!member) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });

    return {
      success: true,
      data: {
        business: member.business,
        user: member.user,
        role: member.role,
        permissions: permissionsForRole(member.role),
      },
    };
  });

  app.patch("/api/v1/businesses/:id", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = updateBusinessSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request" } });

    const member = await membership(app, request.user.sub, id);
    if (!member) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });
    if (member.role !== "OWNER" && member.role !== "MANAGER") {
      return reply.code(403).send({ success: false, error: { code: "FORBIDDEN", message: "Permission denied" } });
    }

    const business = await app.prisma.business.update({
      where: { id },
      data: parsed.data,
    });
    return { success: true, data: business };
  });

  app.get("/api/v1/businesses/:id/members", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const member = await requirePermission(app, request, reply, "members.read");
    if (!member) return;
    if (member.businessId !== id) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });

    const members = await app.prisma.businessMember.findMany({
      where: { businessId: id },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    });
    return { success: true, data: members };
  });

  app.get("/api/v1/businesses/:id/member-roles", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const member = await requirePermission(app, request, reply, "members.read");
    if (!member) return;
    if (member.businessId !== id) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });
    return { success: true, data: STAFF_ROLE_OPTIONS };
  });

  app.post("/api/v1/businesses/:id/members", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id } = request.params as { id: string };
    const parsed = addMemberSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request" } });

    const actingMember = await membership(app, request.user.sub, id);
    if (!actingMember) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });
    if (actingMember.role !== "OWNER") return reply.code(403).send({ success: false, error: { code: "FORBIDDEN", message: "Only owners can add members" } });

    const user = await app.prisma.user.findUnique({ where: { email: parsed.data.email }, select: { id: true } });
    if (!user) return reply.code(404).send({ success: false, error: { code: "USER_NOT_FOUND", message: "User must register before being added" } });

    const existing = await app.prisma.businessMember.findUnique({
      where: { businessId_userId: { businessId: id, userId: user.id } },
    });
    if (existing) return reply.code(409).send({ success: false, error: { code: "MEMBER_EXISTS", message: "User is already a member" } });

    const member = await app.prisma.$transaction(async (tx) => {
      const created = await tx.businessMember.create({
        data: { businessId: id, userId: user.id, role: parsed.data.role },
      });
      await tx.auditLog.create({
        data: {
          businessId: id,
          actorId: request.user.sub,
          action: "STAFF_MEMBER_ADDED",
          entityType: "BusinessMember",
          entityId: created.id,
          metadata: { userId: user.id, role: parsed.data.role },
        },
      });
      return created;
    });
    return reply.code(201).send({ success: true, data: member });
  });

  app.patch("/api/v1/businesses/:id/members/:memberId", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id, memberId } = request.params as { id: string; memberId: string };
    const parsed = updateMemberRoleSchema.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({ success: false, error: { code: "VALIDATION_ERROR", message: "Invalid request" } });

    const actingMember = await membership(app, request.user.sub, id);
    if (!actingMember) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });
    if (actingMember.role !== "OWNER") return reply.code(403).send({ success: false, error: { code: "FORBIDDEN", message: "Only owners can change roles" } });

    const target = await app.prisma.businessMember.findFirst({
      where: { id: memberId, businessId: id },
    });
    if (!target) return reply.code(404).send({ success: false, error: { code: "MEMBER_NOT_FOUND", message: "Member not found" } });
    if (target.role === "OWNER") return reply.code(403).send({ success: false, error: { code: "OWNER_ROLE_PROTECTED", message: "Owner access cannot be changed here" } });
    if (target.userId === request.user.sub) return reply.code(403).send({ success: false, error: { code: "SELF_ROLE_CHANGE", message: "You cannot change your own staff role" } });

    const updated = await app.prisma.$transaction(async (tx) => {
      const result = await tx.businessMember.update({
        where: { id: memberId },
        data: { role: parsed.data.role },
      });
      await tx.auditLog.create({
        data: {
          businessId: id,
          actorId: request.user.sub,
          action: "STAFF_ROLE_CHANGED",
          entityType: "BusinessMember",
          entityId: memberId,
          metadata: { previousRole: target.role, role: parsed.data.role },
        },
      });
      return result;
    });
    return { success: true, data: updated };
  });

  app.delete("/api/v1/businesses/:id/members/:memberId", { onRequest: [app.authenticate] }, async (request, reply) => {
    const { id, memberId } = request.params as { id: string; memberId: string };
    const actingMember = await membership(app, request.user.sub, id);
    if (!actingMember) return reply.code(404).send({ success: false, error: { code: "BUSINESS_NOT_FOUND", message: "Business membership not found" } });
    if (actingMember.role !== "OWNER") return reply.code(403).send({ success: false, error: { code: "FORBIDDEN", message: "Only owners can remove staff" } });

    const target = await app.prisma.businessMember.findFirst({ where: { id: memberId, businessId: id } });
    if (!target) return reply.code(404).send({ success: false, error: { code: "MEMBER_NOT_FOUND", message: "Member not found" } });
    if (target.role === "OWNER") return reply.code(403).send({ success: false, error: { code: "OWNER_ROLE_PROTECTED", message: "Owner access cannot be removed here" } });
    if (target.userId === request.user.sub) return reply.code(403).send({ success: false, error: { code: "SELF_REMOVAL", message: "You cannot remove your own business access" } });

    await app.prisma.$transaction(async (tx) => {
      await tx.auditLog.create({
        data: {
          businessId: id,
          actorId: request.user.sub,
          action: "STAFF_MEMBER_REMOVED",
          entityType: "BusinessMember",
          entityId: memberId,
          metadata: { userId: target.userId, role: target.role },
        },
      });
      await tx.businessMember.delete({ where: { id: memberId } });
    });
    return reply.code(204).send();
  });
}
