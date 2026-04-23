import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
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
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import type { DailyContent, PatientDashboard, WellnessDomain } from "@/lib/types";

const DOMAIN_ORDER: Array<{ domain: WellnessDomain; label: string }> = [
  { domain: "mind", label: "Mind" },
  { domain: "body", label: "Body" },
  { domain: "nutrition", label: "Nutrition" },
  { domain: "spirit", label: "Spirit" },
  { domain: "community", label: "Community" },
];

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

function getFirstName(name?: string) {
  return name?.split(" ")[0] ?? "there";
}

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user } = useAuth();

  const { data: dashboard, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => apiFetch<PatientDashboard>("/api/dashboard/patient"),
    retry: 1,
  });

  const { data: dailyContent } = useQuery({
    queryKey: ["daily-content"],
    queryFn: () => apiFetch<DailyContent[]>("/api/daily-content"),
    retry: 1,
  });

  const scores = dashboard?.wellnessScores ?? dashboard?.wellnessHighlights?.scores ?? [];
  const scoreMap: Record<string, number> = {};
  for (const s of scores) scoreMap[s.domain] = s.score;

  const overallScore =
    scores.length > 0
      ? Math.round(scores.reduce((sum, s) => sum + s.score, 0) / scores.length)
      : null;

  const topContent = (dailyContent ?? []).slice(0, 1)[0];

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[styles.content, { paddingTop: topPad + 16, paddingBottom: (isWeb ? 34 : insets.bottom) + 80 }]}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={() => void refetch()}
          tintColor={colors.teal}
        />
      }
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.greeting, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            {getGreeting()},
          </Text>
          <Text style={[styles.name, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
            {getFirstName(user?.name)} 👋
          </Text>
        </View>
        {overallScore !== null && (
          <View style={[styles.scoreBadge, { backgroundColor: colors.teal }]}>
            <Text style={[styles.scoreNum, { fontFamily: "Inter_700Bold" }]}>{overallScore}</Text>
            <Text style={[styles.scoreLabel, { fontFamily: "Inter_400Regular" }]}>Wellness</Text>
          </View>
        )}
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal} />
        </View>
      ) : (
        <>
          {scores.length > 0 && (
            <View
              style={[
                styles.section,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
              ]}
            >
              <View style={styles.sectionHeader}>
                <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                  Wellness Domains
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    void Haptics.selectionAsync();
                    router.push("/(tabs)/wellness");
                  }}
                >
                  <Text style={[styles.seeAll, { color: colors.teal, fontFamily: "Inter_500Medium" }]}>
                    View map
                  </Text>
                </TouchableOpacity>
              </View>
              {DOMAIN_ORDER.map(({ domain, label }) => (
                <DomainBar
                  key={domain}
                  domain={domain}
                  label={label}
                  score={scoreMap[domain] ?? 0}
                />
              ))}
            </View>
          )}

          <View style={styles.quickActions}>
            {[
              { label: "Book Visit", icon: "calendar" as const, route: "/(tabs)/explore" },
              { label: "Message", icon: "message-circle" as const, route: "/(tabs)/wellness" },
              { label: "Journal", icon: "edit-3" as const, route: "/(tabs)/journal" },
              { label: "Care Plan", icon: "clipboard" as const, route: "/(tabs)/wellness" },
            ].map((action) => (
              <TouchableOpacity
                key={action.label}
                style={[
                  styles.quickBtn,
                  {
                    backgroundColor: colors.card,
                    borderColor: colors.border,
                    borderRadius: colors.radius,
                  },
                ]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  router.push(action.route as Parameters<typeof router.push>[0]);
                }}
                activeOpacity={0.75}
              >
                <Feather name={action.icon} size={20} color={colors.teal} />
                <Text style={[styles.quickBtnLabel, { color: colors.foreground, fontFamily: "Inter_500Medium" }]}>
                  {action.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {dashboard?.provider && (
            <View
              style={[
                styles.section,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                My Provider
              </Text>
              <View style={styles.providerRow}>
                <View style={[styles.providerAvatar, { backgroundColor: colors.muted }]}>
                  <Text style={[styles.providerInitials, { color: colors.teal, fontFamily: "Inter_700Bold" }]}>
                    {(dashboard.provider.name ?? "?")
                      .split(" ")
                      .map((n) => n[0])
                      .slice(0, 2)
                      .join("")
                      .toUpperCase()}
                  </Text>
                </View>
                <View style={styles.providerInfo}>
                  <Text style={[styles.providerName, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                    {dashboard.provider.name}
                  </Text>
                  {dashboard.provider.specialty && (
                    <Text style={[styles.providerSpec, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {dashboard.provider.specialty}
                    </Text>
                  )}
                </View>
                <TouchableOpacity
                  style={[styles.msgBtn, { backgroundColor: `${colors.teal}18`, borderRadius: colors.radius - 2 }]}
                  onPress={() => {
                    void Haptics.selectionAsync();
                    router.push("/(tabs)/wellness");
                  }}
                >
                  <Feather name="message-circle" size={18} color={colors.teal} />
                </TouchableOpacity>
              </View>
            </View>
          )}

          {topContent && (
            <View
              style={[
                styles.section,
                {
                  backgroundColor: colors.navy,
                  borderRadius: colors.radius,
                  borderColor: "transparent",
                },
              ]}
            >
              <Text style={[styles.contentTag, { color: colors.teal, fontFamily: "Inter_600SemiBold" }]}>
                DAILY WELLNESS
              </Text>
              <Text style={[styles.contentTitle, { fontFamily: "Inter_700Bold" }]}>
                {topContent.title}
              </Text>
              {topContent.body && (
                <Text style={[styles.contentBody, { fontFamily: "Inter_400Regular" }]} numberOfLines={3}>
                  {topContent.body}
                </Text>
              )}
              <TouchableOpacity
                onPress={() => {
                  void Haptics.selectionAsync();
                  router.push("/(tabs)/journal");
                }}
                style={[styles.reflectBtn, { borderColor: "rgba(255,255,255,0.3)", borderRadius: colors.radius - 2 }]}
              >
                <Text style={[styles.reflectText, { fontFamily: "Inter_500Medium" }]}>Reflect in Journal</Text>
              </TouchableOpacity>
            </View>
          )}
        </>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  greeting: { fontSize: 14 },
  name: { fontSize: 26, marginTop: 2, letterSpacing: -0.5 },
  scoreBadge: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 14,
    alignItems: "center",
  },
  scoreNum: { fontSize: 22, color: "#FFFFFF" },
  scoreLabel: { fontSize: 10, color: "rgba(255,255,255,0.75)", marginTop: -2 },
  center: { flex: 1, alignItems: "center", paddingTop: 60 },
  section: {
    padding: 16,
    borderWidth: 1,
    marginBottom: 14,
    gap: 12,
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  sectionTitle: { fontSize: 16 },
  seeAll: { fontSize: 13 },
  quickActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 14,
  },
  quickBtn: {
    flex: 1,
    minWidth: "44%",
    alignItems: "center",
    padding: 16,
    gap: 6,
    borderWidth: 1,
  },
  quickBtnLabel: { fontSize: 12 },
  providerRow: { flexDirection: "row", alignItems: "center", gap: 12 },
  providerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  providerInitials: { fontSize: 14 },
  providerInfo: { flex: 1 },
  providerName: { fontSize: 15 },
  providerSpec: { fontSize: 13, marginTop: 1 },
  msgBtn: { padding: 10 },
  contentTag: { fontSize: 11, letterSpacing: 0.5 },
  contentTitle: { fontSize: 18, color: "#FFFFFF", letterSpacing: -0.3 },
  contentBody: { fontSize: 14, color: "rgba(255,255,255,0.65)", lineHeight: 21 },
  reflectBtn: {
    borderWidth: 1,
    paddingVertical: 8,
    paddingHorizontal: 14,
    alignSelf: "flex-start",
    marginTop: 4,
  },
  reflectText: { fontSize: 13, color: "#FFFFFF" },
});
