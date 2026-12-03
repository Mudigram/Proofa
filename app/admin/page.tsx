"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useToast } from "@/components/ui/Toast";

// ── Types ────────────────────────────────────────────────────────────────────

interface UserRecord {
    id: string;
    email: string;
    name: string | null;
    businessName: string | null;
    plan: "free" | "pro" | "business" | string;
    subscriptionStatus: string;
    createdAt: string;
    lastSignInAt: string | null;
    docCount: number;
    totalVolume: number;
    latestDoc: string | null;
}

export interface ShadowLead {
    id: string;
    userId: string | null;
    businessName: string;
    contactPhone: string | null;
    contactEmail: string | null;
    devicePlatform: string;
    isPWA: boolean;
    totalDocs: number;
    receiptCount: number;
    invoiceCount: number;
    orderCount: number;
    totalVolumeNGN: number;
    totalVolumeUSD: number;
    topItems: string[];
    featureTags: string[];
    firstSeenAt: string;
    lastActiveAt: string;
    lastEvent: string;
}

interface StatsData {
    totalUsers: number;
    newUsers7d: number;
    newUsers30d: number;
    planCounts: {
        free: number;
        pro: number;
        business: number;
    };
    estimatedMRR: number;
    totalDocs: number;
    docTypeCounts: {
        receipt: number;
        invoice: number;
        order: number;
    };
    totalVolumeNGN: number;
    totalVolumeUSD: number;
    shadowMerchantsCount?: number;
    shadowTotalVolumeNGN?: number;
    shadowLeadsWithPhone?: number;
    shadowHighVolumeCount?: number;
    shadowBrandConsciousCount?: number;
}

type TabType = "users" | "shadow" | "insights" | "outreach";
type SortOption = "newest" | "oldest" | "most_docs" | "highest_volume";

