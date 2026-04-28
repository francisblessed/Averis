export function KelLogo({ className = "h-8 w-auto" }: { className?: string }) {
  return (
    <svg viewBox="0 0 140 36" className={className} aria-label="Kel">
      <circle cx="18" cy="18" r="14" fill="hsl(var(--green))" />
      <path d="M11 12 v12 M11 18 l7 -6 M11 18 l7 6" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <text x="40" y="24" fontFamily="Inter, sans-serif" fontWeight="700" fontSize="20" fill="hsl(var(--navy))" letterSpacing="-0.02em">
        Kel
      </text>
      <text x="74" y="24" fontFamily="Inter, sans-serif" fontWeight="400" fontSize="20" fill="hsl(var(--navy))" letterSpacing="-0.02em">
        Health
      </text>
    </svg>
  );
}
