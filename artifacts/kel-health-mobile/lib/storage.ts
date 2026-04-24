import AsyncStorage from "@react-native-async-storage/async-storage";

export interface MoodLog {
  id: string;
  emoji: string;
  mood: string;
  valence: number;
  note?: string;
  domain?: string;
  date: string;
}

export interface MeditationSession {
  id: string;
  durationMin: number;
  type: "breathing" | "silent" | "guided" | "body-scan";
  completedAt: string;
}

export interface WorkoutSet {
  reps: number;
  weight?: number;
}

export interface WorkoutExercise {
  name: string;
  sets: WorkoutSet[];
}

export interface WorkoutLog {
  id: string;
  type: "strength" | "cardio" | "yoga" | "run" | "walk" | "stretch";
  durationMin?: number;
  distanceKm?: number;
  exercises?: WorkoutExercise[];
  notes?: string;
  date: string;
}

export interface StepLog {
  date: string;
  steps: number;
  goal: number;
  activeMinutes?: number;
}

export interface MealItem {
  name: string;
  calories?: number;
  protein?: number;
  carbs?: number;
  fat?: number;
}

export interface MealLog {
  id: string;
  mealType: "breakfast" | "lunch" | "dinner" | "snack";
  items: MealItem[];
  totalCalories?: number;
  notes?: string;
  date: string;
}

export interface WaterLog {
  date: string;
  ozConsumed: number;
  ozGoal: number;
}

export interface Habit {
  id: string;
  name: string;
  domain: string;
  icon: string;
  streak: number;
  completedDates: string[];
}

export interface PrayerEntry {
  id: string;
  text: string;
  category: "prayer" | "reflection" | "gratitude" | "faith";
  date: string;
}

export interface CommunityPost {
  id: string;
  author: string;
  authorInitials: string;
  content: string;
  category: "cultural" | "connections" | "protocols";
  likes: number;
  likedByMe: boolean;
  time: string;
  tags?: string[];
}

export interface CulturalProfile {
  ethnicity: string[];
  faith: string;
  familyStructure: string;
  position: string;
  languages: string[];
  communities: string[];
}

export interface CommunityGroup {
  id: string;
  name: string;
  description: string;
  members: number;
  joined: boolean;
  icon: string;
}

const KEYS = {
  MOOD_LOGS: "kel:mood_logs",
  MEDITATION_SESSIONS: "kel:meditation_sessions",
  WORKOUT_LOGS: "kel:workout_logs",
  STEP_LOGS: "kel:step_logs",
  MEAL_LOGS: "kel:meal_logs",
  WATER_LOGS: "kel:water_logs",
  HABITS: "kel:habits",
  PRAYER_ENTRIES: "kel:prayer_entries",
  COMMUNITY_POSTS: "kel:community_posts",
  CULTURAL_PROFILE: "kel:cultural_profile",
  COMMUNITY_GROUPS: "kel:community_groups",
};

async function getList<T>(key: string): Promise<T[]> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return [];
  return JSON.parse(raw) as T[];
}

async function setList<T>(key: string, data: T[]): Promise<void> {
  await AsyncStorage.setItem(key, JSON.stringify(data));
}

async function getObject<T>(key: string, fallback: T): Promise<T> {
  const raw = await AsyncStorage.getItem(key);
  if (!raw) return fallback;
  return JSON.parse(raw) as T;
}

