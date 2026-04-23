export interface User {
  id: number;
  email: string;
  name: string;
  role: string;
  practiceId?: number;
}

export type WellnessDomain = "mind" | "body" | "nutrition" | "spirit" | "community";

export interface WellnessScore {
  domain: WellnessDomain;
  score: number;
  label: string;
}

export interface CarePlanStep {
  id: number;
  description: string;
  completed?: boolean;
  dueDate?: string;
}

export interface CarePlan {
  id: number;
  title?: string;
  goals?: string[];
  steps?: CarePlanStep[];
  nextReview?: string;
  notes?: string;
}

export interface Prescription {
  id: number;
  name: string;
  dosage?: string;
  frequency?: string;
  instructions?: string;
  prescribedBy?: string;
  startDate?: string;
}

export interface Provider {
  id: number;
  name: string;
  title?: string;
  specialty?: string;
  bio?: string;
  rating?: number;
  reviewCount?: number;
  imageUrl?: string;
  domains?: string[];
  practiceId?: number;
  isSelected?: boolean;
  price?: number;
}

export interface ProviderReview {
  id: number;
  rating: number;
  comment?: string;
  author?: string;
  createdAt: string;
}

export interface JournalEntry {
  id: number;
  content: string;
  mood?: string;
  title?: string;
  domain?: WellnessDomain;
  createdAt: string;
  updatedAt?: string;
}

export interface WellnessPackage {
  id: number;
  name: string;
  description?: string;
  price: number;
  sessions?: number;
  durationWeeks?: number;
  providerId?: number;
  providerName?: string;
  items?: PackageItem[];
}

export interface PackageItem {
  id: number;
  name: string;
  description?: string;
  sessions?: number;
}

export interface Message {
  id: number;
  content: string;
  senderId: number;
  senderName?: string;
  createdAt: string;
  isFromPatient?: boolean;
}

export interface DailyContent {
  id: number;
  title: string;
  body?: string;
  category?: string;
  imageUrl?: string;
  saved?: boolean;
}

export interface PatientDashboard {
  patient?: Partial<User>;
  wellnessScores?: WellnessScore[];
  wellnessHighlights?: {
    scores?: WellnessScore[];
  };
  carePlan?: CarePlan;
  prescriptions?: Prescription[];
  activeRx?: Prescription[];
  provider?: Provider;
  careTeam?: Provider[];
}
