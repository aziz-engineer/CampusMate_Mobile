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
import { Megaphone } from "lucide-react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

export default function TeacherAnnouncementsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [isPinned, setIsPinned] = useState(true);
  const [publishing, setPublishing] = useState(false);

  const handlePublish = async () => {
    if (publishing) return;
    if (title.trim().length < 3) {
      Alert.alert("Validation", "Le titre de l'annonce doit contenir au moins 3 caractères.");
      return;
    }
    if (content.trim().length < 10) {
      Alert.alert(
        "Validation",
        "Le contenu de l'annonce doit contenir au moins 10 caractères."
      );
      return;
    }

    setPublishing(true);
    try {
      await apiPost("/api/social", {
        action: "create_post",
        postType: "announcement",
        title: title.trim(),
        content: content.trim(),
        isPinned,
      });
      setTitle("");
      setContent("");
      Alert.alert(
        "Annonce publiée (+20 pts)",
        "Votre annonce pédagogique est maintenant visible aux étudiants."
      );
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Publication impossible."
      );
    } finally {
      setPublishing(false);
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
          Annonces Pédagogiques
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Megaphone size={18} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Publier une annonce aux étudiants
            </Text>
          </View>

          <TextInput
            placeholder="Titre de l'annonce..."
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            value={title}
            onChangeText={setTitle}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <TextInput
            placeholder="Contenu de l'annonce (ex: report séance, consignes TP)..."
            placeholderTextColor={colors.textMuted}
            maxLength={1500}
            value={content}
            onChangeText={setContent}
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

          <Pressable
            onPress={() => setIsPinned((p) => !p)}
            style={styles.pinRow}
          >
            <View
              style={[
                styles.checkbox,
                {
                  borderColor: isPinned
                    ? colors.accentPrimary
                    : colors.borderSubtle,
                  backgroundColor: isPinned
                    ? colors.accentPrimary
                    : "transparent",
                },
              ]}
            />
            <Text style={{ color: colors.textMain, fontSize: 13 }}>
              Épingler cette annonce
            </Text>
          </Pressable>

          <Button
            title="Publier l'annonce (+20 pts)"
            size="md"
            loading={publishing}
            onPress={handlePublish}
          />
        </Card>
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
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 100,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
  pinRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
  },
});
