import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { THEME } from "../theme";

interface TouchIndicatorProps {
  x: number;
  y: number;
  opacity?: number;
  isTapping?: boolean;
}

export const TouchIndicator: React.FC<TouchIndicatorProps> = ({
  x,
  y,
  opacity = 1,
  isTapping = false,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  // Subtle breathing ripple ring when tapping
  const tapScale = isTapping ? 0.82 : 1;
  const rippleScale = isTapping ? 1.6 : 1;
  const rippleOpacity = isTapping ? 0.4 : 0;

  return (
    <div
      style={{
        position: "absolute",
        left: x,
        top: y,
        transform: "translate(-50%, -50%)",
        opacity,
        zIndex: 999,
        pointerEvents: "none",
        transition: "transform 0.1s ease-out",
      }}
    >
      {/* Ripple ring for clicks */}
      <div
        style={{
          position: "absolute",
          top: "50%",
          left: "50%",
          width: 52,
          height: 52,
          marginLeft: -26,
          marginTop: -26,
          borderRadius: "50%",
          border: `2px solid ${THEME.colors.primary}`,
          transform: `scale(${rippleScale})`,
          opacity: rippleOpacity,
          transition: "all 0.15s ease-out",
        }}
      />

      {/* Main Touch Orb */}
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: "50%",
          background: "rgba(255, 255, 255, 0.45)",
          backdropFilter: "blur(8px)",
          border: "2px solid rgba(255, 255, 255, 0.95)",
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25), inset 0 0 8px rgba(255, 255, 255, 0.6)",
          transform: `scale(${tapScale})`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {/* Core Dot */}
        <div
          style={{
            width: 10,
            height: 10,
            borderRadius: "50%",
            background: THEME.colors.primary,
            boxShadow: `0 0 10px ${THEME.colors.primary}`,
          }}
        />
      </div>
    </div>
  );
};