function uid(): string {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function todayStr(): string {
  return new Date().toISOString().split("T")[0];
}

export const moodStorage = {
  async getAll(): Promise<MoodLog[]> {
    return getList<MoodLog>(KEYS.MOOD_LOGS);
  },
  async addLog(entry: Omit<MoodLog, "id" | "date">): Promise<MoodLog> {
    const logs = await this.getAll();
    const newLog: MoodLog = { ...entry, id: uid(), date: new Date().toISOString() };
    await setList(KEYS.MOOD_LOGS, [newLog, ...logs].slice(0, 200));
    return newLog;
  },
  async getRecent(days = 7): Promise<MoodLog[]> {
    const logs = await this.getAll();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    return logs.filter((l) => new Date(l.date) >= cutoff);
  },
  async getTodayLog(): Promise<MoodLog | null> {
    const logs = await this.getAll();
    const today = todayStr();
    return logs.find((l) => l.date.startsWith(today)) ?? null;
  },
};

export const meditationStorage = {
  async getAll(): Promise<MeditationSession[]> {
    return getList<MeditationSession>(KEYS.MEDITATION_SESSIONS);
  },
  async addSession(session: Omit<MeditationSession, "id" | "completedAt">): Promise<void> {
    const sessions = await this.getAll();
    const newSession: MeditationSession = { ...session, id: uid(), completedAt: new Date().toISOString() };
    await setList(KEYS.MEDITATION_SESSIONS, [newSession, ...sessions].slice(0, 100));
  },
  async getTotalMinutes(): Promise<number> {
    const sessions = await this.getAll();
    return sessions.reduce((sum, s) => sum + s.durationMin, 0);
  },
};

export const workoutStorage = {
  async getAll(): Promise<WorkoutLog[]> {
    return getList<WorkoutLog>(KEYS.WORKOUT_LOGS);
  },
  async addWorkout(workout: Omit<WorkoutLog, "id" | "date">): Promise<WorkoutLog> {
    const logs = await this.getAll();
    const newLog: WorkoutLog = { ...workout, id: uid(), date: new Date().toISOString() };
    await setList(KEYS.WORKOUT_LOGS, [newLog, ...logs].slice(0, 200));
    return newLog;
  },
  async getRecent(limit = 5): Promise<WorkoutLog[]> {
    const logs = await this.getAll();
    return logs.slice(0, limit);
  },
};

export const stepStorage = {
  async getToday(): Promise<StepLog> {
    const logs = await getList<StepLog>(KEYS.STEP_LOGS);
    const today = todayStr();
    return logs.find((l) => l.date === today) ?? { date: today, steps: 0, goal: 10000, activeMinutes: 0 };
  },
  async updateToday(steps: number, activeMinutes?: number): Promise<void> {
    const logs = await getList<StepLog>(KEYS.STEP_LOGS);
    const today = todayStr();
    const idx = logs.findIndex((l) => l.date === today);
    const entry: StepLog = { date: today, steps, goal: 10000, activeMinutes };
    if (idx >= 0) logs[idx] = entry;
    else logs.unshift(entry);
    await setList(KEYS.STEP_LOGS, logs.slice(0, 30));
  },
  async getWeek(): Promise<StepLog[]> {
    const logs = await getList<StepLog>(KEYS.STEP_LOGS);
    const week: StepLog[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];
      week.push(logs.find((l) => l.date === dateStr) ?? { date: dateStr, steps: 0, goal: 10000 });
    }
    return week;
  },
};

export const mealStorage = {
  async getAll(): Promise<MealLog[]> {
    return getList<MealLog>(KEYS.MEAL_LOGS);
  },
  async addMeal(meal: Omit<MealLog, "id" | "date">): Promise<MealLog> {
    const logs = await this.getAll();
    const newLog: MealLog = { ...meal, id: uid(), date: new Date().toISOString() };
    await setList(KEYS.MEAL_LOGS, [newLog, ...logs].slice(0, 200));
    return newLog;
  },
  async getToday(): Promise<MealLog[]> {
    const logs = await this.getAll();
    const today = todayStr();
    return logs.filter((l) => l.date.startsWith(today));
  },
  async getTodayTotals(): Promise<{ calories: number; protein: number }> {
    const meals = await this.getToday();
    return meals.reduce(
      (acc, m) => {
        const cal = m.totalCalories ?? m.items.reduce((s, i) => s + (i.calories ?? 0), 0);
        const prot = m.items.reduce((s, i) => s + (i.protein ?? 0), 0);
        return { calories: acc.calories + cal, protein: acc.protein + prot };
      },
      { calories: 0, protein: 0 }
    );
  },
};

