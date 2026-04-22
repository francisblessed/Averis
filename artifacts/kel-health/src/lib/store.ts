export type Role = 'provider' | 'patient' | null;

export type DomainKey = 'mind' | 'body' | 'nutrition' | 'spirit' | 'community';

export interface WellnessScores {
  mind: number;
  body: number;
  nutrition: number;
  spirit: number;
  community: number;
}

export interface CarePlan {
  clinicalGoals: string;
  movementPlan: string;
  nutritionGoals: string;
  spiritGrounding: string;
  supportNetwork: string;
}

export interface WellnessRx {
  id: string;
  patientId: string;
  providerId: string;
  providerName: string;
  issuedDate: string;
  expiresDate: string;
  followUpDate: string;
  domains: string[];
  services: string[];
  rationale: string;
  status: 'active' | 'completed' | 'expired';
}

export interface Session {
  id: string;
  patientId: string;
  date: string;
  checkInScores: WellnessScores;
  clinicalNotes: string;
  carePlanUpdates: string;
  communityConnection: string;
}

export interface Patient {
  id: string;
  name: string;
  age: number;
  pronouns: string;
  culturalContext?: string;
  languages: string[];
  insurance: string;
  scores: WellnessScores;
  scoresUpdatedAt: string;
  carePlan: CarePlan;
  wellnessRx: WellnessRx[];
  sessions: Session[];
  lastVisit: string;
  nextAppointment?: string;
}

export interface Provider {
  id: string;
  name: string;
  title: string;
  specialties: string[];
}

export interface Booking {
  id: string;
  name: string;
  phone: string;
  email: string;
  preferredDateTime: string;
  reason: string;
  createdAt: string;
}

export interface OnboardingState {
  beforeFirst: Record<string, boolean>;
  firstTwoWeeks: Record<string, boolean>;
  ongoing: Record<string, boolean>;
}

interface StoreData {
  role: Role;
  patients: Patient[];
  provider: Provider;
  bookings: Booking[];
  onboarding: OnboardingState;
}

const daysAgo = (n: number) => new Date(Date.now() - n * 86400000).toISOString();
const daysAhead = (n: number) => new Date(Date.now() + n * 86400000).toISOString();

