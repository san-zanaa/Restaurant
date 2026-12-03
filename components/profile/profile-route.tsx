import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { getDb } from "@/lib/mongodb";
import { getRestaurantDateBounds, getRestaurantDateString } from "@/lib/restaurant-time";
import { ProfilePage } from "./profile-page";

export async function ProfileRoute({ area }: { area: "admin" | "manager" | "waiter" }) {
  const requestHeaders = await headers();
  const session = await auth.api.getSession({ headers: requestHeaders, query: { disableCookieCache: true } });
  if (!session) redirect(area === "admin" ? "/signin?choice=admin" : "/signin?choice=staff");

  const [accounts, activity] = await Promise.all([
    auth.api.listUserAccounts({ headers: requestHeaders }),
    area === "admin" ? undefined : getActivity(session.user.id),
  ]);
  const role = session.user.role;
  const roleLabel = role === "admin" ? "Admin" : role === "manager" ? "Manager" : "Staff";

  return <ProfilePage
    area={area}
    name={session.user.name}
    email={session.user.email}
    role={roleLabel}
    providers={accounts.map(account => account.providerId)}
    activity={activity}
  />;
}

async function getActivity(userId: string) {
  const db = await getDb();
  const bounds = getRestaurantDateBounds(getRestaurantDateString());
  const [staff, orders] = await Promise.allSettled([
    db.collection("staff").findOne({ userId, status: "active" }, { projection: { lastLoginAt: 1 } }),
    bounds ? db.collection("orders").countDocuments({
      confirmedBy: userId,
      confirmedAt: { $gte: bounds.start.toISOString(), $lt: bounds.end.toISOString() },
    }) : undefined,
  ]);
  const lastLoginAt = staff.status === "fulfilled" ? staff.value?.lastLoginAt : undefined;
  return {
    lastLoginAt: typeof lastLoginAt === "string" && Number.isFinite(Date.parse(lastLoginAt)) ? lastLoginAt : undefined,
    confirmedToday: orders.status === "fulfilled" ? orders.value : undefined,
  };
}
