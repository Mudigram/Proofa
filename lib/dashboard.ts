/**
 * lib/dashboard.ts
 *
 * All Supabase queries for the Business/Pro dashboard.
 * activityLimit param controls how many activity items to fetch
 * (10 for Pro, 20 for Business).
 */
import { supabase } from "@/lib/supabase";
import {
    DashboardPeriod,
    DashboardMetrics,
    DailyRevenue,
    ActivityItem,
    DashboardData,
    DocumentType
} from "@/lib/types";

// ─── Date range helpers ───────────────────────────────────────────────────────

export interface DateRange {
    from: string;
    to: string;
    label: string;
}

export function getDateRange(period: DashboardPeriod): DateRange {
    const now = new Date();
    const pad = (d: Date) => d.toISOString();

    switch (period) {
        case "today": {
            const from = new Date(now); from.setHours(0, 0, 0, 0);
            return { from: pad(from), to: pad(now), label: "Today" };
        }
        case "week": {
            const from = new Date(now); from.setDate(now.getDate() - 6); from.setHours(0, 0, 0, 0);
            return { from: pad(from), to: pad(now), label: "Last 7 days" };
        }
        case "month": {
            const from = new Date(now.getFullYear(), now.getMonth(), 1);
            return { from: pad(from), to: pad(now), label: "This month" };
        }
        case "year": {
            const from = new Date(now.getFullYear(), 0, 1);
            return { from: pad(from), to: pad(now), label: "This year" };
        }
    }
}

function getPreviousRange(period: DashboardPeriod): DateRange {
    const now = new Date();
    const pad = (d: Date) => d.toISOString();

    switch (period) {
        case "today": {
            const from = new Date(now); from.setDate(now.getDate() - 1); from.setHours(0, 0, 0, 0);
            const to = new Date(now); to.setDate(now.getDate() - 1); to.setHours(23, 59, 59, 999);
            return { from: pad(from), to: pad(to), label: "Yesterday" };
        }
        case "week": {
            const from = new Date(now); from.setDate(now.getDate() - 13); from.setHours(0, 0, 0, 0);
            const to = new Date(now); to.setDate(now.getDate() - 7);
            return { from: pad(from), to: pad(to), label: "Previous 7 days" };
        }
        case "month": {
            const from = new Date(now.getFullYear(), now.getMonth() - 1, 1);
            const to = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
            return { from: pad(from), to: pad(to), label: "Last month" };
        }
        case "year": {
            const from = new Date(now.getFullYear() - 1, 0, 1);
            const to = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59);
            return { from: pad(from), to: pad(to), label: "Last year" };
        }
    }
}

const pct = (curr: number, prev: number): number | null => {
    if (prev === 0) return null;
    return Math.round(((curr - prev) / prev) * 100);
};

// ─── Queries ──────────────────────────────────────────────────────────────────

async function fetchMetrics(
    ownerId: string,
    range: DateRange,
    prevRange: DateRange,
    currency: string
): Promise<DashboardMetrics> {
    const { data: curr } = await supabase
        .from("documents")
        .select("amount, type")
        .eq("owner_id", ownerId)
        .eq("currency", currency)
        .is("deleted_at", null)
        .gte("created_at", range.from)
        .lte("created_at", range.to);

    const { data: prev } = await supabase
        .from("documents")
        .select("amount")
        .eq("owner_id", ownerId)
        .eq("currency", currency)
        .is("deleted_at", null)
        .gte("created_at", prevRange.from)
        .lte("created_at", prevRange.to);

    const currDocs = curr ?? [];
    const prevDocs = prev ?? [];
    const totalRevenue = currDocs.reduce((s, d) => s + Number(d.amount), 0);
    const prevRevenue = prevDocs.reduce((s, d) => s + Number(d.amount), 0);
    const totalDocs = currDocs.length;
    const prevDocCount = prevDocs.length;

    const typeCounts = currDocs.reduce<Record<string, number>>((acc, d) => {
        acc[d.type] = (acc[d.type] ?? 0) + 1;
        return acc;
    }, {});
    const topDocType = (
        Object.entries(typeCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null
    ) as DocumentType | null;

    return {
        totalRevenue,
        totalDocs,
        avgDocValue: totalDocs > 0 ? Math.round(totalRevenue / totalDocs) : 0,
        topDocType,
        periodLabel: range.label,
        currency,
        revenueChange: pct(totalRevenue, prevRevenue),
        docCountChange: pct(totalDocs, prevDocCount),
    };
}

async function fetchChartData(
    ownerId: string,
    range: DateRange,
    currency: string
): Promise<DailyRevenue[]> {
    try {
        const { data, error } = await supabase
            .from("v_daily_revenue")
            .select("day, currency, doc_count, total_amount, type")
            .eq("owner_id", ownerId)
            .eq("currency", currency)
            .gte("day", range.from.split("T")[0])
            .lte("day", range.to.split("T")[0])
            .order("day", { ascending: true });

        if (!error && data && data.length > 0) {
            return data.map(row => ({
                day: row.day,
                currency: row.currency,
                docCount: Number(row.doc_count),
                totalAmount: Number(row.total_amount),
                type: row.type as DocumentType,
            }));
        }
    } catch {
        // Fallback to querying raw documents table
    }

    // Direct fallback querying the `documents` table
    const { data: rawDocs, error: rawError } = await supabase
        .from("documents")
        .select("created_at, currency, amount, type")
        .eq("owner_id", ownerId)
        .eq("currency", currency)
        .is("deleted_at", null)
        .gte("created_at", range.from)
        .lte("created_at", range.to)
        .order("created_at", { ascending: true });

    if (rawError || !rawDocs || rawDocs.length === 0) return [];

    const grouped: Record<string, { day: string; currency: string; docCount: number; totalAmount: number; type: DocumentType }> = {};
    for (const doc of rawDocs) {
        const day = (doc.created_at || "").split("T")[0];
        if (!day) continue;
        const key = `${day}_${doc.type}`;
        if (!grouped[key]) {
            grouped[key] = {
                day,
                currency: doc.currency || currency,
                docCount: 0,
                totalAmount: 0,
                type: (doc.type as DocumentType) || "receipt",
            };
        }
        grouped[key].docCount += 1;
        grouped[key].totalAmount += Number(doc.amount) || 0;
    }

    return Object.values(grouped).sort((a, b) => a.day.localeCompare(b.day));
}

async function fetchActivity(
    ownerId: string,
    limit: number
): Promise<ActivityItem[]> {
    try {
        const { data, error } = await supabase
            .from("v_activity_log")
            .select("id, owner_id, created_by, creator_name, type, amount, currency, customer_name, template, created_at")
            .eq("owner_id", ownerId)
            .order("created_at", { ascending: false })
            .limit(limit);

        if (!error && data && data.length > 0) {
            return data.map(row => ({
                id: row.id,
                ownerId: row.owner_id,
                createdBy: row.created_by,
                creatorName: row.creator_name,
                type: row.type as DocumentType,
                amount: Number(row.amount),
                currency: row.currency,
                customerName: row.customer_name,
                template: row.template,
                createdAt: row.created_at,
            }));
        }
    } catch {
        // Fallback to querying raw documents table
    }

    // Direct fallback querying the `documents` table
    const { data: rawDocs, error: rawError } = await supabase
        .from("documents")
        .select("id, owner_id, created_by, type, amount, currency, customer_name, template, created_at")
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false })
        .limit(limit);

    if (rawError || !rawDocs) return [];

    return rawDocs.map(row => ({
        id: row.id,
        ownerId: row.owner_id,
        createdBy: row.created_by,
        creatorName: "Merchant / Staff",
        type: row.type as DocumentType,
        amount: Number(row.amount) || 0,
        currency: row.currency || "NGN",
        customerName: row.customer_name || "Walk-in Customer",
        template: row.template || "minimalist",
        createdAt: row.created_at,
    }));
}

