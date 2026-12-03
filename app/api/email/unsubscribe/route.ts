import { NextResponse } from "next/server";
import {
  recordUnsubscribe,
  verifyUnsubscribeToken,
} from "@/lib/email-unsubscribe";

async function handleUnsubscribe(email: string | null, token: string | null) {
  if (!email || !token) {
    return NextResponse.json(
      { error: "Missing email or unsubscribe token" },
      { status: 400 }
    );
  }

  if (!verifyUnsubscribeToken(email, token)) {
    return NextResponse.json(
      { error: "Invalid or expired unsubscribe link" },
      { status: 403 }
    );
  }

  await recordUnsubscribe(email);
  return NextResponse.json({ success: true, email: email.trim().toLowerCase() });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  return handleUnsubscribe(
    searchParams.get("email"),
    searchParams.get("token")
  );
}

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const queryEmail = searchParams.get("email");
  const queryToken = searchParams.get("token");

  if (queryEmail && queryToken) {
    return handleUnsubscribe(queryEmail, queryToken);
  }

  const body = await req.json().catch(() => ({}));
  return handleUnsubscribe(body.email || null, body.token || null);
}
