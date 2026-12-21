import { NextResponse } from "next/server";

export const runtime = "nodejs";

const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);

export async function POST(req: Request) {
  try {
    const url = process.env.SHEETS_URL;
    if (!url) return NextResponse.json({ error: "Sync is not set up" }, { status: 500 });

    const body = await req.json();
    if (!Array.isArray(body?.wishes) || body.wishes.length > 300) {
      return NextResponse.json({ error: "Bad request" }, { status: 400 });
    }
    const payload = {
      secret: process.env.SYNC_SECRET ?? "",
      change: clip(body.change, 300),
      wishes: body.wishes.map((w: Record<string, unknown>) => ({
        name: clip(w.name, 150),
        link: clip(w.link, 500),
        notes: clip(w.notes, 800),
        created: clip(w.created, 40),
        updated: clip(w.updated, 40),
      })),
    };
    await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "text/plain" },
      body: JSON.stringify(payload),
      redirect: "follow",
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Could not sync" }, { status: 500 });
  }
}