/** Master fetch — activityLimit: 10 for Pro, 20 for Business */
export async function fetchDashboardData(
    ownerId: string,
    period: DashboardPeriod,
    currency = "NGN",
    activityLimit = 20
): Promise<DashboardData> {
    const range = getDateRange(period);
    const prevRange = getPreviousRange(period);

    const [metrics, chart, activity] = await Promise.all([
        fetchMetrics(ownerId, range, prevRange, currency),
        fetchChartData(ownerId, range, currency),
        fetchActivity(ownerId, activityLimit),
    ]);

    return { metrics, chart, activity };
}

/** Called by StorageUtils after every export for Pro + Business users */
export async function saveDocumentToCloud(params: {
    id?: string;
    ownerId: string;
    createdBy: string;
    type: string;
    template: string;
    amount: number;
    currency: string;
    customerName?: string;
    customerPhone?: string;
    data: unknown;
}): Promise<boolean> {
    const payload: Record<string, any> = {
        owner_id: params.ownerId,
        created_by: params.createdBy,
        type: params.type,
        template: params.template,
        amount: params.amount,
        currency: params.currency,
        customer_name: params.customerName ?? null,
        customer_phone: params.customerPhone ?? null,
        data: params.data,
    };

    if (params.id) {
        payload.id = params.id;
    }

    // 1. Try client-side direct upsert via Supabase client first
    try {
        const { error } = await supabase.from("documents").upsert(payload);
        if (!error) return true;
        console.warn("[Dashboard] Client direct save failed, trying API fallback:", error.message);
    } catch (e) {
        console.warn("[Dashboard] Client direct save threw, trying API fallback:", e);
    }

    // 2. Resilient fallback: server-side API endpoint with admin privileges
    // Handles team members, cross-account owner_id, and session refresh edge cases
    try {
        const session = (await supabase.auth.getSession()).data.session;
        const res = await fetch("/api/documents/save", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {}),
            },
            body: JSON.stringify(params),
        });
        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success) {
            return true;
        }
        console.error("[Dashboard] Cloud save API fallback failed:", json.error || res.statusText);
        return false;
    } catch (apiErr) {
        console.error("[Dashboard] Cloud save API request failed:", apiErr);
        return false;
    }
}

/** Soft deletes a document in Supabase by setting deleted_at timestamp */
export async function deleteCloudDocument(id: string, ownerId: string): Promise<boolean> {
    const { error } = await supabase
        .from("documents")
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", id)
        .eq("owner_id", ownerId);

    if (error) console.error("[Dashboard] Cloud delete failed:", error);
    return !error;
}

/** Fetches cloud documents for logged in users to sync history across devices */
export async function fetchCloudHistory(ownerId: string) {
    const { data, error } = await supabase
        .from("documents")
        .select("*")
        .eq("owner_id", ownerId)
        .is("deleted_at", null)
        .order("created_at", { ascending: false });

    if (error || !data) return [];

    return data.map((doc: any) => ({
        id: doc.id,
        type: doc.type,
        template: doc.template,
        createdAt: doc.created_at,
        updatedAt: doc.updated_at || doc.created_at,
        data: doc.data || {},
    }));
}