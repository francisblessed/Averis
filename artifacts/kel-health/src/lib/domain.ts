export const DOMAINS = [
  { key: "mind",      label: "Mind",      hex: "#7F77DD", color: "hsl(var(--mind))",      description: "Mental health, mood, anxiety, sleep" },
  { key: "body",      label: "Body",      hex: "#00B4A0", color: "hsl(var(--body))",      description: "Movement, fitness, physical health" },
  { key: "nutrition", label: "Nutrition", hex: "#639922", color: "hsl(var(--nutrition))", description: "Food, hydration, eating patterns" },
  { key: "spirit",    label: "Spirit",    hex: "#BA7517", color: "hsl(var(--spirit))",    description: "Faith, meaning, mindfulness, values" },
  { key: "community", label: "Community", hex: "#378ADD", color: "hsl(var(--community))", description: "Relationships, family, support network" },
] as const;

export type DomainKey = (typeof DOMAINS)[number]["key"];

export const DOMAIN_SERVICES: Record<string, string[]> = {
  Mind: ["Individual Therapy", "Group Therapy", "Mindfulness Coaching", "Sleep Coaching", "Cognitive Skills Coaching"],
  Body: ["Physical Therapy", "Yoga/Breathwork", "Fitness Program", "Massage Therapy", "Acupuncture"],
  Nutrition: ["Nutritionist Consultation", "Cooking Coach", "Meal Planning", "Eating Disorder Support"],
  Spirit: ["Spiritual Care", "Mindfulness/Spiritual Care", "Meditation Coaching", "Faith Community Connection"],
  Community: ["Peer Support Group", "Family Therapy", "Community Connection Specialist", "Recreation Group"],
};

export function fmtDate(d: Date | string | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  return date.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

export function fmtRelative(d: Date | string | null | undefined) {
  if (!d) return "—";
  const date = typeof d === "string" ? new Date(d) : d;
  const diff = (Date.now() - date.getTime()) / 86400000;
  if (diff < 1) return "today";
  if (diff < 2) return "yesterday";
  if (diff < 30) return `${Math.floor(diff)} days ago`;
  if (diff < 60) return "1 month ago";
  return `${Math.floor(diff / 30)} months ago`;
}

export function flagLabel(flag: string) {
  switch (flag) {
    case "30_day_review_due": return "30-day review due";
    case "90_day_kel_review_due": return "90-day Kel Review due";
    case "rx_followup_needed": return "Rx follow-up needed";
    default: return flag;
  }
}
