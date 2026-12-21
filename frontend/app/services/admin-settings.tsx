import React, { useEffect, useState } from "react";
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Settings } from "lucide-react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPatch } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

export default function AdminSettingsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [allowPublicReg, setAllowPublicReg] = useState(true);
  const [requireOrgVerif, setRequireOrgVerif] = useState(true);
  const [enableCommunity, setEnableCommunity] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiGet<{
          platformSettings?: {
            allowPublicRegistration?: boolean;
            requireOrganizationVerification?: boolean;
            enableCommunityModules?: boolean;
          };
        }>("/api/admin");
        const s = res.platformSettings;
        if (s) {
          if (typeof s.allowPublicRegistration === "boolean") {
            setAllowPublicReg(s.allowPublicRegistration);
          }
          if (typeof s.requireOrganizationVerification === "boolean") {
            setRequireOrgVerif(s.requireOrganizationVerification);
          }
          if (typeof s.enableCommunityModules === "boolean") {
            setEnableCommunity(s.enableCommunityModules);
          }
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await apiPatch("/api/admin", {
        action: "update_settings",
        allowPublicRegistration: allowPublicReg,
        requireOrganizationVerification: requireOrgVerif,
        enableCommunityModules: enableCommunity,
      });
      Alert.alert("Configuration enregistrée", "Paramètres mis à jour.");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Sauvegarde impossible."
      );
    } finally {
      setSaving(false);
    }
  };

  const renderToggle = (label: string, val: boolean, onToggle: () => void) => (
    <Pressable onPress={onToggle} style={styles.toggleRow}>
      <View
        style={[
          styles.checkbox,
          {
            borderColor: val ? colors.accentPrimary : colors.borderSubtle,
            backgroundColor: val ? colors.accentPrimary : "transparent",
          },
        ]}
      />
      <Text style={{ color: colors.textMain, fontSize: 13, flex: 1 }}>
        {label}
      </Text>
    </Pressable>
  );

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
          Configuration Plateforme
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Settings size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Gouvernance Plateforme
            </Text>
          </View>

          {renderToggle(
            "Autoriser l'inscription publique des étudiants",
            allowPublicReg,
            () => setAllowPublicReg((v) => !v)
          )}
          {renderToggle(
            "Exiger la vérification des organisations avant publication",
            requireOrgVerif,
            () => setRequireOrgVerif((v) => !v)
          )}
          {renderToggle(
            "Activer les modules communautaires",
            enableCommunity,
            () => setEnableCommunity((v) => !v)
          )}

          <Button
            title="Enregistrer la configuration"
            size="md"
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
  card: { gap: spacing.md },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  toggleRow: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  checkbox: {
    width: 18,
    height: 18,
    borderRadius: 4,
    borderWidth: 2,
  },
});
