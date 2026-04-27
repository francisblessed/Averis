import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import React, { useEffect, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import Svg, { Circle, Rect, Text as SvgText } from "react-native-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  stepStorage,
  workoutStorage,
  mealStorage,
  habitStorage,
  type WorkoutLog,
  type MealLog,
  type StepLog,
  type Habit,
} from "@/lib/storage";

type SubTab = "body" | "nutrition";

function StepRing({ steps, goal, size = 130 }: { steps: number; goal: number; size?: number }) {
  const colors = useColors();
  const r = size / 2 - 10;
  const c = 2 * Math.PI * r;
  const progress = Math.min(steps / goal, 1);
  const dash = progress * c;

  return (
    <View style={{ alignItems: "center", justifyContent: "center", width: size, height: size }}>
      <Svg width={size} height={size} style={{ position: "absolute" }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.border} strokeWidth={10} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.teal}
          strokeWidth={10}
          strokeDasharray={`${c}`}
          strokeDashoffset={`${c - dash}`}
          rotation="-90"
          origin={`${size / 2}, ${size / 2}`}
          strokeLinecap="round"
        />
      </Svg>
      <View style={{ alignItems: "center" }}>
        <Text style={{ fontSize: 26, fontFamily: "Inter_700Bold", color: colors.foreground }}>{steps.toLocaleString()}</Text>
        <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>of {goal.toLocaleString()}</Text>
      </View>
    </View>
  );
}

function WeeklyStepsChart({ data, width = 280 }: { data: StepLog[]; width?: number }) {
  const colors = useColors();
  const height = 70;
  const barW = 28;
  const gap = (width - data.length * barW) / (data.length + 1);
  const maxSteps = Math.max(...data.map((d) => d.steps), 1000);
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  return (
    <Svg width={width} height={height + 24}>
      {data.map((d, i) => {
        const barH = Math.max((d.steps / maxSteps) * height, 2);
        const x = gap + i * (barW + gap);
        const y = height - barH;
        const dayLabel = days[new Date(d.date + "T12:00:00").getDay()];
        const isToday = i === data.length - 1;
        return (
          <React.Fragment key={d.date}>
            <Rect x={x} y={y} width={barW} height={barH} rx={4} fill={isToday ? colors.teal : `${colors.teal}50`} />
            <SvgText x={x + barW / 2} y={height + 18} textAnchor="middle" fontSize={9} fill={isToday ? colors.teal : colors.mutedForeground}>
              {dayLabel}
            </SvgText>
          </React.Fragment>
        );
      })}
    </Svg>
  );
}

