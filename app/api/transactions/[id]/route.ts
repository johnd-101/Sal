import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const b = await req.json();
  const data = await prisma.transaction.update({ where: { id }, data: {
    title: b.title.trim(), amount: Number(b.amount),
    type: b.type === "INCOME" ? "INCOME" : "EXPENSE",
    category: b.category?.trim() || "General",
    note: b.note?.trim() || null,
    date: b.date ? new Date(b.date) : undefined,
  }});
  return NextResponse.json({ ...data, amount: Number(data.amount) });
}
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await prisma.transaction.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
