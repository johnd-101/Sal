import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
export const dynamic = "force-dynamic";

export async function GET() {
  const data = await prisma.transaction.findMany({ orderBy: { date: "desc" } });
  return NextResponse.json(data.map(t => ({ ...t, amount: Number(t.amount) })));
}
export async function POST(req: Request) {
  const b = await req.json();
  if (!b.title?.trim() || !(Number(b.amount) > 0))
    return NextResponse.json({ error: "Title and amount > 0 required" }, { status: 400 });
  const data = await prisma.transaction.create({ data: {
    title: b.title.trim(), amount: Number(b.amount),
    type: b.type === "INCOME" ? "INCOME" : "EXPENSE",
    category: b.category?.trim() || "General",
    note: b.note?.trim() || null,
    date: b.date ? new Date(b.date) : new Date(),
  }});
  return NextResponse.json({ ...data, amount: Number(data.amount) }, { status: 201 });
}