export default function AdminPage() {
    const { showToast } = useToast();

    // Auth & Loading
    const [adminKey, setAdminKey] = useState("");
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(false);

    // Data
    const [stats, setStats] = useState<StatsData | null>(null);
    const [users, setUsers] = useState<UserRecord[]>([]);
    const [shadowLeads, setShadowLeads] = useState<ShadowLead[]>([]);
    const [lastRefreshed, setLastRefreshed] = useState<Date | null>(null);

    // UI State
    const [activeTab, setActiveTab] = useState<TabType>("users");
    const [searchQuery, setSearchQuery] = useState("");
    const [planFilter, setPlanFilter] = useState<"all" | "paid" | "free">("all");
    const [shadowTagFilter, setShadowTagFilter] = useState<string>("all");
    const [sortBy, setSortBy] = useState<SortOption>("newest");
    const [selectedUser, setSelectedUser] = useState<UserRecord | null>(null);
    const [selectedShadow, setSelectedShadow] = useState<ShadowLead | null>(null);
    const [copiedKey, setCopiedKey] = useState<string | null>(null);

    // User Action & Inspection State
    const [isUpdatingPlan, setIsUpdatingPlan] = useState(false);
    const [userDocs, setUserDocs] = useState<any[] | null>(null);
    const [isLoadingDocs, setIsLoadingDocs] = useState(false);
    const [generatedResetLink, setGeneratedResetLink] = useState<string | null>(null);
    const [isGeneratingReset, setIsGeneratingReset] = useState(false);

    // Sendly Email Dispatcher State
    const [sendlyTo, setSendlyTo] = useState("");
    const [sendlySubject, setSendlySubject] = useState("Quick question from Proofa founder");
    const [sendlyMessage, setSendlyMessage] = useState(
        "Hi there,\n\nI noticed you recently started using Proofa to issue receipts for your business. I'm checking in personally to see how everything is going.\n\nAre you having any trouble sending receipts or saving your bank account details? If there's any feature you'd love to see next, just hit reply directly.\n\nBest,\nProofa Team"
    );
    const [sendlyActionText, setSendlyActionText] = useState("Open Proofa App →");
    const [sendlyActionUrl, setSendlyActionUrl] = useState("https://www.proofa.ng");
    const [isSendingEmail, setIsSendingEmail] = useState(false);
    const [showEmailPreview, setShowEmailPreview] = useState(true);
    const [previewViewport, setPreviewViewport] = useState<"desktop" | "mobile">("desktop");
    const [emailPreviewHtml, setEmailPreviewHtml] = useState("");
    const [isLoadingPreview, setIsLoadingPreview] = useState(false);

    // Inbound Mailbox State
    interface InboundItem {
        id: string;
        from: string;
        to: string;
        subject: string;
        text: string;
        html?: string;
        receivedAt: string;
        read: boolean;
    }
    const [inboundEmails, setInboundEmails] = useState<InboundItem[]>([]);
    const [isLoadingInbox, setIsLoadingInbox] = useState(false);

    const fetchInbox = useCallback(async (key: string) => {
        setIsLoadingInbox(true);
        try {
            const res = await fetch("/api/admin/email/inbox", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": key,
                },
                body: JSON.stringify({ adminKey: key }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                setInboundEmails(data.inbox || []);
            }
        } catch (e) {
            console.warn("Failed to fetch inbound emails:", e);
        } finally {
            setIsLoadingInbox(false);
        }
    }, []);

    const handleSendSendly = async () => {
        if (!sendlyTo.trim()) {
            showToast("Please enter recipient email(s)", "error");
            return;
        }
        if (!sendlySubject.trim() || !sendlyMessage.trim()) {
            showToast("Subject and message cannot be empty", "error");
            return;
        }

        setIsSendingEmail(true);
        try {
            const recipients = sendlyTo.split(",").map(e => e.trim()).filter(Boolean);
            const res = await fetch("/api/admin/email/send", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": adminKey,
                },
                body: JSON.stringify({
                    to: recipients.length === 1 ? recipients[0] : recipients,
                    subject: sendlySubject.trim(),
                    message: sendlyMessage.trim(),
                    actionText: sendlyActionText.trim() || undefined,
                    actionUrl: sendlyActionUrl.trim() || undefined,
                }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                const sentCount = typeof data.sentCount === "number" ? data.sentCount : recipients.length;
                const skipped = data.skippedUnsubscribedCount ? ` (${data.skippedUnsubscribedCount} unsubscribed skipped)` : "";
                showToast(`Email successfully dispatched via Sendly to ${sentCount} recipient(s)${skipped}!`, "success");
            } else {
                showToast(data.error || "Failed to dispatch email via Sendly", "error");
            }
        } catch {
            showToast("Network error contacting Sendly email service", "error");
        } finally {
            setIsSendingEmail(false);
        }
    };

    useEffect(() => {
        if (!isAuthenticated || !adminKey || !showEmailPreview) return;

        let cancelled = false;
        const timer = setTimeout(async () => {
            setIsLoadingPreview(true);
            try {
                const firstRecipient = sendlyTo.split(",")[0]?.trim();
                const res = await fetch("/api/admin/email/preview", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        "x-admin-key": adminKey,
                    },
                    body: JSON.stringify({
                        subject: sendlySubject.trim(),
                        message: sendlyMessage,
                        actionText: sendlyActionText.trim() || undefined,
                        actionUrl: sendlyActionUrl.trim() || undefined,
                        previewEmail: firstRecipient && firstRecipient.includes("@") ? firstRecipient : undefined,
                    }),
                });
                const data = await res.json();
                if (!cancelled && res.ok && data.html) {
                    setEmailPreviewHtml(data.html);
                }
            } catch {
                // Ignore transient preview errors while typing
            } finally {
                if (!cancelled) setIsLoadingPreview(false);
            }
        }, 250);

        return () => {
            cancelled = true;
            clearTimeout(timer);
        };
    }, [isAuthenticated, adminKey, showEmailPreview, sendlySubject, sendlyMessage, sendlyActionText, sendlyActionUrl, sendlyTo]);

    // ── Data Fetching ────────────────────────────────────────────────────────
    const fetchData = useCallback(async (key: string) => {
        setIsLoading(true);
        try {
            const res = await fetch("/api/admin/overview", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": key,
                },
                body: JSON.stringify({ adminKey: key }),
            });

            const data = await res.json();

            if (res.ok && data.success) {
                setStats(data.stats);
                setUsers(data.users || []);
                setShadowLeads(data.shadowLeads || []);
                setIsAuthenticated(true);
                setLastRefreshed(new Date());
                sessionStorage.setItem("proofa_admin_token", key);
                fetchInbox(key);
            } else {
                showToast(data.error || "Authentication failed", "error");
                sessionStorage.removeItem("proofa_admin_token");
                setIsAuthenticated(false);
            }
        } catch (error) {
            console.error("Admin fetch error:", error);
            showToast("Failed to retrieve admin telemetry", "error");
        } finally {
            setIsLoading(false);
        }
    }, [showToast]);

    useEffect(() => {
        const storedKey = sessionStorage.getItem("proofa_admin_token");
        if (storedKey) {
            setAdminKey(storedKey);
            fetchData(storedKey);
        }
    }, [fetchData]);

    const handleLogin = (e: React.FormEvent) => {
        e.preventDefault();
        if (!adminKey.trim()) return;
        fetchData(adminKey.trim());
    };

    const handleLogout = () => {
        sessionStorage.removeItem("proofa_admin_token");
        setAdminKey("");
        setIsAuthenticated(false);
        setStats(null);
        setUsers([]);
        setSelectedUser(null);
        setSelectedShadow(null);
        showToast("Session terminated", "info");
    };

    // ── Export CSV Helper ────────────────────────────────────────────────────
    const exportCSV = () => {
        if (!users.length) return;
        const headers = ["ID", "Email", "Business Name", "Plan", "Status", "Docs Created", "Volume (NGN)", "Joined Date", "Last Active"];
        const rows = users.map(u => [
            u.id,
            `"${u.email}"`,
            `"${u.businessName || u.name || ''}"`,
            u.plan,
            u.subscriptionStatus,
            u.docCount,
            u.totalVolume,
            `"${u.createdAt}"`,
            `"${u.lastSignInAt || ''}"`,
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `proofa_customers_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Customer database exported to CSV", "success");
    };

    // ── Export Shadow Leads CSV ──────────────────────────────────────────────
    const exportShadowCSV = () => {
        if (!shadowLeads.length) return;
        const headers = ["Shadow ID", "Business Name", "Contact Phone", "Platform", "PWA", "Docs Count", "Volume (NGN)", "Top Items", "Tags", "First Seen", "Last Active"];
        const rows = shadowLeads.map(s => [
            s.id,
            `"${s.businessName || 'Anonymous'}"`,
            `"${s.contactPhone || ''}"`,
            s.devicePlatform,
            s.isPWA ? "Yes" : "No",
            s.totalDocs,
            s.totalVolumeNGN,
            `"${(s.topItems || []).join('; ')}"`,
            `"${(s.featureTags || []).join('; ')}"`,
            `"${s.firstSeenAt}"`,
            `"${s.lastActiveAt}"`,
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `proofa_shadow_leads_${new Date().toISOString().split("T")[0]}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        showToast("Shadow leads database exported to CSV", "success");
    };

    // ── Copy Helper ──────────────────────────────────────────────────────────
    const copyToClipboard = (text: string, id: string, message = "Copied to clipboard") => {
        navigator.clipboard.writeText(text);
        setCopiedKey(id);
        showToast(message, "success");
        setTimeout(() => setCopiedKey(null), 2000);
    };

    // ── Admin User Action Handlers ───────────────────────────────────────────
    const handleUpdateUserPlan = async (
        userId: string,
        targetPlan: "free" | "pro" | "business",
        status: "active" | "trialing" | "inactive",
        durationDays: number | null
    ) => {
        setIsUpdatingPlan(true);
        try {
            const res = await fetch("/api/admin/user/manage", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": adminKey,
                },
                body: JSON.stringify({
                    action: "update_plan",
                    userId,
                    plan: targetPlan,
                    status,
                    durationDays,
                }),
            });
            const data = await res.json();
            if (!res.ok || data.error) {
                showToast(data.error || "Failed to update user plan", "error");
                return;
            }

            // Update local users array
            setUsers((prev) =>
                prev.map((u) =>
                    u.id === userId
                        ? { ...u, plan: targetPlan, subscriptionStatus: status }
                        : u
                )
            );

            // Update selected user
            if (selectedUser && selectedUser.id === userId) {
                setSelectedUser({
                    ...selectedUser,
                    plan: targetPlan,
                    subscriptionStatus: status,
                });
            }

            showToast(data.message || `Account plan updated to ${targetPlan.toUpperCase()}`, "success");
        } catch (err: any) {
            console.error("Failed to update user plan:", err);
            showToast("Network error updating plan", "error");
        } finally {
            setIsUpdatingPlan(false);
        }
    };

    const handleGeneratePasswordReset = async (email: string) => {
        setIsGeneratingReset(true);
        try {
            const res = await fetch("/api/admin/user/manage", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": adminKey,
                },
                body: JSON.stringify({
                    action: "reset_password",
                    email,
                }),
            });
            const data = await res.json();
            if (!res.ok || data.error) {
                showToast(data.error || "Failed to generate password reset", "error");
                return;
            }

            if (data.recoveryUrl) {
                setGeneratedResetLink(data.recoveryUrl);
                navigator.clipboard.writeText(data.recoveryUrl);
                showToast("Password recovery link generated & copied to clipboard!", "success");
            } else {
                showToast("Password reset email sent to user", "success");
            }
        } catch (err: any) {
            console.error("Failed to reset password:", err);
            showToast("Network error generating reset link", "error");
        } finally {
            setIsGeneratingReset(false);
        }
    };

    const handleFetchUserDocs = async (userId: string) => {
        setIsLoadingDocs(true);
        try {
            const res = await fetch("/api/admin/user/manage", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-admin-key": adminKey,
                },
                body: JSON.stringify({
                    action: "fetch_user_docs",
                    userId,
                }),
            });
            const data = await res.json();
            if (!res.ok || data.error) {
                showToast(data.error || "Failed to load user documents", "error");
                return;
            }
            setUserDocs(data.documents || []);
        } catch (err: any) {
            console.error("Failed to fetch user documents:", err);
            showToast("Network error fetching documents", "error");
        } finally {
            setIsLoadingDocs(false);
        }
    };

    // ── Filtered & Sorted Users ──────────────────────────────────────────────
    const filteredUsers = useMemo(() => {
        return users
            .filter(u => {
                const isPaid = u.plan === "pro" || u.plan === "business";
                if (planFilter === "paid" && !isPaid) return false;
                if (planFilter === "free" && isPaid) return false;

                if (!searchQuery.trim()) return true;
                const q = searchQuery.toLowerCase().trim();
                return (
                    u.email.toLowerCase().includes(q) ||
                    (u.businessName && u.businessName.toLowerCase().includes(q)) ||
                    (u.name && u.name.toLowerCase().includes(q)) ||
                    u.id.toLowerCase().includes(q)
                );
            })
            .sort((a, b) => {
                if (sortBy === "newest") return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
                if (sortBy === "oldest") return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                if (sortBy === "most_docs") return b.docCount - a.docCount;
                if (sortBy === "highest_volume") return b.totalVolume - a.totalVolume;
                return 0;
            });
    }, [users, planFilter, searchQuery, sortBy]);

    // ── Filtered & Sorted Shadow Leads ───────────────────────────────────────
    const filteredShadowLeads = useMemo(() => {
        return shadowLeads
            .filter(s => {
                if (shadowTagFilter === "with_phone" && !s.contactPhone) return false;
                if (shadowTagFilter === "high_volume" && s.totalVolumeNGN < 100000) return false;
                if (shadowTagFilter === "brand" && !s.featureTags.includes("Brand Conscious")) return false;
                if (shadowTagFilter === "invoice" && !s.featureTags.includes("Invoicing Focus")) return false;
                if (shadowTagFilter === "frequent" && s.totalDocs < 3) return false;

                if (!searchQuery.trim()) return true;
                const q = searchQuery.toLowerCase().trim();
                return (
                    s.businessName.toLowerCase().includes(q) ||
                    (s.contactPhone && s.contactPhone.toLowerCase().includes(q)) ||
                    s.id.toLowerCase().includes(q) ||
                    s.topItems.some(i => i.toLowerCase().includes(q)) ||
                    s.featureTags.some(t => t.toLowerCase().includes(q))
                );
            })
            .sort((a, b) => {
                if (sortBy === "newest") return new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime();
                if (sortBy === "oldest") return new Date(a.firstSeenAt).getTime() - new Date(b.firstSeenAt).getTime();
                if (sortBy === "most_docs") return b.totalDocs - a.totalDocs;
                if (sortBy === "highest_volume") return b.totalVolumeNGN - a.totalVolumeNGN;
                return 0;
            });
    }, [shadowLeads, shadowTagFilter, searchQuery, sortBy]);

    // ── Authentication Screen (Minimalist Slate) ─────────────────────────────
    if (!isAuthenticated) {
        return (
            <div className="min-h-screen bg-[#FBFBFA] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#EAEAEA] flex flex-col justify-between p-6 sm:p-12 font-sans selection:bg-[#EAEAEA] dark:selection:bg-[#222]">
                <div className="flex items-center justify-between border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-4">
                    <span className="font-mono text-xs tracking-widest text-[#787774] uppercase">
                        PROOFA INTERNAL // ACCESS GATEWAY
                    </span>
                    <Link href="/" className="font-mono text-xs text-[#787774] hover:text-[#111] dark:hover:text-white transition-colors">
                        ← PROOFA.NG
                    </Link>
                </div>

                <div className="max-w-md w-full mx-auto my-auto py-12">
                    <div className="border border-[#EAEAEA] dark:border-[#1F1F1F] bg-white dark:bg-[#141414] p-8 sm:p-10 rounded-lg">
                        <div className="mb-8">
                            <span className="inline-block px-2.5 py-1 rounded text-[10px] font-mono tracking-widest uppercase bg-[#EDF3EC] dark:bg-[#152617] text-[#346538] dark:text-[#86EFAC] mb-3">
                                SECURE TELEMETRY
                            </span>
                            <h1 className="text-2xl font-bold tracking-tight text-[#111] dark:text-[#FFF]">
                                System Terminal
                            </h1>
                            <p className="text-xs text-[#787774] mt-1.5 leading-relaxed">
                                Enter administrative passkey to authenticate session and access customer operations.
                            </p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-4">
                            <div>
                                <label className="block text-[11px] font-mono text-[#787774] uppercase tracking-wider mb-2">
                                    ACCESS_KEY
                                </label>
                                <input
                                    type="password"
                                    placeholder="••••••••••••••••"
                                    value={adminKey}
                                    onChange={(e) => setAdminKey(e.target.value)}
                                    className="w-full bg-[#F7F6F3] dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] rounded px-3.5 py-2.5 text-xs font-mono tracking-widest text-[#111] dark:text-white focus:outline-none focus:border-[#111] dark:focus:border-white transition-colors"
                                    autoFocus
                                />
                            </div>

                            <button
                                type="submit"
                                disabled={isLoading}
                                className="w-full bg-[#111111] hover:bg-[#333333] dark:bg-[#EEEEEE] dark:hover:bg-[#CCCCCC] dark:text-[#111] text-white text-xs font-medium py-3 rounded active:scale-[0.98] transition-all disabled:opacity-50"
                            >
                                {isLoading ? "VERIFYING..." : "AUTHENTICATE"}
                            </button>
                        </form>
                    </div>
                </div>

                <div className="text-center border-t border-[#EAEAEA] dark:border-[#1F1F1F] pt-4">
                    <span className="font-mono text-[10px] text-[#A1A1AA]">
                        PROOFA TECHNOLOGIES LTD · CONFIDENTIAL & PROPRIETARY
                    </span>
                </div>
            </div>
        );
    }

    // ── Main Admin Panel View ────────────────────────────────────────────────
    return (
        <div className="min-h-screen bg-[#FBFBFA] dark:bg-[#0C0C0C] text-[#111111] dark:text-[#EAEAEA] font-sans selection:bg-[#EAEAEA] dark:selection:bg-[#222]">
            {/* Top Workspace Bar */}
            <header className="sticky top-0 z-40 bg-white/90 dark:bg-[#121212]/90 backdrop-blur-md border-b border-[#EAEAEA] dark:border-[#1F1F1F] px-6 lg:px-12 py-3.5 transition-colors">
                <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                        <Link href="/" className="font-bold text-sm tracking-tight text-[#111] dark:text-white flex items-center gap-2">
                            <span className="w-2.5 h-2.5 rounded-full bg-[#e8590c] inline-block" />
                            Proofa Terminal
                        </Link>
                        <span className="hidden sm:inline-block text-[#D4D4D8] dark:text-[#333]">/</span>
                        <span className="hidden sm:inline-block font-mono text-[11px] text-[#787774] tracking-wider uppercase">
                            Overview & Customer Registry
                        </span>
                    </div>

                    <div className="flex items-center gap-3">
                        {lastRefreshed && (
                            <span className="hidden md:inline-block font-mono text-[11px] text-[#787774]">
                                SYNC: {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                            </span>
                        )}

                        <button
                            onClick={() => fetchData(adminKey)}
                            disabled={isLoading}
                            className="border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1F1F1F] text-[#111] dark:text-white px-3 py-1.5 rounded text-xs font-mono transition-colors active:scale-[0.98]"
                        >
                            {isLoading ? "SYNCING..." : "REFRESH"}
                        </button>

                        <button
                            onClick={handleLogout}
                            className="bg-[#FDEBEC] dark:bg-[#2D1618] hover:bg-[#FCD8DA] text-[#9F2F2D] dark:text-[#F87171] px-3 py-1.5 rounded text-xs font-mono transition-colors active:scale-[0.98]"
                        >
                            LOCK
                        </button>
                    </div>
                </div>
            </header>

            {/* Main Content Area */}
            <main className="max-w-7xl mx-auto px-6 lg:px-12 py-8 space-y-8">

                {/* Header Title & Tab Navigation */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-6">
                    <div>
                        <div className="flex items-center gap-2 mb-1.5">
                            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#346538] dark:bg-[#86EFAC]" />
                            <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase">
                                PRODUCTION CLUSTER // ONLINE
                            </span>
                        </div>
                        <h1 className="text-3xl font-extrabold tracking-tight text-[#111] dark:text-white">
                            Executive Telemetry
                        </h1>
                    </div>

                    {/* Tabs */}
                    <div className="flex items-center gap-1 border border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#161616] p-1 rounded-md">
                        <button
                            onClick={() => setActiveTab("users")}
                            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                                activeTab === "users"
                                    ? "bg-white dark:bg-[#222] text-[#111] dark:text-white shadow-sm"
                                    : "text-[#787774] hover:text-[#111] dark:hover:text-white"
                            }`}
                        >
                            Registered ({users.length})
                        </button>
                        <button
                            onClick={() => setActiveTab("shadow")}
                            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors flex items-center gap-1.5 ${
                                activeTab === "shadow"
                                    ? "bg-white dark:bg-[#222] text-[#111] dark:text-white shadow-sm"
                                    : "text-[#787774] hover:text-[#111] dark:hover:text-white"
                            }`}
                        >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#e8590c] inline-block animate-pulse" />
                            Shadow Leads ({shadowLeads.length})
                        </button>
                        <button
                            onClick={() => setActiveTab("insights")}
                            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                                activeTab === "insights"
                                    ? "bg-white dark:bg-[#222] text-[#111] dark:text-white shadow-sm"
                                    : "text-[#787774] hover:text-[#111] dark:hover:text-white"
                            }`}
                        >
                            Product Telemetry
                        </button>
                        <button
                            onClick={() => setActiveTab("outreach")}
                            className={`px-3.5 py-1.5 rounded text-xs font-medium transition-colors ${
                                activeTab === "outreach"
                                    ? "bg-white dark:bg-[#222] text-[#111] dark:text-white shadow-sm"
                                    : "text-[#787774] hover:text-[#111] dark:hover:text-white"
                            }`}
                        >
                            Outreach & CRM
                        </button>
                    </div>

                    <Link
                        href="/admin/segments"
                        title="Behavioural scoring, computed segments and de-duplicated target lists"
                        className="inline-flex items-center gap-2 border border-[#EAEAEA] dark:border-[#222] bg-white dark:bg-[#141414] hover:bg-[#F7F6F3] dark:hover:bg-[#1F1F1F] px-3.5 py-2 rounded-md text-xs font-medium transition-colors"
                    >
                        <span className="w-1.5 h-1.5 rounded-full bg-[#346538] dark:bg-[#86EFAC] inline-block" />
                        Segments & Targeting
                        <span aria-hidden>→</span>
                    </Link>
                </div>

                {/* ── BENTO TELEMETRY GRID ───────────────────────────────────── */}
                {stats && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* Box 1: Registered Accounts */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6 flex flex-col justify-between">
                            <div>
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    REGISTERED MERCHANTS
                                </span>
                                <div className="text-3xl font-extrabold font-mono text-[#111] dark:text-white tabular-nums">
                                    {stats.totalUsers}
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#EAEAEA] dark:border-[#222] flex items-center justify-between font-mono text-[11px] text-[#787774]">
                                <span>+ {stats.newUsers7d} past 7d</span>
                                <span>+ {stats.newUsers30d} past 30d</span>
                            </div>
                        </div>

                        {/* Box 2: Paid Subscriptions */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6 flex flex-col justify-between">
                            <div>
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    PAID SUBSCRIBERS
                                </span>
                                <div className="text-3xl font-extrabold font-mono text-[#111] dark:text-white tabular-nums flex items-baseline gap-2">
                                    {stats.planCounts.pro + stats.planCounts.business}
                                    <span className="text-xs font-normal text-[#787774]">accounts</span>
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#EAEAEA] dark:border-[#222] flex items-center justify-between font-mono text-[11px]">
                                <span className="text-[#956400] dark:text-[#FDE68A]">{stats.planCounts.pro} Pro (₦2.5k)</span>
                                <span className="text-[#5B3E8C] dark:text-[#C4B5FD]">{stats.planCounts.business} Business</span>
                            </div>
                        </div>

                        {/* Box 3: Monthly Run Rate */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6 flex flex-col justify-between">
                            <div>
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    ESTIMATED MRR
                                </span>
                                <div className="text-3xl font-extrabold font-mono text-[#111] dark:text-white tabular-nums">
                                    ₦{stats.estimatedMRR.toLocaleString()}
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#EAEAEA] dark:border-[#222] flex items-center justify-between font-mono text-[11px] text-[#787774]">
                                <span>Annual run rate:</span>
                                <span className="text-[#111] dark:text-white font-bold">₦{(stats.estimatedMRR * 12).toLocaleString()}</span>
                            </div>
                        </div>

                        {/* Box 4: Document Throughput */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6 flex flex-col justify-between">
                            <div>
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    DOCUMENT THROUGHPUT
                                </span>
                                <div className="text-3xl font-extrabold font-mono text-[#111] dark:text-white tabular-nums">
                                    {stats.totalDocs}
                                </div>
                            </div>
                            <div className="mt-4 pt-3 border-t border-[#EAEAEA] dark:border-[#222] flex items-center justify-between font-mono text-[11px] text-[#787774]">
                                <span>{stats.docTypeCounts.receipt} receipts</span>
                                <span>{stats.docTypeCounts.invoice} invoices</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── TAB 1: USERS DIRECTORY ─────────────────────────────────── */}
                {activeTab === "users" && (
                    <div className="space-y-4">
                        {/* Toolbar: Search, Filters, Export */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
                            {/* Search */}
                            <div className="relative flex-1">
                                <input
                                    type="text"
                                    placeholder="Filter by name, business, email, or user ID..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-[#F7F6F3] dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] rounded px-3.5 py-2 text-xs font-mono text-[#111] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#111] dark:focus:border-white transition-colors"
                                />
                                {searchQuery && (
                                    <button
                                        onClick={() => setSearchQuery("")}
                                        className="absolute right-3 top-2.5 font-mono text-[10px] text-[#787774] hover:text-[#111]"
                                    >
                                        CLEAR
                                    </button>
                                )}
                            </div>

                            {/* Plan Pill Filters */}
                            <div className="flex items-center gap-1 border border-[#EAEAEA] dark:border-[#262626] rounded p-0.5 bg-[#F7F6F3] dark:bg-[#1A1A1A]">
                                {(["all", "paid", "free"] as const).map((tier) => (
                                    <button
                                        key={tier}
                                        onClick={() => setPlanFilter(tier)}
                                        className={`px-3 py-1.5 rounded text-[11px] font-mono uppercase tracking-wider transition-colors ${
                                            planFilter === tier
                                                ? "bg-white dark:bg-[#262626] text-[#111] dark:text-white font-bold shadow-xs"
                                                : "text-[#787774] hover:text-[#111] dark:hover:text-white"
                                        }`}
                                    >
                                        {tier}
                                    </button>
                                ))}
                            </div>

                            {/* Sort Selector */}
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value as SortOption)}
                                className="bg-[#F7F6F3] dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] rounded px-3 py-2 text-xs font-mono text-[#111] dark:text-white focus:outline-none"
                            >
                                <option value="newest">Sort: Newest</option>
                                <option value="oldest">Sort: Oldest</option>
                                <option value="most_docs">Sort: Most Docs</option>
                                <option value="highest_volume">Sort: Highest Volume</option>
                            </select>

                            {/* Action: Export CSV */}
                            <button
                                onClick={exportCSV}
                                className="border border-[#EAEAEA] dark:border-[#262626] bg-white dark:bg-[#161616] hover:bg-[#F7F6F3] dark:hover:bg-[#202020] text-[#111] dark:text-white px-3 py-2 rounded text-xs font-mono flex items-center justify-center gap-1.5 transition-colors active:scale-[0.98]"
                            >
                                <span>EXPORT CSV</span>
                            </button>
                        </div>

                        {/* Customer Table */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg overflow-hidden">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#161616] text-[10px] font-mono tracking-widest uppercase text-[#787774]">
                                            <th className="py-3 px-5">Customer / Entity</th>
                                            <th className="py-3 px-4">Tier</th>
                                            <th className="py-3 px-4 text-right">Throughput</th>
                                            <th className="py-3 px-4 text-right">Gross Volume</th>
                                            <th className="py-3 px-4">Registration</th>
                                            <th className="py-3 px-4">Last Activity</th>
                                            <th className="py-3 px-5 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                                        {filteredUsers.length === 0 ? (
                                            <tr>
                                                <td colSpan={7} className="py-16 text-center text-[#787774] font-mono">
                                                    NO MATCHING RECORDS LOCATED IN REGISTRY
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredUsers.map((u) => {
                                                const isPro = u.plan === "pro";
                                                const isBusiness = u.plan === "business";

                                                const badgeBg = isBusiness
                                                    ? "bg-[#F4F0FB] dark:bg-[#221C30] text-[#5B3E8C] dark:text-[#C4B5FD]"
                                                    : isPro
                                                    ? "bg-[#FBF3DB] dark:bg-[#2D2310] text-[#956400] dark:text-[#FDE68A]"
                                                    : "bg-[#F4F4F5] dark:bg-[#1F1F23] text-[#52525B] dark:text-[#A1A1AA]";

                                                return (
                                                    <tr
                                                        key={u.id}
                                                        onClick={() => {
                                                            setSelectedUser(u);
                                                            setUserDocs(null);
                                                            setGeneratedResetLink(null);
                                                        }}
                                                        className="hover:bg-[#FBFBFA] dark:hover:bg-[#1A1A1A] cursor-pointer transition-colors"
                                                    >
                                                        {/* User / Entity */}
                                                        <td className="py-3.5 px-5">
                                                            <div className="flex flex-col">
                                                                <span className="font-bold text-[#111] dark:text-white">
                                                                    {u.businessName || u.name || "Sole Vendor"}
                                                                </span>
                                                                <span className="font-mono text-[11px] text-[#787774]">
                                                                    {u.email}
                                                                </span>
                                                            </div>
                                                        </td>

                                                        {/* Tier */}
                                                        <td className="py-3.5 px-4">
                                                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-mono tracking-wider uppercase font-bold ${badgeBg}`}>
                                                                {u.plan}
                                                            </span>
                                                        </td>

                                                        {/* Docs */}
                                                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#111] dark:text-white font-medium">
                                                            {u.docCount} docs
                                                        </td>

                                                        {/* Volume */}
                                                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#111] dark:text-white">
                                                            ₦{u.totalVolume.toLocaleString()}
                                                        </td>

                                                        {/* Registration */}
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#787774]">
                                                            {new Date(u.createdAt).toLocaleDateString("en-GB", {
                                                                day: "numeric",
                                                                month: "short",
                                                                year: "numeric",
                                                            })}
                                                        </td>

                                                        {/* Last Activity */}
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#787774]">
                                                            {u.lastSignInAt
                                                                ? new Date(u.lastSignInAt).toLocaleDateString("en-GB", {
                                                                      day: "numeric",
                                                                      month: "short",
                                                                  })
                                                                : "Never"}
                                                        </td>

                                                        {/* Quick Direct Email */}
                                                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                                                            <a
                                                                href={`mailto:${u.email}?subject=Quick question from Proofa&body=Hi ${u.businessName || 'there'},%0D%0A%0D%0AI noticed you recently used Proofa for your business receipts. How has the experience been so far?%0D%0A%0D%0ABest,%0D%0AProofa Operations`}
                                                                className="inline-block border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#111] hover:text-white dark:hover:bg-white dark:hover:text-[#111] text-[#787774] px-2.5 py-1 rounded font-mono text-[11px] transition-colors"
                                                            >
                                                                CONTACT
                                                            </a>
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="p-3 border-t border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#161616] flex items-center justify-between font-mono text-[11px] text-[#787774]">
                                <span>SHOWING {filteredUsers.length} OF {users.length} RECORDS</span>
                                <span>CLICK ROW TO INSPECT METADATA</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── TAB: SHADOW LEADS & MERCHANT INTELLIGENCE ─────────────── */}
                {activeTab === "shadow" && (
                    <div className="space-y-6">
                        {/* Shadow Summary Banner */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                            <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-5">
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    DISCOVERED MERCHANTS
                                </span>
                                <div className="text-2xl font-extrabold font-mono text-[#111] dark:text-white">
                                    {stats?.shadowMerchantsCount ?? shadowLeads.length}
                                </div>
                                <span className="text-xs text-[#787774] mt-1 block">Active guest & free users</span>
                            </div>

                            <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-5">
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    CONTACTABLE LEADS
                                </span>
                                <div className="text-2xl font-extrabold font-mono text-[#346538] dark:text-[#86EFAC]">
                                    {stats?.shadowLeadsWithPhone ?? shadowLeads.filter(s => s.contactPhone).length}
                                </div>
                                <span className="text-xs text-[#787774] mt-1 block">WhatsApp phone captured</span>
                            </div>

                            <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-5">
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    UNTRACKED SHADOW REVENUE
                                </span>
                                <div className="text-2xl font-extrabold font-mono text-[#111] dark:text-white">
                                    ₦{(stats?.shadowTotalVolumeNGN ?? 0).toLocaleString()}
                                </div>
                                <span className="text-xs text-[#787774] mt-1 block">Total gross volume generated</span>
                            </div>

                            <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-5">
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                    HIGH INTENT TARGETS
                                </span>
                                <div className="text-2xl font-extrabold font-mono text-[#e8590c]">
                                    {shadowLeads.filter(s => s.featureTags.includes("Brand Conscious") || s.featureTags.includes("High Volume")).length}
                                </div>
                                <span className="text-xs text-[#787774] mt-1 block">High-volume / Brand intent</span>
                            </div>
                        </div>

                        {/* Search & Tag Filter Bar */}
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-[#141414] p-4 rounded-lg border border-[#EAEAEA] dark:border-[#222]">
                            <div className="flex-1 max-w-md">
                                <input
                                    type="text"
                                    placeholder="Search by business name, phone, item keywords..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full bg-[#F7F6F3] dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] rounded px-3.5 py-2 text-xs font-mono text-[#111] dark:text-white placeholder-[#A1A1AA] focus:outline-none focus:border-[#111] dark:focus:border-white transition-colors"
                                />
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                                <button
                                    onClick={() => setShadowTagFilter("all")}
                                    className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                                        shadowTagFilter === "all"
                                            ? "bg-[#111] text-white dark:bg-white dark:text-[#111]"
                                            : "border border-[#EAEAEA] dark:border-[#262626] text-[#787774] hover:text-[#111] dark:hover:text-white"
                                    }`}
                                >
                                    ALL ({shadowLeads.length})
                                </button>
                                <button
                                    onClick={() => setShadowTagFilter("with_phone")}
                                    className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                                        shadowTagFilter === "with_phone"
                                            ? "bg-[#111] text-white dark:bg-white dark:text-[#111]"
                                            : "border border-[#EAEAEA] dark:border-[#262626] text-[#787774] hover:text-[#111] dark:hover:text-white"
                                    }`}
                                >
                                    📞 WITH PHONE ({shadowLeads.filter(s => s.contactPhone).length})
                                </button>
                                <button
                                    onClick={() => setShadowTagFilter("high_volume")}
                                    className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                                        shadowTagFilter === "high_volume"
                                            ? "bg-[#111] text-white dark:bg-white dark:text-[#111]"
                                            : "border border-[#EAEAEA] dark:border-[#262626] text-[#787774] hover:text-[#111] dark:hover:text-white"
                                    }`}
                                >
                                    💰 &gt;₦100K VOLUME ({shadowLeads.filter(s => s.totalVolumeNGN >= 100000).length})
                                </button>
                                <button
                                    onClick={() => setShadowTagFilter("brand")}
                                    className={`px-3 py-1.5 rounded text-xs font-mono transition-colors ${
                                        shadowTagFilter === "brand"
                                            ? "bg-[#111] text-white dark:bg-white dark:text-[#111]"
                                            : "border border-[#EAEAEA] dark:border-[#262626] text-[#787774] hover:text-[#111] dark:hover:text-white"
                                    }`}
                                >
                                    🎨 LOGO INTENT ({shadowLeads.filter(s => s.featureTags.includes("Brand Conscious")).length})
                                </button>
                                <button
                                    onClick={exportShadowCSV}
                                    className="border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] text-[#111] dark:text-white px-3 py-1.5 rounded text-xs font-mono transition-colors"
                                >
                                    EXPORT CSV
                                </button>
                            </div>
                        </div>

                        {/* Shadow Table */}
                        <div className="border border-[#EAEAEA] dark:border-[#222] bg-white dark:bg-[#141414] rounded-lg overflow-hidden shadow-xs">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left border-collapse">
                                    <thead>
                                        <tr className="border-b border-[#EAEAEA] dark:border-[#1F1F1F] font-mono text-[11px] text-[#787774] uppercase tracking-wider bg-[#F7F6F3]/50 dark:bg-[#161616]/50">
                                            <th className="py-3 px-5">Merchant / Shadow ID</th>
                                            <th className="py-3 px-4">WhatsApp Contact</th>
                                            <th className="py-3 px-4 text-right">Docs</th>
                                            <th className="py-3 px-4 text-right">Volume</th>
                                            <th className="py-3 px-4">Behavioral Tags</th>
                                            <th className="py-3 px-4">Top Items</th>
                                            <th className="py-3 px-4">Last Active</th>
                                            <th className="py-3 px-5 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-[#EAEAEA] dark:divide-[#1F1F1F] text-xs">
                                        {filteredShadowLeads.length === 0 ? (
                                            <tr>
                                                <td colSpan={8} className="py-16 text-center text-[#787774] font-mono">
                                                    NO SHADOW MERCHANTS MATCHING FILTER
                                                </td>
                                            </tr>
                                        ) : (
                                            filteredShadowLeads.map((s) => {
                                                const firstItem = s.topItems?.[0] || "products";
                                                const waText = encodeURIComponent(
                                                    `Hello ${s.businessName || "there"}! 👋 I noticed you've been using Proofa to issue receipts for your ${firstItem}. How has the experience been? If you'd like your official business logo & custom branding without watermarks, I can activate a free 14-day Pro trial for you today.`
                                                );

                                                return (
                                                    <tr
                                                        key={s.id}
                                                        onClick={() => setSelectedShadow(s)}
                                                        className="hover:bg-[#FBFBFA] dark:hover:bg-[#1A1A1A] cursor-pointer transition-colors"
                                                    >
                                                        {/* Merchant Name & ID */}
                                                        <td className="py-3.5 px-5">
                                                            <div className="flex flex-col">
                                                                <span className="font-bold text-[#111] dark:text-white">
                                                                    {s.businessName || "Anonymous Vendor"}
                                                                </span>
                                                                <span className="font-mono text-[10px] text-[#787774]">
                                                                    {s.id.slice(0, 14)}... · {s.devicePlatform} {s.isPWA ? "(PWA)" : ""}
                                                                </span>
                                                            </div>
                                                        </td>

                                                        {/* Phone */}
                                                        <td className="py-3.5 px-4 font-mono text-[11px]">
                                                            {s.contactPhone ? (
                                                                <span className="text-[#346538] dark:text-[#86EFAC] font-medium">
                                                                    +{s.contactPhone}
                                                                </span>
                                                            ) : (
                                                                <span className="text-[#A1A1AA]">Not captured</span>
                                                            )}
                                                        </td>

                                                        {/* Docs */}
                                                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#111] dark:text-white font-medium">
                                                            {s.totalDocs}
                                                        </td>

                                                        {/* Volume */}
                                                        <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#111] dark:text-white">
                                                            ₦{s.totalVolumeNGN.toLocaleString()}
                                                        </td>

                                                        {/* Behavioral Tags */}
                                                        <td className="py-3.5 px-4">
                                                            <div className="flex flex-wrap gap-1 max-w-[220px]">
                                                                {s.featureTags.slice(0, 2).map((t) => (
                                                                    <span
                                                                        key={t}
                                                                        className={`inline-block px-1.5 py-0.5 rounded text-[9px] font-mono tracking-wide ${
                                                                            t === "High Volume"
                                                                                ? "bg-[#FEF3C7] dark:bg-[#78350F] text-[#92400E] dark:text-[#FDE68A]"
                                                                                : t === "Brand Conscious"
                                                                                ? "bg-[#EDE9FE] dark:bg-[#4C1D95] text-[#6D28D9] dark:text-[#DDD6FE]"
                                                                                : "bg-[#F3F4F6] dark:bg-[#1F2937] text-[#4B5563] dark:text-[#9CA3AF]"
                                                                        }`}
                                                                    >
                                                                        {t}
                                                                    </span>
                                                                ))}
                                                                {s.featureTags.length > 2 && (
                                                                    <span className="text-[9px] font-mono text-[#787774]">
                                                                        +{s.featureTags.length - 2}
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </td>

                                                        {/* Top Items */}
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#787774] truncate max-w-[150px]">
                                                            {s.topItems.length > 0 ? s.topItems.slice(0, 2).join(", ") : "—"}
                                                        </td>

                                                        {/* Last Active */}
                                                        <td className="py-3.5 px-4 font-mono text-[11px] text-[#787774]">
                                                            {new Date(s.lastActiveAt).toLocaleDateString("en-GB", {
                                                                day: "numeric",
                                                                month: "short",
                                                            })}
                                                        </td>

                                                        {/* 1-Click WhatsApp Pitch */}
                                                        <td className="py-3.5 px-5 text-right" onClick={(e) => e.stopPropagation()}>
                                                            {s.contactPhone ? (
                                                                <a
                                                                    href={`https://wa.me/${s.contactPhone}?text=${waText}`}
                                                                    target="_blank"
                                                                    rel="noopener noreferrer"
                                                                    className="inline-block bg-[#25D366] hover:bg-[#20BA5A] text-white px-2.5 py-1 rounded font-mono text-[11px] transition-colors"
                                                                >
                                                                    PITCH WA
                                                                </a>
                                                            ) : (
                                                                <button
                                                                    onClick={() => setSelectedShadow(s)}
                                                                    className="inline-block border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#111] hover:text-white dark:hover:bg-white dark:hover:text-[#111] text-[#787774] px-2.5 py-1 rounded font-mono text-[11px] transition-colors"
                                                                >
                                                                    INSPECT
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            <div className="p-3 border-t border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#161616] flex items-center justify-between font-mono text-[11px] text-[#787774]">
                                <span>SHOWING {filteredShadowLeads.length} OF {shadowLeads.length} SHADOW LEADS</span>
                                <span>CLICK ROW TO INSPECT DOSSIER</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── TAB 2: PRODUCT TELEMETRY & INSIGHTS ────────────────────── */}
                {activeTab === "insights" && stats && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Document Type Distribution */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                FORMAT DISTRIBUTION
                            </span>
                            <h3 className="text-lg font-bold text-[#111] dark:text-white mb-6">
                                Documents by Category
                            </h3>

                            <div className="space-y-4">
                                <div>
                                    <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                                        <span>Receipts (Sales proof)</span>
                                        <span className="font-bold">{stats.docTypeCounts.receipt} ({stats.totalDocs ? Math.round((stats.docTypeCounts.receipt / stats.totalDocs) * 100) : 0}%)</span>
                                    </div>
                                    <div className="w-full h-2 bg-[#F4F4F5] dark:bg-[#222] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#e8590c]"
                                            style={{ width: `${stats.totalDocs ? (stats.docTypeCounts.receipt / stats.totalDocs) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                                        <span>Invoices (Billable)</span>
                                        <span className="font-bold">{stats.docTypeCounts.invoice} ({stats.totalDocs ? Math.round((stats.docTypeCounts.invoice / stats.totalDocs) * 100) : 0}%)</span>
                                    </div>
                                    <div className="w-full h-2 bg-[#F4F4F5] dark:bg-[#222] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#1F6C9F]"
                                            style={{ width: `${stats.totalDocs ? (stats.docTypeCounts.invoice / stats.totalDocs) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between text-xs font-mono mb-1.5">
                                        <span>Order Summaries</span>
                                        <span className="font-bold">{stats.docTypeCounts.order} ({stats.totalDocs ? Math.round((stats.docTypeCounts.order / stats.totalDocs) * 100) : 0}%)</span>
                                    </div>
                                    <div className="w-full h-2 bg-[#F4F4F5] dark:bg-[#222] rounded-full overflow-hidden">
                                        <div
                                            className="h-full bg-[#346538]"
                                            style={{ width: `${stats.totalDocs ? (stats.docTypeCounts.order / stats.totalDocs) * 100 : 0}%` }}
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Revenue Currency Breakdown */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase block mb-1">
                                CURRENCY SEGREGATION
                            </span>
                            <h3 className="text-lg font-bold text-[#111] dark:text-white mb-6">
                                Total Processed by Currency
                            </h3>

                            <div className="space-y-4">
                                <div className="p-4 rounded border border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#181818]">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs text-[#787774]">NGN Volume</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            ₦{stats.totalVolumeNGN.toLocaleString()}
                                        </span>
                                    </div>
                                </div>

                                <div className="p-4 rounded border border-[#EAEAEA] dark:border-[#222] bg-[#F7F6F3] dark:bg-[#181818]">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-xs text-[#787774]">USD Volume</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            ${stats.totalVolumeUSD.toLocaleString()}
                                        </span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {/* ── TAB 3: OUTREACH & CRM ───────────────────────────────────── */}
                {activeTab === "outreach" && (
                    <div className="space-y-6">
                        {/* Segment Copy Strip */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <h3 className="text-base font-bold text-[#111] dark:text-white mb-1">
                                Segment Email Broadcast Exporter
                            </h3>
                            <p className="text-xs text-[#787774] mb-4">
                                Copy clean comma-separated email lists to paste directly into your email client, BCC field, or newsletter provider.
                            </p>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                <button
                                    onClick={() => {
                                        const emails = users.map(u => u.email).filter(Boolean).join(", ");
                                        copyToClipboard(emails, "all_emails", `Copied ${users.length} emails to clipboard`);
                                    }}
                                    className="border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] p-4 rounded text-left transition-colors"
                                >
                                    <span className="font-mono text-[10px] text-[#787774] block uppercase">ALL REGISTERED</span>
                                    <span className="font-bold text-sm block my-1">{users.length} Recipient(s)</span>
                                    <span className="font-mono text-[11px] text-[#e8590c]">
                                        {copiedKey === "all_emails" ? "✓ COPIED" : "COPY LIST →"}
                                    </span>
                                </button>

                                <button
                                    onClick={() => {
                                        const emails = users.filter(u => u.plan === "pro" || u.plan === "business").map(u => u.email).filter(Boolean).join(", ");
                                        copyToClipboard(emails, "paid_emails", `Copied paid users to clipboard`);
                                    }}
                                    className="border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] p-4 rounded text-left transition-colors"
                                >
                                    <span className="font-mono text-[10px] text-[#787774] block uppercase">PAID (PRO & BIZ)</span>
                                    <span className="font-bold text-sm block my-1">{(stats?.planCounts.pro || 0) + (stats?.planCounts.business || 0)} Customer(s)</span>
                                    <span className="font-mono text-[11px] text-[#e8590c]">
                                        {copiedKey === "paid_emails" ? "✓ COPIED" : "COPY LIST →"}
                                    </span>
                                </button>

                                <button
                                    onClick={() => {
                                        const emails = users.filter(u => u.plan === "free").map(u => u.email).filter(Boolean).join(", ");
                                        copyToClipboard(emails, "free_emails", `Copied free users to clipboard`);
                                    }}
                                    className="border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] p-4 rounded text-left transition-colors"
                                >
                                    <span className="font-mono text-[10px] text-[#787774] block uppercase">FREE TRIAL USERS</span>
                                    <span className="font-bold text-sm block my-1">{stats?.planCounts.free || 0} User(s)</span>
                                    <span className="font-mono text-[11px] text-[#e8590c]">
                                        {copiedKey === "free_emails" ? "✓ COPIED" : "COPY LIST →"}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Direct Outreach Templates */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <h3 className="text-base font-bold text-[#111] dark:text-white mb-1">
                                High-Conversion Outreach Blueprints
                            </h3>
                            <p className="text-xs text-[#787774] mb-6">
                                Click to copy pre-formatted outreach copy formulated for Nigerian SME retention and upgrades.
                            </p>

                            <div className="space-y-4">
                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-mono text-[11px] font-bold text-[#111] dark:text-white uppercase">
                                            Template A: 1-on-1 Founder Check-In (For New Signups)
                                        </span>
                                        <button
                                            onClick={() => copyToClipboard(
                                                `Subject: Quick question from Proofa founder\n\nHi [Name],\n\nI noticed you signed up for Proofa recently for your business. I'm the founder and I personally check in with our first users.\n\nAre you having any trouble sending your receipts or adding your bank account details? If there's any feature you wish Proofa had, just reply to this email directly.\n\nBest,\nProofa Team`,
                                                "template_a",
                                                "Copied Template A"
                                            )}
                                            className="font-mono text-[11px] text-[#e8590c] hover:underline"
                                        >
                                            {copiedKey === "template_a" ? "✓ COPIED" : "COPY TEMPLATE"}
                                        </button>
                                    </div>
                                    <p className="text-xs font-mono text-[#787774] leading-relaxed">
                                        Subject: Quick question from Proofa founder...
                                    </p>
                                </div>

                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded p-4">
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="font-mono text-[11px] font-bold text-[#111] dark:text-white uppercase">
                                            Template B: Free → Pro Conversion Nudge (Active Free Users)
                                        </span>
                                        <button
                                            onClick={() => copyToClipboard(
                                                `Subject: Upgrade your business branding on Proofa\n\nHi [Name],\n\nWe noticed you've been actively issuing receipts on Proofa! Your business looks much more official.\n\nIf you'd like to completely remove the Proofa watermark, add your custom business logo, and unlock unlimited HD WhatsApp exports, you can upgrade to Proofa Pro for just ₦2,500/month here:\nhttps://www.proofa.ng/pricing\n\nKeep up the great work!\nProofa Team`,
                                                "template_b",
                                                "Copied Template B"
                                            )}
                                            className="font-mono text-[11px] text-[#e8590c] hover:underline"
                                        >
                                            {copiedKey === "template_b" ? "✓ COPIED" : "COPY TEMPLATE"}
                                        </button>
                                    </div>
                                    <p className="text-xs font-mono text-[#787774] leading-relaxed">
                                        Subject: Upgrade your business branding on Proofa...
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* Sendly Direct Dispatcher */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <div className="flex items-center justify-between mb-1">
                                <h3 className="text-base font-bold text-[#111] dark:text-white">
                                    Sendly API Email Dispatcher
                                </h3>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#EDF3EC] dark:bg-[#152617] text-[#346538] dark:text-[#86EFAC] font-bold">
                                    LIVE API CONNECTED
                                </span>
                            </div>
                            <p className="text-xs text-[#787774] mb-4">
                                Send direct emails or broadcasts through Proofa&apos;s Sendly API infrastructure with automatic delivery tracking.
                            </p>

                            <div className="space-y-3">
                                <div>
                                    <label className="font-mono text-[10px] text-[#787774] uppercase block mb-1">
                                        RECIPIENT(S) · COMMA SEPARATED OR CLICK A SEGMENT ABOVE
                                    </label>
                                    <input
                                        type="text"
                                        value={sendlyTo}
                                        onChange={(e) => setSendlyTo(e.target.value)}
                                        placeholder="user@example.com, merchant2@example.com"
                                        className="w-full text-xs font-mono p-3 rounded border border-[#EAEAEA] dark:border-[#262626] bg-[#FBFBFA] dark:bg-[#181818] text-[#111] dark:text-white focus:outline-none focus:border-[#e8590c]"
                                    />
                                </div>

                                <div className="flex flex-wrap gap-2">
                                    <button
                                        type="button"
                                        onClick={() => {
                                            const freeEmails = users.filter(u => u.plan === "free").map(u => u.email).filter(Boolean);
                                            if (freeEmails.length > 0) {
                                                setSendlyTo(freeEmails.join(", "));
                                            }
                                            setSendlySubject("Quick question about your business receipts");
                                            setSendlyMessage(
                                                "Hi there,\n\nThank you for trying out Proofa for your business! I'm reaching out directly from Proofa HQ to see how your experience has been.\n\nMost sellers who join Proofa tell us the same thing:\n\"Typing out my bank account number and order details in WhatsApp DM was taking too much time, and customers kept asking for receipts.\"\n\nWith Proofa, you can generate an official receipt in under 30 seconds:\n1. Tap 'Receipt' or 'Invoice' at https://www.proofa.ng/receipt\n2. Enter your customer's name and items\n3. Tap 'Share to WhatsApp'\n\nPro-tip: If you haven't yet, save your bank details in your Bank Vault (under Profile). Once saved, your bank details appear automatically on every bill you create—no retyping required!\n\nHave you had a chance to send your first receipt to a customer yet?\n\nIf you ran into any confusion or there's a feature you wish we had, simply reply to this email. I read and respond to every seller personally.\n\nWishing you great sales this week,\nTolani\nFounder, Proofa HQ\nhttps://www.proofa.ng"
                                            );
                                            setSendlyActionText("Create Your First Receipt →");
                                            setSendlyActionUrl("https://www.proofa.ng/receipt");
                                            showToast(`Loaded Free User Activation preset (${freeEmails.length} free users attached)`, "info");
                                        }}
                                        className="text-[10px] font-mono border border-emerald-300 dark:border-emerald-700 bg-emerald-50/50 dark:bg-emerald-950/30 hover:bg-emerald-100 dark:hover:bg-emerald-900/40 px-2.5 py-1.5 rounded text-emerald-800 dark:text-emerald-300 font-bold transition-colors"
                                    >
                                        🚀 1. FREE USER ACTIVATION (30S RECEIPT + BANK VAULT)
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSendlySubject("Own your brand: Remove Proofa watermark & add your logo");
                                            setSendlyMessage(
                                                "Hi there,\n\nWe noticed you've been actively issuing receipts on Proofa! Your business looks much more official.\n\nDid you know you can completely remove the 'Made with Proofa' watermark and feature your official business logo at the top of every document?\n\nWith Proofa Pro (₦2,500/month or ₦25,000/year):\n• Remove all watermarks permanently\n• Upload your custom logo & brand colors\n• Export in high-definition (2×) for WhatsApp\n• Save unlimited bank accounts in your vault\n\nYou can upgrade in 1 click here:\nhttps://www.proofa.ng/pricing\n\nKeep up the great sales!\nProofa Team"
                                            );
                                            setSendlyActionText("Upgrade to Look More Pro →");
                                            setSendlyActionUrl("https://www.proofa.ng/pricing");
                                            showToast("Loaded Pro Upgrade Nudge preset", "info");
                                        }}
                                        className="text-[10px] font-mono border border-amber-300 dark:border-amber-700 bg-amber-50/50 dark:bg-amber-950/30 hover:bg-amber-100 dark:hover:bg-amber-900/40 px-2.5 py-1.5 rounded text-amber-800 dark:text-amber-300 font-bold transition-colors"
                                    >
                                        ✨ 2. PRO UPGRADE NUDGE (WATERMARK & LOGO)
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSendlySubject("Quick question from Proofa founder");
                                            setSendlyMessage(
                                                "Hi there,\n\nI noticed you signed up for Proofa recently for your business. I'm the founder and I personally check in with our sellers.\n\nAre you having any trouble sending receipts or saving your bank account details? If there's any feature or custom invoice layout you wish Proofa had, just hit reply directly to this email.\n\nBest,\nTolani\nFounder, Proofa HQ\nhttps://www.proofa.ng"
                                            );
                                            setSendlyActionText("Open Proofa App →");
                                            setSendlyActionUrl("https://www.proofa.ng");
                                            showToast("Loaded Founder Check-In preset", "info");
                                        }}
                                        className="text-[10px] font-mono border border-blue-300 dark:border-blue-700 bg-blue-50/50 dark:bg-blue-950/30 hover:bg-blue-100 dark:hover:bg-blue-900/40 px-2.5 py-1.5 rounded text-blue-800 dark:text-blue-300 font-bold transition-colors"
                                    >
                                        👋 3. NEW SIGNUP 1-ON-1 CHECK-IN
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSendlySubject("Can we help your business issue receipts faster?");
                                            setSendlyMessage(
                                                "Hi there,\n\nI noticed it's been a little while since you logged into Proofa. Running a business is busy, and we want to make sure your receipt and invoicing workflow is completely frictionless.\n\nWe've recently rolled out instant WhatsApp exports, faster bank vault auto-filling, and order summaries.\n\nIs there anything holding you back or any confusion you ran into? Reply directly to this note or message our customer care team on WhatsApp at 08050826536—we're here to help you get set up in 2 minutes.\n\nBest regards,\nProofa Team\nhttps://www.proofa.ng"
                                            );
                                            setSendlyActionText("Generate a Receipt Now →");
                                            setSendlyActionUrl("https://www.proofa.ng/receipt");
                                            showToast("Loaded Inactive User Win-Back preset", "info");
                                        }}
                                        className="text-[10px] font-mono border border-purple-300 dark:border-purple-700 bg-purple-50/50 dark:bg-purple-950/30 hover:bg-purple-100 dark:hover:bg-purple-900/40 px-2.5 py-1.5 rounded text-purple-800 dark:text-purple-300 font-bold transition-colors"
                                    >
                                        💤 4. INACTIVE USER WIN-BACK (7+ DAYS)
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSendlySubject("Proofa VIP Merchant: Free setup & priority support");
                                            setSendlyMessage(
                                                "Hi there,\n\nWe noticed you've been actively issuing receipts and invoices on Proofa for your business sales. We love seeing businesses like yours grow!\n\nAs a high-volume seller, we would love to offer you a free concierge setup session. If you have your official logo or custom colors, reply with them attached and our design team will optimize your template for free.\n\nYou can also reach our founder directly on WhatsApp at 08050826536 whenever you need instant assistance.\n\nKeep up the wonderful momentum!\nProofa HQ\nhttps://www.proofa.ng"
                                            );
                                            setSendlyActionText("Open Proofa App →");
                                            setSendlyActionUrl("https://www.proofa.ng");
                                            showToast("Loaded High-Volume VIP Concierge preset", "info");
                                        }}
                                        className="text-[10px] font-mono border border-indigo-300 dark:border-indigo-700 bg-indigo-50/50 dark:bg-indigo-950/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/40 px-2.5 py-1.5 rounded text-indigo-800 dark:text-indigo-300 font-bold transition-colors"
                                    >
                                        ⭐ 5. HIGH-VOLUME VIP CONCIERGE
                                    </button>

                                    <button
                                        type="button"
                                        onClick={() => {
                                            setSendlyTo("");
                                            setSendlySubject("");
                                            setSendlyMessage("");
                                            setSendlyActionText("");
                                            setSendlyActionUrl("");
                                            showToast("Composer cleared", "info");
                                        }}
                                        className="text-[10px] font-mono border border-[#EAEAEA] dark:border-[#262626] hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400 px-2.5 py-1.5 rounded text-[#787774] transition-colors"
                                    >
                                        🗑️ CLEAR FORM
                                    </button>
                                </div>

                                <div>
                                    <label className="font-mono text-[10px] text-[#787774] uppercase block mb-1">
                                        SUBJECT LINE
                                    </label>
                                    <input
                                        type="text"
                                        value={sendlySubject}
                                        onChange={(e) => setSendlySubject(e.target.value)}
                                        className="w-full text-xs font-mono p-3 rounded border border-[#EAEAEA] dark:border-[#262626] bg-[#FBFBFA] dark:bg-[#181818] text-[#111] dark:text-white focus:outline-none focus:border-[#e8590c]"
                                    />
                                </div>

                                <div>
                                    <label className="font-mono text-[10px] text-[#787774] uppercase block mb-1">
                                        EMAIL MESSAGE BODY (PLAIN TEXT / MARKDOWN)
                                    </label>
                                    <textarea
                                        rows={12}
                                        wrap="soft"
                                        value={sendlyMessage}
                                        onChange={(e) => setSendlyMessage(e.target.value)}
                                        className="w-full min-h-[260px] resize-y whitespace-pre-wrap break-words overflow-x-hidden text-xs font-mono leading-relaxed p-3.5 rounded border border-[#EAEAEA] dark:border-[#262626] bg-[#FBFBFA] dark:bg-[#181818] text-[#111] dark:text-white focus:outline-none focus:border-[#e8590c]"
                                    />
                                </div>

                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    <div>
                                        <label className="font-mono text-[10px] text-[#787774] uppercase block mb-1">
                                            CTA BUTTON TEXT (OPTIONAL)
                                        </label>
                                        <input
                                            type="text"
                                            value={sendlyActionText}
                                            onChange={(e) => setSendlyActionText(e.target.value)}
                                            placeholder="Create Your First Receipt →"
                                            className="w-full text-xs font-mono p-2.5 rounded border border-[#EAEAEA] dark:border-[#262626] bg-[#FBFBFA] dark:bg-[#181818] text-[#111] dark:text-white focus:outline-none focus:border-[#e8590c]"
                                        />
                                    </div>
                                    <div>
                                        <label className="font-mono text-[10px] text-[#787774] uppercase block mb-1">
                                            CTA BUTTON URL (OPTIONAL)
                                        </label>
                                        <input
                                            type="url"
                                            value={sendlyActionUrl}
                                            onChange={(e) => setSendlyActionUrl(e.target.value)}
                                            placeholder="https://www.proofa.ng/receipt"
                                            className="w-full text-xs font-mono p-2.5 rounded border border-[#EAEAEA] dark:border-[#262626] bg-[#FBFBFA] dark:bg-[#181818] text-[#111] dark:text-white focus:outline-none focus:border-[#e8590c]"
                                        />
                                    </div>
                                </div>

                                {/* Live Email Preview */}
                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded-lg overflow-hidden bg-[#FBFBFA] dark:bg-[#101010]">
                                    <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-[#EAEAEA] dark:border-[#262626] bg-white dark:bg-[#141414]">
                                        <div className="flex items-center gap-2">
                                            <span className="font-mono text-[10px] font-bold uppercase text-[#111] dark:text-white">
                                                LIVE EMAIL PREVIEW
                                            </span>
                                            {isLoadingPreview && (
                                                <span className="font-mono text-[10px] text-[#e8590c]">
                                                    Updating...
                                                </span>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-1.5">
                                            {showEmailPreview && (
                                                <>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewViewport("desktop")}
                                                        className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                                                            previewViewport === "desktop"
                                                                ? "bg-[#111] text-white border-[#111] dark:bg-white dark:text-[#111] dark:border-white font-bold"
                                                                : "border-[#EAEAEA] dark:border-[#262626] text-[#787774]"
                                                        }`}
                                                    >
                                                        DESKTOP
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setPreviewViewport("mobile")}
                                                        className={`text-[10px] font-mono px-2 py-1 rounded border transition-colors ${
                                                            previewViewport === "mobile"
                                                                ? "bg-[#111] text-white border-[#111] dark:bg-white dark:text-[#111] dark:border-white font-bold"
                                                                : "border-[#EAEAEA] dark:border-[#262626] text-[#787774]"
                                                        }`}
                                                    >
                                                        MOBILE
                                                    </button>
                                                </>
                                            )}
                                            <button
                                                type="button"
                                                onClick={() => setShowEmailPreview((v) => !v)}
                                                className="text-[10px] font-mono px-2.5 py-1 rounded border border-[#EAEAEA] dark:border-[#262626] text-[#787774] hover:text-[#111] dark:hover:text-white transition-colors"
                                            >
                                                {showEmailPreview ? "HIDE PREVIEW" : "SHOW PREVIEW"}
                                            </button>
                                        </div>
                                    </div>

                                    {showEmailPreview && (
                                        <div className="p-4 flex justify-center bg-[#F4F4F5] dark:bg-[#0D0D0D]">
                                            <div
                                                className={`w-full transition-all duration-200 bg-white rounded-lg border border-[#EAEAEA] overflow-hidden shadow-sm ${
                                                    previewViewport === "mobile" ? "max-w-[375px]" : "max-w-[640px]"
                                                }`}
                                            >
                                                <div className="px-3 py-2 border-b border-[#F0F0F0] bg-[#FAFAFA] text-[11px] font-mono text-[#52525B] truncate">
                                                    <span className="font-bold text-[#111]">Subject:</span>{" "}
                                                    {sendlySubject || "(No subject)"}
                                                </div>
                                                {emailPreviewHtml ? (
                                                    <iframe
                                                        title="Proofa Email Preview"
                                                        srcDoc={emailPreviewHtml}
                                                        sandbox="allow-same-origin"
                                                        className="w-full h-[540px] border-0 bg-[#fafafa]"
                                                    />
                                                ) : (
                                                    <div className="h-[240px] flex items-center justify-center text-xs font-mono text-[#787774]">
                                                        Rendering email preview...
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}
                                </div>

                                <button
                                    onClick={handleSendSendly}
                                    disabled={isSendingEmail}
                                    className="w-full bg-[#e8590c] hover:bg-[#cf4e0a] text-white text-xs font-bold py-3.5 rounded flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                                >
                                    {isSendingEmail ? "DISPATCHING VIA SENDLY..." : "SEND EMAIL VIA SENDLY API →"}
                                </button>
                            </div>
                        </div>

                        {/* ── Inbound Mailbox (hello@proofa.ng) ───────────────────────── */}
                        <div className="bg-white dark:bg-[#141414] border border-[#EAEAEA] dark:border-[#222] rounded-lg p-6">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                                <div>
                                    <div className="flex items-center gap-2">
                                        <h3 className="text-base font-bold text-[#111] dark:text-white">
                                            Inbound Customer Mailbox (<span className="text-[#e8590c] font-mono">hello@proofa.ng</span>)
                                        </h3>
                                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 font-bold">
                                            {inboundEmails.length} MESSAGES
                                        </span>
                                    </div>
                                    <p className="text-xs text-[#787774] mt-1">
                                        Real-time customer inquiries &amp; replies sent to hello@proofa.ng via Sendly Inbound Webhook.
                                    </p>
                                </div>

                                <div className="flex items-center gap-2">
                                    <button
                                        type="button"
                                        onClick={() => adminKey && fetchInbox(adminKey)}
                                        className="text-[10px] font-mono border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] px-2.5 py-1.5 rounded text-[#787774] transition-colors"
                                    >
                                        {isLoadingInbox ? "REFRESHING..." : "↻ REFRESH"}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => copyToClipboard("https://www.proofa.ng/api/email/inbound", "webhook_url", "Copied Inbound Webhook URL")}
                                        className="text-[10px] font-mono border border-[#e8590c]/40 text-[#e8590c] hover:bg-[#e8590c]/10 px-2.5 py-1.5 rounded transition-colors"
                                    >
                                        {copiedKey === "webhook_url" ? "✓ COPIED WEBHOOK URL" : "COPY WEBHOOK URL"}
                                    </button>
                                </div>
                            </div>

                            {inboundEmails.length === 0 ? (
                                <div className="border border-dashed border-[#EAEAEA] dark:border-[#262626] rounded-lg p-6 text-center bg-[#FBFBFA] dark:bg-[#161616]">
                                    <p className="text-xs font-mono text-[#787774] mb-1 font-bold">
                                        NO INBOUND CUSTOMER EMAILS RECEIVED YET
                                    </p>
                                    <p className="text-[11px] text-[#A1A1AA] max-w-md mx-auto leading-relaxed">
                                        When customers reply to Proofa emails or send messages to <span className="font-mono text-[#111] dark:text-white">hello@proofa.ng</span>, Sendly forwards them to your endpoint (<span className="font-mono text-[#e8590c]">/api/email/inbound</span>) and they will display here with 1-click reply.
                                    </p>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {inboundEmails.map((item) => (
                                        <div
                                            key={item.id}
                                            className="border border-[#EAEAEA] dark:border-[#262626] rounded-lg p-4 bg-[#FBFBFA] dark:bg-[#181818] hover:border-[#e8590c]/40 transition-colors"
                                        >
                                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 mb-2">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-mono text-xs font-bold text-[#111] dark:text-white">
                                                        {item.from}
                                                    </span>
                                                    <span className="text-[10px] font-mono text-[#787774]">
                                                        → {item.to}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-2">
                                                    <span className="text-[10px] font-mono text-[#787774]">
                                                        {new Date(item.receivedAt).toLocaleString("en-GB", {
                                                            day: "numeric",
                                                            month: "short",
                                                            hour: "2-digit",
                                                            minute: "2-digit",
                                                        })}
                                                    </span>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setSendlyTo(item.from);
                                                            setSendlySubject(item.subject.startsWith("Re:") ? item.subject : `Re: ${item.subject}`);
                                                            setSendlyMessage(`Hi there,\n\nThanks for reaching out! Regarding your message:\n\n> "${item.text.slice(0, 120)}..."\n\n`);
                                                            showToast(`Loaded ${item.from} into Sendly Dispatcher for reply`, "info");
                                                        }}
                                                        className="text-[10px] font-mono bg-[#111] hover:bg-black text-white dark:bg-white dark:text-[#111] px-2.5 py-1 rounded transition-colors"
                                                    >
                                                        REPLY VIA SENDLY ↵
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="text-xs font-bold text-[#111] dark:text-white mb-1">
                                                {item.subject}
                                            </div>
                                            <div className="text-xs font-mono text-[#787774] line-clamp-3 whitespace-pre-wrap leading-relaxed">
                                                {item.text}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </main>

            {/* ── CUSTOMER INSPECTION DRAWER ─────────────────────────────────── */}
            {selectedUser && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
                    <div className="w-full max-w-lg bg-white dark:bg-[#121212] border-l border-[#EAEAEA] dark:border-[#222] h-full overflow-y-auto p-8 shadow-2xl flex flex-col justify-between">
                        <div>
                            {/* Drawer Header */}
                            <div className="flex items-center justify-between border-b border-[#EAEAEA] dark:border-[#222] pb-4 mb-6">
                                <span className="font-mono text-[10px] tracking-widest text-[#787774] uppercase">
                                    CUSTOMER PROFILE RECORD
                                </span>
                                <button
                                    onClick={() => {
                                        setSelectedUser(null);
                                        setUserDocs(null);
                                        setGeneratedResetLink(null);
                                    }}
                                    className="font-mono text-xs text-[#787774] hover:text-[#111] dark:hover:text-white"
                                >
                                    [CLOSE ✕]
                                </button>
                            </div>

                            {/* Identity Title */}
                            <div className="mb-6">
                                <h2 className="text-2xl font-bold tracking-tight text-[#111] dark:text-white">
                                    {selectedUser.businessName || selectedUser.name || "Sole Vendor"}
                                </h2>
                                <p className="font-mono text-xs text-[#787774] mt-1">
                                    {selectedUser.email}
                                </p>
                            </div>

                            {/* Details Grid */}
                            <div className="space-y-4">
                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4 bg-[#F7F6F3] dark:bg-[#181818]">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">USER_ID</span>
                                    <div className="flex items-center justify-between font-mono text-xs text-[#111] dark:text-white">
                                        <span className="truncate max-w-[280px]">{selectedUser.id}</span>
                                        <button
                                            onClick={() => copyToClipboard(selectedUser.id, "user_id_copy", "User ID copied")}
                                            className="text-[10px] text-[#e8590c] hover:underline uppercase ml-2 shrink-0"
                                        >
                                            {copiedKey === "user_id_copy" ? "COPIED" : "COPY"}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">SUBSCRIPTION</span>
                                        <span className="font-mono text-sm font-bold uppercase text-[#111] dark:text-white">
                                            {selectedUser.plan}
                                        </span>
                                    </div>
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">DOCUMENTS CREATED</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            {selectedUser.docCount} docs
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">VOLUME RECORDED</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            ₦{selectedUser.totalVolume.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">STATUS</span>
                                        <span className="font-mono text-xs font-bold uppercase text-[#346538] dark:text-[#86EFAC]">
                                            {selectedUser.subscriptionStatus}
                                        </span>
                                    </div>
                                </div>

                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">REGISTRATION TIMESTAMP</span>
                                    <span className="font-mono text-xs text-[#111] dark:text-white">
                                        {new Date(selectedUser.createdAt).toUTCString()}
                                    </span>
                                </div>

                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">LAST SIGN IN</span>
                                    <span className="font-mono text-xs text-[#111] dark:text-white">
                                        {selectedUser.lastSignInAt ? new Date(selectedUser.lastSignInAt).toUTCString() : "Never authenticated via password"}
                                    </span>
                                </div>

                                {/* ── ADMIN CONTROLS: TIER UPGRADES & PROMO PASSES ── */}
                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded p-4 bg-[#FBFBFA] dark:bg-[#151515] space-y-3">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10px] text-[#e8590c] font-bold uppercase tracking-wider">
                                            ⚡ ADMIN PLAN & PROMO ACTIONS
                                        </span>
                                        {isUpdatingPlan && (
                                            <span className="font-mono text-[10px] text-[#787774] animate-pulse">
                                                UPDATING...
                                            </span>
                                        )}
                                    </div>

                                    {/* Pro Grants */}
                                    <div>
                                        <span className="font-mono text-[9px] text-[#787774] uppercase block mb-1.5">PRO PASSES</span>
                                        <div className="grid grid-cols-3 gap-2">
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "pro", "trialing", 14)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#e8590c] bg-white dark:bg-[#202020] text-[#111] dark:text-white text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                +14d Pro Trial
                                            </button>
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "pro", "active", 30)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#e8590c] bg-white dark:bg-[#202020] text-[#111] dark:text-white text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                Pro 30 Days
                                            </button>
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "pro", "active", 365)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#e8590c] bg-white dark:bg-[#202020] text-[#111] dark:text-white text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                Pro 1 Year
                                            </button>
                                        </div>
                                    </div>

                                    {/* Business Grants */}
                                    <div>
                                        <span className="font-mono text-[9px] text-[#787774] uppercase block mb-1.5">BUSINESS TIERS</span>
                                        <div className="grid grid-cols-3 gap-2">
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "business", "active", 30)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#8B5CF6] bg-white dark:bg-[#202020] text-[#5B3E8C] dark:text-[#C4B5FD] text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                Business 30d
                                            </button>
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "business", "active", 365)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#8B5CF6] bg-white dark:bg-[#202020] text-[#5B3E8C] dark:text-[#C4B5FD] text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                Business 1yr
                                            </button>
                                            <button
                                                disabled={isUpdatingPlan}
                                                onClick={() => handleUpdateUserPlan(selectedUser.id, "business", "active", null)}
                                                className="border border-[#EAEAEA] dark:border-[#333] hover:border-[#8B5CF6] bg-white dark:bg-[#202020] text-[#5B3E8C] dark:text-[#C4B5FD] font-bold text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                            >
                                                VIP Lifetime
                                            </button>
                                        </div>
                                    </div>

                                    {/* Reset to Free */}
                                    <div className="pt-2 border-t border-[#EAEAEA] dark:border-[#222]">
                                        <button
                                            disabled={isUpdatingPlan}
                                            onClick={() => handleUpdateUserPlan(selectedUser.id, "free", "inactive", null)}
                                            className="w-full border border-red-200 dark:border-red-900/40 hover:bg-red-50 dark:hover:bg-red-950/20 text-red-600 dark:text-red-400 text-[10px] font-mono py-1.5 px-2 rounded transition-colors text-center disabled:opacity-50"
                                        >
                                            Downgrade / Reset to Free Plan
                                        </button>
                                    </div>
                                </div>

                                {/* ── PASSWORD RESET DISPATCH ── */}
                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded p-4 bg-[#FBFBFA] dark:bg-[#151515] space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10px] text-[#787774] font-bold uppercase tracking-wider">
                                            🔑 PASSWORD RECOVERY
                                        </span>
                                        <button
                                            disabled={isGeneratingReset}
                                            onClick={() => handleGeneratePasswordReset(selectedUser.email)}
                                            className="text-[10px] font-mono text-[#e8590c] hover:underline uppercase disabled:opacity-50"
                                        >
                                            {isGeneratingReset ? "GENERATING..." : "GENERATE RESET LINK"}
                                        </button>
                                    </div>

                                    {generatedResetLink && (
                                        <div className="space-y-1.5 pt-2">
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="text"
                                                    readOnly
                                                    value={generatedResetLink}
                                                    className="w-full bg-white dark:bg-[#1A1A1A] border border-[#EAEAEA] dark:border-[#262626] rounded px-2.5 py-1.5 text-[10px] font-mono text-[#111] dark:text-white"
                                                />
                                                <button
                                                    onClick={() => copyToClipboard(generatedResetLink, "reset_link_copy", "Recovery link copied")}
                                                    className="shrink-0 bg-[#111] text-white dark:bg-white dark:text-[#111] px-2.5 py-1.5 rounded text-[10px] font-mono"
                                                >
                                                    COPY
                                                </button>
                                            </div>
                                            <p className="font-mono text-[9px] text-[#346538] dark:text-[#86EFAC]">
                                                ✓ Link active. Copy & send to customer on WhatsApp or email.
                                            </p>
                                        </div>
                                    )}
                                </div>

                                {/* ── CLOUD DOCUMENT INSPECTOR ── */}
                                <div className="border border-[#EAEAEA] dark:border-[#262626] rounded p-4 bg-[#FBFBFA] dark:bg-[#151515] space-y-2">
                                    <div className="flex items-center justify-between">
                                        <span className="font-mono text-[10px] text-[#787774] font-bold uppercase tracking-wider">
                                            📂 CLOUD DOCUMENTS
                                        </span>
                                        <button
                                            disabled={isLoadingDocs}
                                            onClick={() => handleFetchUserDocs(selectedUser.id)}
                                            className="text-[10px] font-mono text-[#e8590c] hover:underline uppercase disabled:opacity-50"
                                        >
                                            {isLoadingDocs ? "FETCHING..." : userDocs ? "REFRESH DOCS" : "INSPECT CLOUD DOCS"}
                                        </button>
                                    </div>

                                    {userDocs && (
                                        <div className="pt-2">
                                            {userDocs.length === 0 ? (
                                                <p className="font-mono text-[10px] text-[#787774]">No cloud documents recorded for this user yet.</p>
                                            ) : (
                                                <div className="max-h-56 overflow-y-auto space-y-1.5">
                                                    {userDocs.map((doc) => (
                                                        <div key={doc.id} className="border border-[#EAEAEA] dark:border-[#222] bg-white dark:bg-[#181818] p-2 rounded flex items-center justify-between font-mono text-[10px]">
                                                            <div>
                                                                <span className="uppercase font-bold text-[#111] dark:text-white mr-1.5">[{doc.type}]</span>
                                                                <span className="text-[#787774]">{doc.customer_name || "Walk-in"}</span>
                                                                <span className="block text-[9px] text-[#A1A1AA] mt-0.5">
                                                                    {new Date(doc.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                                                                </span>
                                                            </div>
                                                            <div className="text-right">
                                                                <span className="font-bold text-[#111] dark:text-white">
                                                                    {doc.currency} {Number(doc.amount).toLocaleString()}
                                                                </span>
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Action buttons at drawer footer */}
                        <div className="pt-6 border-t border-[#EAEAEA] dark:border-[#222] space-y-2">
                            <button
                                onClick={() => {
                                    setSendlyTo(selectedUser.email);
                                    setActiveTab("outreach");
                                    setSelectedUser(null);
                                    showToast(`Loaded ${selectedUser.email} into Sendly Dispatcher`, "info");
                                }}
                                className="w-full bg-[#e8590c] hover:bg-[#cf4e0a] text-white text-xs font-bold py-3 rounded flex items-center justify-center gap-2 transition-colors"
                            >
                                COMPOSE VIA SENDLY API
                            </button>
                            <a
                                href={`mailto:${selectedUser.email}?subject=Hello from Proofa&body=Hi ${selectedUser.businessName || 'there'},`}
                                className="w-full bg-[#111111] hover:bg-[#333333] dark:bg-[#EEEEEE] dark:hover:bg-[#CCCCCC] dark:text-[#111] text-white text-xs font-medium py-2.5 rounded flex items-center justify-center gap-2 transition-colors"
                            >
                                OPEN EMAIL CLIENT (BCC)
                            </a>
                            <button
                                onClick={() => {
                                    setSelectedUser(null);
                                    setUserDocs(null);
                                    setGeneratedResetLink(null);
                                }}
                                className="w-full border border-[#EAEAEA] dark:border-[#222] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] text-xs font-mono py-2.5 rounded transition-colors text-[#787774]"
                            >
                                DISMISS
                            </button>
                        </div>
                    </div>
                </div>
            )}
            {/* ── SHADOW LEAD INSPECTION DRAWER ──────────────────────────────── */}
            {selectedShadow && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-xs transition-opacity animate-in fade-in duration-200">
                    <div className="w-full max-w-lg bg-white dark:bg-[#121212] border-l border-[#EAEAEA] dark:border-[#222] h-full overflow-y-auto p-8 shadow-2xl flex flex-col justify-between">
                        <div>
                            {/* Drawer Header */}
                            <div className="flex items-center justify-between border-b border-[#EAEAEA] dark:border-[#1F1F1F] pb-4 mb-6">
                                <span className="font-mono text-xs tracking-wider uppercase text-[#787774]">
                                    SHADOW MERCHANT DOSSIER
                                </span>
                                <button
                                    onClick={() => setSelectedShadow(null)}
                                    className="font-mono text-xs text-[#787774] hover:text-[#111] dark:hover:text-white transition-colors"
                                >
                                    [CLOSE ✕]
                                </button>
                            </div>

                            {/* Identity Title */}
                            <div className="mb-6">
                                <h2 className="text-2xl font-bold tracking-tight text-[#111] dark:text-white">
                                    {selectedShadow.businessName || "Anonymous Vendor"}
                                </h2>
                                <p className="font-mono text-xs text-[#e8590c] mt-1">
                                    {selectedShadow.contactPhone ? `WhatsApp: +${selectedShadow.contactPhone}` : "No phone captured"}
                                </p>
                            </div>

                            {/* Details Grid */}
                            <div className="space-y-4">
                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4 bg-[#F7F6F3] dark:bg-[#181818]">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">SHADOW_ID</span>
                                    <div className="flex items-center justify-between font-mono text-xs text-[#111] dark:text-white">
                                        <span className="truncate max-w-[280px]">{selectedShadow.id}</span>
                                        <button
                                            onClick={() => copyToClipboard(selectedShadow.id, "shadow_id_copy", "Shadow ID copied")}
                                            className="text-[10px] text-[#e8590c] hover:underline uppercase ml-2 shrink-0"
                                        >
                                            {copiedKey === "shadow_id_copy" ? "COPIED" : "COPY"}
                                        </button>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">ENVIRONMENT</span>
                                        <span className="font-mono text-xs font-bold text-[#111] dark:text-white">
                                            {selectedShadow.devicePlatform} {selectedShadow.isPWA ? "(PWA Installed)" : "(Web)"}
                                        </span>
                                    </div>
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">DOCUMENTS EXPORTED</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            {selectedShadow.totalDocs} ({selectedShadow.receiptCount}r / {selectedShadow.invoiceCount}i / {selectedShadow.orderCount}o)
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-2 gap-3">
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">GROSS SHADOW VOLUME</span>
                                        <span className="font-mono text-sm font-bold text-[#111] dark:text-white">
                                            ₦{selectedShadow.totalVolumeNGN.toLocaleString()}
                                        </span>
                                    </div>
                                    <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                        <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">AUTH USER LINK</span>
                                        <span className="font-mono text-xs font-bold text-[#787774]">
                                            {selectedShadow.userId ? "Linked to Auth" : "Unauthenticated Guest"}
                                        </span>
                                    </div>
                                </div>

                                {/* Behavioral Tags */}
                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-2">TARGETING TAGS</span>
                                    <div className="flex flex-wrap gap-1.5">
                                        {selectedShadow.featureTags.map(tag => (
                                            <span key={tag} className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#EDF3EC] dark:bg-[#152617] text-[#346538] dark:text-[#86EFAC] font-medium">
                                                {tag}
                                            </span>
                                        ))}
                                    </div>
                                </div>

                                {/* Discovered Catalog / Top Items */}
                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-2">TOP CATALOG ITEMS</span>
                                    {selectedShadow.topItems.length > 0 ? (
                                        <div className="flex flex-wrap gap-1.5">
                                            {selectedShadow.topItems.map(item => (
                                                <span key={item} className="px-2 py-0.5 rounded text-[11px] font-mono bg-[#F7F6F3] dark:bg-[#1A1A1A] text-[#111] dark:text-[#EAEAEA] border border-[#EAEAEA] dark:border-[#262626]">
                                                    {item}
                                                </span>
                                            ))}
                                        </div>
                                    ) : (
                                        <span className="font-mono text-xs text-[#787774]">No line item data logged yet</span>
                                    )}
                                </div>

                                <div className="border border-[#EAEAEA] dark:border-[#222] rounded p-4">
                                    <span className="font-mono text-[10px] text-[#787774] uppercase block mb-1">FIRST SEEN // LAST ACTIVE</span>
                                    <span className="font-mono text-xs text-[#111] dark:text-white block">
                                        First: {new Date(selectedShadow.firstSeenAt).toUTCString()}
                                    </span>
                                    <span className="font-mono text-xs text-[#787774] block mt-1">
                                        Active: {new Date(selectedShadow.lastActiveAt).toUTCString()}
                                    </span>
                                </div>
                            </div>
                        </div>

                        {/* Action buttons at drawer footer */}
                        <div className="pt-6 border-t border-[#EAEAEA] dark:border-[#222] space-y-2">
                            {selectedShadow.contactPhone ? (
                                <a
                                    href={`https://wa.me/${selectedShadow.contactPhone}?text=${encodeURIComponent(
                                        `Hello ${selectedShadow.businessName || "there"}! 👋 I noticed you've been using Proofa for your business receipts. How has the experience been? If you'd like your business logo & custom branding without watermarks, I can activate a free 14-day Pro trial for you today.`
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full bg-[#25D366] hover:bg-[#20BA5A] text-white text-xs font-medium py-3 rounded flex items-center justify-center gap-2 transition-colors"
                                >
                                    OPEN WHATSAPP CONVERSATION
                                </a>
                            ) : (
                                <button
                                    disabled
                                    className="w-full bg-[#EAEAEA] dark:bg-[#222] text-[#A1A1AA] text-xs font-mono py-3 rounded text-center cursor-not-allowed"
                                >
                                    PHONE NOT DETECTED YET
                                </button>
                            )}

                            <button
                                onClick={() => {
                                    const pitch = `Hello ${selectedShadow.businessName || "there"}! 👋 I noticed you've been using Proofa for your business receipts. As a special courtesy, I'd like to gift your business a free 14-Day Pro Pass so you can upload your logo, remove watermarks, and use multi-device sync. Just let me know if you'd like me to activate this for you!`;
                                    navigator.clipboard.writeText(pitch);
                                    showToast("14-Day Pro Promo Pitch copied to clipboard", "success");
                                }}
                                className="w-full border border-[#EAEAEA] dark:border-[#262626] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] text-[#111] dark:text-white text-xs font-mono py-2.5 rounded transition-colors text-center"
                            >
                                COPY 14-DAY PRO PASS PITCH
                            </button>

                            <button
                                onClick={() => setSelectedShadow(null)}
                                className="w-full border border-[#EAEAEA] dark:border-[#222] hover:bg-[#F7F6F3] dark:hover:bg-[#1A1A1A] text-xs font-mono py-2.5 rounded transition-colors text-[#787774]"
                            >
                                DISMISS
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
