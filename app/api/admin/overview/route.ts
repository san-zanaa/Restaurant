import { NextResponse } from "next/server";
import { getDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/admin-auth";
import { RESTAURANT_TIME_ZONE, getRestaurantDateBounds, getRestaurantDateString } from "@/lib/restaurant-time";

const ACTIVE_STATUSES = ["confirmed", "preparing", "ready", "served"];

export async function GET() {
  const denied = await requireAdmin();
  if (denied) return denied;

  try {
    const db = await getDb();
    const today = getRestaurantDateString();
    const bounds = getRestaurantDateBounds(today);
    const start = bounds?.start.toISOString();
    const end = bounds?.end.toISOString();

    const [
      todayByStatus,
      revenueResult,
      pendingApprovalCount,
      openCallsCount,
      pendingApprovalsCount,
      menuStats,
      tableStats,
      staffStats,
      userStats,
      recentDocs,
      weekDocs,
    ] = await Promise.all([
      start && end
        ? db.collection("orders").aggregate([
            { $match: { createdAt: { $gte: start, $lt: end } } },
            { $group: { _id: "$status", count: { $sum: 1 } } },
          ]).toArray()
        : Promise.resolve([]),
      start && end
        ? db.collection("orders").aggregate([
            { $match: { status: { $in: ACTIVE_STATUSES }, confirmedAt: { $gte: start, $lt: end } } },
            { $group: { _id: null, total: { $sum: "$total" }, count: { $sum: 1 } } },
          ]).toArray()
        : Promise.resolve([]),
      db.collection("orders").countDocuments({ status: "pending_approval" }),
      db.collection("serviceRequests").countDocuments({ status: "open" }),
      db.collection("menuChangeRequests").countDocuments({ status: "pending" }),
      db.collection("menuItems").aggregate([
        { $group: { _id: null, total: { $sum: 1 }, unavailable: { $sum: { $cond: ["$isAvailable", 0, 1] } } } },
      ]).toArray(),
      db.collection("tables").aggregate([
        { $group: { _id: null, total: { $sum: 1 }, active: { $sum: { $cond: ["$active", 1, 0] } } } },
      ]).toArray(),
      db.collection("staff").aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]).toArray(),
      db.collection("user").aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]).toArray(),
      db.collection("orders")
        .find({ status: { $in: ACTIVE_STATUSES } })
        .sort({ confirmedAt: -1, createdAt: -1 })
        .limit(8)
        .project({ status: 1, tableNumber: 1, total: 1, confirmedAt: 1, createdAt: 1, items: 1 })
        .toArray(),
      start && end
        ? db.collection("orders").aggregate([
            {
              $match: {
                confirmedAt: { $gte: sevenDaysAgo(start), $lt: end },
              },
            },
            {
              $group: {
                _id: { $dateToString: { date: { $toDate: "$confirmedAt" }, timezone: RESTAURANT_TIME_ZONE } },
                count: { $sum: 1 },
                total: { $sum: "$total" },
              },
            },
          ]).toArray()
        : Promise.resolve([]),
    ]);

    const statusCounts: Record<string, number> = {};
    for (const row of todayByStatus) statusCounts[String(row._id ?? "unknown")] = Number(row.count ?? 0);

    const byKey = (rows: unknown[], key = "_id") =>
      rows.reduce<Record<string, number>>((acc, row) => {
        const record = row as Record<string, unknown>;
        acc[String(record[key] ?? "unknown")] = Number(record.count ?? 0);
        return acc;
      }, {});

    const todayTotal = Object.values(statusCounts).reduce((sum, value) => sum + value, 0);
    const week = lastSevenDays(today).map((date) => {
      const row = weekDocs.find((item) => String((item as { _id?: string })._id ?? "") === date) as
        | { count?: number; total?: number }
        | undefined;
      return { date, count: Number(row?.count ?? 0), total: Number(row?.total ?? 0) };
    });

    return NextResponse.json(
      {
        date: today,
        ordersToday: {
          total: todayTotal,
          confirmed: statusCounts.confirmed ?? 0,
          preparing: statusCounts.preparing ?? 0,
          ready: statusCounts.ready ?? 0,
          served: statusCounts.served ?? 0,
          rejected: (statusCounts.rejected ?? 0) + (statusCounts.cancelled ?? 0),
          pendingApproval: pendingApprovalCount,
        },
        revenueToday: Number(revenueResult[0]?.total ?? 0),
        confirmedToday: Number(revenueResult[0]?.count ?? 0),
        openServiceCalls: openCallsCount,
        approvalsPending: pendingApprovalsCount,
        menu: { total: Number(menuStats[0]?.total ?? 0), unavailable: Number(menuStats[0]?.unavailable ?? 0) },
        tables: { active: Number(tableStats[0]?.active ?? 0), total: Number(tableStats[0]?.total ?? 0) },
        staff: byKey(staffStats),
        users: byKey(userStats),
        week,
        recentOrders: recentDocs.map((order) => ({
          _id: String(order._id),
          tableNumber: String(order.tableNumber ?? ""),
          status: String(order.status ?? ""),
          total: Number(order.total ?? 0),
          itemCount: Array.isArray(order.items) ? order.items.length : 0,
          confirmedAt: typeof order.confirmedAt === "string" ? order.confirmedAt : null,
          createdAt: typeof order.createdAt === "string" ? order.createdAt : null,
        })),
      },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return NextResponse.json({ error: "Could not load the dashboard summary" }, { status: 500 });
  }
}

function sevenDaysAgo(todayStart: string) {
  return new Date(new Date(todayStart).getTime() - 6 * 24 * 60 * 60 * 1000).toISOString();
}

function lastSevenDays(today: string) {
  const end = new Date(`${today}T00:00:00Z`).getTime();
  return Array.from({ length: 7 }, (_, index) => new Date(end - (6 - index) * 24 * 60 * 60 * 1000).toISOString().slice(0, 10));
}