const defaultData: StoreData = {
  role: null,
  provider: {
    id: 'prov-1',
    name: 'Dr. Ferdinand Osuagwu',
    title: 'Clinical Lead, MD, FAPA',
    specialties: ['Culturally-Affirming Psychiatry', 'Anxiety', 'Depression', 'Holistic Care'],
  },
  patients: [
    {
      id: 'pat-1',
      name: 'Maya Reyes',
      age: 28,
      pronouns: 'she/her',
      culturalContext: 'First-generation Mexican-American. Balancing family expectations with personal career direction.',
      languages: ['English', 'Spanish'],
      insurance: 'Aetna',
      scores: { mind: 52, body: 64, nutrition: 70, spirit: 38, community: 80 },
      scoresUpdatedAt: daysAgo(7),
      carePlan: {
        clinicalGoals: 'Manage daily anxiety. Improve sleep onset and consistency.',
        movementPlan: '30-minute walk three times a week, ideally outdoors.',
        nutritionGoals: 'Add protein at breakfast. Honor abuela\'s recipes — they\'re medicine too.',
        spiritGrounding: '10 minutes of morning breathwork. Sunday Mass when meaningful.',
        supportNetwork: 'Weekly call with sister Ana. Monthly first-gen women\'s circle.',
      },
      wellnessRx: [
        {
          id: 'rx-2',
          patientId: 'pat-1',
          providerId: 'prov-1',
          providerName: 'Dr. Ferdinand Osuagwu',
          issuedDate: daysAgo(20),
          expiresDate: daysAhead(70),
          followUpDate: daysAhead(10),
          domains: ['Spirit', 'Community'],
          services: ['Mindfulness/Spiritual Care', 'Peer Support Group'],
          rationale: 'Cultural and spiritual grounding to reinforce resilience and reduce isolation. Pairs with SSRI titration.',
          status: 'active',
        },
      ],
      sessions: [],
      lastVisit: daysAgo(7),
      nextAppointment: daysAhead(5),
    },
    {
      id: 'pat-2',
      name: 'James Thompson',
      age: 34,
      pronouns: 'he/him',
      culturalContext: 'Black man navigating workplace stress and grief after recent loss of a parent.',
      languages: ['English'],
      insurance: 'Cigna',
      scores: { mind: 65, body: 42, nutrition: 50, spirit: 55, community: 35 },
      scoresUpdatedAt: daysAgo(14),
      carePlan: {
        clinicalGoals: 'Address burnout, grief, and physical fatigue. Rebuild routines.',
        movementPlan: 'Begin gentle yoga twice weekly. Saturday basketball with friends.',
        nutritionGoals: 'Reduce caffeine after 2 PM. Add one whole-food meal daily.',
        spiritGrounding: 'Read non-work material before bed. Sunday at his late father\'s church.',
        supportNetwork: 'Black men\'s grief circle. Weekly call with brother.',
      },
      wellnessRx: [
        {
          id: 'rx-1',
          patientId: 'pat-2',
          providerId: 'prov-1',
          providerName: 'Dr. Ferdinand Osuagwu',
          issuedDate: daysAgo(14),
          expiresDate: daysAhead(76),
          followUpDate: daysAhead(16),
          domains: ['Body', 'Community'],
          services: ['Yoga/Breathwork', 'Peer Support Group'],
          rationale: 'Regulate nervous system and address physical holding of grief. Pair with bereavement peer group.',
          status: 'active',
        },
      ],
      sessions: [],
      lastVisit: daysAgo(14),
      nextAppointment: daysAhead(2),
    },
    {
      id: 'pat-3',
      name: 'Elena Kim',
      age: 42,
      pronouns: 'they/them',
      culturalContext: 'Korean-American, mid-life career transition. Practicing Buddhism.',
      languages: ['English', 'Korean'],
      insurance: 'United Healthcare',
      scores: { mind: 75, body: 80, nutrition: 85, spirit: 72, community: 70 },
      scoresUpdatedAt: daysAgo(30),
      carePlan: {
        clinicalGoals: 'Maintain stability while exploring career options.',
        movementPlan: 'Continue master\'s swim team three mornings a week.',
        nutritionGoals: 'Maintain balanced Korean home-cooking + Mediterranean lunch.',
        spiritGrounding: 'Weekly sangha. Daily 20-minute sit.',
        supportNetwork: 'Partner. Swim team. Buddhist sangha.',
      },
      wellnessRx: [],
      sessions: [],
      lastVisit: daysAgo(30),
      nextAppointment: daysAhead(14),
    },
  ],
  bookings: [],
  onboarding: {
    beforeFirst: {},
    firstTwoWeeks: {},
    ongoing: {},
  },
};

const KEY = 'kel_health_store_v2';

const read = (): StoreData => {
  if (typeof window === 'undefined') return defaultData;
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    localStorage.setItem(KEY, JSON.stringify(defaultData));
    return defaultData;
  }
  try {
    return { ...defaultData, ...JSON.parse(raw) } as StoreData;
  } catch {
    localStorage.setItem(KEY, JSON.stringify(defaultData));
    return defaultData;
  }
};

const write = (data: StoreData) => {
  localStorage.setItem(KEY, JSON.stringify(data));
  window.dispatchEvent(new Event('kel-store-update'));
};

