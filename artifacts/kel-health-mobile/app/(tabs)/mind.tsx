import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JournalCard } from "@/components/JournalCard";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost } from "@/lib/api";
import { moodStorage, meditationStorage, getTodayJournalPrompt, type MoodLog, type MeditationSession } from "@/lib/storage";
import type { JournalEntry, WellnessDomain } from "@/lib/types";

type SubTab = "journal" | "mood" | "meditate";

const MOODS = [
  { id: "great", label: "Great", emoji: "😊", valence: 5 },
  { id: "good", label: "Good", emoji: "🙂", valence: 4 },
  { id: "okay", label: "Okay", emoji: "😐", valence: 3 },
  { id: "low", label: "Low", emoji: "😔", valence: 2 },
  { id: "bad", label: "Bad", emoji: "😞", valence: 1 },
];

const DOMAINS: Array<{ id: WellnessDomain; label: string }> = [
  { id: "mind", label: "Mind" },
  { id: "body", label: "Body" },
  { id: "nutrition", label: "Nutrition" },
  { id: "spirit", label: "Spirit" },
  { id: "community", label: "Community" },
];

const MEDITATION_TYPES = [
  { id: "breathing", label: "Box Breathing", icon: "wind", duration: [5, 10] },
  { id: "silent", label: "Silent Sit", icon: "moon", duration: [10, 20] },
  { id: "guided", label: "Guided", icon: "headphones", duration: [10, 15] },
  { id: "body-scan", label: "Body Scan", icon: "activity", duration: [15, 20] },
];

