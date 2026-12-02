import { notFound } from "next/navigation";
import { getDb } from "@/lib/mongodb";
import type { Document } from "mongodb";
import { ensureSeed } from "@/lib/seed";
import { CustomerShell } from "@/components/customer/customer-shell";
import type { TableInfo } from "@/lib/types";

export default async function TableLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tableId: string }>;
}) {
  await ensureSeed();
  const { tableId } = await params;
  const db = await getDb();
  const { ObjectId } = await import("mongodb");
  let table: Document | null = null;
  if (ObjectId.isValid(tableId)) {
    table = await db.collection("tables").findOne({ _id: new ObjectId(tableId) });
  }
  if (!table) {
    table = await db.collection("tables").findOne({ number: tableId, active: true });
  }
  if (!table || !table.active) notFound();

  const tableInfo: TableInfo = {
    _id: table._id.toString(),
    number: table.number,
    name: table.name,
    active: table.active,
  };

  return <CustomerShell table={tableInfo}>{children}</CustomerShell>;
}
