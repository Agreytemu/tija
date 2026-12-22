import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

export function apiError(code: string, message: string, details?: unknown) {
  return { success: false, error: { code, message, ...(details ? { details } : {}) } };
}

export function validationError(details: unknown) {
  return apiError("VALIDATION_ERROR", "Invalid request", details);
}

export async function getMembership(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
) {
  const businessIdHeader = request.headers["x-business-id"];
  const member = await app.prisma.businessMember.findFirst({
    where: {
      userId: request.user.sub,
      ...(typeof businessIdHeader === "string" && businessIdHeader ? { businessId: businessIdHeader } : {}),
    },
    orderBy: { createdAt: "asc" },
    include: { business: true },
  });
  if (!member) {
    void reply.code(404).send(apiError("BUSINESS_NOT_FOUND", "Business membership not found"));
    return null;
  }
  return member;
}

export function can(role: string, action: string) {
  const allowed = ROLE_PERMISSIONS[role] ?? [];
  return allowed.includes("*") || allowed.includes(action);
}

export function permissionsForRole(role: string) {
  return [...(ROLE_PERMISSIONS[role] ?? [])];
}

export const STAFF_ROLE_OPTIONS = [
  {
    role: "MANAGER",
    label: "Manager",
    description: "Oversees daily shop operations across sales, stock, customers and finances.",
    permissions: ["products.read", "products.write", "stock.read", "stock.write", "sales.read", "sales.write", "customers.read", "customers.write", "purchases.read", "purchases.write", "expenses.read", "expenses.write", "reports.read", "members.read"],
  },
  {
    role: "CASHIER",
    label: "Cashier",
    description: "Handles the counter, sales and customer records without managing stock purchases or expenses.",
    permissions: ["products.read", "sales.read", "sales.write", "customers.read", "customers.write", "reports.read"],
  },
  {
    role: "SALES_STAFF",
    label: "Sales staff",
    description: "Can view sales and products, record sales and work with customer accounts.",
    permissions: ["products.read", "sales.read", "sales.write", "customers.read", "customers.write"],
  },
  {
    role: "STOCK_MANAGER",
    label: "Stock manager",
    description: "Maintains products, stock counts and supplier purchases; can view sales but not record them.",
    permissions: ["products.read", "products.write", "stock.read", "stock.write", "purchases.read", "purchases.write", "sales.read", "reports.read"],
  },
  {
    role: "ACCOUNTANT",
    label: "Accountant",
    description: "Reviews sales, customers, purchases, expenses and reports; can record expenses.",
    permissions: ["products.read", "sales.read", "customers.read", "purchases.read", "expenses.read", "expenses.write", "reports.read"],
  },
] as const;

const ROLE_PERMISSIONS: Record<string, readonly string[]> = {
  OWNER: ["*"],
  MANAGER: STAFF_ROLE_OPTIONS[0].permissions,
  CASHIER: STAFF_ROLE_OPTIONS[1].permissions,
  SALES_STAFF: STAFF_ROLE_OPTIONS[2].permissions,
  STOCK_MANAGER: STAFF_ROLE_OPTIONS[3].permissions,
  ACCOUNTANT: STAFF_ROLE_OPTIONS[4].permissions,
};

export async function requirePermission(
  app: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  action: string,
) {
  const member = await getMembership(app, request, reply);
  if (!member) return null;
  if (!can(member.role, action)) {
    void reply.code(403).send(apiError("FORBIDDEN", "Permission denied"));
    return null;
  }
  return member;
}

export function toMoney(value: number) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}
