import React, { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { ScreenHeader } from "../../src/components/ui/ScreenHeader";
import { ApiError, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

type RagScope = "university_assistant" | "learning";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
}

export default function AiScreen() {
  const { colors } = useTheme();
  const [scope, setScope] = useState<RagScope>("university_assistant");
  const [prompt, setPrompt] = useState("");
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Bonjour ! Je suis l'assistant IA CampusMate. Posez-moi une question sur vos cours, révisions ou démarches universitaires.",
    },
  ]);

  const sendPrompt = async () => {
    const text = prompt.trim();
    if (sending) return;
    if (text.length < 2) {
      Alert.alert(
        "Validation",
        "Votre question doit contenir au moins 2 caractères."
      );
      return;
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };
    setMessages((prev) => [...prev, userMsg]);
    setPrompt("");
    setSending(true);

    try {
      const res = await apiPost<{ answer?: string }>("/api/ai/rag", {
        question: text,
        scope,
        locale: "fr",
      });
      const reply =
        res.answer || "Information non disponible dans les sources autorisées.";
      setMessages((prev) => [
        ...prev,
        { id: `a-${Date.now()}`, role: "assistant", content: reply },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: "assistant",
          content:
            err instanceof ApiError
              ? err.message
              : "Erreur de connexion avec l'assistant IA.",
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <ScreenHeader title="Assistant IA" subtitle="RAG Officiel & Cours" />

      <View
        style={[
          styles.scopeBar,
          { borderBottomColor: colors.borderSubtle },
        ]}
      >
        <Pressable
          onPress={() => setScope("university_assistant")}
          style={[
            styles.scopePill,
            {
              backgroundColor:
                scope === "university_assistant"
                  ? colors.accentSoft
                  : colors.bgMuted,
              borderColor:
                scope === "university_assistant"
                  ? colors.accentPrimary
                  : colors.borderSubtle,
            },
          ]}
        >
          <Text
            style={{
              color:
                scope === "university_assistant"
                  ? colors.accentPrimary
                  : colors.textSecondary,
              fontSize: 12,
              fontWeight: "600",
            }}
          >
            RAG Université
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setScope("learning")}
          style={[
            styles.scopePill,
            {
              backgroundColor:
                scope === "learning" ? colors.accentSoft : colors.bgMuted,
              borderColor:
                scope === "learning"
                  ? colors.accentPrimary
                  : colors.borderSubtle,
            },
          ]}
        >
          <Text
            style={{
              color:
                scope === "learning"
                  ? colors.accentPrimary
                  : colors.textSecondary,
              fontSize: 12,
              fontWeight: "600",
            }}
          >
            Mes Cours
          </Text>
        </Pressable>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.messages}>
          {messages.map((msg) => (
            <Card
              key={msg.id}
              muted={msg.role === "user"}
              style={[
                styles.bubble,
                msg.role === "user"
                  ? { alignSelf: "flex-end", borderColor: colors.accentPrimary }
                  : { alignSelf: "flex-start" },
              ]}
            >
              <Text
                style={{
                  color: colors.textMuted,
                  fontSize: 11,
                  fontWeight: "600",
                }}
              >
                {msg.role === "user" ? "Vous" : "CampusMate AI"}
              </Text>
              <Text style={{ color: colors.textMain, fontSize: 14 }}>
                {msg.content}
              </Text>
            </Card>
          ))}
        </ScrollView>

        <View
          style={[
            styles.composer,
            {
              backgroundColor: colors.bgSurface,
              borderTopColor: colors.borderSubtle,
            },
          ]}
        >
          <View style={styles.inputBox}>
            <Input
              placeholder="Posez votre question..."
              maxLength={1500}
              value={prompt}
              onChangeText={setPrompt}
            />
          </View>
          <Button
            title="Envoyer"
            size="lg"
            loading={sending}
            onPress={sendPrompt}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scopeBar: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  scopePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  messages: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  bubble: {
    maxWidth: "88%",
    gap: 4,
  },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    padding: spacing.md,
    paddingBottom: 96,
    borderTopWidth: 1,
  },
  inputBox: {
    flex: 1,
  },
});
