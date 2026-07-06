import { NextRequest, NextResponse } from "next/server";
import { buscarSubreddits } from "@/lib/scraping/reddit";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
  if (!q) return NextResponse.json({ subreddits: [] });

  try {
    const subreddits = await buscarSubreddits(q);
    return NextResponse.json({ subreddits });
  } catch (error) {
    return NextResponse.json(
      { subreddits: [], error: String(error) },
      { status: 502 }
    );
  }
}
