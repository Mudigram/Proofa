"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { useProGate } from "@/hooks/useProGate";
import { Crown, AlertTriangle, SlidersHorizontal, Loader2, Sparkles } from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "./Toast";
import { BrandLogo } from "./BrandLogo";
import { Modal } from "./Modal";
import { LogoAdjustModal } from "./LogoAdjustModal";
import { resizeAndCompressImage } from "@/lib/imageUtils";

interface LogoUploadProps {
    value?: string;
    onChange: (base64?: string) => void;
    label?: string;
}

export const LogoUpload = ({ value, onChange, label = "Business Logo" }: LogoUploadProps) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const { isPro, gate } = useProGate();
    const { profile } = useAuth();
    const { showToast } = useToast();

    const [isConfirmRemoveOpen, setIsConfirmRemoveOpen] = useState(false);
    const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
    const [adjustSource, setAdjustSource] = useState<string | null>(null);
    const [isProcessing, setIsProcessing] = useState(false);

    const businessName = profile?.businessName || "Your Business";

    const handleClick = () => {
        // Shadow tracking: log logo intent & pro usage
        import("@/lib/telemetry").then(({ trackFeatureIntent, trackProFeatureBlocked, trackProFeatureUsed }) => {
            trackFeatureIntent("logo_upload", { hasExistingLogo: Boolean(value) });
            if (!isPro) {
                trackProFeatureBlocked("logo_upload");
            } else {
                trackProFeatureUsed("logo_upload");
            }
        }).catch(() => {});

        if (!gate("logo")) return;
        fileInputRef.current?.click();
    };

    const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        // Reset input value so re-selecting same file fires onChange
        e.target.value = "";

        // Restrict raw upload to 10MB
        if (file.size > 10 * 1024 * 1024) {
            showToast("Logo must be less than 10MB", "error");
            return;
        }

        try {
            setIsProcessing(true);
            // Downscale to a clean receipt-ready 600px frame (<150KB)
            const compressed = await resizeAndCompressImage(file, 600);
            setAdjustSource(compressed);
            setIsAdjustModalOpen(true);
        } catch (err) {
            console.error("[LogoUpload] processing failed:", err);
            showToast("Failed to process image", "error");
        } finally {
            setIsProcessing(false);
        }
    };

    const handleOpenAdjuster = (e: React.MouseEvent) => {
        e.stopPropagation();
        if (!value) return;
        setAdjustSource(value);
        setIsAdjustModalOpen(true);
    };

    const handleRemoveClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        setIsConfirmRemoveOpen(true);
    };

    const confirmRemove = () => {
        onChange(undefined);
        setIsConfirmRemoveOpen(false);
        showToast("Logo removed", "info");
    };

    const handleSaveAdjusted = (adjustedDataUrl: string) => {
        onChange(adjustedDataUrl);
        showToast("Logo size updated", "success");
    };

    return (
        <div className="flex flex-col gap-3">
            <div
                onClick={handleClick}
                className={`${value ? "bg-white dark:bg-surface-900 border-primary-500 shadow-xl shadow-primary-500/5" : "bg-gradient-to-br from-primary-50/50 to-white dark:from-primary-950/40 dark:to-surface-900 border-primary-100 dark:border-primary-800 hover:border-primary-300"
                    } border-2 border-dashed rounded-[2.5rem] p-6 flex flex-col items-center justify-center gap-4 text-center cursor-pointer active:scale-[0.99] transition-all duration-300 group relative`}
            >
                <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleFileChange}
                    className="hidden"
                    accept="image/*"
                />

                {isProcessing ? (
                    <div className="w-20 h-20 rounded-full bg-primary-50 dark:bg-primary-950/50 flex flex-col items-center justify-center gap-2 text-primary-500 animate-pulse">
                        <Loader2 size={28} className="animate-spin" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Optimizing...</span>
                    </div>
                ) : value ? (
                    <div className="flex flex-col items-center gap-3">
                        <div className="relative group/image">
                            <BrandLogo
                                src={value}
                                businessName={businessName}
                                size={96}
                                className="bg-white dark:bg-surface-800 p-2 shadow-sm rounded-2xl"
                            />
                            <button
                                type="button"
                                onClick={handleRemoveClick}
                                className="absolute -top-2.5 -right-2.5 bg-white dark:bg-surface-800 border border-surface-200 dark:border-surface-700 text-red-500 p-1.5 rounded-full shadow-lg hover:bg-red-50 dark:hover:bg-red-950/50 transition-all active:scale-95"
                                title="Remove logo"
                                aria-label="Remove logo"
                            >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                                    <line x1="18" y1="6" x2="6" y2="18" />
                                    <line x1="6" y1="6" x2="18" y2="18" />
                                </svg>
                            </button>
                        </div>

                        {/* Interactive adjustment action pill */}
                        <div className="flex items-center gap-2">
                            <button
                                type="button"
                                onClick={handleOpenAdjuster}
                                className="px-3 py-1.5 bg-primary-50 hover:bg-primary-100 dark:bg-primary-950/60 dark:hover:bg-primary-900/60 text-primary-600 dark:text-primary-300 rounded-xl text-[11px] font-black uppercase tracking-wider flex items-center gap-1.5 transition-all shadow-sm active:scale-95 border border-primary-200/60 dark:border-primary-800/60"
                            >
                                <SlidersHorizontal size={13} />
                                Adjust Size
                            </button>
                            <button
                                type="button"
                                onClick={handleClick}
                                className="px-3 py-1.5 bg-surface-100 hover:bg-surface-200 dark:bg-surface-800 dark:hover:bg-surface-700 text-surface-600 dark:text-surface-300 rounded-xl text-[11px] font-bold uppercase tracking-wider transition-all active:scale-95"
                            >
                                Replace
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-primary-100 to-primary-50 dark:from-primary-950/60 dark:to-primary-900/40 rounded-full flex items-center justify-center text-primary-600 dark:text-primary-400 shadow-inner group-hover:scale-110 transition-transform duration-500">
                        <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
                            <circle cx="12" cy="13" r="4" />
                            <line x1="18" y1="9" x2="18.01" y2="9" />
                        </svg>
                    </div>
                )}

                <div className="flex flex-col gap-1">
                    <h4 className="font-black text-surface-900 dark:text-surface-50 text-base tracking-tight">{label}</h4>
                    <p className="text-[10px] text-surface-400 dark:text-surface-500 font-bold uppercase tracking-[0.2em] max-w-[200px] mx-auto leading-relaxed">
                        {value ? "Tap to change or resize logo" : "Upload & customize logo scale"}
                    </p>
                </div>
            </div>

            {/* Post-Upload Upsell for Free Users */}
            {!isPro && value && (
                <Link href="/pricing" className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-900 rounded-2xl p-3 flex items-center gap-3 active:scale-[0.98] transition-all">
                    <div className="w-8 h-8 rounded-full bg-amber-100 dark:bg-amber-900/60 text-amber-600 dark:text-amber-400 flex items-center justify-center flex-shrink-0">
                        <Crown size={14} />
                    </div>
                    <div className="flex-1">
                        <p className="text-xs font-bold text-surface-900 dark:text-surface-50">Save logo for next time?</p>
                        <p className="text-[10px] font-medium text-surface-500 dark:text-surface-400 mt-0.5">Upgrade to Pro to auto-fetch your logo</p>
                    </div>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-surface-400 dark:text-surface-500">
                        <polyline points="9 18 15 12 9 6" />
                    </svg>
                </Link>
            )}

            {/* Interactive Logo Adjuster Modal */}
            {adjustSource && (
                <LogoAdjustModal
                    isOpen={isAdjustModalOpen}
                    onClose={() => setIsAdjustModalOpen(false)}
                    imageSrc={adjustSource}
                    businessName={businessName}
                    onSave={handleSaveAdjusted}
                />
            )}

            {/* Delete Logo Confirmation Modal */}
            <Modal
                isOpen={isConfirmRemoveOpen}
                onClose={() => setIsConfirmRemoveOpen(false)}
                title="Remove Business Logo?"
            >
                <div className="flex flex-col gap-4">
                    <div className="flex items-center gap-3 p-3 bg-red-50 dark:bg-red-950/40 text-red-700 dark:text-red-400 rounded-xl">
                        <AlertTriangle size={24} className="shrink-0" />
                        <p className="text-xs font-semibold">
                            Are you sure you want to remove your business logo? This will remove your branding from newly generated documents.
                        </p>
                    </div>

                    <div className="flex gap-3 mt-2">
                        <button
                            type="button"
                            onClick={() => setIsConfirmRemoveOpen(false)}
                            className="flex-1 py-3 bg-surface-100 dark:bg-surface-800 text-surface-700 dark:text-surface-300 font-bold rounded-xl active:scale-95 transition-all text-xs"
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            onClick={confirmRemove}
                            className="flex-1 py-3 bg-red-600 text-white font-bold rounded-xl shadow-md shadow-red-600/20 active:scale-95 transition-all text-xs"
                        >
                            Yes, Remove
                        </button>
                    </div>
                </div>
            </Modal>
        </div>
    );
};
