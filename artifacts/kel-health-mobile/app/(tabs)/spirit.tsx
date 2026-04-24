import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useState } from "react";
import {
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  prayerStorage,
  communityStorage,
  getTodayFaithPrompt,
  type PrayerEntry,
  type CommunityPost,
  type CommunityGroup,
} from "@/lib/storage";

type SubTab = "spirit" | "community";
type CommunityTab = "cultural" | "connections" | "protocols";

const PRAYER_CATEGORIES = [
  { id: "prayer", label: "Prayer", emoji: "🙏" },
  { id: "reflection", label: "Reflection", emoji: "💭" },
  { id: "gratitude", label: "Gratitude", emoji: "🌟" },
  { id: "faith", label: "Faith Note", emoji: "✨" },
] as const;

const FAITH_EVENTS = [
  { id: "1", title: "Sunday Wellness Circle", time: "Sun 10:00 AM", type: "Community", icon: "🕊️", org: "Kel Community Hub" },
  { id: "2", title: "Mindful Ramadan Series", time: "Mon & Thu 7:00 PM", type: "Faith + Wellness", icon: "🌙", org: "Muslim Wellness Network" },
  { id: "3", title: "Kwanzaa Healing Ritual", time: "Dec 26 – Jan 1", type: "Cultural Celebration", icon: "🕯️", org: "Kel Cultural Health" },
  { id: "4", title: "Indigenous Healing Ceremony", time: "Every New Moon", type: "Traditional Healing", icon: "🦅", org: "Native Wellness Collective" },
  { id: "5", title: "Praise & Prayer Walk", time: "Sat 7:00 AM", type: "Faith + Movement", icon: "🌺", org: "Black Church Health Initiative" },
];

function CommunityCard({ post, onLike }: { post: CommunityPost; onLike: (id: string) => void }) {
  const colors = useColors();
  return (
    <View style={[{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, borderWidth: 1, padding: 14, marginBottom: 12, gap: 10 }]}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
        <View style={[{ width: 36, height: 36, borderRadius: 18, backgroundColor: `${colors.teal}20`, alignItems: "center", justifyContent: "center" }]}>
          <Text style={{ fontSize: 12, fontFamily: "Inter_700Bold", color: colors.teal }}>{post.authorInitials}</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text style={{ fontSize: 13, fontFamily: "Inter_600SemiBold", color: colors.foreground }}>{post.author}</Text>
          <Text style={{ fontSize: 11, color: colors.mutedForeground, fontFamily: "Inter_400Regular" }}>{post.time}</Text>
        </View>
        <View style={[{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 10, backgroundColor: post.category === "cultural" ? `${colors.coral}15` : post.category === "protocols" ? `${colors.teal}15` : `${colors.primary}15` }]}>
          <Text style={{ fontSize: 9, fontFamily: "Inter_500Medium", color: post.category === "cultural" ? colors.coral : post.category === "protocols" ? colors.teal : colors.primary }}>
            {post.category.charAt(0).toUpperCase() + post.category.slice(1)}
          </Text>
        </View>
      </View>
      <Text style={{ fontSize: 14, color: colors.foreground, fontFamily: "Inter_400Regular", lineHeight: 21 }}>{post.content}</Text>
      {post.tags && post.tags.length > 0 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {post.tags.map((tag) => (
            <Text key={tag} style={{ fontSize: 11, color: colors.teal, fontFamily: "Inter_400Regular" }}>#{tag}</Text>
          ))}
        </View>
      )}
      <TouchableOpacity style={{ flexDirection: "row", alignItems: "center", gap: 6, alignSelf: "flex-start" }} onPress={() => onLike(post.id)}>
        <Feather name="heart" size={15} color={post.likedByMe ? colors.coral : colors.mutedForeground} />
        <Text style={{ fontSize: 12, color: post.likedByMe ? colors.coral : colors.mutedForeground, fontFamily: "Inter_500Medium" }}>{post.likes}</Text>
      </TouchableOpacity>
    </View>
  );
}

