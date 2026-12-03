import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/admin-auth";
import { getBroadcastEmailHtml } from "@/lib/email";
import { getUnsubscribeUrl } from "@/lib/email-unsubscribe";

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.response;

    const body = await req.json().catch(() => ({}));
    const { subject, message, actionText, actionUrl, previewEmail } = body;

    const html = await getBroadcastEmailHtml({
      title: String(subject || "Proofa Email Preview"),
      message: String(message || ""),
      actionText: actionText ? String(actionText) : undefined,
      actionUrl: actionUrl ? String(actionUrl) : undefined,
      unsubscribeUrl: getUnsubscribeUrl(
        String(previewEmail || "seller@proofa.ng")
      ),
    });

    return NextResponse.json({ success: true, html });
  } catch (error: any) {
    console.error("[Admin Email Preview API] Error:", error);
    return NextResponse.json(
      { error: "Failed to render email preview" },
      { status: 500 }
    );
  }
}
