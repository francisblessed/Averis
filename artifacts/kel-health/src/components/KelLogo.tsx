import { Link } from 'wouter';

export const KelLogo = ({ subtitle }: { subtitle?: string }) => (
  <Link href="/" className="flex items-center gap-3 group">
    <div className="w-10 h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-serif text-xl font-bold">
      K
    </div>
    <div className="leading-tight">
      <div className="font-serif text-lg font-semibold tracking-wide text-foreground group-hover:text-primary transition-colors">
        KEL HEALTH
      </div>
      <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
        {subtitle ?? '& Wellness'}
      </div>
    </div>
  </Link>
);
