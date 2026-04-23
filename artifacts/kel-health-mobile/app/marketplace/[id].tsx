import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost } from "@/lib/api";
import type { Provider, ProviderReview } from "@/lib/types";

const DOMAIN_COLORS: Record<string, string> = {
  mind: "#5B4FCC",
  body: "#00B4A0",
  nutrition: "#5A9E32",
  spirit: "#8A4FCC",
  community: "#F46757",
};

function Stars({ rating }: { rating: number }) {
  return (
    <View style={{ flexDirection: "row", gap: 2 }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Feather
          key={i}
          name="star"
          size={14}
          color={i <= Math.round(rating) ? "#F5A623" : "#DDD"}
        />
      ))}
    </View>
  );
}

export default function ProviderDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();

  const { data: provider, isLoading } = useQuery({
    queryKey: ["provider", id],
    queryFn: () => apiFetch<Provider>(`/api/marketplace/providers/${id}`),
    enabled: !!id,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ["provider-reviews", id],
    queryFn: () => apiFetch<ProviderReview[]>(`/api/marketplace/providers/${id}/reviews`),
    enabled: !!id,
  });

  const selectMutation = useMutation({
    mutationFn: () => apiPost(`/api/marketplace/select/${id}`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["care-team"] });
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.navBar,
          {
            paddingTop: topPad + 4,
            paddingHorizontal: 16,
            backgroundColor: colors.background,
            borderBottomColor: colors.border,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={[styles.backBtn, { backgroundColor: colors.muted, borderRadius: 20 }]}
        >
          <Feather name="arrow-left" size={20} color={colors.foreground} />
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
          Provider
        </Text>
        <View style={{ width: 40 }} />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal} />
        </View>
      ) : provider ? (
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: (isWeb ? 34 : insets.bottom) + 32 },
          ]}
          showsVerticalScrollIndicator={false}
        >
          <View
            style={[
              styles.heroCard,
              { backgroundColor: colors.navy },
            ]}
          >
            <View style={[styles.heroBigAvatar, { backgroundColor: "rgba(0,180,160,0.2)" }]}>
              <Text style={[styles.heroBigInitials, { fontFamily: "Inter_700Bold" }]}>
                {(provider.name ?? "?")
                  .split(" ")
                  .map((n) => n[0])
                  .slice(0, 2)
                  .join("")
                  .toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.heroName, { fontFamily: "Inter_700Bold" }]}>
              {provider.name}
            </Text>
            {(provider.title ?? provider.specialty) && (
              <Text style={[styles.heroSpec, { fontFamily: "Inter_400Regular" }]}>
                {provider.title ?? provider.specialty}
              </Text>
            )}
            {provider.rating != null && (
              <View style={styles.heroRating}>
                <Stars rating={provider.rating} />
                <Text style={[styles.heroRatingText, { fontFamily: "Inter_400Regular" }]}>
                  {provider.rating.toFixed(1)} ({provider.reviewCount ?? 0} reviews)
                </Text>
              </View>
            )}

            {(provider.domains ?? []).length > 0 && (
              <View style={styles.heroDomains}>
                {(provider.domains ?? []).map((d) => (
                  <View
                    key={d}
                    style={[
                      styles.heroTag,
                      { backgroundColor: `${DOMAIN_COLORS[d] ?? colors.teal}30` },
                    ]}
                  >
                    <Text style={[styles.heroTagText, { color: DOMAIN_COLORS[d] ?? colors.teal, fontFamily: "Inter_500Medium" }]}>
                      {d.charAt(0).toUpperCase() + d.slice(1)}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          {provider.bio && (
            <View
              style={[
                styles.section,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                About
              </Text>
              <Text style={[styles.bioText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {provider.bio}
              </Text>
            </View>
          )}

          {reviews.length > 0 && (
            <View
              style={[
                styles.section,
                { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
              ]}
            >
              <Text style={[styles.sectionTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                Reviews
              </Text>
              {reviews.slice(0, 3).map((r) => (
                <View
                  key={r.id}
                  style={[styles.reviewCard, { backgroundColor: colors.muted, borderRadius: colors.radius - 2 }]}
                >
                  <View style={styles.reviewHeader}>
                    <Stars rating={r.rating} />
                    <Text style={[styles.reviewAuthor, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                      {r.author ?? "Patient"}
                    </Text>
                  </View>
                  {r.comment && (
                    <Text style={[styles.reviewText, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}>
                      {r.comment}
                    </Text>
                  )}
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.selectBtn,
              {
                backgroundColor: provider.isSelected ? colors.muted : colors.teal,
                borderRadius: colors.radius,
              },
            ]}
            onPress={() => {
              if (!provider.isSelected) {
                void Haptics.selectionAsync();
                selectMutation.mutate();
              }
            }}
            disabled={provider.isSelected || selectMutation.isPending}
          >
            {selectMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Feather
                  name={provider.isSelected ? "check-circle" : "user-plus"}
                  size={20}
                  color={provider.isSelected ? colors.mutedForeground : "#FFFFFF"}
                />
                <Text
                  style={[
                    styles.selectBtnText,
                    {
                      color: provider.isSelected ? colors.mutedForeground : "#FFFFFF",
                      fontFamily: "Inter_600SemiBold",
                    },
                  ]}
                >
                  {provider.isSelected ? "Already on Care Team" : "Add to Care Team"}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </ScrollView>
      ) : (
        <View style={styles.center}>
          <Text style={[styles.errorText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
            Provider not found
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  navBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  backBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  navTitle: { fontSize: 17 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingHorizontal: 20, paddingTop: 20, gap: 14 },
  heroCard: {
    padding: 24,
    borderRadius: 16,
    alignItems: "center",
    gap: 10,
  },
  heroBigAvatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(0,180,160,0.5)",
  },
  heroBigInitials: { fontSize: 28, color: "#00B4A0" },
  heroName: { fontSize: 22, color: "#FFFFFF", letterSpacing: -0.3 },
  heroSpec: { fontSize: 14, color: "rgba(255,255,255,0.6)" },
  heroRating: { flexDirection: "row", alignItems: "center", gap: 8, marginTop: 2 },
  heroRatingText: { fontSize: 13, color: "rgba(255,255,255,0.6)" },
  heroDomains: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 4, justifyContent: "center" },
  heroTag: { paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 },
  heroTagText: { fontSize: 11 },
  section: { padding: 16, borderWidth: 1, gap: 12 },
  sectionTitle: { fontSize: 16 },
  bioText: { fontSize: 14, lineHeight: 22 },
  reviewCard: { padding: 12, gap: 6 },
  reviewHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  reviewAuthor: { fontSize: 12 },
  reviewText: { fontSize: 13, lineHeight: 19 },
  selectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: 52,
    gap: 10,
  },
  selectBtnText: { fontSize: 16 },
  errorText: { fontSize: 16 },
});
