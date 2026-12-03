import crypto from "crypto";
import fs from "fs";
import path from "path";
import { supabaseAdmin } from "@/lib/supabase";

const UNSUBSCRIBE_FILE_PATH = path.join(
  process.cwd(),
  ".next",
  "cache",
  "email_unsubscribes.json"
);

function getUnsubscribeSecret(): string {
  return (
    process.env.EMAIL_UNSUBSCRIBE_SECRET ||
    process.env.ADMIN_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    "proofa_unsubscribe_fallback_secret"
  );
}

/**
 * Normalize an email address for consistent token & storage checks.
 */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Create an HMAC-SHA256 signature for a given email address.
 */
export function createUnsubscribeToken(email: string): string {
  const normalized = normalizeEmail(email);
  return crypto
    .createHmac("sha256", getUnsubscribeSecret())
    .update(normalized)
    .digest("hex");
}

/**
 * Verify an unsubscribe token in constant time.
 */
export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token) return false;
  const expected = createUnsubscribeToken(email);
  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(token.trim(), "utf8");
  if (expectedBuf.length !== actualBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

/**
 * Build a signed one-click unsubscribe URL for a recipient.
 */
export function getUnsubscribeUrl(email: string): string {
  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://www.proofa.ng"
  ).replace(/\/+$/, "");
  const normalized = normalizeEmail(email);
  const token = createUnsubscribeToken(normalized);
  const params = new URLSearchParams({
    email: normalized,
    token,
  });
  return `${baseUrl}/unsubscribe?${params.toString()}`;
}

function readLocalUnsubscribes(): Set<string> {
  try {
    if (!fs.existsSync(UNSUBSCRIBE_FILE_PATH)) return new Set();
    const raw = fs.readFileSync(UNSUBSCRIBE_FILE_PATH, "utf8");
    const list = JSON.parse(raw);
    return new Set(Array.isArray(list) ? list.map(normalizeEmail) : []);
  } catch {
    return new Set();
  }
}

function writeLocalUnsubscribe(email: string): void {
  try {
    const dir = path.dirname(UNSUBSCRIBE_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const existing = readLocalUnsubscribes();
    existing.add(normalizeEmail(email));
    fs.writeFileSync(
      UNSUBSCRIBE_FILE_PATH,
      JSON.stringify(Array.from(existing), null, 2),
      "utf8"
    );
  } catch (err) {
    console.warn("[Unsubscribe] Failed writing local cache:", err);
  }
}

/**
 * Record an email address as unsubscribed from Proofa marketing/broadcast emails.
 * Stores in Supabase `email_unsubscribes` (if table exists) and local cache fallback.
 */
export async function recordUnsubscribe(email: string): Promise<void> {
  const normalized = normalizeEmail(email);
  writeLocalUnsubscribe(normalized);

  try {
    const { error } = await supabaseAdmin.from("email_unsubscribes").upsert(
      {
        email: normalized,
        unsubscribed_at: new Date().toISOString(),
      },
      { onConflict: "email" }
    );
    if (error) {
      console.warn("[Unsubscribe] Supabase upsert notice:", error.message);
    }
  } catch (err) {
    console.warn("[Unsubscribe] Supabase fallback:", err);
  }
}

/**
 * Check whether an email address has unsubscribed from marketing/broadcast emails.
 */
export async function isEmailUnsubscribed(email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);

  if (readLocalUnsubscribes().has(normalized)) {
    return true;
  }

  try {
    const { data, error } = await supabaseAdmin
      .from("email_unsubscribes")
      .select("email")
      .eq("email", normalized)
      .maybeSingle();

    if (!error && data?.email) {
      return true;
    }
  } catch {
    // Table may not exist yet; local cache already checked
  }

  return false;
}
