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
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

const TYPES = [
  { id: "pfe", label: "Stage PFE" },
  { id: "perfectionnement", label: "Perfectionnement" },
  { id: "initiation", label: "Initiation" },
  { id: "summer", label: "Stage d'été" },
] as const;

const MODES = [
  { id: "hybrid", label: "Hybride" },
  { id: "onsite", label: "Présentiel" },
  { id: "remote", label: "Remote" },
] as const;

export default function OrgNewOfferScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [title, setTitle] = useState("");
  const [internshipType, setInternshipType] = useState<
    "pfe" | "perfectionnement" | "initiation" | "summer"
  >("pfe");
  const [workMode, setWorkMode] = useState<"hybrid" | "onsite" | "remote">(
    "hybrid"
  );
  const [positionsCount, setPositionsCount] = useState("2");
  const [location, setLocation] = useState("Béja / Hybride");
  const [duration, setDuration] = useState("4 mois");
  const [deadline, setDeadline] = useState("2027-01-30");
  const [requiredLevel, setRequiredLevel] = useState("2ème / 3ème Année Licence");
  const [skillsText, setSkillsText] = useState("TypeScript, React, PostgreSQL");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handlePublish = async () => {
    if (submitting) return;
    if (title.trim().length < 4) {
      Alert.alert("Validation", "Le titre doit contenir au moins 4 caractères.");
      return;
    }
    const count = Number(positionsCount);
    if (Number.isNaN(count) || count < 1 || count > 50) {
      Alert.alert("Validation", "Nombre de postes entre 1 et 50.");
      return;
    }
    if (location.trim().length < 2 || duration.trim().length < 2) {
      Alert.alert("Validation", "Lieu et durée requis.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(deadline.trim())) {
      Alert.alert("Validation", "Date limite invalide (format YYYY-MM-DD).");
      return;
    }
    if (description.trim().length < 10) {
      Alert.alert(
        "Validation",
        "La description détaillée doit contenir au moins 10 caractères."
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiPost("/api/internships", {
        action: "create_offer",
        title: title.trim(),
        description: description.trim(),
        internshipType,
        workMode,
        positionsCount: count,
        location: location.trim(),
        duration: duration.trim(),
        deadline: deadline.trim(),
        requiredLevel: requiredLevel.trim() || "Licence",
        requiredSkills: skillsText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        status: "published",
      });
      Alert.alert("Offre publiée", "Votre offre de stage est visible aux étudiants.");
      router.replace("/services/org-offers");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Publication impossible."
      );
    } finally {
      setSubmitting(false);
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
          Publier une Offre de Stage
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <TextInput
            placeholder="Titre de l'offre (ex: Stage PFE Full-Stack)"
            placeholderTextColor={colors.textMuted}
            maxLength={160}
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

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {TYPES.map((t) => {
              const active = t.id === internshipType;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setInternshipType(t.id)}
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
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.rowGap}>
            {MODES.map((m) => {
              const active = m.id === workMode;
              return (
                <Pressable
                  key={m.id}
                  onPress={() => setWorkMode(m.id)}
                  style={[
                    styles.pill,
                    {
                      flex: 1,
                      alignItems: "center",
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.bgMuted,
                      borderColor: active
                        ? colors.accentPrimary
                        : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active
                        ? colors.accentPrimary
                        : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {m.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowGap}>
            <TextInput
              placeholder="Lieu"
              placeholderTextColor={colors.textMuted}
              value={location}
              onChangeText={setLocation}
              style={[
                styles.input,
                {
                  flex: 2,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
            <TextInput
              placeholder="Postes"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              maxLength={2}
              value={positionsCount}
              onChangeText={(txt) =>
                setPositionsCount(txt.replace(/[^0-9]/g, ""))
              }
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
          </View>

          <View style={styles.rowGap}>
            <TextInput
              placeholder="Durée (ex: 4 mois)"
              placeholderTextColor={colors.textMuted}
              value={duration}
              onChangeText={setDuration}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
            <TextInput
              placeholder="Limite (YYYY-MM-DD)"
              placeholderTextColor={colors.textMuted}
              maxLength={10}
              value={deadline}
              onChangeText={(txt) =>
                setDeadline(txt.replace(/[^0-9-]/g, ""))
              }
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
          </View>

          <TextInput
            placeholder="Niveau requis"
            placeholderTextColor={colors.textMuted}
            value={requiredLevel}
            onChangeText={setRequiredLevel}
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
            placeholder="Compétences requises (séparées par virgule)"
            placeholderTextColor={colors.textMuted}
            value={skillsText}
            onChangeText={setSkillsText}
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
            placeholder="Description détaillée de la mission..."
            placeholderTextColor={colors.textMuted}
            maxLength={3000}
            value={description}
            onChangeText={setDescription}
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

          <Button
            title="Publier l'offre"
            size="lg"
            loading={submitting}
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
  rowGap: { flexDirection: "row", gap: spacing.sm },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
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
    minHeight: 100,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
