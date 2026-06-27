import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";

export async function GET() {
  try {
    const canal = await prisma.canalConfig.findFirst();
    return NextResponse.json(canal);
  } catch {
    return NextResponse.json(null);
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const canal = await prisma.canalConfig.upsert({
      where: { id: 1 },
      create: { id: 1, ...body },
      update: body,
    });
    return NextResponse.json(canal);
  } catch (error) {
    return NextResponse.json({ error: String(error) }, { status: 500 });
  }
}
