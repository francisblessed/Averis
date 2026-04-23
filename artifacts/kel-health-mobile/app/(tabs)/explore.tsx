import { Feather } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Platform,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ProviderCard } from "@/components/ProviderCard";
import { useColors } from "@/hooks/useColors";
import { apiFetch } from "@/lib/api";
import type { Provider } from "@/lib/types";

const DOMAIN_FILTERS = [
  { id: "all", label: "All" },
  { id: "mind", label: "Mind" },
  { id: "body", label: "Body" },
  { id: "nutrition", label: "Nutrition" },
  { id: "spirit", label: "Spirit" },
  { id: "community", label: "Community" },
];

export default function ExploreScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");

  const { data: providers = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["providers"],
    queryFn: () => apiFetch<Provider[]>("/api/marketplace/providers"),
    retry: 1,
  });

  const filtered = useMemo(() => {
    let list = providers;
    if (domainFilter !== "all") {
      list = list.filter((p) => (p.domains ?? []).includes(domainFilter));
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.specialty ?? "").toLowerCase().includes(q) ||
          (p.bio ?? "").toLowerCase().includes(q)
      );
    }
    return list;
  }, [providers, search, domainFilter]);

  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 80;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: topPad + 16,
            paddingHorizontal: 20,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          Find Care
        </Text>

        <View
          style={[
            styles.searchBar,
            {
              backgroundColor: colors.card,
              borderColor: colors.border,
              borderRadius: colors.radius,
            },
          ]}
        >
          <Feather name="search" size={16} color={colors.mutedForeground} />
          <TextInput
            style={[styles.searchInput, { color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            placeholder="Search providers..."
            placeholderTextColor={colors.mutedForeground}
            value={search}
            onChangeText={setSearch}
          />
          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch("")}>
              <Feather name="x" size={16} color={colors.mutedForeground} />
            </TouchableOpacity>
          )}
        </View>

        <FlatList
          horizontal
          data={DOMAIN_FILTERS}
          keyExtractor={(d) => d.id}
          showsHorizontalScrollIndicator={false}
          style={styles.filterList}
          contentContainerStyle={styles.filterContent}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.filterChip,
                {
                  backgroundColor:
                    domainFilter === item.id ? colors.navy : colors.card,
                  borderColor:
                    domainFilter === item.id ? colors.navy : colors.border,
                  borderRadius: 20,
                },
              ]}
              onPress={() => setDomainFilter(item.id)}
            >
              <Text
                style={[
                  styles.filterText,
                  {
                    color:
                      domainFilter === item.id ? "#FFFFFF" : colors.foreground,
                    fontFamily:
                      domainFilter === item.id
                        ? "Inter_600SemiBold"
                        : "Inter_400Regular",
                  },
                ]}
              >
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal} />
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => String(p.id)}
          contentContainerStyle={[
            styles.list,
            { paddingBottom: bottomPad },
          ]}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.teal}
            />
          }
          scrollEnabled={!!filtered.length}
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="users" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                {search || domainFilter !== "all"
                  ? "No providers found"
                  : "No providers yet"}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                {search || domainFilter !== "all"
                  ? "Try adjusting your search or filter."
                  : "Wellness providers will appear here once available."}
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <ProviderCard
              provider={item}
              onPress={() =>
                router.push({
                  pathname: "/marketplace/[id]",
                  params: { id: String(item.id) },
                })
              }
            />
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { gap: 14, paddingBottom: 12 },
  pageTitle: { fontSize: 28, letterSpacing: -0.5 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    height: 44,
    borderWidth: 1,
    gap: 10,
  },
  searchInput: { flex: 1, fontSize: 15 },
  filterList: { marginHorizontal: -20 },
  filterContent: { paddingHorizontal: 20, gap: 8 },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderWidth: 1,
  },
  filterText: { fontSize: 13 },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 20, paddingTop: 12 },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 17 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 21 },
});
