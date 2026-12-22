import type { FastifyInstance } from "fastify";
import { requirePermission, toMoney } from "../common.js";

function startOfToday(timezone: string) {
  // Tanzania is UTC+3; used only as an approximate report boundary.
  void timezone;
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), -3, 0, 0));
}

export async function reportRoutes(app: FastifyInstance) {
  app.get("/api/v1/reports/dashboard", { onRequest: [app.authenticate] }, async (request, reply) => {
    const member = await requirePermission(app, request, reply, "reports.read");
    if (!member) return;
    const query = request.query as { from?: string; to?: string };
    const today = startOfToday(member.business.timezone);
    const hasRange = Boolean(query.from && query.to);
    const start = hasRange ? new Date(`${query.from}T00:00:00.000Z`) : today;
    const end = hasRange ? new Date(`${query.to}T23:59:59.999Z`) : new Date();
    const validRange = !Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime()) && start <= end;
    if (hasRange && !validRange) return reply.code(400).send({ success: false, error: { code: "INVALID_DATE_RANGE", message: "Invalid date range" } });
    const range = { gte: start, lte: end };
    const { businessId } = member;

    const [salesToday, allSales, expenses, purchases, products, lowStock] = await Promise.all([
      app.prisma.sale.aggregate({
        where: { businessId, createdAt: range, status: "COMPLETED" },
        _sum: { total: true },
        _count: true,
      }),
      app.prisma.sale.findMany({
        where: { businessId, createdAt: range, status: "COMPLETED" },
        select: { total: true, items: { select: { lineTotal: true, buyingPriceSnapshot: true, quantity: true } } },
      }),
      app.prisma.expense.aggregate({ where: { businessId, expenseDate: range }, _sum: { amount: true }, _count: true }),
      app.prisma.purchase.aggregate({ where: { businessId, createdAt: range }, _sum: { total: true } }),
      app.prisma.product.aggregate({ where: { businessId }, _count: true }),
      app.prisma.product.findMany({ where: { businessId, active: true }, take: 20 }),
    ]);

    const unpaidSales = await app.prisma.sale.findMany({
      where: { businessId, paymentStatus: { in: ["UNPAID", "PARTIAL"] } },
      select: { total: true, payments: { select: { amount: true } } },
    });
    const debts = toMoney(unpaidSales.reduce((sum, s) => sum + Math.max(Number(s.total) - s.payments.reduce((p, x) => p + Number(x.amount), 0), 0), 0));

    const revenue = toMoney(Number(salesToday._sum.total ?? 0));
    const cogs = toMoney(allSales.reduce((sum, sale) => sum + sale.items.reduce((s, item) => s + Number(item.buyingPriceSnapshot) * Number(item.quantity), 0), 0));
    const totalRevenue = toMoney(allSales.reduce((sum, sale) => sum + Number(sale.total), 0));
    const totalExpenses = toMoney(Number(expenses._sum.amount ?? 0));
    const lowStockProducts = lowStock.filter((p) => Number(p.quantity) <= Number(p.minimumStock)).map((p) => ({ id: p.id, name: p.name, quantity: Number(p.quantity) }));

    const recentSales = await app.prisma.sale.findMany({
      where: { businessId, createdAt: range },
      include: { customer: { select: { id: true, name: true } } },
      orderBy: { createdAt: "desc" },
      take: 5,
    });

    return {
      success: true,
      data: {
        today: {
          sales: revenue,
          saleCount: salesToday._count,
          expenses: totalExpenses,
          expenseCount: expenses._count,
          purchasesToday: toMoney(Number(purchases._sum.total ?? 0)),
        },
        allTime: {
          revenue: totalRevenue,
          cogs,
          grossProfit: toMoney(totalRevenue - cogs),
          netProfit: toMoney(totalRevenue - cogs - totalExpenses),
        },
        debts,
        productCount: products._count,
        lowStockCount: lowStockProducts.length,
        lowStockProducts,
        recentSales,
      },
    };
  });
}
