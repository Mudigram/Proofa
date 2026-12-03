import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("@/lib/supabase", () => ({
  supabase: {},
  supabaseAdmin: {
    from: () => ({
      upsert: async () => ({ error: null }),
      select: () => ({
        eq: () => ({
          maybeSingle: async () => ({ data: null, error: null }),
        }),
      }),
    }),
  },
}));

import {
  createUnsubscribeToken,
  verifyUnsubscribeToken,
  getUnsubscribeUrl,
} from "@/lib/email-unsubscribe";
import { getBroadcastEmailHtml, getWelcomeEmailHtml } from "@/lib/email";

describe("email unsubscribe tokens", () => {
  beforeEach(() => {
    process.env.EMAIL_UNSUBSCRIBE_SECRET = "test_secret_key";
  });

  it("verifies a valid token regardless of email casing or whitespace", () => {
    const token = createUnsubscribeToken("Seller@Proofa.ng");
    expect(verifyUnsubscribeToken("  seller@proofa.ng ", token)).toBe(true);
  });

  it("rejects a tampered token or mismatched email", () => {
    const token = createUnsubscribeToken("seller@proofa.ng");
    expect(verifyUnsubscribeToken("other@proofa.ng", token)).toBe(false);
    expect(verifyUnsubscribeToken("seller@proofa.ng", "tampered")).toBe(false);
  });

  it("builds a signed /unsubscribe URL", () => {
    const url = getUnsubscribeUrl("seller@proofa.ng");
    expect(url).toContain("/unsubscribe?");
    expect(url).toContain("email=seller%40proofa.ng");
    expect(url).toContain("token=");
  });
});

describe("React Email templates", () => {
  it("renders BroadcastEmail with title, paragraphs, CTA, and unsubscribe link", async () => {
    const html = await getBroadcastEmailHtml({
      title: "Own your brand on Proofa",
      message: "First paragraph.\n\nSecond paragraph.",
      actionText: "Create Receipt",
      actionUrl: "https://www.proofa.ng/receipt",
      unsubscribeUrl: "https://www.proofa.ng/unsubscribe?email=a%40b.com&token=123",
    });

    expect(html).toContain("PROOFA");
    expect(html).toContain("Own your brand on Proofa");
    expect(html).toContain("First paragraph.");
    expect(html).toContain("Second paragraph.");
    expect(html).toContain("Create Receipt");
    expect(html).toContain("https://www.proofa.ng/receipt");
    expect(html).toContain("Unsubscribe");
    expect(html).toContain("https://www.proofa.ng/unsubscribe?email=a%40b.com&amp;token=123");
  });

  it("renders WelcomeEmail with business name and unsubscribe link", async () => {
    const html = await getWelcomeEmailHtml({
      businessName: "Lagos Couture",
      unsubscribeUrl: "https://www.proofa.ng/unsubscribe?email=a%40b.com&token=123",
    });

    expect(html).toContain("Welcome to Proofa, Lagos Couture!");
    expect(html).toContain("Create Your First Receipt");
    expect(html).toContain("Unsubscribe");
  });
});
