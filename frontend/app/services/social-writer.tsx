import React, { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { PenTool } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useLocale } from "../../src/context/LocaleContext";
import { ApiError, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

type PlatformKey = "linkedin" | "instagram" | "facebook";

interface GeneratedPost {
  platform: string;
  content: string;
}

export default function SocialWriterScreen() {
  const { colors } = useTheme();
  const { locale } = useLocale();
  const router = useRouter();

  const [idea, setIdea] = useState("");
  const [attachedTitle, setAttachedTitle] = useState("");
  const [platforms, setPlatforms] = useState<PlatformKey[]>([
    "linkedin",
    "instagram",
  ]);
  const [results, setResults] = useState<GeneratedPost[]>([]);
  const [generating, setGenerating] = useState(false);

  const togglePlatform = (p: PlatformKey) => {
    setPlatforms((prev) =>
      prev.includes(p) ? prev.filter((x) => x !== p) : [...prev, p]
    );
  };

  const handleGenerate = async () => {
    if (generating) return;
    if (idea.trim().length < 8) {
      Alert.alert(
        "Validation",
        "Décrivez votre idée, projet ou stage (min 8 caractères)."
      );
      return;
    }
    if (platforms.length === 0) {
      Alert.alert(
        "Validation",
        "Sélectionnez au moins une plateforme (LinkedIn, Instagram ou Facebook)."
      );
      return;
    }
    setGenerating(true);
    try {
      const res = await apiPost<{
        posts?: GeneratedPost[];
        linkedin?: string;
        instagram?: string;
        facebook?: string;
      }>("/api/ai/launchpad", {
        action: "generate_social_posts",
        locale,
        idea: idea.trim(),
        attachedTitle: attachedTitle.trim() || undefined,
        platforms,
      });
      if (Array.isArray(res.posts)) {
        setResults(res.posts);
      } else {
        const list: GeneratedPost[] = [];
        if (res.linkedin) list.push({ platform: "LinkedIn", content: res.linkedin });
        if (res.instagram) list.push({ platform: "Instagram", content: res.instagram });
        if (res.facebook) list.push({ platform: "Facebook", content: res.facebook });
        setResults(list);
      }
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Génération impossible."
      );
    } finally {
      setGenerating(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <Button
          title="Retour"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
        />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>
          Social Posts Writer IA
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <PenTool size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Rédacteur de Posts IA
            </Text>
          </View>

          <TextInput
            placeholder="Votre idée, projet, stage ou certificat..."
            placeholderTextColor={colors.textMuted}
            maxLength={1200}
            value={idea}
            onChangeText={setIdea}
            multiline
            style={[
              styles.textarea,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <TextInput
            placeholder="Nom du projet / certificat (optionnel)"
            placeholderTextColor={colors.textMuted}
            maxLength={200}
            value={attachedTitle}
            onChangeText={setAttachedTitle}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <View style={styles.pillsRow}>
            {(["linkedin", "instagram", "facebook"] as const).map((p) => {
              const active = platforms.includes(p);
              return (
                <Pressable
                  key={p}
                  onPress={() => togglePlatform(p)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: active
                        ? colors.accentPrimary
                        : colors.bgMuted,
                      borderColor: active
                        ? colors.accentPrimary
                        : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active ? "#FFFFFF" : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {p.charAt(0).toUpperCase() + p.slice(1)}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Button
            title="Générer mes publications IA"
            size="md"
            loading={generating}
            onPress={handleGenerate}
          />
        </Card>

        {results.map((r, i) => (
          <Card key={`${r.platform}-${i}`} style={styles.card}>
            <Badge label={r.platform} tone="accent" />
            <Text style={{ color: colors.textMain, fontSize: 13, lineHeight: 20 }}>
              {r.content}
            </Text>
          </Card>
        ))}
      </ScrollView>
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
  content: { padding: spacing.lg, gap: spacing.md },
  card: { gap: spacing.sm },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  pillsRow: { flexDirection: "row", gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 80,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