function HabitStreakBar({ habits }: { habits: Habit[] }) {
  const colors = useColors();
  const today = new Date().toISOString().split("T")[0];
  return (
    <View style={{ gap: 10 }}>
      {habits.map((h) => {
        const done = h.completedDates.includes(today);
        return (
          <View key={h.id} style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <Text style={{ fontSize: 18, width: 28 }}>{h.icon}</Text>
            <View style={{ flex: 1 }}>
              <Text style={{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }}>{h.name}</Text>
              <View style={[{ height: 4, backgroundColor: colors.border, borderRadius: 2, marginTop: 4 }]}>
                <View style={[{ height: 4, width: `${Math.min((h.streak / 30) * 100, 100)}%`, backgroundColor: done ? colors.teal : colors.muted, borderRadius: 2 }]} />
              </View>
            </View>
            <View style={{ alignItems: "center", minWidth: 36 }}>
              <Text style={{ fontSize: 14, fontFamily: "Inter_700Bold", color: done ? colors.teal : colors.mutedForeground }}>{h.streak}</Text>
              <Text style={{ fontSize: 9, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>streak</Text>
            </View>
          </View>
        );
      })}
    </View>
  );
}

const WORKOUT_TYPES = [
  { id: "strength", label: "Strength", icon: "⚡" },
  { id: "cardio", label: "Cardio", icon: "🏃" },
  { id: "yoga", label: "Yoga", icon: "🧘" },
  { id: "run", label: "Run", icon: "🏅" },
  { id: "walk", label: "Walk", icon: "🚶" },
  { id: "stretch", label: "Stretch", icon: "🤸" },
];

const MEAL_TYPES = ["breakfast", "lunch", "dinner", "snack"] as const;

const SAMPLE_FOODS = [
  { name: "Oatmeal", calories: 150, protein: 5 },
  { name: "Banana", calories: 90, protein: 1 },
  { name: "Chicken Breast", calories: 165, protein: 31 },
  { name: "Brown Rice (1 cup)", calories: 216, protein: 4 },
  { name: "Salad w/ dressing", calories: 120, protein: 3 },
  { name: "Greek Yogurt", calories: 100, protein: 17 },
  { name: "Eggs (2)", calories: 140, protein: 12 },
  { name: "Salmon (4oz)", calories: 200, protein: 28 },
];

export default function BodyScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 80;

  const [subTab, setSubTab] = useState<SubTab>("body");
  const [todaySteps, setTodaySteps] = useState<StepLog>({ date: "", steps: 0, goal: 10000, activeMinutes: 0 });
  const [weekSteps, setWeekSteps] = useState<StepLog[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutLog[]>([]);
  const [todayMeals, setTodayMeals] = useState<MealLog[]>([]);
  const [todayTotals, setTodayTotals] = useState({ calories: 0, protein: 0 });
  const [habits, setHabits] = useState<Habit[]>([]);
  const [showWorkoutModal, setShowWorkoutModal] = useState(false);
  const [showMealModal, setShowMealModal] = useState(false);
  const [showStepsModal, setShowStepsModal] = useState(false);
  const [workoutType, setWorkoutType] = useState("strength");
  const [workoutDuration, setWorkoutDuration] = useState("30");
  const [workoutNotes, setWorkoutNotes] = useState("");
  const [mealType, setMealType] = useState<MealLog["mealType"]>("lunch");
  const [selectedFoods, setSelectedFoods] = useState<typeof SAMPLE_FOODS>([]);
  const [mealNotes, setMealNotes] = useState("");
  const [stepsInput, setStepsInput] = useState("");
  const [showScanModal, setShowScanModal] = useState(false);
  const [scannedImage, setScannedImage] = useState<string | null>(null);
  const [scanFoodName, setScanFoodName] = useState("");
  const [scanCalories, setScanCalories] = useState("");
  const [scanProtein, setScanProtein] = useState("");
  const [scanMealType, setScanMealType] = useState<MealLog["mealType"]>("lunch");

  useEffect(() => {
    void loadData();
  }, [subTab]);

  async function loadData() {
    const [today, week, recent, meals, totals, habs] = await Promise.all([
      stepStorage.getToday(),
      stepStorage.getWeek(),
      workoutStorage.getRecent(5),
      mealStorage.getToday(),
      mealStorage.getTodayTotals(),
      habitStorage.getAll(),
    ]);
    setTodaySteps(today);
    setWeekSteps(week);
    setWorkouts(recent);
    setTodayMeals(meals);
    setTodayTotals(totals);
    setHabits(habs);
    setStepsInput(String(today.steps || ""));
  }

  async function saveWorkout() {
    const dMin = parseInt(workoutDuration) || 30;
    await workoutStorage.addWorkout({ type: workoutType as WorkoutLog["type"], durationMin: dMin, notes: workoutNotes || undefined });
    setShowWorkoutModal(false);
    setWorkoutNotes("");
    await loadData();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function saveMeal() {
    const totalCal = selectedFoods.reduce((s, f) => s + f.calories, 0);
    await mealStorage.addMeal({ mealType, items: selectedFoods, totalCalories: totalCal, notes: mealNotes || undefined });
    setShowMealModal(false);
    setSelectedFoods([]);
    setMealNotes("");
    await loadData();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function openScanMeal() {
    void Haptics.selectionAsync();
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      const camera = await ImagePicker.requestCameraPermissionsAsync();
      if (!camera.granted) { setShowScanModal(true); return; }
      const result = await ImagePicker.launchCameraAsync({ quality: 0.7 });
      if (!result.canceled && result.assets[0]) {
        setScannedImage(result.assets[0].uri);
        setScanFoodName("");
        setScanCalories("");
        setScanProtein("");
        setShowScanModal(true);
      }
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({ quality: 0.7, mediaTypes: ["images"] });
    if (!result.canceled && result.assets[0]) {
      setScannedImage(result.assets[0].uri);
      setScanFoodName("");
      setScanCalories("");
      setScanProtein("");
    }
    setShowScanModal(true);
  }

  async function saveScanMeal() {
    const cal = parseInt(scanCalories) || 0;
    const prot = parseInt(scanProtein) || 0;
    const name = scanFoodName.trim() || "Scanned meal";
    await mealStorage.addMeal({
      mealType: scanMealType,
      items: [{ name, calories: cal, protein: prot }],
      totalCalories: cal,
    });
    setShowScanModal(false);
    setScannedImage(null);
    setScanFoodName("");
    setScanCalories("");
    setScanProtein("");
    await loadData();
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function updateSteps() {
    const steps = parseInt(stepsInput) || 0;
    await stepStorage.updateToday(steps, Math.round(steps / 100));
    const today = await stepStorage.getToday();
    const week = await stepStorage.getWeek();
    setTodaySteps(today);
    setWeekSteps(week);
    setShowStepsModal(false);
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function toggleHabit(habitId: string) {
    void Haptics.selectionAsync();
    const updated = await habitStorage.toggleToday(habitId);
    setHabits(updated);
  }

  const today = new Date().toISOString().split("T")[0];
  const totalMinutes = workouts.reduce((s, w) => s + (w.durationMin ?? 0), 0);

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Body</Text>
        <View style={[styles.tabRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          {([["body", "Body", "activity"], ["nutrition", "Nutrition", "package"]] as const).map(([id, label, icon]) => (
            <TouchableOpacity
              key={id}
              style={[styles.tabBtn, subTab === id && { backgroundColor: colors.card, borderRadius: colors.radius - 2 }]}
              onPress={() => { void Haptics.selectionAsync(); setSubTab(id); }}
            >
              <Feather name={icon} size={13} color={subTab === id ? colors.primary : colors.mutedForeground} />
              <Text style={[styles.tabText, { color: subTab === id ? colors.foreground : colors.mutedForeground, fontFamily: subTab === id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {subTab === "body" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
              <View>
                <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Daily Steps</Text>
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]}>Goal: {todaySteps.goal.toLocaleString()} steps</Text>
              </View>
              <TouchableOpacity style={[styles.editBtn, { backgroundColor: `${colors.teal}18`, borderRadius: colors.radius - 4 }]} onPress={() => setShowStepsModal(true)}>
                <Feather name="edit-2" size={14} color={colors.teal} />
              </TouchableOpacity>
            </View>
            <View style={{ alignItems: "center", gap: 12 }}>
              <StepRing steps={todaySteps.steps} goal={todaySteps.goal} />
              <View style={{ flexDirection: "row", gap: 24 }}>
                <View style={{ alignItems: "center" }}>
                  <Text style={{ fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground }}>{todaySteps.activeMinutes ?? 0}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>Active min</Text>
                </View>
                <View style={{ alignItems: "center" }}>
                  <Text style={{ fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground }}>{Math.round(todaySteps.steps * 0.0005)}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>km walked</Text>
                </View>
                <View style={{ alignItems: "center" }}>
                  <Text style={{ fontSize: 16, fontFamily: "Inter_700Bold", color: colors.foreground }}>{Math.round(todaySteps.steps * 0.04)}</Text>
                  <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>calories</Text>
                </View>
              </View>
            </View>
            {weekSteps.length > 0 && <WeeklyStepsChart data={weekSteps} />}
          </View>

          <View style={{ flexDirection: "row", gap: 12, marginBottom: 14 }}>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Feather name="zap" size={18} color={colors.coral} />
              <Text style={{ fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 4 }}>{workouts.length}</Text>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>workouts</Text>
            </View>
            <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Feather name="clock" size={18} color={colors.teal} />
              <Text style={{ fontSize: 20, fontFamily: "Inter_700Bold", color: colors.foreground, marginTop: 4 }}>{totalMinutes}</Text>
              <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>total mins</Text>
            </View>
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Workouts</Text>
              <TouchableOpacity style={[styles.logBtn, { backgroundColor: colors.teal, borderRadius: colors.radius - 4 }]} onPress={() => { void Haptics.selectionAsync(); setShowWorkoutModal(true); }}>
                <Feather name="plus" size={14} color="#FFF" />
                <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 12 }}>Log</Text>
              </TouchableOpacity>
            </View>
            {workouts.length === 0 ? (
              <View style={{ alignItems: "center", paddingVertical: 20, gap: 6 }}>
                <Feather name="activity" size={28} color={colors.mutedForeground} />
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }]}>Log your first workout today</Text>
              </View>
            ) : (
              workouts.map((w) => (
                <View key={w.id} style={[styles.logRow, { borderBottomColor: colors.border }]}>
                  <Text style={{ fontSize: 20 }}>{WORKOUT_TYPES.find((t) => t.id === w.type)?.icon ?? "💪"}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 14 }]}>{WORKOUT_TYPES.find((t) => t.id === w.type)?.label ?? w.type}</Text>
                    {w.durationMin && <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]}>{w.durationMin} min{w.distanceKm ? ` · ${w.distanceKm}km` : ""}</Text>}
                  </View>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>
                    {new Date(w.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Text>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}

      {subTab === "nutrition" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Today's Nutrition</Text>
              <View style={{ flexDirection: "row", gap: 8 }}>
                <TouchableOpacity style={[styles.logBtn, { backgroundColor: `${colors.coral}20`, borderRadius: colors.radius - 4, borderWidth: 1, borderColor: colors.coral }]} onPress={() => void openScanMeal()}>
                  <Feather name="camera" size={14} color={colors.coral} />
                  <Text style={{ color: colors.coral, fontFamily: "Inter_600SemiBold", fontSize: 12 }}>Scan</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.logBtn, { backgroundColor: colors.teal, borderRadius: colors.radius - 4 }]} onPress={() => { void Haptics.selectionAsync(); setShowMealModal(true); }}>
                  <Feather name="plus" size={14} color="#FFF" />
                  <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 12 }}>Log Meal</Text>
                </TouchableOpacity>
              </View>
            </View>
            <View style={{ flexDirection: "row", gap: 16, marginTop: 4 }}>
              <View style={[styles.nutCard, { backgroundColor: `${colors.teal}12`, borderRadius: colors.radius - 4 }]}>
                <Text style={{ fontSize: 22, fontFamily: "Inter_700Bold", color: colors.teal }}>{todayTotals.calories}</Text>
                <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>kcal</Text>
                <View style={[{ height: 3, backgroundColor: colors.border, borderRadius: 2, marginTop: 6, width: "100%" }]}>
                  <View style={[{ height: 3, width: `${Math.min((todayTotals.calories / 2000) * 100, 100)}%`, backgroundColor: colors.teal, borderRadius: 2 }]} />
                </View>
                <Text style={{ fontSize: 9, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }}>of 2000</Text>
              </View>
              <View style={[styles.nutCard, { backgroundColor: `${colors.coral}12`, borderRadius: colors.radius - 4 }]}>
                <Text style={{ fontSize: 22, fontFamily: "Inter_700Bold", color: colors.coral }}>{todayTotals.protein}g</Text>
                <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>protein</Text>
                <View style={[{ height: 3, backgroundColor: colors.border, borderRadius: 2, marginTop: 6, width: "100%" }]}>
                  <View style={[{ height: 3, width: `${Math.min((todayTotals.protein / 50) * 100, 100)}%`, backgroundColor: colors.coral, borderRadius: 2 }]} />
                </View>
                <Text style={{ fontSize: 9, color: colors.mutedForeground, fontFamily: "Inter_400Regular", marginTop: 2 }}>of 50g</Text>
              </View>
              <View style={[styles.nutCard, { backgroundColor: `${colors.primary}12`, borderRadius: colors.radius - 4 }]}>
                <Text style={{ fontSize: 22, fontFamily: "Inter_700Bold", color: colors.primary }}>{todayMeals.length}</Text>
                <Text style={{ fontSize: 10, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>meals</Text>
              </View>
            </View>

            {todayMeals.length > 0 && (
              <>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground, marginTop: 4 }]}>TODAY'S MEALS</Text>
                {todayMeals.map((m) => (
                  <View key={m.id} style={[styles.logRow, { borderBottomColor: colors.border }]}>
                    <Text style={{ fontSize: 18 }}>{m.mealType === "breakfast" ? "🌅" : m.mealType === "lunch" ? "☀️" : m.mealType === "dinner" ? "🌙" : "🍎"}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[{ color: colors.foreground, fontFamily: "Inter_500Medium", fontSize: 13 }]}>{m.mealType.charAt(0).toUpperCase() + m.mealType.slice(1)}</Text>
                      <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]} numberOfLines={1}>{m.items.map((i) => i.name).join(", ")}</Text>
                    </View>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12 }]}>{m.totalCalories ?? 0} kcal</Text>
                  </View>
                ))}
              </>
            )}
          </View>

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Habit Streaks</Text>
            </View>
            <HabitStreakBar habits={habits} />
            <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 6 }]}>Tap a habit to mark complete for today</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
              {habits.map((h) => {
                const done = h.completedDates.includes(today);
                return (
                  <TouchableOpacity
                    key={h.id}
                    style={[{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: done ? `${colors.teal}20` : colors.muted, borderWidth: 1, borderColor: done ? colors.teal : "transparent" }]}
                    onPress={() => void toggleHabit(h.id)}
                  >
                    <Text style={{ fontSize: 14 }}>{h.icon}</Text>
                    <Text style={[{ fontSize: 12, fontFamily: "Inter_500Medium", color: done ? colors.teal : colors.foreground }]}>{h.name}</Text>
                    {done && <Feather name="check" size={12} color={colors.teal} />}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        </ScrollView>
      )}

      <Modal visible={showWorkoutModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowWorkoutModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Log Workout</Text>
            <TouchableOpacity onPress={() => setShowWorkoutModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>TYPE</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {WORKOUT_TYPES.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[{ paddingHorizontal: 14, paddingVertical: 10, borderRadius: colors.radius, borderWidth: 1, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: workoutType === t.id ? `${colors.teal}20` : colors.card, borderColor: workoutType === t.id ? colors.teal : colors.border }]}
                onPress={() => setWorkoutType(t.id)}
              >
                <Text style={{ fontSize: 16 }}>{t.icon}</Text>
                <Text style={[{ fontSize: 13, color: workoutType === t.id ? colors.teal : colors.foreground, fontFamily: "Inter_500Medium" }]}>{t.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>DURATION (minutes)</Text>
          <TextInput
            style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            value={workoutDuration}
            onChangeText={setWorkoutDuration}
            keyboardType="numeric"
            placeholder="30"
            placeholderTextColor={colors.mutedForeground}
          />
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>NOTES (optional)</Text>
          <TextInput
            style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular", minHeight: 60 }]}
            value={workoutNotes}
            onChangeText={setWorkoutNotes}
            placeholder="How did it feel?"
            placeholderTextColor={colors.mutedForeground}
            multiline
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]} onPress={() => void saveWorkout()}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Save Workout</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      <Modal visible={showMealModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowMealModal(false)}>
        <ScrollView style={[{ flex: 1, backgroundColor: colors.background }]} contentContainerStyle={{ paddingHorizontal: 20, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20, gap: 14 }}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Log Meal</Text>
            <TouchableOpacity onPress={() => setShowMealModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>MEAL TYPE</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {MEAL_TYPES.map((mt) => (
              <TouchableOpacity key={mt} style={[{ flex: 1, paddingVertical: 10, alignItems: "center", borderRadius: colors.radius, backgroundColor: mealType === mt ? `${colors.teal}20` : colors.muted, borderWidth: 1, borderColor: mealType === mt ? colors.teal : "transparent" }]} onPress={() => setMealType(mt)}>
                <Text style={[{ fontSize: 12, color: mealType === mt ? colors.teal : colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>{mt.charAt(0).toUpperCase() + mt.slice(1)}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>SELECT FOODS</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {SAMPLE_FOODS.map((f) => {
              const sel = selectedFoods.some((sf) => sf.name === f.name);
              return (
                <TouchableOpacity
                  key={f.name}
                  style={[{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, backgroundColor: sel ? `${colors.teal}20` : colors.muted, borderWidth: 1, borderColor: sel ? colors.teal : "transparent" }]}
                  onPress={() => setSelectedFoods((sf) => sel ? sf.filter((x) => x.name !== f.name) : [...sf, f])}
                >
                  <Text style={[{ fontSize: 13, color: sel ? colors.teal : colors.foreground, fontFamily: sel ? "Inter_600SemiBold" : "Inter_400Regular" }]}>
                    {f.name} <Text style={{ fontSize: 10, color: colors.mutedForeground }}>({f.calories} kcal)</Text>
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          {selectedFoods.length > 0 && (
            <View style={[{ backgroundColor: `${colors.teal}12`, borderRadius: colors.radius, padding: 12 }]}>
              <Text style={[{ color: colors.teal, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>
                Total: {selectedFoods.reduce((s, f) => s + f.calories, 0)} kcal · {selectedFoods.reduce((s, f) => s + f.protein, 0)}g protein
              </Text>
            </View>
          )}
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: selectedFoods.length ? colors.teal : colors.muted, borderRadius: colors.radius }]} onPress={() => void saveMeal()} disabled={!selectedFoods.length}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Save Meal</Text>
          </TouchableOpacity>
        </ScrollView>
      </Modal>

      <Modal visible={showStepsModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowStepsModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Update Steps</Text>
            <TouchableOpacity onPress={() => setShowStepsModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>STEPS TODAY</Text>
          <TextInput
            style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 24, textAlign: "center" }]}
            value={stepsInput}
            onChangeText={setStepsInput}
            keyboardType="numeric"
            placeholder="0"
            placeholderTextColor={colors.mutedForeground}
          />
          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]} onPress={() => void updateSteps()}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Update</Text>
          </TouchableOpacity>
        </View>
      </Modal>

      {/* ── Scan Meal Modal ─────────────────────────────────────────────────── */}
      <Modal visible={showScanModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowScanModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: 24 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Scan Meal</Text>
            <TouchableOpacity onPress={() => setShowScanModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>

          {/* Image Preview */}
          {scannedImage ? (
            <View style={{ borderRadius: 12, overflow: "hidden", height: 180, backgroundColor: colors.muted }}>
              <Image source={{ uri: scannedImage }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
              <TouchableOpacity
                style={{ position: "absolute", top: 8, right: 8, backgroundColor: "rgba(0,0,0,0.5)", borderRadius: 16, padding: 6 }}
                onPress={() => void openScanMeal()}
              >
                <Feather name="camera" size={14} color="#FFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={{ height: 140, borderRadius: 12, borderWidth: 2, borderColor: colors.border, borderStyle: "dashed", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: colors.muted }}
              onPress={() => void openScanMeal()}
            >
              <Feather name="camera" size={28} color={colors.mutedForeground} />
              <Text style={{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 13 }}>Tap to capture or choose photo</Text>
            </TouchableOpacity>
          )}

          {/* Meal type */}
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>MEAL TYPE</Text>
          <View style={{ flexDirection: "row", gap: 8 }}>
            {MEAL_TYPES.map((t) => (
              <TouchableOpacity
                key={t}
                style={{ flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: "center", backgroundColor: scanMealType === t ? colors.teal : colors.muted }}
                onPress={() => setScanMealType(t)}
              >
                <Text style={{ fontSize: 11, fontFamily: "Inter_500Medium", color: scanMealType === t ? "#FFF" : colors.mutedForeground }}>
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Food name */}
          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>FOOD / MEAL NAME</Text>
          <TextInput
            style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            value={scanFoodName}
            onChangeText={setScanFoodName}
            placeholder="e.g. Grilled salmon with rice"
            placeholderTextColor={colors.mutedForeground}
          />

          {/* Calories + Protein */}
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CALORIES (kcal)</Text>
              <TextInput
                style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
                value={scanCalories}
                onChangeText={setScanCalories}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>PROTEIN (g)</Text>
              <TextInput
                style={[styles.inputSm, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
                value={scanProtein}
                onChangeText={setScanProtein}
                keyboardType="numeric"
                placeholder="0"
                placeholderTextColor={colors.mutedForeground}
              />
            </View>
          </View>

          <TouchableOpacity style={[styles.saveBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]} onPress={() => void saveScanMeal()}>
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Save Scanned Meal</Text>
          </TouchableOpacity>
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
  card: { padding: 16, borderWidth: 1, marginBottom: 14, gap: 10 },
  cardTitle: { fontSize: 16 },
  sectionLabel: { fontSize: 10, letterSpacing: 0.8, fontFamily: "Inter_500Medium" as const },
  statCard: { flex: 1, padding: 14, borderWidth: 1, alignItems: "center", gap: 2 },
  nutCard: { flex: 1, padding: 12, alignItems: "center", gap: 2 },
  logRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  editBtn: { padding: 8 },
  logBtn: { flexDirection: "row", alignItems: "center", gap: 5, paddingHorizontal: 12, paddingVertical: 7 },
  modal: { flex: 1, paddingHorizontal: 20, gap: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  fieldLabel: { fontSize: 10, letterSpacing: 0.8, fontFamily: "Inter_500Medium" as const },
  inputSm: { borderWidth: 1, padding: 12, fontSize: 15, borderRadius: 10 },
  saveBtn: { height: 50, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
