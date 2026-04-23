import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import type { JournalEntry, WellnessDomain } from "@/lib/types";

interface Props {
  entry: JournalEntry;
  onPress?: () => void;
}

const MOOD_ICON: Record<string, string> = {
  great: "😊",
  good: "🙂",
  okay: "😐",
  low: "😔",
  bad: "😞",
};

const DOMAIN_COLORS: Record<WellnessDomain, string> = {
  mind: "#5B4FCC",
  body: "#00B4A0",
  nutrition: "#5A9E32",
  spirit: "#8A4FCC",
  community: "#F46757",
};

export function JournalCard({ entry, onPress }: Props) {
  const colors = useColors();
  const date = new Date(entry.createdAt);
  const dateStr = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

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
      <View style={styles.header}>
        <Text style={[styles.date, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
          {dateStr}
        </Text>
        <View style={styles.badges}>
          {entry.mood && MOOD_ICON[entry.mood] && (
            <Text style={styles.mood}>{MOOD_ICON[entry.mood]}</Text>
          )}
          {entry.domain && (
            <View
              style={[
                styles.domainBadge,
                {
                  backgroundColor: `${DOMAIN_COLORS[entry.domain] ?? colors.teal}22`,
                },
              ]}
            >
              <Text
                style={[
                  styles.domainText,
                  { color: DOMAIN_COLORS[entry.domain] ?? colors.teal, fontFamily: "Inter_500Medium" },
                ]}
              >
                {entry.domain.charAt(0).toUpperCase() + entry.domain.slice(1)}
              </Text>
            </View>
          )}
        </View>
      </View>

      {entry.title && (
        <Text
          style={[styles.title, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}
          numberOfLines={1}
        >
          {entry.title}
        </Text>
      )}

      <Text
        style={[styles.preview, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}
        numberOfLines={2}
      >
        {entry.content}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: 14,
    borderWidth: 1,
    marginBottom: 10,
    gap: 6,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  date: {
    fontSize: 12,
  },
  badges: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  mood: {
    fontSize: 14,
  },
  domainBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  domainText: {
    fontSize: 10,
  },
  title: {
    fontSize: 15,
  },
  preview: {
    fontSize: 13,
    lineHeight: 19,
  },
});
