import { Feather } from "@expo/vector-icons";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { JournalCard } from "@/components/JournalCard";
import { useColors } from "@/hooks/useColors";
import { apiFetch, apiPost } from "@/lib/api";
import type { JournalEntry, WellnessDomain } from "@/lib/types";

const MOODS = [
  { id: "great", label: "Great", emoji: "😊" },
  { id: "good", label: "Good", emoji: "🙂" },
  { id: "okay", label: "Okay", emoji: "😐" },
  { id: "low", label: "Low", emoji: "😔" },
  { id: "bad", label: "Bad", emoji: "😞" },
];

const DOMAINS: Array<{ id: WellnessDomain; label: string }> = [
  { id: "mind", label: "Mind" },
  { id: "body", label: "Body" },
  { id: "nutrition", label: "Nutrition" },
  { id: "spirit", label: "Spirit" },
  { id: "community", label: "Community" },
];

export default function JournalScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const queryClient = useQueryClient();

  const [showNew, setShowNew] = useState(false);
  const [newContent, setNewContent] = useState("");
  const [newMood, setNewMood] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState<WellnessDomain | null>(null);

  const { data: entries = [], isLoading, refetch, isRefetching } = useQuery({
    queryKey: ["journal"],
    queryFn: () => apiFetch<JournalEntry[]>("/api/journal"),
    retry: 1,
  });

  const createMutation = useMutation({
    mutationFn: () =>
      apiPost<JournalEntry>("/api/journal", {
        content: newContent,
        mood: newMood,
        domain: newDomain,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["journal"] });
      setShowNew(false);
      setNewContent("");
      setNewMood(null);
      setNewDomain(null);
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    },
  });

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
            paddingBottom: 16,
            backgroundColor: colors.background,
          },
        ]}
      >
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>
          My Journal
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]}
          onPress={() => {
            void Haptics.selectionAsync();
            setShowNew(true);
          }}
        >
          <Feather name="plus" size={20} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator color={colors.teal} />
        </View>
      ) : (
        <FlatList
          data={entries}
          keyExtractor={(e) => String(e.id)}
          contentContainerStyle={[styles.list, { paddingBottom: bottomPad }]}
          showsVerticalScrollIndicator={false}
          scrollEnabled={!!entries.length}
          refreshControl={
            <RefreshControl
              refreshing={isRefetching}
              onRefresh={() => void refetch()}
              tintColor={colors.teal}
            />
          }
          ListEmptyComponent={
            <View style={styles.emptyState}>
              <Feather name="edit-3" size={40} color={colors.mutedForeground} />
              <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
                Start your wellness journal
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>
                Capture reflections, moods, and progress on your wellness journey.
              </Text>
              <TouchableOpacity
                style={[styles.emptyBtn, { backgroundColor: colors.teal, borderRadius: colors.radius }]}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setShowNew(true);
                }}
              >
                <Text style={[styles.emptyBtnText, { fontFamily: "Inter_600SemiBold" }]}>
                  Write first entry
                </Text>
              </TouchableOpacity>
            </View>
          }
          renderItem={({ item }) => (
            <JournalCard entry={item} onPress={() => {}} />
          )}
        />
      )}

      <Modal
        visible={showNew}
        animationType="slide"
        presentationStyle="formSheet"
        onRequestClose={() => setShowNew(false)}
      >
        <View
          style={[
            styles.modal,
            {
              backgroundColor: colors.background,
              paddingTop: isWeb ? 67 : insets.top + 16,
              paddingBottom: isWeb ? 34 : insets.bottom + 20,
            },
          ]}
        >
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              New Journal Entry
            </Text>
            <TouchableOpacity onPress={() => setShowNew(false)}>
              <Feather name="x" size={22} color={colors.mutedForeground} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            HOW ARE YOU FEELING?
          </Text>
          <View style={styles.moodRow}>
            {MOODS.map((m) => (
              <TouchableOpacity
                key={m.id}
                style={[
                  styles.moodBtn,
                  {
                    backgroundColor:
                      newMood === m.id ? `${colors.teal}20` : colors.card,
                    borderColor:
                      newMood === m.id ? colors.teal : colors.border,
                    borderRadius: colors.radius - 2,
                  },
                ]}
                onPress={() => setNewMood(newMood === m.id ? null : m.id)}
              >
                <Text style={styles.moodEmoji}>{m.emoji}</Text>
                <Text
                  style={[
                    styles.moodLabel,
                    {
                      color:
                        newMood === m.id ? colors.teal : colors.mutedForeground,
                      fontFamily: "Inter_500Medium",
                    },
                  ]}
                >
                  {m.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            WELLNESS DOMAIN
          </Text>
          <View style={styles.domainRow}>
            {DOMAINS.map((d) => (
              <TouchableOpacity
                key={d.id}
                style={[
                  styles.domainChip,
                  {
                    backgroundColor:
                      newDomain === d.id ? colors.navy : colors.card,
                    borderColor:
                      newDomain === d.id ? colors.navy : colors.border,
                    borderRadius: 20,
                  },
                ]}
                onPress={() =>
                  setNewDomain(newDomain === d.id ? null : d.id)
                }
              >
                <Text
                  style={[
                    styles.domainChipText,
                    {
                      color:
                        newDomain === d.id ? "#FFFFFF" : colors.foreground,
                      fontFamily:
                        newDomain === d.id
                          ? "Inter_600SemiBold"
                          : "Inter_400Regular",
                    },
                  ]}
                >
                  {d.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground, fontFamily: "Inter_500Medium" }]}>
            YOUR REFLECTION
          </Text>
          <TextInput
            style={[
              styles.contentInput,
              {
                backgroundColor: colors.card,
                borderColor: colors.border,
                borderRadius: colors.radius,
                color: colors.foreground,
                fontFamily: "Inter_400Regular",
              },
            ]}
            placeholder="What's on your mind today..."
            placeholderTextColor={colors.mutedForeground}
            value={newContent}
            onChangeText={setNewContent}
            multiline
            textAlignVertical="top"
          />

          <TouchableOpacity
            style={[
              styles.saveBtn,
              {
                backgroundColor:
                  newContent.trim() ? colors.teal : colors.muted,
                borderRadius: colors.radius,
              },
            ]}
            onPress={() => createMutation.mutate()}
            disabled={!newContent.trim() || createMutation.isPending}
          >
            {createMutation.isPending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={[styles.saveBtnText, { fontFamily: "Inter_600SemiBold" }]}>
                Save Entry
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  pageTitle: { fontSize: 28, letterSpacing: -0.5 },
  addBtn: { width: 40, height: 40, alignItems: "center", justifyContent: "center" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  list: { paddingHorizontal: 20 },
  emptyState: {
    alignItems: "center",
    paddingVertical: 60,
    gap: 10,
    paddingHorizontal: 32,
  },
  emptyTitle: { fontSize: 17 },
  emptyDesc: {
    fontSize: 14,
    textAlign: "center",
    lineHeight: 21,
    maxWidth: 260,
  },
  emptyBtn: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    marginTop: 10,
  },
  emptyBtnText: { fontSize: 15, color: "#FFFFFF" },
  modal: { flex: 1, paddingHorizontal: 20, gap: 14 },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 4,
  },
  modalTitle: { fontSize: 18 },
  fieldLabel: { fontSize: 10, letterSpacing: 0.8 },
  moodRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  moodBtn: {
    alignItems: "center",
    padding: 10,
    borderWidth: 1,
    minWidth: 56,
    gap: 4,
  },
  moodEmoji: { fontSize: 22 },
  moodLabel: { fontSize: 11 },
  domainRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  domainChip: { paddingHorizontal: 14, paddingVertical: 6, borderWidth: 1 },
  domainChipText: { fontSize: 13 },
  contentInput: {
    flex: 1,
    borderWidth: 1,
    padding: 14,
    minHeight: 140,
    fontSize: 15,
    lineHeight: 22,
  },
  saveBtn: {
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  saveBtnText: { fontSize: 16, color: "#FFFFFF" },
});
