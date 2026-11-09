import React from "react";
import {
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { THEME } from "./theme";
import { TouchIndicator } from "./components/TouchIndicator";

export const ProofaStageshowReel: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // ─────────────────────────────────────────────────────────────────────────────
  // 1. SOUNDTRACK & AUDIO MIX
  // ─────────────────────────────────────────────────────────────────────────────
  const audioVolume = interpolate(frame, [0, 20, 620, 660], [0, 0.8, 0.8, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 2. TIMELINE PHASES
  // ─────────────────────────────────────────────────────────────────────────────
  // Phase 1 (0-240): Interactive Form Input
  // Phase 2 (240-380): Receipt Reveal with PAID Stamp
  // Phase 3 (380-530): Instant 1-Tap WhatsApp Share
  // Phase 4 (530-660): High-Impact Outro & Social CTA
  const isFormPhase = frame < 240;
  const isReceiptPhase = frame >= 240 && frame < 380;
  const isWhatsAppPhase = frame >= 380 && frame < 530;
  const isOutroPhase = frame >= 530;

  // ─────────────────────────────────────────────────────────────────────────────
  // 3. CINEMATIC CAMERA & PHONE STAGING (Stageshow Geometry)
  // ─────────────────────────────────────────────────────────────────────────────
  const phoneEntrance = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 85, mass: 0.9 },
  });

  const phoneScale = interpolate(
    frame,
    [0, 30, 230, 245, 270, 380, 400, 530, 560],
    [0.9, 1.0, 1.0, 0.97, 1.02, 1.02, 1.0, 1.0, 0.92],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const phoneTiltX = interpolate(
    frame,
    [0, 60, 240, 380, 530, 660],
    [4, 0, 1, 0, 2, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  const phoneTranslateY = interpolate(
    frame,
    [0, 40, 530, 580],
    [60, 0, 0, 40],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
  );

  // ─────────────────────────────────────────────────────────────────────────────
  // 4. TOP EDITORIAL HOOK CAPTIONS
  // ─────────────────────────────────────────────────────────────────────────────
  let headlineText = "Customer sent ₦45,000 on WhatsApp?";
  let subheadlineText = "Don't send an ugly handwritten biro receipt.";
  let badgeText = "INSTANT RECEIPT DEMO";

  if (frame >= 140 && frame < 240) {
    headlineText = "Tap once. Bank details attached.";
    subheadlineText = "Saved in your secure Proofa Bank Vault.";
    badgeText = "STEP 1: 10 SECONDS";
  } else if (frame >= 240 && frame < 380) {
    headlineText = "Official Branded Proof of Payment.";
    subheadlineText = "Clean, professional, and watermark-free.";
    badgeText = "STEP 2: AUTO GENERATED";
  } else if (frame >= 380 && frame < 530) {
    headlineText = "1-Tap Direct WhatsApp Delivery.";
    subheadlineText = "Buyer gets a verified receipt instantly.";
    badgeText = "STEP 3: CUSTOMER TRUST";
  } else if (frame >= 530) {
    headlineText = "Stop writing paper receipts.";
    subheadlineText = "Free for Nigerian vendors at proofa.ng";
    badgeText = "START IN 30 SECONDS";
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 5. TOUCH GESTURE CHOREOGRAPHY (Motion with Intent)
  // ─────────────────────────────────────────────────────────────────────────────
  // Coordinates relative to phone screen (688px wide x 1328px tall)
  let touchX = 344;
  let touchY = 900;
  let touchOpacity = 0;
  let isTapping = false;

  if (frame >= 20 && frame < 80) {
    // Target: Customer Name input (center x: 344, y: 350)
    touchOpacity = interpolate(frame, [20, 30, 75, 80], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    touchX = interpolate(frame, [20, 36], [480, 344], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    touchY = interpolate(frame, [20, 36], [580, 350], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    isTapping = frame >= 34 && frame <= 42;
  } else if (frame >= 80 && frame < 150) {
    // Target: Amount input (center x: 344, y: 500)
    touchOpacity = interpolate(frame, [80, 88, 140, 148], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    touchX = interpolate(frame, [80, 94], [344, 344], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    touchY = interpolate(frame, [80, 94], [350, 500], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    isTapping = frame >= 92 && frame <= 100;
  } else if (frame >= 150 && frame < 210) {
    // Target: Payment Method "Transfer" pill (center x: 230, y: 790)
    touchOpacity = interpolate(frame, [150, 158, 202, 210], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    touchX = interpolate(frame, [150, 168], [344, 230], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    touchY = interpolate(frame, [150, 168], [500, 790], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    isTapping = frame >= 166 && frame <= 174;
  } else if (frame >= 210 && frame < 260) {
    // Target: "Create Receipt" button (center x: 344, y: 1220)
    touchOpacity = interpolate(frame, [210, 218, 245, 255], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    touchX = interpolate(frame, [210, 226], [230, 344], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    touchY = interpolate(frame, [210, 226], [790, 1220], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    isTapping = frame >= 225 && frame <= 236;
  } else if (frame >= 360 && frame < 420) {
    // Target: "Share to WhatsApp" button on Receipt screen (center x: 344, y: 1210)
    touchOpacity = interpolate(frame, [360, 370, 405, 415], [0, 1, 1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    touchX = interpolate(frame, [360, 380], [344, 344], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    touchY = interpolate(frame, [360, 380], [980, 1210], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: THEME.easing.easeOut });
    isTapping = frame >= 378 && frame <= 388;
  }

  // ─────────────────────────────────────────────────────────────────────────────
  // 6. FORM TYPEWRITER & INTERACTION VALUES
  // ─────────────────────────────────────────────────────────────────────────────
  const customerNameChars = "Chioma Adeleke";
  const nameProgress = Math.floor(
    interpolate(frame, [40, 72], [0, customerNameChars.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const displayedName = customerNameChars.slice(0, nameProgress);

  const amountChars = "45,000";
  const amountProgress = Math.floor(
    interpolate(frame, [98, 130], [0, amountChars.length], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    })
  );
  const displayedAmount = amountProgress > 0 ? "₦" + amountChars.slice(0, amountProgress) : "";

  // Transfer button state
  const isTransferActive = frame >= 170;

  // ─────────────────────────────────────────────────────────────────────────────
  // 7. RECEIPT TRANSITION & PAID STAMP POP
  // ─────────────────────────────────────────────────────────────────────────────
  const receiptSpring = spring({
    frame: frame - 240,
    fps,
    config: { damping: 13, stiffness: 95 },
  });

  const paidStampPop = spring({
    frame: frame - 275,
    fps,
    config: { damping: 10, stiffness: 140 },
  });

  // ─────────────────────────────────────────────────────────────────────────────
  // 8. WHATSAPP CHAT SLIDE-IN
  // ─────────────────────────────────────────────────────────────────────────────
  const whatsappSlide = spring({
    frame: frame - 385,
    fps,
    config: { damping: 15, stiffness: 90 },
  });

  const messageBubblePop = spring({
    frame: frame - 410,
    fps,
    config: { damping: 12, stiffness: 110 },
  });

  return (
    <div
      style={{
        width: 1080,
        height: 1920,
        background: "#090A0E",
        position: "relative",
        overflow: "hidden",
        fontFamily: THEME.typography.sans,
      }}
    >
      {/* ── Background Audio ── */}
      <Audio
        src={staticFile("audio/deep-urban.wav")}
        volume={() => audioVolume}
      />

      {/* ── Ambient Studio Glow (Stageshow Lighting) ── */}
      <div
        style={{
          position: "absolute",
          top: -200,
          left: "50%",
          transform: "translateX(-50%)",
          width: 900,
          height: 900,
          background: "radial-gradient(circle, rgba(232, 89, 12, 0.15) 0%, rgba(9, 10, 14, 0) 70%)",
          filter: "blur(60px)",
          pointerEvents: "none",
        }}
      />

      {/* ── Top Hook Editorial Header ── */}
      <div
        style={{
          position: "absolute",
          top: 100,
          left: 0,
          width: "100%",
          textAlign: "center",
          padding: "0 60px",
          zIndex: 50,
        }}
      >
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: 8,
            padding: "8px 20px",
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.06)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            marginBottom: 20,
            backdropFilter: "blur(12px)",
          }}
        >
          <div
            style={{
              width: 8,
              height: 8,
              borderRadius: "50%",
              background: THEME.colors.primary,
              boxShadow: `0 0 10px ${THEME.colors.primary}`,
            }}
          />
          <span
            style={{
              fontSize: 14,
              fontWeight: 800,
              fontFamily: THEME.typography.mono,
              color: "#f4f4f5",
              letterSpacing: "0.12em",
            }}
          >
            {badgeText}
          </span>
        </div>

        <h1
          style={{
            fontSize: 54,
            fontWeight: 900,
            fontFamily: THEME.typography.heading,
            color: "#ffffff",
            lineHeight: 1.1,
            margin: "0 0 14px 0",
            letterSpacing: "-0.03em",
          }}
        >
          {headlineText}
        </h1>

        <p
          style={{
            fontSize: 24,
            fontWeight: 500,
            color: "#a1a1aa",
            margin: 0,
            lineHeight: 1.4,
          }}
        >
          {subheadlineText}
        </p>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
          PHONE STAGE FRAME (Stageshow Geometry)
      ───────────────────────────────────────────────────────────────────────────── */}
      <div
        style={{
          position: "absolute",
          top: 410,
          left: "50%",
          marginLeft: -360,
          width: 720,
          height: 1360,
          transform: `scale(${phoneScale}) translateY(${phoneTranslateY}px) rotateX(${phoneTiltX}deg)`,
          transformOrigin: "center center",
          perspective: 1200,
          zIndex: 20,
        }}
      >
        {/* Outer Titanium Chasis */}
        <div
          style={{
            width: "100%",
            height: "100%",
            borderRadius: 58,
            background: "#1c1c1f",
            padding: 16,
            boxShadow:
              "0 40px 100px rgba(0, 0, 0, 0.65), 0 12px 30px rgba(0, 0, 0, 0.4), inset 0 0 0 2px rgba(255, 255, 255, 0.15)",
            display: "flex",
            flexDirection: "column",
            overflow: "hidden",
            position: "relative",
          }}
        >
          {/* Dynamic Island Pill */}
          <div
            style={{
              position: "absolute",
              top: 26,
              left: "50%",
              transform: "translateX(-50%)",
              width: 170,
              height: 34,
              background: "#000000",
              borderRadius: 20,
              zIndex: 100,
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "0 12px",
            }}
          >
            <div style={{ width: 10, height: 10, borderRadius: "50%", background: "#0a0a0a" }} />
            <div style={{ width: 12, height: 12, borderRadius: "50%", background: "#111424", border: "1.5px solid #1a2238" }} />
          </div>

          {/* Screen Inner Viewport (688px x 1328px) */}
          <div
            style={{
              flex: 1,
              borderRadius: 44,
              background: "#F8F8FA",
              overflow: "hidden",
              position: "relative",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Status Bar */}
            <div
              style={{
                height: 52,
                display: "flex",
                justifyContent: "space-between",
                alignItems: "flex-end",
                padding: "0 34px 10px 34px",
                fontSize: 15,
                fontWeight: 700,
                color: "#18181b",
                fontFamily: THEME.typography.sans,
                zIndex: 60,
              }}
            >
              <span>9:41</span>
              <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 900 }}>5G</span>
                <div style={{ width: 22, height: 12, border: "2px solid #18181b", borderRadius: 4, padding: 1 }}>
                  <div style={{ width: "80%", height: "100%", background: "#18181b", borderRadius: 1 }} />
                </div>
              </div>
            </div>

            {/* Touch Indicator Pointer */}
            <TouchIndicator
              x={touchX}
              y={touchY}
              opacity={touchOpacity}
              isTapping={isTapping}
            />

            {/* ─────────────────────────────────────────────────────────────────
                VIEW 1: PROOFA FORM VIEW (Frames 0 - 240)
            ───────────────────────────────────────────────────────────────── */}
            <div
              style={{
                position: "absolute",
                top: 52,
                left: 0,
                right: 0,
                bottom: 0,
                padding: "24px 32px 36px 32px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                opacity: isFormPhase ? 1 : interpolate(frame, [240, 255], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                transform: `translateY(${isFormPhase ? 0 : interpolate(frame, [240, 260], [0, -80], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}px)`,
                pointerEvents: isFormPhase ? "auto" : "none",
              }}
            >
              {/* App Navigation Bar */}
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 28 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                    <div
                      style={{
                        width: 40,
                        height: 40,
                        borderRadius: 12,
                        background: THEME.colors.primary,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        color: "#fff",
                        fontWeight: 900,
                        fontSize: 22,
                        fontFamily: THEME.typography.heading,
                        boxShadow: "0 6px 16px rgba(232, 89, 12, 0.3)",
                      }}
                    >
                      P
                    </div>
                    <div>
                      <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0, color: "#09090b", fontFamily: THEME.typography.heading }}>
                        Proofa
                      </h2>
                      <span style={{ fontSize: 11, color: "#71717a", fontWeight: 600 }}>Fast Receipt Maker</span>
                    </div>
                  </div>

                  <div
                    style={{
                      background: "#fff",
                      border: "1.5px solid #e4e4e7",
                      borderRadius: 12,
                      padding: "6px 14px",
                      fontSize: 12,
                      fontWeight: 800,
                      color: "#18181b",
                      fontFamily: THEME.typography.mono,
                    }}
                  >
                    ₦ NGN
                  </div>
                </div>

                {/* Form Inputs Container */}
                <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
                  {/* Customer Input Field */}
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "#52525b", marginBottom: 8, display: "block" }}>
                      Customer Name
                    </label>
                    <div
                      style={{
                        background: "#ffffff",
                        border: `2px solid ${frame >= 35 && frame < 85 ? THEME.colors.primary : "#e4e4e7"}`,
                        borderRadius: 18,
                        padding: "16px 20px",
                        fontSize: 18,
                        fontWeight: 700,
                        color: displayedName ? "#09090b" : "#a1a1aa",
                        boxShadow: frame >= 35 && frame < 85 ? "0 0 0 4px rgba(232, 89, 12, 0.12)" : "0 2px 6px rgba(0,0,0,0.02)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{displayedName || "e.g. Chioma Adeleke"}</span>
                      {frame >= 35 && frame < 80 && (
                        <div style={{ width: 2, height: 22, background: THEME.colors.primary, animation: "blink 1s infinite" }} />
                      )}
                    </div>
                  </div>

                  {/* Amount Input Field */}
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "#52525b", marginBottom: 8, display: "block" }}>
                      Amount Received
                    </label>
                    <div
                      style={{
                        background: "#ffffff",
                        border: `2px solid ${frame >= 95 && frame < 150 ? THEME.colors.primary : "#e4e4e7"}`,
                        borderRadius: 18,
                        padding: "16px 20px",
                        fontSize: 24,
                        fontWeight: 900,
                        fontFamily: THEME.typography.heading,
                        color: displayedAmount ? THEME.colors.primary : "#a1a1aa",
                        boxShadow: frame >= 95 && frame < 150 ? "0 0 0 4px rgba(232, 89, 12, 0.12)" : "0 2px 6px rgba(0,0,0,0.02)",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                      }}
                    >
                      <span>{displayedAmount || "₦ 0.00"}</span>
                      {frame >= 95 && frame < 140 && (
                        <div style={{ width: 2, height: 24, background: THEME.colors.primary }} />
                      )}
                    </div>
                  </div>

                  {/* Item Summary Row */}
                  <div
                    style={{
                      background: "#ffffff",
                      borderRadius: 18,
                      padding: "16px 20px",
                      border: "1.5px solid #e4e4e7",
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                    }}
                  >
                    <div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#09090b" }}>Luxury Silk Boubou</div>
                      <div style={{ fontSize: 12, color: "#71717a", marginTop: 2 }}>Qty: 1 item • Category: Fashion</div>
                    </div>
                    <span style={{ fontSize: 16, fontWeight: 800, color: "#18181b" }}>₦45,000</span>
                  </div>

                  {/* Payment Method Selector */}
                  <div>
                    <label style={{ fontSize: 13, fontWeight: 700, color: "#52525b", marginBottom: 8, display: "block" }}>
                      Payment Method
                    </label>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                      {["Transfer", "Cash", "POS"].map((method) => {
                        const active = method === "Transfer" && isTransferActive;
                        return (
                          <div
                            key={method}
                            style={{
                              padding: "14px 10px",
                              borderRadius: 14,
                              background: active ? THEME.colors.primary : "#ffffff",
                              color: active ? "#ffffff" : "#52525b",
                              border: active ? `2px solid ${THEME.colors.primary}` : "1.5px solid #e4e4e7",
                              textAlign: "center",
                              fontSize: 14,
                              fontWeight: 800,
                              boxShadow: active ? "0 8px 18px rgba(232, 89, 12, 0.25)" : "none",
                              transition: "all 0.15s ease",
                            }}
                          >
                            {method}
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* 1-Tap Bank Vault Attachment */}
                  {isTransferActive && (
                    <div
                      style={{
                        background: "#fff7ed",
                        border: "1.5px dashed #fdba74",
                        borderRadius: 16,
                        padding: "12px 18px",
                        display: "flex",
                        alignItems: "center",
                        gap: 12,
                      }}
                    >
                      <div style={{ width: 10, height: 10, borderRadius: "50%", background: THEME.colors.primary }} />
                      <div style={{ flex: 1 }}>
                        <span style={{ fontSize: 12, fontWeight: 800, color: "#9a3412" }}>Vault Account Attached</span>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#18181b" }}>Access Bank • 0123456789</div>
                      </div>
                      <span style={{ fontSize: 11, fontWeight: 800, color: "#ea580c" }}>VERIFIED</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Generate Receipt Primary CTA Button */}
              <div
                style={{
                  background: THEME.colors.primary,
                  color: "#ffffff",
                  borderRadius: 22,
                  padding: "20px",
                  textAlign: "center",
                  fontSize: 19,
                  fontWeight: 900,
                  fontFamily: THEME.typography.heading,
                  boxShadow: "0 14px 34px rgba(232, 89, 12, 0.38)",
                  transform: `scale(${frame >= 225 && frame <= 236 ? 0.95 : 1})`,
                }}
              >
                Generate Receipt (₦45,000) →
              </div>
            </div>

            {/* ─────────────────────────────────────────────────────────────────
                VIEW 2: FINISHED PROOFA RECEIPT (Frames 240 - 380)
            ───────────────────────────────────────────────────────────────── */}
            {frame >= 235 && (
              <div
                style={{
                  position: "absolute",
                  top: 52,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  padding: "20px 28px 32px 28px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  opacity: isReceiptPhase ? 1 : interpolate(frame, [380, 395], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                  transform: `translateY(${
                    isReceiptPhase
                      ? interpolate(receiptSpring, [0, 1], [600, 0])
                      : interpolate(frame, [380, 400], [0, -60], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })
                  }px)`,
                  pointerEvents: isReceiptPhase ? "auto" : "none",
                }}
              >
                {/* Official Receipt Paper Card */}
                <div
                  style={{
                    background: "#ffffff",
                    borderRadius: 28,
                    border: "1.5px solid #e4e4e7",
                    padding: "32px 28px",
                    boxShadow: "0 20px 50px rgba(0, 0, 0, 0.08)",
                    position: "relative",
                  }}
                >
                  {/* PAID Stamp Popup */}
                  {frame >= 275 && (
                    <div
                      style={{
                        position: "absolute",
                        top: 28,
                        right: 28,
                        transform: `scale(${paidStampPop}) rotate(-12deg)`,
                        border: "3px solid #16a34a",
                        borderRadius: 14,
                        padding: "6px 16px",
                        background: "#f0fdf4",
                        color: "#16a34a",
                        fontWeight: 900,
                        fontSize: 22,
                        fontFamily: THEME.typography.heading,
                        letterSpacing: "0.08em",
                        boxShadow: "0 8px 20px rgba(22, 163, 74, 0.25)",
                        zIndex: 10,
                      }}
                    >
                      PAID
                    </div>
                  )}

                  {/* Vendor Brand Header */}
                  <div style={{ marginBottom: 24 }}>
                    <span style={{ fontSize: 11, fontWeight: 800, color: THEME.colors.primary, letterSpacing: "0.15em" }}>
                      OFFICIAL PROOF OF PAYMENT
                    </span>
                    <h3 style={{ fontSize: 24, fontWeight: 900, color: "#09090b", margin: "4px 0 2px 0", fontFamily: THEME.typography.heading }}>
                      Chioma Luxe Apparel
                    </h3>
                    <p style={{ fontSize: 12, color: "#71717a", margin: 0 }}>Lekki Phase 1, Lagos • +234 803 123 4567</p>
                  </div>

                  {/* Dashed Separator */}
                  <div style={{ height: 1, borderTop: "2px dashed #e4e4e7", margin: "18px 0" }} />

                  {/* Customer & Transaction Meta */}
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 18, fontSize: 13 }}>
                    <div>
                      <span style={{ color: "#71717a", display: "block" }}>Customer</span>
                      <strong style={{ color: "#09090b" }}>Chioma Adeleke</strong>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ color: "#71717a", display: "block" }}>Receipt No.</span>
                      <strong style={{ color: "#09090b", fontFamily: THEME.typography.mono }}>#PF-49102</strong>
                    </div>
                  </div>

                  {/* Line Items */}
                  <div style={{ background: "#f8f8fa", borderRadius: 16, padding: "16px 18px", marginBottom: 20 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                      <div>
                        <strong style={{ fontSize: 14, color: "#18181b" }}>1x Luxury Silk Boubou</strong>
                        <span style={{ display: "block", fontSize: 12, color: "#71717a" }}>Color: Emerald Green</span>
                      </div>
                      <strong style={{ fontSize: 15, color: "#18181b" }}>₦45,000</strong>
                    </div>
                  </div>

                  {/* Total Amount Box */}
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      paddingTop: 14,
                      borderTop: "2px solid #f4f4f5",
                    }}
                  >
                    <span style={{ fontSize: 15, fontWeight: 700, color: "#52525b" }}>Total Paid (Transfer)</span>
                    <span style={{ fontSize: 32, fontWeight: 900, color: "#09090b", fontFamily: THEME.typography.heading }}>
                      ₦45,000
                    </span>
                  </div>
                </div>

                {/* WhatsApp Direct Share Button */}
                <div
                  style={{
                    background: "#25D366",
                    color: "#ffffff",
                    borderRadius: 22,
                    padding: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 12,
                    fontSize: 20,
                    fontWeight: 900,
                    fontFamily: THEME.typography.heading,
                    boxShadow: "0 14px 34px rgba(37, 211, 102, 0.4)",
                    transform: `scale(${frame >= 378 && frame <= 388 ? 0.94 : 1})`,
                  }}
                >
                  <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.007c.106.005.249-.04.39.297.144.35.491 1.199.534 1.286.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86.173.086.275.072.376-.043.101-.116.433-.506.549-.68.116-.173.231-.144.39-.086.159.058 1.011.477 1.184.564.173.087.289.13.332.202.043.073.043.419-.101.824z" />
                  </svg>
                  <span>Share to WhatsApp (1-Tap)</span>
                </div>
              </div>
            )}

            {/* ─────────────────────────────────────────────────────────────────
                VIEW 3: REALISTIC WHATSAPP CHAT PREVIEW (Frames 380 - 530)
            ───────────────────────────────────────────────────────────────── */}
            {frame >= 375 && (
              <div
                style={{
                  position: "absolute",
                  top: 52,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  background: "#EFEAE2",
                  display: "flex",
                  flexDirection: "column",
                  transform: `translateY(${interpolate(whatsappSlide, [0, 1], [700, 0])}px)`,
                  opacity: isWhatsAppPhase ? 1 : interpolate(frame, [530, 545], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
                }}
              >
                {/* WhatsApp Native App Header */}
                <div
                  style={{
                    background: "#075E54",
                    padding: "16px 20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    color: "#ffffff",
                    boxShadow: "0 2px 8px rgba(0,0,0,0.15)",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                    <span style={{ fontSize: 20 }}>←</span>
                    <div
                      style={{
                        width: 44,
                        height: 44,
                        borderRadius: "50%",
                        background: "#25D366",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: 900,
                        fontSize: 18,
                        color: "#fff",
                      }}
                    >
                      CA
                    </div>
                    <div>
                      <h4 style={{ fontSize: 17, fontWeight: 700, margin: 0 }}>Chioma Adeleke</h4>
                      <span style={{ fontSize: 12, color: "#a7f3d0" }}>online</span>
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 18, fontSize: 18 }}>
                    <span>📞</span>
                    <span>⋮</span>
                  </div>
                </div>

                {/* Chat Feed Area */}
                <div style={{ flex: 1, padding: "28px 20px", display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
                  {/* Sent WhatsApp Bubble */}
                  <div
                    style={{
                      alignSelf: "flex-end",
                      maxWidth: "88%",
                      background: "#D9FDD3",
                      borderRadius: "18px 18px 4px 18px",
                      padding: 14,
                      boxShadow: "0 2px 8px rgba(0,0,0,0.08)",
                      transform: `scale(${messageBubblePop})`,
                      transformOrigin: "bottom right",
                    }}
                  >
                    {/* Attached Receipt Visual Card */}
                    <div
                      style={{
                        background: "#ffffff",
                        borderRadius: 14,
                        padding: "14px 16px",
                        border: "1px solid #c7ebbe",
                        marginBottom: 10,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                        <div
                          style={{
                            width: 28,
                            height: 28,
                            borderRadius: 8,
                            background: THEME.colors.primary,
                            color: "#fff",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: 14,
                            fontWeight: 900,
                          }}
                        >
                          P
                        </div>
                        <div>
                          <strong style={{ fontSize: 13, color: "#111", display: "block" }}>Proofa Official Receipt</strong>
                          <span style={{ fontSize: 11, color: "#71717a" }}>PDF • 142 KB</span>
                        </div>
                      </div>

                      <div
                        style={{
                          background: "#f4fdf4",
                          borderRadius: 8,
                          padding: "8px 12px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                        }}
                      >
                        <span style={{ fontSize: 12, color: "#166534", fontWeight: 700 }}>Total Paid:</span>
                        <strong style={{ fontSize: 15, color: "#166534" }}>₦45,000</strong>
                      </div>
                    </div>

                    <p style={{ margin: "0 0 6px 0", fontSize: 15, color: "#111827", lineHeight: 1.4 }}>
                      Hello Chioma! Here is your official receipt for the Luxury Silk Boubou (₦45,000). Thank you for shopping with us! 🧾✨
                    </p>

                    <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 4 }}>
                      <span style={{ fontSize: 11, color: "#6b7280" }}>12:45 PM</span>
                      <span style={{ fontSize: 12, color: "#38bdf8", fontWeight: 900 }}>✓✓</span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ─────────────────────────────────────────────────────────────────────────────
          OUTRO CARD & BRAND STING (Frames 530 - 660)
      ───────────────────────────────────────────────────────────────────────────── */}
      {isOutroPhase && (
        <div
          style={{
            position: "absolute",
            bottom: 120,
            left: 0,
            width: "100%",
            textAlign: "center",
            padding: "0 60px",
            zIndex: 80,
            opacity: interpolate(frame, [530, 560], [0, 1]),
            transform: `translateY(${interpolate(frame, [530, 560], [40, 0])}px)`,
          }}
        >
          <div
            style={{
              background: "rgba(255, 255, 255, 0.08)",
              border: "1px solid rgba(255, 255, 255, 0.16)",
              borderRadius: 32,
              padding: "36px 30px",
              backdropFilter: "blur(20px)",
              boxShadow: "0 30px 80px rgba(0, 0, 0, 0.5)",
            }}
          >
            <div
              style={{
                fontSize: 38,
                fontWeight: 900,
                color: "#ffffff",
                fontFamily: THEME.typography.heading,
                marginBottom: 8,
              }}
            >
              Start sending receipts today.
            </div>
            <div
              style={{
                fontSize: 48,
                fontWeight: 900,
                color: THEME.colors.primary,
                fontFamily: THEME.typography.heading,
                letterSpacing: "-0.02em",
                marginBottom: 16,
              }}
            >
              proofa.ng
            </div>
            <div
              style={{
                fontSize: 20,
                color: "#d4d4d8",
                fontWeight: 600,
              }}
            >
              Free for Nigerian vendors • No sign-up required
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