export default function SpiritScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topPad = isWeb ? 67 : insets.top;
  const bottomPad = (isWeb ? 34 : insets.bottom) + 80;

  const [subTab, setSubTab] = useState<SubTab>("spirit");
  const [communityTab, setCommunityTab] = useState<CommunityTab>("cultural");
  const [prayers, setPrayers] = useState<PrayerEntry[]>([]);
  const [posts, setPosts] = useState<CommunityPost[]>([]);
  const [groups, setGroups] = useState<CommunityGroup[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [entryText, setEntryText] = useState("");
  const [entryCategory, setEntryCategory] = useState<PrayerEntry["category"]>("prayer");
  const faithPrompt = getTodayFaithPrompt();

  useEffect(() => {
    void loadData();
  }, [subTab]);

  async function loadData() {
    const [prayerList, postList, groupList] = await Promise.all([
      prayerStorage.getAll(),
      communityStorage.getPosts(),
      communityStorage.getGroups(),
    ]);
    setPrayers(prayerList);
    setPosts(postList);
    setGroups(groupList);
  }

  async function saveEntry() {
    if (!entryText.trim()) return;
    await prayerStorage.addEntry({ text: entryText, category: entryCategory });
    const updated = await prayerStorage.getAll();
    setPrayers(updated);
    setShowAddModal(false);
    setEntryText("");
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }

  async function toggleLike(id: string) {
    void Haptics.selectionAsync();
    const updated = await communityStorage.toggleLike(id);
    setPosts(updated);
  }

  async function toggleGroup(id: string) {
    void Haptics.selectionAsync();
    const updated = await communityStorage.toggleGroup(id);
    setGroups(updated);
  }

  const gratitudeEntries = prayers.filter((p) => p.category === "gratitude");
  const prayerEntries = prayers.filter((p) => p.category === "prayer");
  const reflectionEntries = prayers.filter((p) => p.category === "reflection");
  const faithEntries = prayers.filter((p) => p.category === "faith");

  const filteredPosts = posts.filter((p) =>
    communityTab === "cultural" ? p.category === "cultural" :
    communityTab === "connections" ? p.category === "connections" :
    p.category === "protocols"
  );

  return (
    <View style={[{ flex: 1, backgroundColor: colors.background }]}>
      <View style={[styles.header, { paddingTop: topPad + 16, backgroundColor: colors.background }]}>
        <Text style={[styles.pageTitle, { color: colors.foreground, fontFamily: "Inter_700Bold" }]}>Spirit & Community</Text>
        <View style={[styles.tabRow, { backgroundColor: colors.muted, borderRadius: colors.radius }]}>
          {([["spirit", "Spirit", "sun"] as const, ["community", "Community", "users"] as const]).map(([id, label, icon]) => (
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

      {subTab === "spirit" && (
        <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
          <View style={[styles.promptCard, { backgroundColor: colors.navy, borderRadius: colors.radius }]}>
            <Text style={{ fontSize: 10, color: colors.teal, fontFamily: "Inter_600SemiBold", letterSpacing: 0.8 }}>TODAY'S FAITH PROMPT</Text>
            <Text style={{ fontSize: 15, color: "#FFFFFF", fontFamily: "Inter_500Medium", lineHeight: 22, marginTop: 4 }}>{faithPrompt}</Text>
            <TouchableOpacity
              style={[{ borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", borderRadius: colors.radius - 4, paddingHorizontal: 14, paddingVertical: 8, alignSelf: "flex-start", marginTop: 4 }]}
              onPress={() => { void Haptics.selectionAsync(); setEntryCategory("reflection"); setShowAddModal(true); }}
            >
              <Text style={{ color: "#FFF", fontFamily: "Inter_500Medium", fontSize: 13 }}>Write a reflection</Text>
            </TouchableOpacity>
          </View>

          <View style={{ flexDirection: "row", gap: 10, marginBottom: 14, flexWrap: "wrap" }}>
            {PRAYER_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.catCard, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, flex: 1, minWidth: "45%" }]}
                onPress={() => { void Haptics.selectionAsync(); setEntryCategory(cat.id); setShowAddModal(true); }}
              >
                <Text style={{ fontSize: 24 }}>{cat.emoji}</Text>
                <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>{cat.label}</Text>
                <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>
                  {cat.id === "prayer" ? prayerEntries.length :
                   cat.id === "gratitude" ? gratitudeEntries.length :
                   cat.id === "reflection" ? reflectionEntries.length :
                   faithEntries.length} entries
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {prayers.length > 0 && (
            <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
              <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Recent Reflections</Text>
              {prayers.slice(0, 5).map((p) => (
                <View key={p.id} style={[styles.logRow, { borderBottomColor: colors.border }]}>
                  <Text style={{ fontSize: 18 }}>{PRAYER_CATEGORIES.find((c) => c.id === p.category)?.emoji ?? "🙏"}</Text>
                  <View style={{ flex: 1 }}>
                    <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 10, textTransform: "uppercase", letterSpacing: 0.5 }]}>{p.category}</Text>
                    <Text style={[{ color: colors.foreground, fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 }]} numberOfLines={2}>{p.text}</Text>
                  </View>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 10 }]}>
                    {new Date(p.date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius }]}>
            <Text style={[styles.cardTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>Faith-Based Events</Text>
            {FAITH_EVENTS.map((event) => (
              <View key={event.id} style={[styles.eventRow, { borderBottomColor: colors.border }]}>
                <Text style={{ fontSize: 22, width: 32 }}>{event.icon}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>{event.title}</Text>
                  <Text style={[{ color: colors.teal, fontFamily: "Inter_400Regular", fontSize: 12 }]}>{event.time}</Text>
                  <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11 }]}>{event.org}</Text>
                </View>
                <View style={[{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, backgroundColor: `${colors.teal}15` }]}>
                  <Text style={{ fontSize: 9, color: colors.teal, fontFamily: "Inter_500Medium" }}>{event.type}</Text>
                </View>
              </View>
            ))}
          </View>
        </ScrollView>
      )}

      {subTab === "community" && (
        <>
          <View style={{ paddingHorizontal: 20, marginBottom: 4 }}>
            <View style={[styles.subTabRow, { backgroundColor: colors.muted, borderRadius: colors.radius - 2 }]}>
              {([["cultural", "Cultural"], ["connections", "Connections"], ["protocols", "Protocols"]] as const).map(([id, label]) => (
                <TouchableOpacity
                  key={id}
                  style={[styles.subTabBtn, communityTab === id && { backgroundColor: colors.card, borderRadius: colors.radius - 4 }]}
                  onPress={() => { void Haptics.selectionAsync(); setCommunityTab(id); }}
                >
                  <Text style={[{ fontSize: 12, color: communityTab === id ? colors.foreground : colors.mutedForeground, fontFamily: communityTab === id ? "Inter_600SemiBold" : "Inter_400Regular" }]}>{label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <ScrollView contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: bottomPad, paddingTop: 8 }} showsVerticalScrollIndicator={false}>
            {communityTab === "connections" && (
              <View style={{ marginBottom: 12 }}>
                <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>CULTURAL GROUPS</Text>
                {groups.map((g) => (
                  <View key={g.id} style={[{ backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, borderWidth: 1, padding: 14, marginBottom: 10, flexDirection: "row", alignItems: "center", gap: 12 }]}>
                    <Text style={{ fontSize: 24 }}>{g.icon}</Text>
                    <View style={{ flex: 1 }}>
                      <Text style={[{ color: colors.foreground, fontFamily: "Inter_600SemiBold", fontSize: 14 }]}>{g.name}</Text>
                      <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 18 }]} numberOfLines={2}>{g.description}</Text>
                      <Text style={[{ color: colors.mutedForeground, fontFamily: "Inter_400Regular", fontSize: 11, marginTop: 3 }]}>{g.members.toLocaleString()} members</Text>
                    </View>
                    <TouchableOpacity
                      style={[{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 16, backgroundColor: g.joined ? colors.muted : colors.teal }]}
                      onPress={() => void toggleGroup(g.id)}
                    >
                      <Text style={[{ fontSize: 12, fontFamily: "Inter_600SemiBold", color: g.joined ? colors.foreground : "#FFF" }]}>
                        {g.joined ? "Joined" : "Join"}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {filteredPosts.map((post) => (
              <CommunityCard key={post.id} post={post} onLike={(id) => void toggleLike(id)} />
            ))}

            {filteredPosts.length === 0 && (
              <View style={styles.emptyState}>
                <Feather name="users" size={36} color={colors.mutedForeground} />
                <Text style={[styles.emptyTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>No posts yet</Text>
                <Text style={[styles.emptyDesc, { color: colors.mutedForeground, fontFamily: "Inter_400Regular" }]}>Be the first to share in this category.</Text>
              </View>
            )}
          </ScrollView>
        </>
      )}

      <Modal visible={showAddModal} animationType="slide" presentationStyle="formSheet" onRequestClose={() => setShowAddModal(false)}>
        <View style={[styles.modal, { backgroundColor: colors.background, paddingTop: isWeb ? 67 : insets.top + 16, paddingBottom: isWeb ? 34 : insets.bottom + 20 }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: colors.foreground, fontFamily: "Inter_600SemiBold" }]}>
              {PRAYER_CATEGORIES.find((c) => c.id === entryCategory)?.emoji} {PRAYER_CATEGORIES.find((c) => c.id === entryCategory)?.label}
            </Text>
            <TouchableOpacity onPress={() => setShowAddModal(false)}><Feather name="x" size={22} color={colors.mutedForeground} /></TouchableOpacity>
          </View>

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>CATEGORY</Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
            {PRAYER_CATEGORIES.map((cat) => (
              <TouchableOpacity
                key={cat.id}
                style={[{ paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20, borderWidth: 1, backgroundColor: entryCategory === cat.id ? `${colors.teal}20` : colors.card, borderColor: entryCategory === cat.id ? colors.teal : colors.border, flexDirection: "row", alignItems: "center", gap: 6 }]}
                onPress={() => setEntryCategory(cat.id)}
              >
                <Text style={{ fontSize: 14 }}>{cat.emoji}</Text>
                <Text style={[{ fontSize: 12, color: entryCategory === cat.id ? colors.teal : colors.foreground, fontFamily: "Inter_500Medium" }]}>{cat.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {entryCategory === "reflection" && (
            <View style={[{ backgroundColor: `${colors.teal}12`, borderRadius: colors.radius - 4, padding: 12 }]}>
              <Text style={{ color: colors.teal, fontFamily: "Inter_400Regular", fontSize: 13, lineHeight: 19 }}>{faithPrompt}</Text>
            </View>
          )}

          <Text style={[styles.fieldLabel, { color: colors.mutedForeground }]}>
            {entryCategory === "prayer" ? "YOUR PRAYER" : entryCategory === "gratitude" ? "I AM GRATEFUL FOR..." : entryCategory === "reflection" ? "MY REFLECTION" : "MY FAITH NOTE"}
          </Text>
          <TextInput
            style={[styles.contentInput, { backgroundColor: colors.card, borderColor: colors.border, borderRadius: colors.radius, color: colors.foreground, fontFamily: "Inter_400Regular" }]}
            placeholder={entryCategory === "prayer" ? "Write your prayer..." : entryCategory === "gratitude" ? "What are you grateful for today?" : entryCategory === "reflection" ? "Reflect on today's prompt..." : "Share a faith note..."}
            placeholderTextColor={colors.mutedForeground}
            value={entryText}
            onChangeText={setEntryText}
            multiline
            textAlignVertical="top"
          />
          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: entryText.trim() ? colors.teal : colors.muted, borderRadius: colors.radius }]}
            onPress={() => void saveEntry()}
            disabled={!entryText.trim()}
          >
            <Text style={{ color: "#FFF", fontFamily: "Inter_600SemiBold", fontSize: 16 }}>Save</Text>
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
  subTabRow: { flexDirection: "row", padding: 3 },
  subTabBtn: { flex: 1, alignItems: "center", paddingVertical: 7 },
  promptCard: { padding: 16, gap: 8, marginBottom: 14 },
  catCard: { padding: 14, borderWidth: 1, alignItems: "center", gap: 6 },
  card: { padding: 16, borderWidth: 1, marginBottom: 14, gap: 10 },
  cardTitle: { fontSize: 16 },
  sectionLabel: { fontSize: 10, letterSpacing: 0.8, fontFamily: "Inter_500Medium" as const, marginBottom: 8 },
  logRow: { flexDirection: "row", alignItems: "flex-start", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  eventRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  emptyState: { alignItems: "center", paddingVertical: 60, gap: 10 },
  emptyTitle: { fontSize: 17 },
  emptyDesc: { fontSize: 14, textAlign: "center", lineHeight: 21, maxWidth: 260 },
  modal: { flex: 1, paddingHorizontal: 20, gap: 14 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 4 },
  modalTitle: { fontSize: 18 },
  fieldLabel: { fontSize: 10, letterSpacing: 0.8, fontFamily: "Inter_500Medium" as const },
  contentInput: { borderWidth: 1, padding: 14, minHeight: 160, fontSize: 15, lineHeight: 22 },
  saveBtn: { height: 50, alignItems: "center", justifyContent: "center", marginTop: 4 },
});
