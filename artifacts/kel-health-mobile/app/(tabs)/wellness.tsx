import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { DomainBar } from "@/components/DomainBar";
import { WellnessRadar } from "@/components/WellnessRadar";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import type { PatientDashboard, WellnessDomain } from "@/lib/types";

type Tab = "map" | "careplan" | "rx";

const DOMAIN_ORDER: Array<{ domain: WellnessDomain; label: string }> = [
  { domain: "mind", label: "Mind" },
  { domain: "body", label: "Body" },
  { domain: "nutrition", label: "Nutrition" },
  { domain: "spirit", label: "Spirit" },
  { domain: "community", label: "Community" },
];

export default function WellnessScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<Tab>("map");

  const { data: dashboard, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiFetch<PatientDashboard>("/api/dashboard/patient"),
    retry: 1,
  });

  const scores = dashboard?.wellnessScores ?? dashboard?.wellnessHighlights?.scores ?? [];
  const carePlan = dashboard?.carePlan;
  const prescriptions = dashboard?.prescriptions ?? dashboard?.activeRx ?? [];

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  const TABS: Array<{ id: Tab; label: string; icon: "map" | "clipboard" | "activity" }> = [
    { id: "map", label: "Map", icon: "map" },
    { id: "careplan", label: "Care Plan", icon: "clipboard" },
    { id: "rx", label: "Wellness Rx", icon: "activity" },
  ];

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        { paddingTop: topPad + 16, paddingBottom: (isWeb ? 34 : insets.bottom) + 80 },
      ]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          tintColor={colors.teal}
        />
      }
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
        My Wellness
      </Text>

      <View
        style={[
          styles.tabRow,
          { backgroundColor: colors.muted, borderRadius: colors.radius },
        ]}
      >
        {TABS.map((t) => (
          <TouchableOpacity
            key={t.id}
            style={[
              styles.tabBtn,
              {
                borderRadius: colors.radius - 2,
                ...(activeTab === t.id
                  ? { backgroundColor: colors.card }
                  : {}),
              },
            ]}
            onPress={() => setActiveTab(t.id)}
          >
            <Feather
              name={t.icon}
              size={14}
              color={activeTab === t.id ? colors.teal : colors.mutedForeground}
            />
            <Text
              style={[
                styles.tabText,
                {
                  color: activeTab === t.id ? colors.foreground : colors.mutedForeground,
                  fontFamily: activeTab === t.id ? "Inter_600SemiBold" : "Inter_400Regular",
                },
              ]}
            >
              {t.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal} />
        </View>
      ) : activeTab === "map" ? (
        <View style={styles.mapSection}>
          {scores.length > 0 ? (
            <>
              <View style={styles.radarContainer}>
                <WellnessRadar scores={scores} size={240} />
              </View>
              <View
                style={[
                  styles.card,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: colors.radius,
                  },
                ]}
              >
                <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  Domain Scores
                </Text>
                {DOMAIN_ORDER.map(({ domain, label }) => {
                  const s = scores.find((sc) => sc.domain === domain);
                  return (
                    <DomainBar
                      key={domain}
                      domain={domain}
                      label={label}
                      score={s?.score ?? 0}
                    />
                  );
                })}
              </View>
            </>
          ) : (
            <View style={styles.emptyState}>
              <Feather name="map" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                No wellness data yet
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Complete your wellness check-in to see your map.
              </Text>
            </View>
          )}
        </View>
      ) : activeTab === "careplan" ? (
        <View>
          {carePlan ? (
            <View
              style={[
                styles.card,
                {
                  backgroundColor: colors.card,
                  borderColor: colors.border,
                  borderRadius: colors.radius,
                },
              ]}
            >
              {carePlan.title && (
                <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  {carePlan.title}
                </Text>
              )}
              {(carePlan.goals ?? []).length > 0 && (
                <>
                  <Text style={[styles.subLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                    GOALS
                  </Text>
                  {(carePlan.goals ?? []).map((g, i) => (
                    <View key={i} style={styles.goalRow}>
                      <View style={[styles.goalDot, { backgroundColor: colors.teal }]} />
                      <Text style={[styles.goalText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
                        {g}
                      </Text>
                    </View>
                  ))}
                </>
              )}
              {(carePlan.steps ?? []).length > 0 && (
                <>
                  <Text style={[styles.subLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
                    STEPS
                  </Text>
                  {(carePlan.steps ?? []).map((step) => (
                    <View key={step.id} style={styles.stepRow}>
                      <View
                        style={[
                          styles.stepCheck,
                          {
                            borderColor: step.completed ? colors.teal : colors.border,
                            backgroundColor: step.completed ? colors.teal : "transparent",
                          },
                        ]}
                      >
                        {step.completed && (
                          <Feather name="check" size={10} color="#FFFFFF" />
                        )}
                      </View>
                      <Text
                        style={[
                          styles.stepText,
                          {
                            color: step.completed ? colors.mutedForeground : colors.foreground,
                            fontFamily: "Inter_400Regular",
                            textDecorationLine: step.completed ? "line-through" : "none",
                          },
                        ]}
                      >
                        {step.description}
                      </Text>
                    </View>
                  ))}
                </>
              )}
              {carePlan.nextReview && (
                <View style={[styles.reviewRow, { backgroundColor: colors.muted, borderRadius: colors.radius - 4 }]}>
                  <Feather name="calendar" size={14} color={colors.teal} />
                  <Text style={[styles.reviewText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    Next review: {carePlan.nextReview}
                  </Text>
                </View>
              )}
              {carePlan.notes && (
                <Text style={[styles.notesText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                  {carePlan.notes}
                </Text>
              )}
            </View>
          ) : (
            <View style={styles.emptyState}>
              <Feather name="clipboard" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                No care plan yet
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Your provider will set up your personalized care plan.
              </Text>
            </View>
          )}
        </View>
      ) : (
        <View>
          {prescriptions.length > 0 ? (
            prescriptions.map((rx) => (
              <View
                key={rx.id}
                style={[
                  styles.rxCard,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: colors.radius,
                  },
                ]}
              >
                <View style={styles.rxHeader}>
                  <View style={[styles.rxIcon, { backgroundColor: `${colors.teal}18` }]}>
                    <Feather name="activity" size={18} color={colors.teal} />
                  </View>
                  <View style={styles.rxBody}>
                    <Text style={[styles.rxName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                      {rx.name}
                    </Text>
                    {rx.frequency && (
                      <Text style={[styles.rxFreq, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                        {rx.frequency}
                      </Text>
                    )}
                  </View>
                </View>
                {rx.dosage && (
                  <Text style={[styles.rxDetail, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    Dosage: {rx.dosage}
                  </Text>
                )}
                {rx.instructions && (
                  <Text style={[styles.rxDetail, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                    {rx.instructions}
                  </Text>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Feather name="activity" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                No prescriptions yet
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Your wellness prescriptions from your provider will appear here.
              </Text>
            </View>
          )}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20 },
  pageTitle: { fontSize: 28, letterSpacing: -0.5, marginBottom: 18 },
  tabRow: {
    flexDirection: "row",
    padding: 4,
    marginBottom: 18,
  },
  tabBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    gap: 5,
  },
  tabText: { fontSize: 12 },
  center: { alignItems: "center", paddingTop: 60 },
  mapSection: { gap: 16 },
  radarContainer: { alignItems: "center", marginVertical: 8 },
  card: { padding: 16, borderWidth: 1, gap: 10 },
  cardTitle: { fontSize: 16, marginBottom: 4 },
  subLabel: { fontSize: 10, letterSpacing: 0.8, marginTop: 4 },
  goalRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 2 },
  goalDot: { width: 7, height: 7, borderRadius: 3.5, marginTop: 6 },
  goalText: { flex: 1, fontSize: 14, lineHeight: 21 },
  stepRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, paddingVertical: 3 },
  stepCheck: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  stepText: { flex: 1, fontSize: 14, lineHeight: 21 },
  reviewRow: { flexDirection: "row", alignItems: "center", gap: 8, padding: 10, marginTop: 4 },
  reviewText: { fontSize: 13 },
  notesText: { fontSize: 13, lineHeight: 20, marginTop: 4, fontStyle: "italic" },
  rxCard: { padding: 14, borderWidth: 1, marginBottom: 10, gap: 8 },
  rxHeader: { flexDirection: "row", alignItems: "center", gap: 12 },
  rxIcon: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  rxBody: { flex: 1 },
  rxName: { fontSize: 15 },
  rxFreq: { fontSize: 12, marginTop: 1 },
  rxDetail: { fontSize: 13, lineHeight: 19 },
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 17 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 21, maxWidth: 260 },
});
