import { Feather } from "@expo/vector-icons";
import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";
import type { Provider } from "@/lib/types";

interface Props {
  provider: Provider;
  onPress?: () => void;
  compact?: boolean;
}

const DOMAIN_COLORS: Record<string, string> = {
  mind: "#5B4FCC",
  body: "#00B4A0",
  nutrition: "#5A9E32",
  spirit: "#8A4FCC",
  community: "#F46757",
};

export function ProviderCard({ provider, onPress, compact = false }: Props) {
  const colors = useColors();

  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.card,
        {
          backgroundColor: colors.card,
          borderColor: colors.border,
          borderRadius: colors.radius,
        },
      ]}
      activeOpacity={0.75}
    >
      <View style={styles.left}>
        <View
          style={[
            styles.avatar,
            { backgroundColor: colors.muted, borderRadius: colors.radius - 2 },
          ]}
        >
          {provider.imageUrl ? (
            <Image
              source={{ uri: provider.imageUrl }}
              style={styles.avatarImg}
            />
          ) : (
            <Text style={[styles.avatarInitials, { color: colors.teal, fontFamily: "Inter_600SemiBold" }]}>
              {(provider.name ?? "?")
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")
                .toUpperCase()}
            </Text>
          )}
        </View>
      </View>

      <View style={styles.body}>
        <Text
          style={[styles.name, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}
          numberOfLines={1}
        >
          {provider.name}
        </Text>
        {provider.title || provider.specialty ? (
          <Text
            style={[styles.specialty, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}
            numberOfLines={1}
          >
            {provider.title ?? provider.specialty}
          </Text>
        ) : null}

        {!compact && (
          <View style={styles.tags}>
            {(provider.domains ?? []).slice(0, 3).map((d) => (
              <View
                key={d}
                style={[
                  styles.tag,
                  { backgroundColor: `${DOMAIN_COLORS[d] ?? colors.teal}22` },
                ]}
              >
                <Text
                  style={[
                    styles.tagText,
                    { color: DOMAIN_COLORS[d] ?? colors.teal, fontFamily: "Inter_500Medium" },
                  ]}
                >
                  {d.charAt(0).toUpperCase() + d.slice(1)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.right}>
        {provider.rating != null && (
          <View style={styles.ratingRow}>
            <Feather name="star" size={12} color="#F5A623" />
            <Text style={[styles.rating, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              {provider.rating.toFixed(1)}
            </Text>
          </View>
        )}
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 12,
  },
  left: {},
  avatar: {
    width: 48,
    height: 48,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImg: {
    width: "100%",
    height: "100%",
  },
  avatarInitials: {
    fontSize: 16,
  },
  body: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontSize: 15,
  },
  specialty: {
    fontSize: 13,
  },
  tags: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 4,
  },
  tag: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
  },
  tagText: {
    fontSize: 10,
  },
  right: {
    alignItems: "flex-end",
    gap: 4,
  },
  ratingRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
  },
  rating: {
    fontSize: 13,
  },
});
