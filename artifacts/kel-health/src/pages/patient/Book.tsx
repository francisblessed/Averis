import { useState } from 'react';
import { useLocation } from 'wouter';
import { useStore } from '@/lib/useStore';
import { store } from '@/lib/store';
import { useToast } from '@/hooks/use-toast';
import { CalendarCheck, Clock, Video } from 'lucide-react';

const REASONS = [
  'Therapy follow-up',
  'Psychiatric medication management',
  'Initial evaluation',
  'Wellness Rx review',
  'Other',
];
const TIMES = ['9:00 AM', '10:30 AM', '12:00 PM', '2:00 PM', '4:00 PM', '5:30 PM', '7:00 PM'];

const tomorrow = (offset = 1) => {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d;
};

export default function Book() {
  const data = useStore();
  const me = data.patients[0];
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [date, setDate] = useState<string>(tomorrow(2).toISOString().slice(0, 10));
  const [time, setTime] = useState(TIMES[2]);
  const [reason, setReason] = useState(REASONS[0]);
  const [notes, setNotes] = useState('');

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const iso = new Date(`${date}T${convertTo24(time)}:00`).toISOString();
    store.updatePatient(me.id, (p) => ({ ...p, nextAppointment: iso }));
    store.addBooking({ name: me.name, phone: '', email: '', preferredDateTime: iso, reason });
    toast({ title: 'Visit booked', description: `${date} at ${time} — ${reason}` });
    setLocation('/patient');
  };

  return (
    <div className="max-w-2xl mx-auto px-6 py-10">
      <header className="mb-8">
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">Book a visit</div>
        <h1 className="font-serif text-4xl">Schedule your next session.</h1>
        <p className="text-muted-foreground mt-2">Telehealth across California, Monday – Saturday.</p>
      </header>

      <form onSubmit={submit} className="space-y-5 rounded-2xl border border-border bg-card p-6 sm:p-8">
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Patient name">
            <input value={me.name} readOnly className="w-full rounded-md border border-input bg-muted px-3 py-2 text-sm" />
          </Field>
          <Field label="Provider">
            <input value={data.provider.name} readOnly className="w-full rounded-md border border-input bg-muted px-3 py-2 text-sm" />
          </Field>
          <Field label="Visit date">
            <input
              type="date"
              required
              min={tomorrow().toISOString().slice(0, 10)}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            />
          </Field>
          <Field label="Time slot">
            <select
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
            >
              {TIMES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </Field>
        </div>
        <Field label="Reason for visit">
          <div className="flex flex-wrap gap-2">
            {REASONS.map((r) => (
              <button
                type="button"
                key={r}
                onClick={() => setReason(r)}
                className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  reason === r ? 'bg-primary text-primary-foreground border-primary' : 'bg-background border-border hover:border-primary'
                }`}
              >
                {r}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Anything you'd like your provider to know?">
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={4}
            placeholder="Optional"
            className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </Field>

        <div className="rounded-xl bg-muted/40 border border-border p-4 grid sm:grid-cols-3 gap-3 text-xs text-muted-foreground">
          <div className="flex items-center gap-2"><Video className="w-4 h-4 text-primary" />Telehealth via secure link</div>
          <div className="flex items-center gap-2"><Clock className="w-4 h-4 text-primary" />Typical visit 50 minutes</div>
          <div className="flex items-center gap-2"><CalendarCheck className="w-4 h-4 text-primary" />Confirmation by email</div>
        </div>

        <button
          type="submit"
          className="w-full rounded-full bg-primary text-primary-foreground py-3 font-medium hover:opacity-90"
        >
          Confirm visit
        </button>
      </form>
    </div>
  );
}

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block">
    <span className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5">{label}</span>
    {children}
  </label>
);

const convertTo24 = (t: string) => {
  const [time, mer] = t.split(' ');
  let [h, m] = time.split(':').map(Number);
  if (mer === 'PM' && h !== 12) h += 12;
  if (mer === 'AM' && h === 12) h = 0;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};
