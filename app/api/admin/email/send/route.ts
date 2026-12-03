import { NextResponse } from "next/server";
import { sendEmail, getBroadcastEmailHtml } from "@/lib/email";
import { requireAdmin } from "@/lib/admin-auth";
import {
  getUnsubscribeUrl,
  isEmailUnsubscribed,
} from "@/lib/email-unsubscribe";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const auth = await requireAdmin(req);
    if (!auth.ok) return auth.response;

    const { to, subject, message, actionText, actionUrl } = body;

    if (!to || !subject || !message) {
      return NextResponse.json(
        { error: "Missing required fields: to, subject, or message" },
        { status: 400 }
      );
    }

    const recipients = (Array.isArray(to) ? to : [to])
      .map((r) => String(r).trim())
      .filter((r) => r && r.includes("@"));

    if (recipients.length === 0) {
      return NextResponse.json(
        { error: "No valid recipient email addresses provided" },
        { status: 400 }
      );
    }

    // Individual dispatch protects customer privacy and attaches each user's signed unsubscribe link
    if (recipients.length > 1) {
      const results = [];
      let skippedUnsubscribedCount = 0;

      for (const cleanEmail of recipients) {
        if (await isEmailUnsubscribed(cleanEmail)) {
          skippedUnsubscribedCount++;
          continue;
        }

        const unsubscribeUrl = getUnsubscribeUrl(cleanEmail);
        const html = await getBroadcastEmailHtml({
          title: subject,
          message,
          actionText,
          actionUrl,
          unsubscribeUrl,
        });

        const res = await sendEmail({
          to: cleanEmail,
          subject,
          html,
          unsubscribeUrl,
        });
        results.push(res);
      }

      return NextResponse.json({
        success: true,
        sentCount: results.filter((r) => r.success).length,
        skippedUnsubscribedCount,
        total: recipients.length,
      });
    }

    const singleRecipient = recipients[0];
    if (await isEmailUnsubscribed(singleRecipient)) {
      return NextResponse.json(
        {
          error: `${singleRecipient} has unsubscribed from broadcast emails.`,
          skippedUnsubscribedCount: 1,
        },
        { status: 400 }
      );
    }

    const unsubscribeUrl = getUnsubscribeUrl(singleRecipient);
    const html = await getBroadcastEmailHtml({
      title: subject,
      message,
      actionText,
      actionUrl,
      unsubscribeUrl,
    });

    const result = await sendEmail({
      to: singleRecipient,
      subject,
      html,
      unsubscribeUrl,
    });

    if (!result.success) {
      return NextResponse.json(
        { error: result.error || "Failed to send email" },
        { status: 502 }
      );
    }

    return NextResponse.json({
      success: true,
      messageId: result.messageId,
      simulated: result.simulated,
    });
  } catch (error: any) {
    console.error("[Admin Email API] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
