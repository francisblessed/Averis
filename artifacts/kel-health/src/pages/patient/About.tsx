import { Phone, Mail, Globe, Clock, MapPin, Shield, Heart } from 'lucide-react';

const INSURANCE = ['Aetna', 'Cigna', 'United Healthcare', 'Medicare', 'Oscar', 'First Health', 'Beacon Health'];
const SERVICES = [
  { domain: 'Mind', items: ['Individual Therapy', 'TMS', 'Sleep Protocol', 'Psychiatric Evaluation'] },
  { domain: 'Body', items: ['Fitness', 'Yoga & Breathwork', 'Recovery Spa'] },
  { domain: 'Nutrition', items: ['Dietitian', 'Cultural Meal Planning'] },
  { domain: 'Spirit', items: ['Life Coaching', 'Mindfulness & Spiritual Care'] },
  { domain: 'Community', items: ['Peer Support Groups', 'Kel Community Events'] },
];

export default function About() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">About Kel</div>
        <h1 className="font-serif text-5xl leading-tight">Different voices. <em>One standard of care.</em></h1>
        <p className="text-lg text-muted-foreground mt-4 max-w-2xl leading-relaxed">
          Kel Health & Wellness is a culturally-affirming psychiatry, therapy, and wellness practice serving all of California by telehealth. We treat your culture, language, and lived experience as clinical information.
        </p>
      </header>

      <section className="grid sm:grid-cols-2 gap-4">
        {[
          { icon: Phone, label: 'Phone', value: '(626) 768-2649' },
          { icon: Mail, label: 'Email', value: 'info@kelhealthandwellness.com' },
          { icon: Globe, label: 'Website', value: 'www.kelhealthandwellness.com' },
          { icon: Clock, label: 'Hours', value: 'Monday – Saturday · evening appointments' },
          { icon: MapPin, label: 'Service area', value: 'Telehealth — entire state of California' },
          { icon: Heart, label: 'Founder', value: 'Ferdinand C. Osuagwu, MD, MBA' },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="rounded-2xl border border-border bg-card p-5 flex items-start gap-3">
            <span className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5" />
            </span>
            <div>
              <div className="text-xs uppercase tracking-wider text-muted-foreground">{label}</div>
              <div className="font-medium mt-0.5">{value}</div>
            </div>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-serif text-2xl mb-4">Our care, by domain</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {SERVICES.map(({ domain, items }) => (
            <div key={domain}>
              <div className="text-xs uppercase tracking-wider text-primary font-medium mb-2">{domain}</div>
              <ul className="space-y-1.5 text-sm">
                {items.map((s) => <li key={s} className="text-muted-foreground">· {s}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-2 mb-3">
          <Shield className="w-5 h-5 text-primary" />
          <h2 className="font-serif text-2xl">Insurance accepted</h2>
        </div>
        <div className="flex flex-wrap gap-2 mt-3">
          {INSURANCE.map((p) => (
            <span key={p} className="rounded-full border border-border bg-muted/40 px-3 py-1.5 text-sm">{p}</span>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-primary/20 bg-primary/5 p-6">
        <h2 className="font-serif text-2xl mb-2">Our promise to you</h2>
        <p className="text-muted-foreground leading-relaxed">
          At Kel, no part of you is left at the door. Your story, your community, your faith, your body, and your mind are all part of your care plan. Every visit. Every provider. Every time.
        </p>
      </section>
    </div>
  );
}
