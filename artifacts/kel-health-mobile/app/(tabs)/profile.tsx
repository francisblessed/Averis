import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProviderCard } from "@/components/ProviderCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import { culturalProfileStorage, type CulturalProfile } from "@/lib/storage";
import type { PatientDashboard, Provider, WellnessScore } from "@/lib/types";

type Section = "score" | "identity" | "settings";

const ETHNICITIES = [
  "Black/African American", "Afro-Caribbean", "African", "Latino/Hispanic",
  "Asian/Pacific Islander", "South Asian", "Middle Eastern/North African",
  "Indigenous/Native American", "White/European", "Multiracial", "Other",
];

const FAITHS = [
  "Christianity", "Islam", "Judaism", "Hinduism", "Buddhism", "Sikhism",
  "Indigenous/Traditional", "Spiritual (non-religious)", "Agnostic/Atheist", "Other",
];

const FAMILY_STRUCTURES = [
  "Single", "Partnered/Married", "Single Parent", "Extended Family",
  "Multigenerational Household", "Chosen Family", "Other",
];

const POSITIONS = [
  "Elder", "Parent/Caregiver", "Youth", "Sibling", "Community Leader",
  "Healthcare Worker", "Patient/Client", "Advocate", "Other",
];

const LANGUAGES = [
  "English", "Spanish", "French/Creole", "Portuguese", "Arabic", "Hindi",
  "Mandarin", "Tagalog", "Korean", "Yoruba", "Amharic", "Swahili", "Other",
];

const DOMAIN_COLORS: Record<string, string> = {
  mind: "#5B4FCC",
  body: "#00B4A0",
  nutrition: "#5A9E32",
  spirit: "#8A4FCC",
  community: "#F46757",
};

function HolisticScoreRing({ score, size = 140 }: { score: number; size?: number }) {
  const colors = useColors();
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const progress = score / 100;

  return (
    <View style={{ width: size, height: size, alignItems: "center", justifyContent: "center" }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.border} strokeWidth={12} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.teal}
          strokeWidth={12}
          strokeDasharray={`${c}`}
          strokeDashoffset={`${c - progress * c}`}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
          strokeLinecap="round"
        />
      </Svg>
      <Text style={{ fontSize: 32, fontFamily: "Inter_700Bold", color: colors.foreground }}>{score}</Text>
      <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>/ 100</Text>
    </View>
  );
}

