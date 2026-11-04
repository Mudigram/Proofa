"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Modal } from "@/components/ui/Modal";
import { cropAndScaleLogo } from "@/lib/imageUtils";
import { ZoomIn, ZoomOut, RotateCcw, Maximize2, Minimize2, Check, Sparkles } from "lucide-react";
import { triggerHaptic } from "@/lib/haptics";

interface LogoAdjustModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageSrc: string;
    businessName: string;
    onSave: (adjustedDataUrl: string) => void;
}

export function LogoAdjustModal({
    isOpen,
    onClose,
    imageSrc,
    businessName,
    onSave,
}: LogoAdjustModalProps) {
    const [scale, setScale] = useState<number>(1.0);
    const [offsetX, setOffsetX] = useState<number>(0);
    const [offsetY, setOffsetY] = useState<number>(0);
    const [bgOption, setBgOption] = useState<"transparent" | "white">("transparent");
    const [isSaving, setIsSaving] = useState(false);

    // Drag tracking state
    const isDragging = useRef(false);
    const dragStart = useRef({ x: 0, y: 0, startOffX: 0, startOffY: 0 });

    // Reset when modal opens with new image
    useEffect(() => {
        if (isOpen) {
            setScale(1.0);
            setOffsetX(0);
            setOffsetY(0);
            setBgOption("transparent");
        }
    }, [isOpen, imageSrc]);

    // Handle touch/mouse dragging to pan the logo
    const handlePointerDown = (e: React.PointerEvent) => {
        isDragging.current = true;
        dragStart.current = {
            x: e.clientX,
            y: e.clientY,
            startOffX: offsetX,
            startOffY: offsetY,
        };
        (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (!isDragging.current) return;
        const deltaX = e.clientX - dragStart.current.x;
        const deltaY = e.clientY - dragStart.current.y;
        // Sensitivity dampener
        setOffsetX(Math.max(-80, Math.min(80, dragStart.current.startOffX + deltaX * 0.8)));
        setOffsetY(Math.max(-80, Math.min(80, dragStart.current.startOffY + deltaY * 0.8)));
    };

    const handlePointerUp = () => {
        isDragging.current = false;
    };

    const handleReset = () => {
        triggerHaptic("light");
        setScale(1.0);
        setOffsetX(0);
        setOffsetY(0);
    };

    const handleFit = () => {
        triggerHaptic("light");
        setScale(0.85);
        setOffsetX(0);
        setOffsetY(0);
    };

    const handleFill = () => {
        triggerHaptic("light");
        setScale(1.35);
    };

    const handleApply = async () => {
        triggerHaptic("medium");
        setIsSaving(true);
        try {
            const adjusted = await cropAndScaleLogo({
                sourceUrl: imageSrc,
                scale,
                offsetX,
                offsetY,
                outputSize: 512,
                backgroundColor: bgOption === "white" ? "#ffffff" : "transparent",
            });
            onSave(adjusted);
            onClose();
        } catch (err) {
            console.error("[LogoAdjustModal] Apply failed:", err);
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <Modal
            isOpen={isOpen}
            onClose={onClose}
            title="Adjust Logo Size & Framing"
            maxWidth="max-w-md"
        >
            <div className="flex flex-col gap-5 p-1">
                {/* ── Visual Viewport (Drag & Preview Area) ── */}
                <div className="flex flex-col items-center justify-center">
                    <p className="text-[11px] font-bold text-surface-400 dark:text-surface-500 uppercase tracking-widest mb-2 flex items-center gap-1.5">
                        <Sparkles size={12} className="text-primary-500" />
                        Drag to reposition • Pinch or slide to zoom
                    </p>

                    <div
                        onPointerDown={handlePointerDown}
                        onPointerMove={handlePointerMove}
                        onPointerUp={handlePointerUp}
                        onPointerCancel={handlePointerUp}
                        className={`relative w-56 h-56 rounded-3xl overflow-hidden border-2 border-primary-500/30 shadow-xl cursor-grab active:cursor-grabbing select-none touch-none flex items-center justify-center ${
                            bgOption === "white" ? "bg-white" : "bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] dark:bg-[radial-gradient(#27272a_1px,transparent_1px)] [background-size:12px_12px]"
                        }`}
                    >
                        {/* Circle overlay guide showing how it frames inside receipt badge */}
                        <div className="absolute inset-3 rounded-full border-2 border-dashed border-primary-500/40 pointer-events-none z-10" />

                        {/* Logo image with live transform */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={imageSrc}
                            alt="Logo preview"
                            draggable={false}
                            className="max-w-full max-h-full object-contain pointer-events-none transition-transform duration-75"
                            style={{
                                transform: `translate(${offsetX}px, ${offsetY}px) scale(${scale})`,
                            }}
                        />
                    </div>
                </div>

                {/* ── Zoom Slider & Controls ── */}
                <div className="flex flex-col gap-2 bg-surface-50 dark:bg-surface-800/50 p-4 rounded-2xl border border-surface-200/60 dark:border-surface-700/60">
                    <div className="flex items-center justify-between text-xs font-black uppercase tracking-wider text-surface-500 dark:text-surface-400">
                        <span>Logo Size</span>
                        <span className="font-mono text-primary-500">{Math.round(scale * 100)}%</span>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            type="button"
                            onClick={() => {
                                triggerHaptic("light");
                                setScale((s) => Math.max(0.4, Number((s - 0.1).toFixed(2))));
                            }}
                            className="w-8 h-8 rounded-xl bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 flex items-center justify-center text-surface-600 dark:text-surface-300 active:scale-95 transition-all shadow-sm"
                            aria-label="Zoom out"
                        >
                            <ZoomOut size={16} />
                        </button>

                        <input
                            type="range"
                            min="0.4"
                            max="2.5"
                            step="0.05"
                            value={scale}
                            onChange={(e) => setScale(parseFloat(e.target.value))}
                            className="flex-1 accent-primary-500 cursor-pointer h-2 bg-surface-200 dark:bg-surface-700 rounded-lg"
                        />

                        <button
                            type="button"
                            onClick={() => {
                                triggerHaptic("light");
                                setScale((s) => Math.min(2.5, Number((s + 0.1).toFixed(2))));
                            }}
                            className="w-8 h-8 rounded-xl bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 flex items-center justify-center text-surface-600 dark:text-surface-300 active:scale-95 transition-all shadow-sm"
                            aria-label="Zoom in"
                        >
                            <ZoomIn size={16} />
                        </button>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="flex items-center justify-between gap-2 mt-2 pt-2 border-t border-surface-200/50 dark:border-surface-700/50">
                        <button
                            type="button"
                            onClick={handleFit}
                            className="flex-1 py-1.5 px-2 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-xl text-[10px] font-black uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center justify-center gap-1 active:scale-95 transition-all"
                        >
                            <Minimize2 size={12} />
                            Fit All
                        </button>
                        <button
                            type="button"
                            onClick={handleFill}
                            className="flex-1 py-1.5 px-2 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-xl text-[10px] font-black uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center justify-center gap-1 active:scale-95 transition-all"
                        >
                            <Maximize2 size={12} />
                            Fill Badge
                        </button>
                        <button
                            type="button"
                            onClick={handleReset}
                            className="flex-1 py-1.5 px-2 bg-white dark:bg-surface-700 border border-surface-200 dark:border-surface-600 rounded-xl text-[10px] font-black uppercase tracking-wider text-surface-600 dark:text-surface-300 flex items-center justify-center gap-1 active:scale-95 transition-all"
                        >
                            <RotateCcw size={12} />
                            Reset
                        </button>
                    </div>
                </div>

                {/* ── Background Option (Transparent vs Clean White) ── */}
                <div className="flex items-center justify-between px-1">
                    <span className="text-[11px] font-bold text-surface-500 uppercase tracking-widest">
                        Background
                    </span>
                    <div className="flex gap-1.5 bg-surface-100 dark:bg-surface-800 p-1 rounded-xl border border-surface-200 dark:border-surface-700">
                        <button
                            type="button"
                            onClick={() => {
                                triggerHaptic("light");
                                setBgOption("transparent");
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                bgOption === "transparent"
                                    ? "bg-white dark:bg-surface-700 text-primary-500 shadow-sm"
                                    : "text-surface-500 hover:text-surface-800"
                            }`}
                        >
                            Transparent
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                triggerHaptic("light");
                                setBgOption("white");
                            }}
                            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                                bgOption === "white"
                                    ? "bg-white dark:bg-surface-700 text-primary-500 shadow-sm"
                                    : "text-surface-500 hover:text-surface-800"
                            }`}
                        >
                            White Fill
                        </button>
                    </div>
                </div>

                {/* ── Mini "On Receipt" Live Preview Chip ── */}
                <div className="p-3 bg-white dark:bg-surface-900 border border-surface-200 dark:border-surface-800 rounded-2xl shadow-sm flex items-center gap-3">
                    <div
                        className={`w-12 h-12 rounded-xl border border-surface-200/80 dark:border-surface-700 overflow-hidden flex items-center justify-center ${
                            bgOption === "white" ? "bg-white" : "bg-surface-50 dark:bg-surface-800"
                        }`}
                    >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={imageSrc}
                            alt="Mini preview"
                            className="max-w-full max-h-full object-contain pointer-events-none"
                            style={{
                                transform: `translate(${offsetX * 0.22}px, ${offsetY * 0.22}px) scale(${scale})`,
                            }}
                        />
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-surface-900 dark:text-surface-50 truncate">
                            {businessName || "Your Business"}
                        </p>
                        <p className="text-[10px] text-surface-400 font-mono">
                            Preview on receipt header
                        </p>
                    </div>
                </div>

                {/* ── Modal Footer Buttons ── */}
                <div className="flex items-center gap-3 pt-2">
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex-1 py-3.5 px-4 bg-surface-100 dark:bg-surface-800 hover:bg-surface-200 dark:hover:bg-surface-700 text-surface-600 dark:text-surface-300 font-bold rounded-2xl text-xs uppercase tracking-wider transition-all"
                    >
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleApply}
                        disabled={isSaving}
                        className="flex-1 py-3.5 px-4 bg-primary-500 hover:bg-primary-600 text-white font-black rounded-2xl text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg shadow-primary-500/25 active:scale-[0.98] transition-all disabled:opacity-50"
                    >
                        <Check size={16} />
                        {isSaving ? "Saving..." : "Apply Size"}
                    </button>
                </div>
            </div>
        </Modal>
    );
}
