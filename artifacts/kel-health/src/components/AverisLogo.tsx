import { useEffect, useRef } from "react";

type AverisLogoSize = "small" | "default" | "large";

interface AverisLogoProps {
  size?: AverisLogoSize;
  onClick?: () => void;
  pulse?: boolean;
}

const SIZES: Record<AverisLogoSize, { wordmark: number; tagline: number; dot: number }> = {
  small:   { wordmark: 22, tagline: 6,  dot: 6  },
  default: { wordmark: 32, tagline: 8,  dot: 8  },
  large:   { wordmark: 48, tagline: 10, dot: 10 },
};

const FONT = "'DM Sans', 'Helvetica Neue', Arial, sans-serif";

export function AverisLogo({ size = "default", onClick, pulse = false }: AverisLogoProps) {
  const s = SIZES[size];

  return (
    <div
      onClick={onClick}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "3px",
        cursor: onClick ? "pointer" : "default",
        textDecoration: "none",
        userSelect: "none",
      }}
    >
      {/* Wordmark row */}
      <div style={{ display: "flex", alignItems: "flex-start", gap: 0 }}>
        <span
          style={{
            fontFamily: FONT,
            fontSize: s.wordmark,
            fontWeight: 900,
            fontStyle: "italic",
            color: "#FFFFFF",
            letterSpacing: "-1.5px",
            lineHeight: 1,
          }}
        >
          averis
        </span>
        {/* Green dot */}
        <span
          style={{
            width: s.dot,
            height: s.dot,
            background: "#00897B",
            borderRadius: "50%",
            marginLeft: 3,
            marginTop: 4,
            flexShrink: 0,
            display: "inline-block",
            animation: pulse ? "averis-pulse 1.2s ease-in-out infinite" : "none",
          }}
        />
      </div>
      {/* Tagline */}
      <span
        style={{
          fontFamily: FONT,
          fontSize: s.tagline,
          fontWeight: 600,
          letterSpacing: "2.5px",
          textTransform: "uppercase",
          color: "#4DB6AC",
          lineHeight: 1,
        }}
      >
        Holistic Mental Health Platform
      </span>

      <style>{`
        @keyframes averis-pulse {
          0%, 100% { transform: scale(1); opacity: 1; }
          50% { transform: scale(1.4); opacity: 0.7; }
        }
      `}</style>
    </div>
  );
}
