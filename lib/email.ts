import * as React from "react";
import { render } from "@react-email/render";
import { WelcomeEmail } from "@/emails/WelcomeEmail";
import { UpgradeEmail } from "@/emails/UpgradeEmail";
import { BroadcastEmail } from "@/emails/BroadcastEmail";
import { getUnsubscribeUrl } from "@/lib/email-unsubscribe";

/**
 * Sendly API Email Service
 * Proofa Transactional & Customer Engagement Infrastructure
 *
 * Documentation: https://developer.sendlyai.com
 * Endpoint: https://api.sendlyai.com/v1/messages
 */

const SENDLY_API_URL =
  process.env.SENDLY_API_URL || "https://api.sendlyai.com/v1/messages";
const SENDLY_API_KEY = process.env.SENDLY_API_KEY;
const DEFAULT_FROM_EMAIL =
  process.env.SENDLY_FROM_EMAIL || "Proofa <hello@proofa.ng>";

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  from?: string;
  replyTo?: string;
  unsubscribeUrl?: string;
}

export interface SendEmailResult {
  success: boolean;
  messageId?: string;
  error?: string;
  simulated?: boolean;
}

/**
 * Send an email using the Sendly REST API.
 * If SENDLY_API_KEY is not configured, logs the message and returns a simulated success in dev.
 */
export async function sendEmail({
  to,
  subject,
  html,
  text,
  from = DEFAULT_FROM_EMAIL,
  replyTo,
  unsubscribeUrl,
}: SendEmailOptions): Promise<SendEmailResult> {
  const recipients = Array.isArray(to) ? to : [to];

  if (!SENDLY_API_KEY) {
    console.warn(
      "[Sendly] SENDLY_API_KEY is not set. Simulating email dispatch to:",
      recipients.join(", "),
      "Subject:",
      subject
    );
    return {
      success: true,
      messageId: `sim_${Date.now()}`,
      simulated: true,
    };
  }

  try {
    const payload = {
      channel: "email",
      to: recipients,
      from,
      subject,
      html,
      text: text || html.replace(/<[^>]*>?/gm, ""),
      ...(replyTo ? { reply_to: replyTo } : {}),
      ...(unsubscribeUrl
        ? {
            headers: {
              "List-Unsubscribe": `<${unsubscribeUrl}>`,
              "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
            },
          }
        : {}),
    };

    const response = await fetch(SENDLY_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${SENDLY_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      console.error("[Sendly] Dispatch failed:", response.status, data);
      return {
        success: false,
        error: data.message || `Sendly returned HTTP ${response.status}`,
      };
    }

    return {
      success: true,
      messageId: data.id || data.message_id || `msg_${Date.now()}`,
    };
  } catch (error: any) {
    console.error("[Sendly] Network exception:", error);
    return {
      success: false,
      error: error.message || "Failed to contact Sendly API",
    };
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// React Email Renderers
// ─────────────────────────────────────────────────────────────────────────────

/**
 * Generates responsive HTML for Proofa Welcome on Signup
 */
export async function getWelcomeEmailHtml({
  businessName,
  unsubscribeUrl,
}: {
  businessName?: string;
  email?: string;
  unsubscribeUrl?: string;
}): Promise<string> {
  return render(
    React.createElement(WelcomeEmail, { businessName, unsubscribeUrl })
  );
}

/**
 * Generates responsive HTML for Plan Upgrade Confirmation (Pro & Business)
 */
export async function getUpgradeEmailHtml({
  businessName,
  plan,
  amount,
  currency,
  unsubscribeUrl,
}: {
  businessName?: string;
  plan: string;
  amount: string;
  currency: string;
  unsubscribeUrl?: string;
}): Promise<string> {
  return render(
    React.createElement(UpgradeEmail, {
      businessName,
      plan,
      amount,
      currency,
      unsubscribeUrl,
    })
  );
}

/**
 * Generates custom HTML for Admin CRM / Founder outreach
 */
export async function getBroadcastEmailHtml({
  title,
  message,
  actionText,
  actionUrl,
  unsubscribeUrl,
}: {
  title: string;
  message: string;
  actionText?: string;
  actionUrl?: string;
  unsubscribeUrl?: string;
}): Promise<string> {
  return render(
    React.createElement(BroadcastEmail, {
      title,
      message,
      actionText,
      actionUrl,
      unsubscribeUrl,
    })
  );
}

/**
 * Convenience helper to send the welcome email
 */
export async function sendWelcomeEmail(to: string, businessName?: string) {
  const unsubscribeUrl = getUnsubscribeUrl(to);
  const html = await getWelcomeEmailHtml({
    businessName,
    email: to,
    unsubscribeUrl,
  });
  return await sendEmail({
    to,
    subject: `Welcome to Proofa${businessName ? `, ${businessName}` : ""}! 🧾`,
    html,
    unsubscribeUrl,
  });
}

/**
 * Convenience helper to send subscription upgrade email
 */
export async function sendUpgradeEmail(
  to: string,
  plan: string,
  amount: string,
  currency: string,
  businessName?: string
) {
  const html = await getUpgradeEmailHtml({ businessName, plan, amount, currency });
  return await sendEmail({
    to,
    subject: `Your Proofa ${plan.toUpperCase()} plan is now active! 🎉`,
    html,
  });
}
