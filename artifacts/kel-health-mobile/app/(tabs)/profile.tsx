import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProviderCard } from "@/components/ProviderCard";
import { useAuth } from "@/context/AuthContext";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import type { Provider } from "@/lib/types";

function MenuItem({
  icon,
  label,
  onPress,
  danger,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  onPress: () => void;
  danger?: boolean;
}) {
  const colors = useColors();
  return (
    <TouchableOpacity
      style={[styles.menuItem, { borderBottomColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <Feather name={icon} size={18} color={danger ? colors.coral : colors.teal} />
      <Text
        style={[
          styles.menuLabel,
          { color: danger ? colors.coral : colors.foreground, fontFamily: "Inter_400Regular" },
        ]}
      >
        {label}
      </Text>
      {!danger && <Feather name="chevron-right" size={16} color={colors.mutedForeground} />}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { user, logout } = useAuth();

  const { data: careTeam = [], isLoading } = useQuery({
    queryKey: ["care-team"],
    queryFn: () => apiFetch<Provider[]>("/api/marketplace/my-care-team"),
    retry: 1,
  });

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;

  function handleLogout() {
    if (Platform.OS === "web") {
      void logout().then(() => router.replace("/login"));
    } else {
      Alert.alert("Sign Out", "Are you sure you want to sign out?", [
        { text: "Cancel", style: "cancel" },
        {
          text: "Sign Out",
          style: "destructive",
          onPress: () => {
            void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
            void logout().then(() => router.replace("/login"));
          },
        },
      ]);
    }
  }

  return (
    <ScrollView
      style={[styles.scroll, { backgroundColor: colors.background }]}
      contentContainerStyle={[
        styles.content,
        {
          paddingTop: topPad + 16,
          paddingBottom: (isWeb ? 34 : insets.bottom) + 80,
        },
      ]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
        Profile
      </Text>

      <View
        style={[
          styles.userCard,
          {
            backgroundColor: colors.navy,
            borderRadius: colors.radius + 2,
          },
        ]}
      >
        <View style={styles.avatarLarge}>
          <Text style={[styles.avatarText, { fontFamily: "Inter_700Bold" }]}>
            {(user?.name ?? "?")
              .split(" ")
              .map((n) => n[0])
              .slice(0, 2)
              .join("")
              .toUpperCase()}
          </Text>
        </View>
        <View style={styles.userInfo}>
          <Text style={[styles.userName, { fontFamily: "Inter_600SemiBold" }]}>
            {user?.name ?? "Patient"}
          </Text>
          <Text style={[styles.userEmail, { fontFamily: "Inter_400Regular" }]}>
            {user?.email ?? ""}
          </Text>
          <View style={[styles.roleBadge, { backgroundColor: "rgba(0,180,160,0.2)" }]}>
            <Text style={[styles.roleText, { color: colors.teal, fontFamily: "Inter_500Medium" }]}>
              Patient
            </Text>
          </View>
        </View>
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
          MY CARE TEAM
        </Text>
        {isLoading ? (
          <ActivityIndicator color={colors.teal} style={{ marginVertical: 20 }} />
        ) : careTeam.length > 0 ? (
          careTeam.slice(0, 3).map((p) => (
            <ProviderCard
              key={p.id}
              provider={p}
              compact
              onPress={() =>
                router.push({
                  pathname: "/marketplace/[id]",
                  params: { id: String(p.id) },
                })
              }
            />
          ))
        ) : (
          <View style={styles.emptyTeam}>
            <Feather name="users" size={28} color={colors.mutedForeground} />
            <Text style={[styles.emptyTeamText, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
              No care team members yet. Browse providers to connect.
            </Text>
          </View>
        )}
        <TouchableOpacity
          style={[styles.exploreBtn, { borderColor: colors.teal, borderRadius: colors.radius - 2 }]}
          onPress={() => router.push("/(tabs)/explore")}
        >
          <Feather name="search" size={14} color={colors.teal} />
          <Text style={[styles.exploreBtnText, { color: colors.teal, fontFamily: "Inter_500Medium" }]}>
            Browse Providers
          </Text>
        </TouchableOpacity>
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
          ACCOUNT
        </Text>
        <MenuItem icon="package" label="My Packages" onPress={() => {}} />
        <MenuItem icon="calendar" label="My Visits" onPress={() => {}} />
        <MenuItem icon="message-circle" label="Messages" onPress={() => {}} />
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.mutedForeground, fontFamily: "Inter_600SemiBold" }]}>
          PREFERENCES
        </Text>
        <MenuItem icon="bell" label="Notifications" onPress={() => {}} />
        <MenuItem icon="shield" label="Privacy Settings" onPress={() => {}} />
      </View>

      <View
        style={[
          styles.section,
          { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius },
        ]}
      >
        <MenuItem
          icon="log-out"
          label="Sign Out"
          onPress={handleLogout}
          danger
        />
      </View>

      <Text style={[styles.version, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
        Kel Health Patient App v1.0
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flex: 1 },
  content: { paddingHorizontal: 20, gap: 14 },
  pageTitle: { fontSize: 28, letterSpacing: -0.5 },
  userCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: 18,
    gap: 14,
  },
  avatarLarge: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(0,180,160,0.2)",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "rgba(0,180,160,0.4)",
  },
  avatarText: { fontSize: 22, color: "#00B4A0" },
  userInfo: { flex: 1, gap: 3 },
  userName: { fontSize: 18, color: "#FFFFFF" },
  userEmail: { fontSize: 13, color: "rgba(255,255,255,0.6)" },
  roleBadge: {
    alignSelf: "flex-start",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
    marginTop: 4,
  },
  roleText: { fontSize: 11 },
  section: { borderWidth: 1, overflow: "hidden" },
  sectionTitle: {
    fontSize: 10,
    letterSpacing: 0.8,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 8,
  },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  menuLabel: { flex: 1, fontSize: 15 },
  emptyTeam: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 16,
  },
  emptyTeamText: { flex: 1, fontSize: 13, lineHeight: 18 },
  exploreBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 14,
    paddingVertical: 10,
    borderWidth: 1,
  },
  exploreBtnText: { fontSize: 14 },
  version: { fontSize: 12, textAlign: "center", marginTop: 4 },
});