function MoodTrendChart({ logs, size = 220 }: { logs: MoodLog[]; size?: number }) {
  const colors = useColors();
  const days = 7;
  const height = 80;
  const padX = 12;
  const W = size - padX * 2;

  const today = new Date();
  const points: Array<{ x: number; y: number; hasData: boolean }> = [];

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().split("T")[0];
    const log = logs.find((l) => l.date.startsWith(dateStr));
    const val = log ? log.valence : null;
    const x = padX + ((days - 1 - i) / (days - 1)) * W;
    const y = val !== null ? height - (val / 5) * (height - 12) + 6 : height / 2;
    points.push({ x, y, hasData: val !== null });
  }

  const pathData = points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x} ${p.y}`)
    .join(" ");

  const dayLabels = ["6d", "5d", "4d", "3d", "2d", "1d", "T"];

  return (
    <Svg width={size} height={height + 24}>
      {points.map((p, i) =>
        p.hasData ? (
          <Circle key={i} cx={p.x} cy={p.y} r={4} fill={colors.mind || "#5B4FCC"} />
        ) : (
          <Circle key={i} cx={p.x} cy={p.y} r={2} fill={colors.border} />
        )
      )}
      <Path d={pathData} fill="none" stroke={colors.mind || "#5B4FCC"} strokeWidth={2} strokeOpacity={0.7} />
      {points.map((p, i) => (
        <SvgText key={i} x={p.x} y={height + 18} textAnchor="middle" fontSize={8} fill={colors.mutedForeground}>
          {dayLabels[i]}
        </SvgText>
      ))}
    </Svg>
  );
}

function MeditationTimer({
  durationMin,
  type,
  onComplete,
  onCancel,
}: {
  durationMin: number;
  type: string;
  onComplete: () => void;
  onCancel: () => void;
}) {
  const colors = useColors();
  const [secondsLeft, setSecondsLeft] = useState(durationMin * 60);
  const [running, setRunning] = useState(true);
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const breathe = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.3, duration: 4000, useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 4000, useNativeDriver: true }),
      ])
    );
    breathe.start();
    return () => breathe.stop();
  }, [scale]);

  useEffect(() => {
    if (!running) return;
    if (secondsLeft <= 0) {
      onComplete();
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [secondsLeft, running, onComplete]);

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const ss = String(secondsLeft % 60).padStart(2, "0");
  const progress = 1 - secondsLeft / (durationMin * 60);

  return (
    <View style={{ flex: 1, alignItems: "center", justifyContent: "center", gap: 32 }}>
      <View style={{ position: "relative", width: 200, height: 200, alignItems: "center", justifyContent: "center" }}>
        <Animated.View
          style={[
            {
              width: 160,
              height: 160,
              borderRadius: 80,
              backgroundColor: `${colors.teal}20`,
              position: "absolute",
            },
            { transform: [{ scale }] },
          ]}
        />
        <Svg width={200} height={200} style={{ position: "absolute" }}>
          <Circle cx={100} cy={100} r={88} fill="none" stroke={colors.border} strokeWidth={6} />
          <Circle
            cx={100}
            cy={100}
            r={88}
            fill="none"
            stroke={colors.teal}
            strokeWidth={6}
            strokeDasharray={`${2 * Math.PI * 88}`}
            strokeDashoffset={`${(1 - progress) * 2 * Math.PI * 88}`}
            rotation="-90"
            origin="100, 100"
          />
        </Svg>
        <Text style={{ fontSize: 36, fontFamily: "Inter_700Bold", color: colors.foreground }}>{mm}:{ss}</Text>
        <Text style={{ fontSize: 12, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }}>
          {type}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 16 }}>
        <TouchableOpacity
          style={{ paddingHorizontal: 24, paddingVertical: 12, backgroundColor: colors.muted, borderRadius: 24 }}
          onPress={() => { void Haptics.selectionAsync(); setRunning((r) => !r); }}
        >
          <Feather name={running ? "pause" : "play"} size={20} color={colors.foreground} />
        </TouchableOpacity>
        <TouchableOpacity
          style={{ paddingHorizontal: 24, paddingVertical: 12, backgroundColor: `${colors.coral}20`, borderRadius: 24 }}
          onPress={onCancel}
        >
          <Text style={{ color: colors.coral, fontFamily: "Inter_500Medium" }}>End Early</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

export default function MindScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 80;

  const [subTab, setSubTab] = useState<SubTab>("journal");
  const [showNewJournal, setShowNewJournal] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [newMood, setNewMood] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState<WellnessDomain | null>(null);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [todayMood, setTodayMood] = useState<MoodLog | null>(null);
  const [moodNote, setMoodNote] = useState("");
  const [showMoodNote, setShowMoodNote] = useState(false);
  const [selectedMoodEmoji, setSelectedMoodEmoji] = useState<typeof MOODS[0] | null>(null);
  const [meditationSessions, setMeditationSessions] = useState<MeditationSession[]>([]);
  const [totalMedMinutes, setTotalMedMinutes] = useState(0);
  const [activeSession, setActiveSession] = useState<{ durationMin: number; type: string } | null>(null);
  const [showMedModal, setShowMedModal] = useState(false);
  const [selectedMedType, setSelectedMedType] = useState(MEDITATION_TYPES[0]);
  const [selectedMedDuration, setSelectedMedDuration] = useState(10);

  const { data: entries = [], isLoading: journalLoading, refetch, isRefetching } = useQuery({
    queryKey: ["journal"],
    queryFn: () => apiFetch<JournalEntry[]>("/api/journal"),
    retry: 1,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiPost<JournalEntry>("/api/journal", { content: newContent, mood: newMood, domain: newDomain }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["journal"] });
      setShowNewJournal(false);
      setNewContent("");
      setNewMood(null);
      setNewDomain(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  useEffect(() => {
    void moodStorage.getRecent(7).then(setMoodLogs);
    void moodStorage.getTodayLog().then(setTodayMood);
    void meditationStorage.getAll().then(setMeditationSessions);
    void meditationStorage.getTotalMinutes().then(setTotalMedMinutes);
  }, [subTab]);

  async function logMood(m: typeof MOODS[0]) {
    if (todayMood) return;
    void Haptics.selectionAsync();
    setSelectedMoodEmoji(m);
    setShowMoodNote(true);
  }

  async function saveMood() {
    if (!selectedMoodEmoji) return;
    const log = await moodStorage.addLog({
      emoji: selectedMoodEmoji.emoji,
      mood: selectedMoodEmoji.label,
      valence: selectedMoodEmoji.valence,
      note: moodNote || undefined,
    });
    setTodayMood(log);
    const updated = await moodStorage.getRecent(7);
    setMoodLogs(updated);
    setShowMoodNote(false);
    setMoodNote("");
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function completeMeditation() {
    if (!activeSession) return;
    await meditationStorage.addSession({ durationMin: activeSession.durationMin, type: activeSession.type as MeditationSession["type"] });
    const sessions = await meditationStorage.getAll();
    const total = await meditationStorage.getTotalMinutes();
    setMeditationSessions(sessions);
    setTotalMedMinutes(total);
    setActiveSession(null);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  const SUB_TABS: Array<{ id: SubTab; label: string; icon: React.ComponentProps<typeof Feather>["name"] }> = [
    { id: "journal", label: "Journal", icon: "edit-3" },
    { id: "mood", label: "Mood", icon: "smile" },
    { id: "meditate", label: "Meditate", icon: "wind" },
  ];

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Mind</Text>
        <View style={[styles.tabRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          {SUB_TABS.map((t) => (
            <TouchableOpacity
              key={t.id}
              style={[styles.tabBtn, subTab === t.id && { backgroundColor: colors.card, borderRadius: colors.radius - 2 }]}
              onPress={() => { void Haptics.selectionAsync(); setSubTab(t.id); }}
            >
              <Feather name={t.icon} size={13} color={subTab === t.id ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.tabText, { color: subTab === t.id ? colors.foreground : colors.mutedForeground, fontFamily: subTab === t.id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                {t.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {subTab === "journal" && (
        <>
          <View style={[styles.journalActionBar, { paddingHorizontal: 20 }]}>
            <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, flex: 1 }]}>
              {getTodayJournalPrompt()}
            </Text>
            <TouchableOpacity
              style={[styles.addBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]}
              onPress={() => { void Haptics.selectionAsync(); setShowNewJournal(true); }}
            >
              <Feather name="plus" size={18} color="#FFF" />
            </TouchableOpacity>
          </View>
          {journalLoading ? (
            <View style={{ flex: 1, alignItems: "center", justifyContent: "center" }}>
              <ActivityIndicator color={colors.teal} />
            </View>
          ) : (
            <FlatList
              data={entries}
              keyExtractor={(e) => String(e.id)}
              contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }}
              showsVerticalScrollIndicator={false}
              refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={() => void refetch()} tintColor={colors.teal} />}
              ListEmptyComponent={
                <View style={styles.emptyState}>
                  <Feather name="edit-3" size={36} color={colors.mutedForeground} />
                  <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Your journal awaits</Text>
                  <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Write your first reflection to start your mind wellness journey.</Text>
                  <TouchableOpacity style={[styles.emptyBtn, { backgroundColor: colors.primary, borderRadius: colors.radius }]} onPress={() => setShowNewJournal(true)}>
                    <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Start writing</Text>
                  </TouchableOpacity>
                </View>
              }
              renderItem={({ item }) => <JournalCard entry={item} onPress={() => {}} />}
            />
          )}
        </>
      )}

      {subTab === "mood" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>How are you feeling today?</Text>
            {todayMood ? (
              <View style={{ alignItems: "center", gap: 6, paddingVertical: 8 }}>
                <Text style={{ fontSize: 44 }}>{todayMood.emoji}</Text>
                <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 16 }]}>{todayMood.mood}</Text>
                {todayMood.note && <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13, textAlign: "center" }]}>{todayMood.note}</Text>}
                <View style={[styles.todayBadge, { backgroundColor: `${colors.teal}18` }]}>
                  <Feather name="check" size={12} color={colors.teal} />
                  <Text style={[{ color: colors.teal, fontFamily: "Inter_500Medium", fontSize: 12 }]}>Logged today</Text>
                </View>
              </View>
            ) : (
              <View style={styles.moodGrid}>
                {MOODS.map((m) => (
                  <TouchableOpacity key={m.id} style={[styles.moodBtn, { backgroundColor: colors.muted, borderRadius: colors.radius - 2 }]} onPress={() => logMood(m)}>
                    <Text style={{ fontSize: 28 }}>{m.emoji}</Text>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>7-Day Mood Trend</Text>
            {moodLogs.length > 0 ? (
              <MoodTrendChart logs={moodLogs} />
            ) : (
              <View style={{ alignItems: "center", paddingVertical: 20, gap: 6 }}>
                <Feather name="bar-chart-2" size={28} color={colors.mutedForeground} />
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }]}>Log your mood daily to see your trend</Text>
              </View>
            )}
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4 }}>
              {[1, 2, 3, 4, 5].map((v) => {
                const m = MOODS.find((m) => m.valence === v);
                return (
                  <View key={v} style={{ flexDirection: "row", alignItems: "center", gap: 4 }}>
                    <Text style={{ fontSize: 12 }}>{m?.emoji}</Text>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 10 }]}>{m?.label}</Text>
                  </View>
                );
              })}
            </View>
          </View>

          {moodLogs.length > 0 && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Recent Check-ins</Text>
              {moodLogs.slice(0, 5).map((log) => (
                <View key={log.id} style={[styles.logRow, { borderBottomColor: colors.border }]}>
                  <Text style={{ fontSize: 22 }}>{log.emoji}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 14 }]}>{log.mood}</Text>
                    {log.note && <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]} numberOfLines={1}>{log.note}</Text>}
                  </View>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>
                    {new Date(log.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      )}

      {subTab === "meditate" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: colors.navy, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: "#FFFFFF", fontFamily: "Inter_600SemiBold" }]}>Today's Practice</Text>
            <View style={{ flexDirection: "row", gap: 20, marginTop: 4 }}>
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 24, fontFamily: "Inter_700Bold", color: "#FFFFFF" }}>{totalMedMinutes}</Text>
                <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", fontFamily: "Inter_400Regular" }}>Total mins</Text>
              </View>
              <View style={{ alignItems: "center" }}>
                <Text style={{ fontSize: 24, fontFamily: "Inter_700Bold", color: "#FFFFFF" }}>{meditationSessions.length}</Text>
                <Text style={{ fontSize: 11, color: "rgba(255,255,255,0.6)", fontFamily: "Inter_400Regular" }}>Sessions</Text>
              </View>
            </View>
            <TouchableOpacity
              style={[{ backgroundColor: colors.teal, borderRadius: colors.radius - 2, paddingVertical: 12, alignItems: "center", marginTop: 12 }]}
              onPress={() => { void Haptics.selectionAsync(); setShowMedModal(true); }}
            >
              <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 15 }}>Start Session</Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CHOOSE A PRACTICE</Text>
          <View style={{ gap: 10 }}>
            {MEDITATION_TYPES.map((mt) => (
              <TouchableOpacity
                key={mt.id}
                style={[styles.medCard, { backgroundColor: colors.card, borderColor: selectedMedType.id === mt.id ? colors.teal : colors.border, borderRadius: colors.radius }]}
                onPress={() => { void Haptics.selectionAsync(); setSelectedMedType(mt); setSelectedMedDuration(mt.duration[0]); }}
              >
                <View style={[styles.medIcon, { backgroundColor: selectedMedType.id === mt.id ? `${colors.teal}20` : colors.muted }]}>
                  <Feather name={mt.icon as React.ComponentProps<typeof Feather>["name"]} size={18} color={selectedMedType.id === mt.id ? colors.teal : colors.mutedForeground} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>{mt.label}</Text>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]}>{mt.duration.join(" or ")} minutes</Text>
                </View>
                {selectedMedType.id === mt.id && <Feather name="check-circle" size={18} color={colors.teal} />}
              </TouchableOpacity>
            ))}
          </View>

          {meditationSessions.length > 0 && (
            <>
              <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 16 }]}>RECENT SESSIONS</Text>
              {meditationSessions.slice(0, 5).map((s) => (
                <View key={s.id} style={[styles.logRow, { borderBottomColor: colors.border, paddingHorizontal: 0 }]}>
                  <View style={[styles.medIcon, { backgroundColor: `${colors.teal}15` }]}>
                    <Feather name="wind" size={14} color={colors.teal} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 14 }]}>{s.type}</Text>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]}>{s.durationMin} minutes</Text>
                  </View>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>
                    {new Date(s.completedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Text>
                </View>
              ))}
            </>
          )}
        </ScrollView>
      )}

      <Modal visible={showNewJournal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowNewJournal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>New Journal Entry</Text>
            <TouchableOpacity onPress={() => setShowNewJournal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TODAY'S PROMPT</Text>
          <Text style={[{ color: colors.teal, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 }]}>{getTodayJournalPrompt()}</Text>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>HOW ARE YOU FEELING?</Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => (
              <TouchableOpacity key={m.id} style={[styles.moodBtnSm, { backgroundColor: newMood === m.id ? `${colors.teal}20` : colors.card, borderColor: newMood === m.id ? colors.teal : colors.border, borderRadius: colors.radius - 2 }]} onPress={() => setNewMood(newMood === m.id ? null : m.id)}>
                <Text style={{ fontSize: 20 }}>{m.emoji}</Text>
                <Text style={[{ fontSize: 10, color: newMood === m.id ? colors.teal : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{m.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DOMAIN</Text>
          <View style={styles.domainRow}>
            {DOMAINS.map((d) => (
              <TouchableOpacity key={d.id} style={[styles.domainChip, { backgroundColor: newDomain === d.id ? colors.navy : colors.card, borderColor: newDomain === d.id ? colors.navy : colors.border, borderRadius: 20 }]} onPress={() => setNewDomain(newDomain === d.id ? null : d.id)}>
                <Text style={[{ fontSize: 12, color: newDomain === d.id ? "#FFF" : colors.foreground, fontFamily: newDomain === d.id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{d.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>YOUR REFLECTION</Text>
          <TextInput
            style={[styles.contentInput, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            placeholder="What's on your mind today..."
            placeholderTextColor={colors.mutedForeground}
            value={newContent}
            onChangeText={setNewContent}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: newContent.trim() ? colors.teal : colors.muted, borderRadius: colors.radius }]} onPress={() => createMutation.mutate()} disabled={!newContent.trim() || createMutation.isPending}>
            {createMutation.isPending ? <ActivityIndicator color="#FFF" /> : <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Save Entry</Text>}
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={showMoodNote} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowMoodNote(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              Feeling {selectedMoodEmoji?.label} {selectedMoodEmoji?.emoji}
            </Text>
            <TouchableOpacity onPress={() => setShowMoodNote(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>ADD A NOTE (optional)</Text>
          <TextInput
            style={[styles.contentInput, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular", minHeight: 100 }]}
            placeholder="What's contributing to this mood?"
            placeholderTextColor={colors.mutedForeground}
            value={moodNote}
            onChangeText={setMoodNote}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]} onPress={() => void saveMood()}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Log Mood</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={showMedModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowMedModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>{selectedMedType.label}</Text>
            <TouchableOpacity onPress={() => setShowMedModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DURATION</Text>
          <View style={{ flexDirection: "row", gap: 10 }}>
            {selectedMedType.duration.map((d) => (
              <TouchableOpacity key={d} style={[{ flex: 1, paddingVertical: 12, alignItems: "center", borderRadius: colors.radius, backgroundColor: selectedMedDuration === d ? colors.teal : colors.muted }]} onPress={() => setSelectedMedDuration(d)}>
                <Text style={[{ color: selectedMedDuration === d ? "#FFF" : colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 16 }]}>{d} min</Text>
              </TouchableOpacity>
            ))}
          </View>
          <TouchableOpacity
            style={[{ backgroundColor: colors.navy, borderRadius: colors.radius, paddingVertical: 14, alignItems: "center", marginTop: 16 }]}
            onPress={() => {
              setShowMedModal(false);
              setActiveSession({ durationMin: selectedMedDuration, type: selectedMedType.label });
            }}
          >
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Begin</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={!!activeSession} animationType="fade" onRequestClose={() => setActiveSession(null)}>
        <View style={[{ flex: 1, backgroundColor: colors.navy }]}>
          {activeSession && (
            <MeditationTimer
              durationMin={activeSession.durationMin}
              type={activeSession.type}
              onComplete={() => void completeMeditation()}
              onCancel={() => setActiveSession(null)}
            />
          )}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingHorizontal: 20, paddingBottom: 12, gap: 12 },
  pageTitle: { fontSize: 28, letterSpacing: -0.5 },
  tabRow: { flexDirection: "row", padding: 4 },
  tabBtn: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 8, gap: 5 },
  tabText: { fontSize: 12 },
  journalActionBar: { flexDirection: "row", alignItems: "flex-start", gap: 12, marginBottom: 8, paddingRight: 20 },
  addBtn: { width: 36, height: 36, alignItems: "center", justifyContent: "center" },
  card: { padding: 16, borderWidth: 1, marginBottom: 14, gap: 10 },
  cardTitle: { fontSize: 16 },
  sectionLabel: { fontSize: 10, letterSpacing: 0.8, marginBottom: 8, fontFamily: "Inter_500Medium" as const },
  moodGrid: { flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "space-around" },
  moodBtn: { alignItems: "center", padding: 14, gap: 6, minWidth: 60 },
  moodRow: { flexDirection: "row", gap: 6, flexWrap: "wrap" },
  moodBtnSm: { alignItems: "center", padding: 8, borderWidth: 1, minWidth: 52, gap: 4 },
  todayBadge: { flexDirection: "row", alignItems: "center", gap: 6, paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  logRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, paddingHorizontal: 4, borderBottomWidth: StyleSheet.hairlineWidth },
  medCard: { flexDirection: "row", alignItems: "center", padding: 14, gap: 12, borderWidth: 1.5 },
  medIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 17 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 21, maxWidth: 260 },
  emptyBtn: { paddingHorizontal: 24, paddingVertical: 12, marginTop: 8 },
  modal: { flex: 1, paddingHorizontal: 20, gap: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  fieldLabel: { fontSize: 10, letterSpacing: 0.8, fontFamily: "Inter_500Medium" as const },
  domainRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  domainChip: { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1 },
  contentInput: { borderWidth: 1, padding: 14, minHeight: 140, fontSize: 15, lineHeight: 22 },
  saveBtn: { height: 50, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
