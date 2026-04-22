import { useLocation } from 'wouter';
import { Stethoscope, Heart } from 'lucide-react';
import { store } from '@/lib/store';
import { useStore } from '@/lib/useStore';

export const RoleSwitcher = () => {
  const data = useStore();
  const [, setLocation] = useLocation();

  const switchTo = (role: 'provider' | 'patient') => {
    store.setRole(role);
    setLocation(role === 'provider' ? '/provider' : '/patient');
  };

  return (
    <div className="inline-flex items-center rounded-full border border-border bg-background p-1 text-xs">
      <button
        onClick={() => switchTo('patient')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-all ${
          data.role === 'patient'
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <Heart className="w-3.5 h-3.5" />
        Patient
      </button>
      <button
        onClick={() => switchTo('provider')}
        className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 font-medium transition-all ${
          data.role === 'provider'
            ? 'bg-primary text-primary-foreground shadow-sm'
            : 'text-muted-foreground hover:text-foreground'
        }`}
      >
        <Stethoscope className="w-3.5 h-3.5" />
        Provider
      </button>
    </div>
  );
};
