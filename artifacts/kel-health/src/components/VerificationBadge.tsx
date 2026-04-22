import { type FC } from "react";

export type VerificationTier = "fully_verified" | "credential_verified" | "self_reported" | "pending";

interface VerificationBadgeProps {
  tier: VerificationTier | string;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const TIER_CONFIG: Record<string, { emoji: string; label: string; color: string; bg: string; desc: string }> = {
  fully_verified:     { emoji: "🟢", label: "Fully Verified",       color: "#166534", bg: "#f0fdf4", desc: "License/certification confirmed, ID verified, headshot approved, documents reviewed." },
  credential_verified:{ emoji: "🔵", label: "Credential Verified",  color: "#1d4ed8", bg: "#eff6ff", desc: "License or certification document confirmed. Manual review in progress." },
  self_reported:      { emoji: "🟡", label: "Self-Reported",        color: "#92400e", bg: "#fffbeb", desc: "Profile complete. Credential upload not required for this provider type." },
  pending:            { emoji: "🔴", label: "Pending Review",       color: "#991b1b", bg: "#fef2f2", desc: "Application submitted and under review." },
};

export const VerificationBadge: FC<VerificationBadgeProps> = ({ tier, size = "sm", showLabel = true }) => {
  const config = TIER_CONFIG[tier] ?? TIER_CONFIG.pending;
  const px = size === "lg" ? "px-3 py-1.5 text-sm" : size === "md" ? "px-2.5 py-1 text-xs" : "px-2 py-0.5 text-[11px]";

  return (
    <span
      title={config.desc}
      className={`inline-flex items-center gap-1 rounded-full font-semibold border ${px}`}
      style={{ backgroundColor: config.bg, color: config.color, borderColor: config.color + "33" }}
    >
      <span>{config.emoji}</span>
      {showLabel && <span>{config.label}</span>}
    </span>
  );
};

export const VerificationTierLegend: FC = () => (
  <div className="space-y-2">
    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Verification tiers</p>
    <div className="space-y-1.5">
      {Object.entries(TIER_CONFIG).map(([tier, cfg]) => (
        <div key={tier} className="flex items-start gap-2">
          <VerificationBadge tier={tier} size="sm" showLabel={true} />
          <p className="text-xs text-muted-foreground flex-1">{cfg.desc}</p>
        </div>
      ))}
    </div>
  </div>
);

export default VerificationBadge;
