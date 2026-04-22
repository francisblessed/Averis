import { Sparkles, MessageCircle, Heart, Compass, Users } from 'lucide-react';

const PRINCIPLES = [
  {
    icon: MessageCircle,
    title: 'Cultural background is clinical information',
    body: 'Culture, language, lived experience, and identity shape how patients describe distress, take medication, accept care, and define wellness. Treat it as data — not optional context.',
  },
  {
    icon: Heart,
    title: 'Validate before assess',
    body: 'Acknowledge stigma, history, and fear in the patient\'s communities before opening the diagnostic frame. "I know therapy hasn\'t always felt safe in our communities — that you\'re here matters."',
  },
  {
    icon: Compass,
    title: 'Use the patient\'s own framework',
    body: 'If they describe symptoms as "spiritual heaviness," "ancestor weight," or "the shaking" — meet them there clinically. Then translate, in collaboration, to the medical frame.',
  },
  {
    icon: Users,
    title: 'Family, faith & community are care partners',
    body: 'For many patients, no decision is fully individual. Build the Care Plan with their support system in view — and help them name who they will lean on.',
  },
];

const PROMPTS = [
  'What words does your community use for what you\'re feeling?',
  'Who do you turn to first when things get hard — a person, a place, a practice?',
  'Is there anything about your background, faith, or family that I should know to give you the best care?',
  'What does "being well" look like in your culture?',
  'Are there things in your healing tradition that have helped you before that you\'d want to keep using?',
];

export default function CulturalLens() {
  return (
    <div className="max-w-4xl mx-auto px-6 py-10 space-y-10">
      <header>
        <div className="text-xs uppercase tracking-[0.2em] text-primary mb-2">The Cultural Lens</div>
        <h1 className="font-serif text-4xl">Culturally-affirming care, by design.</h1>
        <p className="text-muted-foreground mt-3 max-w-2xl leading-relaxed">
          The Cultural Lens isn't a soft skill at Kel — it's a clinical layer applied at every visit, every patient, every time.
        </p>
      </header>

      <section className="grid md:grid-cols-2 gap-4">
        {PRINCIPLES.map(({ icon: Icon, title, body }) => (
          <div key={title} className="rounded-2xl border border-border bg-card p-6">
            <div className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center mb-3">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-serif text-lg mb-2">{title}</h3>
            <p className="text-sm text-muted-foreground leading-relaxed">{body}</p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-primary/20 bg-primary/5 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-5 h-5 text-primary" />
          <h2 className="font-serif text-xl">Suggested intake prompts</h2>
        </div>
        <ul className="space-y-3">
          {PROMPTS.map((p, i) => (
            <li key={i} className="flex gap-3 text-sm">
              <span className="text-primary font-serif text-lg leading-none">{i + 1}.</span>
              <span className="italic">"{p}"</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-border bg-card p-6">
        <h2 className="font-serif text-xl mb-3">Documenting cultural context</h2>
        <p className="text-sm text-muted-foreground mb-4">
          On every patient chart, capture and update at least three fields:
        </p>
        <ul className="space-y-2 text-sm">
          <li className="flex gap-2"><span className="text-primary">·</span><span><strong>Languages:</strong> primary + comfort languages for clinical conversation</span></li>
          <li className="flex gap-2"><span className="text-primary">·</span><span><strong>Cultural context:</strong> heritage, faith, family structure, immigration story</span></li>
          <li className="flex gap-2"><span className="text-primary">·</span><span><strong>Healing traditions:</strong> what already works for them, and how to integrate it</span></li>
        </ul>
      </section>
    </div>
  );
}
