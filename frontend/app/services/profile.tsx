import React, { useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { useAuth } from "../../src/context/AuthContext";
import { ApiError, apiPatch } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

export default function ProfileScreen() {
  const { user, refreshMe } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [bio, setBio] = useState("");
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    if (fullName.trim().length < 2) {
      Alert.alert(
        "Validation",
        "Le nom complet doit contenir au moins 2 caractères."
      );
      return;
    }
    setSaving(true);
    try {
      await apiPatch("/api/profile", {
        fullName: fullName.trim() || undefined,
        bio: bio.trim() || undefined,
      });
      await refreshMe();
      Alert.alert("Succès", "Profil mis à jour.");
    } catch (err) {
      Alert.alert("Erreur", err instanceof ApiError ? err.message : "Échec de sauvegarde.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Mon Profil</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <Input
            label="Nom complet"
            maxLength={120}
            value={fullName}
            onChangeText={setFullName}
            placeholder="Votre nom"
          />
          <Input
            label="Bio"
            maxLength={600}
            value={bio}
            onChangeText={setBio}
            placeholder="Parlez-nous de votre parcours..."
            multiline
          />
          <Button
            title="Enregistrer"
            size="lg"
            loading={saving}
            onPress={handleSave}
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
  card: { gap: spacing.lg },
});