export const habitStorage = {
  async getAll(): Promise<Habit[]> {
    const existing = await getList<Habit>(KEYS.HABITS);
    if (existing.length > 0) return existing;
    const defaults: Habit[] = [
      { id: "1", name: "Morning meditation", domain: "mind", icon: "🧘", streak: 0, completedDates: [] },
      { id: "2", name: "Drink 8 glasses of water", domain: "nutrition", icon: "💧", streak: 0, completedDates: [] },
      { id: "3", name: "30 min activity", domain: "body", icon: "🏃", streak: 0, completedDates: [] },
      { id: "4", name: "Evening gratitude", domain: "spirit", icon: "🙏", streak: 0, completedDates: [] },
      { id: "5", name: "Connect with someone", domain: "community", icon: "🤝", streak: 0, completedDates: [] },
    ];
    await setList(KEYS.HABITS, defaults);
    return defaults;
  },
  async toggleToday(habitId: string): Promise<Habit[]> {
    const habits = await this.getAll();
    const today = todayStr();
    const updated = habits.map((h) => {
      if (h.id !== habitId) return h;
      const alreadyDone = h.completedDates.includes(today);
      const completedDates = alreadyDone
        ? h.completedDates.filter((d) => d !== today)
        : [...h.completedDates, today];
      let streak = 0;
      if (!alreadyDone) {
        for (let i = 0; i < 365; i++) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const ds = d.toISOString().split("T")[0];
          if (completedDates.includes(ds)) streak++;
          else break;
        }
      }
      return { ...h, completedDates, streak: alreadyDone ? Math.max(0, h.streak - 1) : streak };
    });
    await setList(KEYS.HABITS, updated);
    return updated;
  },
};

export const prayerStorage = {
  async getAll(): Promise<PrayerEntry[]> {
    return getList<PrayerEntry>(KEYS.PRAYER_ENTRIES);
  },
  async addEntry(entry: Omit<PrayerEntry, "id" | "date">): Promise<PrayerEntry> {
    const entries = await this.getAll();
    const newEntry: PrayerEntry = { ...entry, id: uid(), date: new Date().toISOString() };
    await setList(KEYS.PRAYER_ENTRIES, [newEntry, ...entries].slice(0, 200));
    return newEntry;
  },
  async getByCategory(category: PrayerEntry["category"]): Promise<PrayerEntry[]> {
    const entries = await this.getAll();
    return entries.filter((e) => e.category === category);
  },
};

export const communityStorage = {
  async getPosts(): Promise<CommunityPost[]> {
    const stored = await getList<CommunityPost>(KEYS.COMMUNITY_POSTS);
    if (stored.length > 0) return stored;
    const seed: CommunityPost[] = [
      { id: "1", author: "Dr. Amara Okonkwo", authorInitials: "AO", content: "Reminder: cultural humility starts with listening. When we create space for patients to share their healing traditions, we unlock deeper care connections. 🌍", category: "cultural", likes: 24, likedByMe: false, time: "2h ago", tags: ["CulturalCare", "Listening"] },
      { id: "2", author: "Maya R.", authorInitials: "MR", content: "Just completed my first week of journaling across all 5 domains. The mind-body connection is real! Who else is on this journey? 💪", category: "connections", likes: 18, likedByMe: false, time: "4h ago", tags: ["HolisticHealth", "5Domains"] },
      { id: "3", author: "Community Health", authorInitials: "CH", content: "PROTOCOL: For patients with high blood pressure, combining lifestyle changes with culturally aligned care reduces systolic BP by 12% more than standard care. Share with your care team.", category: "protocols", likes: 41, likedByMe: false, time: "6h ago", tags: ["Hypertension", "Protocol"] },
      { id: "4", author: "Priya N.", authorInitials: "PN", content: "Today's Ayurvedic wisdom: balance is not one-size-fits-all. Your dosha influences everything from nutrition to sleep. Ask your provider about personalized wellness plans.", category: "cultural", likes: 15, likedByMe: false, time: "8h ago", tags: ["Ayurveda", "Wellness"] },
      { id: "5", author: "Kel Health", authorInitials: "KH", content: "NEW: Cultural Match Scores now live in the marketplace! Find providers who share your cultural background and speak your language. Different Voices. One Standard of Care. 🤝", category: "connections", likes: 67, likedByMe: false, time: "1d ago", tags: ["Marketplace", "CulturalMatch"] },
      { id: "6", author: "Community Health", authorInitials: "CH", content: "PROTOCOL: Evidence-based recommendation — faith community engagement correlates with 23% lower depression rates in Black and Latino patients. Spiritual care is clinical care.", category: "protocols", likes: 55, likedByMe: false, time: "1d ago", tags: ["MentalHealth", "SpiritualCare"] },
    ];
    await setList(KEYS.COMMUNITY_POSTS, seed);
    return seed;
  },
  async toggleLike(postId: string): Promise<CommunityPost[]> {
    const posts = await this.getPosts();
    const updated = posts.map((p) =>
      p.id === postId
        ? { ...p, likedByMe: !p.likedByMe, likes: p.likedByMe ? p.likes - 1 : p.likes + 1 }
        : p
    );
    await setList(KEYS.COMMUNITY_POSTS, updated);
    return updated;
  },
  async getGroups(): Promise<CommunityGroup[]> {
    const stored = await getList<CommunityGroup>(KEYS.COMMUNITY_GROUPS);
    if (stored.length > 0) return stored;
    const seed: CommunityGroup[] = [
      { id: "1", name: "Black Wellness Circle", description: "Holistic health rooted in African-American traditions and modern evidence", members: 342, joined: false, icon: "✊" },
      { id: "2", name: "Latina Health Collective", description: "Salud, comunidad y bienestar — wellness for Latinas by Latinas", members: 218, joined: false, icon: "🌺" },
      { id: "3", name: "Asian Wellness Network", description: "Bridging Eastern healing wisdom with Western medicine", members: 175, joined: false, icon: "🍃" },
      { id: "4", name: "Faith & Healing", description: "Integrating spiritual practices into your wellness journey", members: 289, joined: false, icon: "🙏" },
      { id: "5", name: "LGBTQ+ Wellness", description: "Affirming, inclusive care for the LGBTQ+ community", members: 194, joined: false, icon: "🌈" },
      { id: "6", name: "Indigenous Wellness", description: "Honoring traditional healing practices and community medicine", members: 127, joined: false, icon: "🦅" },
    ];
    await setList(KEYS.COMMUNITY_GROUPS, seed);
    return seed;
  },
  async toggleGroup(groupId: string): Promise<CommunityGroup[]> {
    const groups = await this.getGroups();
    const updated = groups.map((g) =>
      g.id === groupId
        ? { ...g, joined: !g.joined, members: g.joined ? g.members - 1 : g.members + 1 }
        : g
    );
    await setList(KEYS.COMMUNITY_GROUPS, updated);
    return updated;
  },
};