export const store = {
  get: read,
  setRole: (role: Role) => {
    const d = read();
    write({ ...d, role });
  },
  updatePatient: (patientId: string, updater: (p: Patient) => Patient) => {
    const d = read();
    const patients = d.patients.map((p) => (p.id === patientId ? updater(p) : p));
    write({ ...d, patients });
  },
  addWellnessRx: (patientId: string, rx: Omit<WellnessRx, 'id' | 'patientId' | 'providerId' | 'providerName' | 'status'>) => {
    const d = read();
    const newRx: WellnessRx = {
      ...rx,
      id: `rx-${Date.now()}`,
      patientId,
      providerId: d.provider.id,
      providerName: d.provider.name,
      status: 'active',
    };
    const patients = d.patients.map((p) =>
      p.id === patientId ? { ...p, wellnessRx: [newRx, ...p.wellnessRx] } : p,
    );
    write({ ...d, patients });
    return newRx;
  },
  addSession: (patientId: string, session: Omit<Session, 'id' | 'patientId'>) => {
    const d = read();
    const newSession: Session = { ...session, id: `sess-${Date.now()}`, patientId };
    const patients = d.patients.map((p) =>
      p.id === patientId
        ? {
            ...p,
            sessions: [newSession, ...p.sessions],
            scores: session.checkInScores,
            scoresUpdatedAt: session.date,
            lastVisit: session.date,
          }
        : p,
    );
    write({ ...d, patients });
    return newSession;
  },
  addBooking: (b: Omit<Booking, 'id' | 'createdAt'>) => {
    const d = read();
    const newB: Booking = { ...b, id: `bk-${Date.now()}`, createdAt: new Date().toISOString() };
    write({ ...d, bookings: [newB, ...d.bookings] });
    return newB;
  },
  toggleOnboarding: (section: keyof OnboardingState, key: string) => {
    const d = read();
    const next = { ...d.onboarding, [section]: { ...d.onboarding[section], [key]: !d.onboarding[section][key] } };
    write({ ...d, onboarding: next });
  },
  reset: () => {
    localStorage.removeItem(KEY);
    window.dispatchEvent(new Event('kel-store-update'));
  },
};

export const DOMAIN_LABELS: Record<DomainKey, string> = {
  mind: 'Mind',
  body: 'Body',
  nutrition: 'Nutrition',
  spirit: 'Spirit',
  community: 'Community',
};

export const DOMAIN_DESCRIPTIONS: Record<DomainKey, { subtitle: string; body: string }> = {
  mind: {
    subtitle: 'Mental Health',
    body: 'Mood, emotions, anxiety, sleep, stress management, and mental clarity.',
  },
  body: {
    subtitle: 'Physical Health',
    body: 'Movement, energy levels, pain, physical tension, and rest.',
  },
  nutrition: {
    subtitle: 'Food & Nourishment',
    body: 'Eating patterns, relationship with food, culturally meaningful nutrition.',
  },
  spirit: {
    subtitle: 'Purpose & Culture',
    body: 'Cultural identity, faith, grounding practices, sense of meaning.',
  },
  community: {
    subtitle: 'Connection',
    body: 'Social support, belonging, peer groups, family, and community ties.',
  },
};

export const DOMAIN_SERVICES: Record<string, string[]> = {
  Mind: ['Individual Therapy', 'TMS Therapy', 'Sleep Protocol', 'Psych Evaluation'],
  Body: ['Fitness Program', 'Yoga/Breathwork', 'Recovery Spa'],
  Nutrition: ['Dietitian/Nutritionist', 'Cultural Meal Plan'],
  Spirit: ['Life Coaching', 'Mindfulness/Spiritual Care'],
  Community: ['Peer Support Group', 'Kel Community Event'],
};

export const CHECKIN_QUESTIONS: Record<DomainKey, string> = {
  mind: 'How has your sleep, mood, and stress been?',
  body: "How's your movement and energy?",
  nutrition: 'How have you been eating?',
  community: 'Do you feel connected to your community?',
  spirit: "What's giving you meaning lately?",
};

export const ONBOARDING_ITEMS = {
  beforeFirst: [
    'Read and sign the Kel Holistic Care Preset Provider Agreement',
    'Complete the Kel Cultural Lens training module (1 hour, online)',
    'Take the Kel Wellness Intake Screen yourself — as a patient would',
    'Complete a supervised Wellness Rx issuance with the Medical Director',
    'Review all 6 Kel ecosystem partner categories and referral protocols',
    'Shadow one intake session with an existing Kel provider',
    'Complete your provider profile — cultural background, languages, specializations',
  ],
  firstTwoWeeks: [
    'Conduct one full intake using the 5-domain Wellness Check-In',
    'Issue one Wellness Rx and explain it to the patient in plain language',
    'Update a Kel Care Plan after a session with supervisor review',
    'Attend your first monthly Kel Care Team sync',
  ],
  ongoing: [
    'Attend monthly Kel Care Team sync (first Monday of each month)',
    'Participate in one case review per quarter',
    'Review any updates to the Kel Holistic Care Preset or Cultural Lens protocols',
  ],
};

export const useStoreSnapshot = () => {
  if (typeof window === 'undefined') return read();
  // Reactive helper would need React import — leave for components.
  return read();
};
