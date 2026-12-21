import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface ChatGroup {
  id: string;
  name: string;
}

interface ChatMessage {
  id: string;
  senderName: string;
  content: string;
  createdAt: string;
}

export default function ChatsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [groups, setGroups] = useState<ChatGroup[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const loadChats = async (groupId?: string) => {
    try {
      const qs = groupId ? `?groupId=${encodeURIComponent(groupId)}` : "";
      const res = await apiGet<{
        groups?: ChatGroup[];
        activeGroup?: ChatGroup | null;
        messages?: ChatMessage[];
      }>(`/api/chats${qs}`);
      setGroups(res.groups ?? []);
      setActiveGroupId(res.activeGroup?.id ?? res.groups?.[0]?.id ?? null);
      setMessages(res.messages ?? []);
    } catch {
      setGroups([]);
      setMessages([]);
    }
  };

  useEffect(() => {
    void loadChats();
  }, []);

  const sendMessage = async () => {
    if (sending) return;
    if (!text.trim()) {
      Alert.alert("Validation", "Veuillez saisir un message.");
      return;
    }
    if (!activeGroupId) {
      Alert.alert("Validation", "Aucun groupe de discussion sélectionné.");
      return;
    }
    setSending(true);
    try {
      await apiPost("/api/chats", {
        groupId: activeGroupId,
        content: text.trim(),
      });
      setText("");
      await loadChats(activeGroupId);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Discussions</Text>
        <View style={{ width: 64 }} />
      </View>

      {groups.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.groupBar} contentContainerStyle={{ gap: spacing.sm, paddingHorizontal: spacing.lg }}>
          {groups.map((g) => (
            <Button
              key={g.id}
              title={g.name}
              size="sm"
              variant={g.id === activeGroupId ? "primary" : "secondary"}
              onPress={() => void loadChats(g.id)}
            />
          ))}
        </ScrollView>
      ) : null}

      <ScrollView contentContainerStyle={styles.messages}>
        {messages.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun message dans ce groupe académique.
            </Text>
          </Card>
        ) : (
          messages.map((m) => (
            <Card key={m.id} style={styles.msgCard}>
              <Text style={{ color: colors.accentPrimary, fontSize: 12, fontWeight: "700" }}>
                {m.senderName}
              </Text>
              <Text style={{ color: colors.textMain, fontSize: 14 }}>{m.content}</Text>
            </Card>
          ))
        )}
      </ScrollView>

      <View style={[styles.composer, { backgroundColor: colors.bgSurface, borderTopColor: colors.borderSubtle }]}>
        <View style={{ flex: 1 }}>
          <Input
            placeholder="Votre message..."
            maxLength={1000}
            value={text}
            onChangeText={setText}
          />
        </View>
        <Button title="Envoyer" size="lg" loading={sending} onPress={sendMessage} />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  groupBar: { maxHeight: 52, paddingVertical: spacing.sm },
  messages: { padding: spacing.lg, gap: spacing.sm },
  msgCard: { gap: 2 },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    borderTopWidth: 1,
  },
});