const DEFAULT_CULTURAL_PROFILE: CulturalProfile = {
  ethnicity: [],
  faith: "",
  familyStructure: "",
  position: "",
  languages: [],
  communities: [],
};

export const culturalProfileStorage = {
  async get(): Promise<CulturalProfile> {
    return getObject<CulturalProfile>(KEYS.CULTURAL_PROFILE, DEFAULT_CULTURAL_PROFILE);
  },
  async save(profile: Partial<CulturalProfile>): Promise<void> {
    const existing = await this.get();
    await AsyncStorage.setItem(KEYS.CULTURAL_PROFILE, JSON.stringify({ ...existing, ...profile }));
  },
};

export const FAITH_PROMPTS = [
  "What is one thing you are grateful for in your faith community today?",
  "How has your spiritual practice supported your healing this week?",
  "Reflect on a moment of peace you experienced recently. What created it?",
  "Who in your community has shown you grace? How can you honor that today?",
  "What does 'wholeness' mean in your spiritual tradition?",
  "How does your faith guide your decisions about health and wellness?",
  "What ancestral wisdom about healing resonates with you right now?",
  "Write a short prayer or intention for your health journey today.",
  "What spiritual practice helps you most when you feel overwhelmed?",
  "How can you be a healing presence for someone in your community today?",
];

export function getTodayFaithPrompt(): string {
  const idx = new Date().getDate() % FAITH_PROMPTS.length;
  return FAITH_PROMPTS[idx];
}

export const JOURNAL_PROMPTS = [
  "What is weighing on your mind today?",
  "Describe a moment this week when you felt at peace.",
  "What is your body telling you right now?",
  "What are you proud of yourself for this week?",
  "What relationship in your life needs more attention?",
  "How have your cultural roots shown up in your health journey?",
  "What would 'thriving' look like for you in 3 months?",
  "What emotion have you been avoiding? What does it need?",
];

export function getTodayJournalPrompt(): string {
  const idx = new Date().getDate() % JOURNAL_PROMPTS.length;
  return JOURNAL_PROMPTS[idx];
}