function WeeklyTrendChart({ scores, width = 280 }: { scores: WellnessScore[]; width?: number }) {
  const colors = useColors();
  const height = 60;
  const domains = ["mind", "body", "nutrition", "spirit", "community"];
  const barW = Math.floor((width - 40) / domains.length) - 8;

  return (
    <Svg width={width} height={height + 28}>
      {domains.map((d, i) => {
        const score = scores.find((s) => s.domain === d)?.score ?? 0;
        const barH = Math.max((score / 100) * height, 2);
        const x = 20 + i * (barW + 8);
        const y = height - barH;
        return (
          <React.Fragment key={d}>
            <Path
              d={`M${x} ${height} L${x} ${y + 4} Q${x} ${y} ${x + 4} ${y} L${x + barW - 4} ${y} Q${x + barW} ${y} ${x + barW} ${y + 4} L${x + barW} ${height} Z`}
              fill={DOMAIN_COLORS[d] ?? colors.teal}
              opacity={0.85}
            />
            <SvgText x={x + barW / 2} y={height + 18} textAnchor="middle" fontSize={8} fill={colors.mutedForeground}>
              {d.charAt(0).toUpperCase()}
            </SvgText>
            <SvgText x={x + barW / 2} y={y - 4} textAnchor="middle" fontSize={8} fill={DOMAIN_COLORS[d] ?? colors.teal} fontWeight="600">
              {score}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

function MultiSelect({ options, selected, onToggle, max }: { options: string[]; selected: string[]; onToggle: (v: string) => void; max?: number }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((opt) => {
        const sel = selected.includes(opt);
        const atMax = max ? selected.length >= max && !sel : false;
        return (
          <TouchableOpacity
            key={opt}
            disabled={atMax}
            style={[{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, backgroundColor: sel ? `${colors.teal}20` : colors.card, borderColor: sel ? colors.teal : colors.border, opacity: atMax ? 0.4 : 1 }]}
            onPress={() => { void Haptics.selectionAsync(); onToggle(opt); }}
          >
            <Text style={[{ fontSize: 12, color: sel ? colors.teal : colors.foreground, fontFamily: sel ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function SingleSelect({ options, selected, onSelect }: { options: string[]; selected: string; onSelect: (v: string) => void }) {
  const colors = useColors();
  return (
    <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
      {options.map((opt) => {
        const sel = selected === opt;
        return (
          <TouchableOpacity
            key={opt}
            style={[{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1, backgroundColor: sel ? `${colors.navy}` : colors.card, borderColor: sel ? colors.navy : colors.border }]}
            onPress={() => { void Haptics.selectionAsync(); onSelect(opt); }}
          >
            <Text style={[{ fontSize: 12, color: sel ? "#FFF" : colors.foreground, fontFamily: sel ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{opt}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function MenuItem({ icon, label, onPress, danger, subtitle }: { icon: React.ComponentProps<typeof Feather>["name"]; label: string; subtitle?: string; onPress: () => void; danger?: boolean }) {
  const colors = useColors();
  return (
    <TouchableOpacity style={[styles.menuItem, { borderBottomColor: colors.border }]} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.menuIconWrap, { backgroundColor: danger ? `${colors.coral}15` : `${colors.teal}12` }]}>
        <Feather name={icon} size={16} color={danger ? colors.coral : colors.teal} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.menuLabel, { color: danger ? colors.coral : colors.foreground, fontFamily: "Inter_400Regular" }]}>{label}</Text>
        {subtitle && <Text style={[{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>{subtitle}</Text>}
      </View>
      {!danger && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

export default function MeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 80;

  const [activeSection, setActiveSection] = useState<Section>("score");
  const [culturalProfile, setCulturalProfile] = useState<CulturalProfile>({
    ethnicity: [], faith: "", familyStructure: "", position: "", languages: [], communities: [],
  });
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [notifSettings, setNotifSettings] = useState({
    dailyCheckIn: true, weeklyInsight: true, careTeamMessages: true, communityUpdates: false,
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const { data: dashboard, isLoading } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiFetch<PatientDashboard>("/api/dashboard/patient"),
    retry: 1,
  });

  const { data: careTeam = [] } = useQuery({
    queryKey: ["care-team"],
    queryFn: () => apiFetch<Provider[]>("/api/marketplace/my-care-team"),
    retry: 1,
  });

  useEffect(() => {
    void culturalProfileStorage.get().then(setCulturalProfile);
  }, []);

  const scores: WellnessScore[] = dashboard?.wellnessScores ?? dashboard?.wellnessHighlights?.scores ?? [];
  const holisticScore = scores.length > 0 ? Math.round(scores.reduce((s, sc) => s + sc.score, 0) / scores.length) : 0;

  const DOMAIN_DETAIL = [
    { domain: "mind", label: "Mind", emoji: "🧠" },
    { domain: "body", label: "Body", emoji: "💪" },
    { domain: "nutrition", label: "Nutrition", emoji: "🌿" },
    { domain: "spirit", label: "Spirit", emoji: "🙏" },
    { domain: "community", label: "Community", emoji: "🤝" },
  ];

  async function saveProfile(update: Partial<CulturalProfile>) {
    setIsSavingProfile(true);
    const updated = { ...culturalProfile, ...update };
    setCulturalProfile(updated);
    await culturalProfileStorage.save(update);
    setIsSavingProfile(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  function handleLogout() {
    if (Platform.OS === "web") {
      void logout().then(() => router.replace("/login"));
    } else {
      Alert.alert("Sign Out", "Are you sure you want to sign out?", [
        { text: "Cancel", style: "cancel" },
        { text: "Sign Out", style: "destructive", onPress: () => { void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); void logout().then(() => router.replace("/login")); } },
      ]);
    }
  }

  const SECTIONS: Array<{ id: Section; label: string; icon: React.ComponentProps<typeof Feather>["name"] }> = [
    { id: "score", label: "Score", icon: "bar-chart-2" },
    { id: "identity", label: "Identity", icon: "globe" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Me</Text>
            <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }]}>{user?.name ?? "Patient"}</Text>
          </View>
          <View style={[styles.avatarSm, { backgroundColor: `${colors.teal}20`, borderColor: `${colors.teal}40` }]}>
            <Text style={[{ fontSize: 16, color: colors.teal, fontFamily: "Inter_700Bold" }]}>
              {(user?.name ?? "P").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
            </Text>
          </View>
        </View>
        <View style={[styles.tabRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          {SECTIONS.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[styles.tabBtn, activeSection === s.id && { backgroundColor: colors.card, borderRadius: colors.radius - 2 }]}
              onPress={() => { void Haptics.selectionAsync(); setActiveSection(s.id); }}
            >
              <Feather name={s.icon} size={13} color={activeSection === s.id ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.tabText, { color: activeSection === s.id ? colors.foreground : colors.mutedForeground, fontFamily: activeSection === s.id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{s.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {activeSection === "score" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          {isLoading ? (
            <View style={{ alignItems: "center", paddingTop: 60 }}><ActivityIndicator color={colors.teal} /></View>
          ) : (
            <>
              <View style={[styles.card, { backgroundColor: colors.navy, borderRadius: colors.radius }]}>
                <Text style={{ fontSize: 10, color: colors.teal, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>HOLISTIC WELLNESS SCORE</Text>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 24 }}>
                  <HolisticScoreRing score={holisticScore} />
                  <View style={{ flex: 1, gap: 6 }}>
                    <Text style={{ fontSize: 14, color: "#FFFFFF", fontFamily: "Inter_400Regular", lineHeight: 20 }}>
                      {holisticScore >= 75 ? "Your holistic wellness is thriving. Keep up the great work across all domains." :
                       holisticScore >= 50 ? "Good progress. Focus on your lower-scoring domains to reach your wellness goals." :
                       holisticScore > 0 ? "You're getting started. Each small step across the 5 domains adds up." :
                       "Complete your wellness check-in with your provider to see your score."}
                    </Text>
                    {scores.length > 0 && (
                      <Text style={{ fontSize: 12, color: "rgba(255,255,255,0.5)", fontFamily: "Inter_400Regular" }}>
                        Based on {scores.length} domain assessments
                      </Text>
                    )}
                  </View>
                </View>
              </View>

              {scores.length > 0 && (
                <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                  <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Domain Breakdown</Text>
                  <View style={{ alignItems: "center", marginVertical: 4 }}>
                    <WeeklyTrendChart scores={scores} />
                  </View>
                  {DOMAIN_DETAIL.map(({ domain, label, emoji }) => {
                    const sc = scores.find((s) => s.domain === domain);
                    const val = sc?.score ?? 0;
                    return (
                      <View key={domain} style={{ flexDirection: "row", alignItems: "center", gap: 10, paddingVertical: 6 }}>
                        <Text style={{ fontSize: 16, width: 24 }}>{emoji}</Text>
                        <Text style={[{ flex: 1, color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }]}>{label}</Text>
                        <View style={[{ flex: 2, height: 6, backgroundColor: colors.border, borderRadius: 3 }]}>
                          <View style={[{ height: 6, width: `${val}%`, backgroundColor: DOMAIN_COLORS[domain] ?? colors.teal, borderRadius: 3 }]} />
                        </View>
                        <Text style={[{ color: DOMAIN_COLORS[domain] ?? colors.teal, fontFamily: "Inter_600SemiBold", fontSize: 13, width: 30, textAlign: "right" }]}>{val}</Text>
                      </View>
                    );
                  })}
                </View>
              )}

              {scores.length === 0 && (
                <View style={[styles.emptyState, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, borderWidth: 1, marginBottom: 14, padding: 24 }]}>
                  <Feather name="bar-chart-2" size={36} color={colors.mutedForeground} />
                  <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>No wellness scores yet</Text>
                  <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Connect with a provider to complete your holistic wellness assessment.</Text>
                </View>
              )}

              <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
                <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>My Care Team</Text>
                {careTeam.length > 0 ? (
                  careTeam.slice(0, 3).map((p) => (
                    <ProviderCard key={p.id} provider={p} compact onPress={() => router.push({ pathname: "/marketplace/[id]", params: { id: String(p.id) } })} />
                  ))
                ) : (
                  <View style={{ alignItems: "center", paddingVertical: 20, gap: 8 }}>
                    <Feather name="users" size={28} color={colors.mutedForeground} />
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" }]}>No care team yet. Browse providers to connect.</Text>
                    <TouchableOpacity style={[{ borderWidth: 1, borderColor: colors.teal, borderRadius: colors.radius - 2, paddingHorizontal: 16, paddingVertical: 8, flexDirection: "row", alignItems: "center", gap: 6 }]} onPress={() => router.push("/(tabs)/explore")}>
                      <Feather name="search" size={14} color={colors.teal} />
                      <Text style={[{ color: colors.teal, fontFamily: "Inter_500Medium", fontSize: 13 }]}>Browse Providers</Text>
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}

      {activeSection === "identity" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.identityBanner, { backgroundColor: `${colors.teal}12`, borderRadius: colors.radius, borderColor: `${colors.teal}30`, borderWidth: 1 }]}>
            <Feather name="globe" size={18} color={colors.teal} />
            <Text style={[{ flex: 1, color: colors.teal, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 }]}>
              Your cultural identity helps us match you with providers who understand your background and values. This information is private and used only for care matching.
            </Text>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Ethnicity & Heritage</Text>
            <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 4 }]}>Select all that apply (up to 3)</Text>
            <MultiSelect
              options={ETHNICITIES}
              selected={culturalProfile.ethnicity}
              max={3}
              onToggle={(v) => {
                const updated = culturalProfile.ethnicity.includes(v)
                  ? culturalProfile.ethnicity.filter((e) => e !== v)
                  : [...culturalProfile.ethnicity, v];
                void saveProfile({ ethnicity: updated });
              }}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Faith / Belief System</Text>
            <SingleSelect
              options={FAITHS}
              selected={culturalProfile.faith}
              onSelect={(v) => void saveProfile({ faith: v })}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Family Structure</Text>
            <SingleSelect
              options={FAMILY_STRUCTURES}
              selected={culturalProfile.familyStructure}
              onSelect={(v) => void saveProfile({ familyStructure: v })}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Your Role / Position</Text>
            <SingleSelect
              options={POSITIONS}
              selected={culturalProfile.position}
              onSelect={(v) => void saveProfile({ position: v })}
            />
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Languages Spoken</Text>
            <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginBottom: 4 }]}>Select all that apply</Text>
            <MultiSelect
              options={LANGUAGES}
              selected={culturalProfile.languages}
              onToggle={(v) => {
                const updated = culturalProfile.languages.includes(v)
                  ? culturalProfile.languages.filter((l) => l !== v)
                  : [...culturalProfile.languages, v];
                void saveProfile({ languages: updated });
              }}
            />
          </View>

          {isSavingProfile && (
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 }}>
              <ActivityIndicator size="small" color={colors.teal} />
              <Text style={[{ color: colors.teal, fontFamily: "Inter_400Regular", fontSize: 13 }]}>Saving...</Text>
            </View>
          )}

          <View style={[styles.card, { backgroundColor: `${colors.teal}10`, borderColor: `${colors.teal}30`, borderRadius: colors.radius }]}>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Feather name="check-circle" size={16} color={colors.teal} style={{ marginTop: 2 }} />
              <View style={{ flex: 1 }}>
                <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>Profile completeness</Text>
                <View style={[{ height: 6, backgroundColor: colors.border, borderRadius: 3, marginTop: 8 }]}>
                  <View style={[{ height: 6, borderRadius: 3, backgroundColor: colors.teal, width: `${Math.round(([culturalProfile.ethnicity.length > 0, culturalProfile.faith, culturalProfile.familyStructure, culturalProfile.position, culturalProfile.languages.length > 0].filter(Boolean).length / 5) * 100)}%` }]} />
                </View>
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 4 }]}>
                  {[culturalProfile.ethnicity.length > 0, culturalProfile.faith, culturalProfile.familyStructure, culturalProfile.position, culturalProfile.languages.length > 0].filter(Boolean).length} of 5 sections complete
                </Text>
              </View>
            </View>
          </View>
        </ScrollView>
      )}

      {activeSection === "settings" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.userCard, { backgroundColor: colors.navy, borderRadius: colors.radius + 2 }]}>
            <View style={styles.avatarLarge}>
              <Text style={[styles.avatarText, { fontFamily: "Inter_700Bold" }]}>
                {(user?.name ?? "?").split(" ").map((n) => n[0]).slice(0, 2).join("").toUpperCase()}
              </Text>
            </View>
            <View style={styles.userInfo}>
              <Text style={[styles.userName, { fontFamily: "Inter_600SemiBold" }]}>{user?.name ?? "Patient"}</Text>
              <Text style={[styles.userEmail, { fontFamily: "Inter_400Regular" }]}>{user?.email ?? ""}</Text>
              <View style={[styles.roleBadge, { backgroundColor: "rgba(0,180,160,0.2)" }]}>
                <Text style={[styles.roleText, { color: colors.teal, fontFamily: "Inter_500Medium" }]}>Patient</Text>
              </View>
            </View>
          </View>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>ACCOUNT</Text>
            <MenuItem icon="package" label="My Packages" subtitle="View subscriptions & sessions" onPress={() => {}} />
            <MenuItem icon="calendar" label="My Visits" subtitle="Appointment history" onPress={() => {}} />
            <MenuItem icon="message-circle" label="Messages" subtitle="Chat with your care team" onPress={() => {}} />
          </View>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>PREFERENCES</Text>
            <MenuItem
              icon="bell"
              label="Notifications"
              subtitle={`${Object.values(notifSettings).filter(Boolean).length} of ${Object.keys(notifSettings).length} enabled`}
              onPress={() => { void Haptics.selectionAsync(); setShowNotifModal(true); }}
            />
            <MenuItem icon="shield" label="Privacy Settings" subtitle="Data & security preferences" onPress={() => {}} />
            <MenuItem icon="moon" label="Dark Mode" subtitle="Uses your system settings" onPress={() => {}} />
          </View>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>SUPPORT</Text>
            <MenuItem icon="help-circle" label="Help Center" subtitle="FAQs & guides" onPress={() => {}} />
            <MenuItem icon="file-text" label="Terms & Privacy" onPress={() => {}} />
            <MenuItem icon="info" label="About Kel Health" subtitle="v1.0 — Different Voices. One Standard of Care." onPress={() => {}} />
          </View>

          <View style={[styles.section, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <MenuItem icon="log-out" label="Sign Out" onPress={handleLogout} danger />
          </View>
        </ScrollView>
      )}

      <Modal visible={showNotifModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowNotifModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Notifications</Text>
            <TouchableOpacity onPress={() => setShowNotifModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          {([
            { key: "dailyCheckIn", label: "Daily Check-In Reminder", desc: "Remind me to log my mood each morning" },
            { key: "weeklyInsight", label: "Weekly Wellness Insights", desc: "Summary of your week across all 5 domains" },
            { key: "careTeamMessages", label: "Care Team Messages", desc: "Notifications from your providers" },
            { key: "communityUpdates", label: "Community Updates", desc: "New posts in your cultural groups" },
          ] as const).map(({ key, label, desc }) => (
            <TouchableOpacity
              key={key}
              style={[{ flexDirection: "row", alignItems: "center", paddingVertical: 14, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border, gap: 14 }]}
              onPress={() => { void Haptics.selectionAsync(); setNotifSettings((s) => ({ ...s, [key]: !s[key] })); }}
            >
              <View style={{ flex: 1 }}>
                <Text style={[{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 15 }]}>{label}</Text>
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 }]}>{desc}</Text>
              </View>
              <View style={[{ width: 44, height: 26, borderRadius: 13, backgroundColor: notifSettings[key] ? colors.teal : colors.border, alignItems: "center", justifyContent: "center", flexDirection: "row", paddingHorizontal: 2 }]}>
                <View style={[{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#FFF", position: "absolute", left: notifSettings[key] ? 20 : 2, shadowColor: "#000", shadowOpacity: 0.1, shadowRadius: 2 }]} />
              </View>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]} onPress={() => { void Haptics.selectionAsync(); setShowNotifModal(false); }}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Done</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 10 },
  headerRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  pageTitle: { fontSize: 28, letterSpacing: -0.5 },
  avatarSm: { width: 42, height: 42, borderRadius: 21, alignItems: "center", justifyContent: "center", borderWidth: 2 },
  tabRow: { flexDirection: "row", padding: 4 },
  tabBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, gap: 5 },
  tabText: { fontSize: 12 },
  card: { padding: 16, borderWidth: 1, marginBottom: 14, gap: 10 },
  cardTitle: { fontSize: 16 },
  identityBanner: { flexDirection: "row", gap: 10, padding: 12, marginBottom: 14 },
  emptyState: { alignItems: "center", gap: 10 },
  emptyTitle: { fontSize: 17 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 21, maxWidth: 260 },
  userCard: { flexDirection: "row", alignItems: "center", padding: 18, gap: 14, marginBottom: 14 },
  avatarLarge: { width: 60, height: 60, borderRadius: 30, backgroundColor: "rgba(0,180,160,0.2)", alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "rgba(0,180,160,0.4)" },
  avatarText: { fontSize: 22, color: "#00B4A0" },
  userInfo: { flex: 1, gap: 3 },
  userName: { fontSize: 18, color: "#FFFFFF" },
  userEmail: { fontSize: 13, color: "rgba(255,255,255,0.6)" },
  roleBadge: { alignSelf: "flex-start", paddingHorizontal: 10, paddingVertical: 3, borderRadius: 6, marginTop: 4 },
  roleText: { fontSize: 11 },
  section: { borderWidth: 1, overflow: "hidden", marginBottom: 14 },
  sectionTitle: { fontSize: 10, letterSpacing: 0.8, paddingHorizontal: 16, paddingTop: 14, paddingBottom: 8 },
  menuItem: { flexDirection: "row", alignItems: "center", paddingHorizontal: 16, paddingVertical: 13, gap: 14, borderBottomWidth: StyleSheet.hairlineWidth },
  menuIconWrap: { width: 34, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center" },
  menuLabel: { flex: 1, fontSize: 15 },
  modal: { flex: 1, paddingHorizontal: 20, gap: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  saveBtn: { height: 50, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
