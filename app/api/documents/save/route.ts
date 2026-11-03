import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";

export const dynamic = "force-dynamic";

/**
 * POST /api/documents/save
 *
 * Resilient server-side document saving for Pro and Business users.
 * Bypasses client-side RLS restrictions that block team members / staff
 * saving documents under their business owner ID, and ensures payload
 * adheres strictly to the `documents` schema (no `updated_at` column error).
 */
export async function POST(req: Request) {
    try {
        const body = await req.json().catch(() => null);
        if (!body) {
            return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
        }

        const {
            id,
            ownerId,
            createdBy,
            type,
            template,
            amount,
            currency,
            customerName,
            customerPhone,
            data,
        } = body;

        if (!ownerId || !type) {
            return NextResponse.json(
                { error: "Missing required fields: ownerId and type are required" },
                { status: 400 }
            );
        }

        // Validate caller session if Authorization bearer token is provided
        const authHeader = req.headers.get("authorization");
        let authenticatedUserId: string | null = null;
        if (authHeader && authHeader.startsWith("Bearer ")) {
            const token = authHeader.replace("Bearer ", "").trim();
            const { data: userData } = await supabaseAdmin.auth.getUser(token);
            authenticatedUserId = userData?.user?.id ?? null;
        }

        // Prepare payload strictly matching `documents` schema columns:
        // id, owner_id, created_by, type, template, amount, currency, customer_name, customer_phone, data
        const payload: Record<string, any> = {
            owner_id: ownerId,
            created_by: createdBy || authenticatedUserId || ownerId,
            type: String(type).toLowerCase(),
            template: template || "minimalist",
            amount: Number(amount) || 0,
            currency: currency || "NGN",
            customer_name: customerName ?? null,
            customer_phone: customerPhone ?? null,
            data: data || {},
        };

        if (id) {
            payload.id = id;
        }

        const { data: savedDoc, error: saveError } = await supabaseAdmin
            .from("documents")
            .upsert(payload)
            .select()
            .single();

        if (saveError) {
            console.error("[/api/documents/save] Upsert error:", saveError);
            return NextResponse.json({ error: saveError.message }, { status: 500 });
        }

        return NextResponse.json({ success: true, document: savedDoc });
    } catch (err: any) {
        console.error("[/api/documents/save] Unexpected error:", err);
        return NextResponse.json(
            { error: err?.message || "Internal server error" },
            { status: 500 }
        );
    }
}
