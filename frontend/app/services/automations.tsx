import React, { useEffect, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Zap } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface AutomationItem {
  id: string;
  title: string;
  scheduleCronOrLabel?: string;
  status?: string;
}

const TEMPLATES = [
  {
    title: "Briefing matinal des cours et examens",
    desc: "Résumé quotidien des examens proches et devoirs prioritaires.",
  },
  {
    title: "Synthèse nouveau cours enseignant",
    desc: "Créer une fiche de révision dès qu'un support est publié.",
  },
  {
    title: "Veille stages et PFE ISET Béja",
    desc: "Vérifier les nouvelles offres correspondant aux compétences.",
  },
  {
    title: "Rappel échéance demande administrative",
    desc: "Suivre les demandes en cours et préparer une relance.",
  },
];

export default function AutomationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [automations, setAutomations] = useState<AutomationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ automations?: AutomationItem[] }>(
        "/api/automations"
      );
      setAutomations(res.automations ?? []);
    } catch {
      setAutomations([]);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const activateWorkflow = async (workflowName: string) => {
    if (busy) return;
    if (workflowName.trim().length < 3) {
      Alert.alert(
        "Validation",
        "Le nom du workflow doit contenir au moins 3 caractères."
      );
      return;
    }
    setBusy(true);
    try {
      await apiPost("/api/automations", {
        action: "create",
        title: workflowName.trim(),
        triggerType: "daily_schedule",
        scheduleCronOrLabel: "Chaque jour à 08:00 (Africa/Tunis)",
      });
      setName("");
      Alert.alert("Automation activée", workflowName);
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Activation impossible."
      );
    } finally {
      setBusy(false);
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
          Automation Center
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Zap size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Créer un workflow (Quotidien 08:00)
            </Text>
          </View>
          <View style={styles.rowGap}>
            <TextInput
              placeholder="Nom du workflow..."
              placeholderTextColor={colors.textMuted}
              maxLength={120}
              value={name}
              onChangeText={setName}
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
            <Button
              title="Activer"
              size="sm"
              loading={busy}
              onPress={() => void activateWorkflow(name)}
            />
          </View>
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Modèles prêts à l&apos;emploi
        </Text>

        {TEMPLATES.map((tpl) => (
          <Card key={tpl.title} style={styles.card}>
            <Text style={[styles.tplTitle, { color: colors.textMain }]}>
              {tpl.title}
            </Text>
            <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
              {tpl.desc}
            </Text>
            <Button
              title="Activer ce modèle"
              variant="secondary"
              size="sm"
              disabled={busy}
              onPress={() => void activateWorkflow(tpl.title)}
            />
          </Card>
        ))}

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Mes Automations ({automations.length})
        </Text>
        {automations.map((a) => (
          <Card key={a.id} muted style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.tplTitle, { color: colors.textMain }]}>
                {a.title}
              </Text>
              <Badge
                label={a.status === "paused" ? "Pause" : "Actif"}
                tone={a.status === "paused" ? "warning" : "success"}
              />
            </View>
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
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowGap: { flexDirection: "row", gap: spacing.sm, alignItems: "center" },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  tplTitle: { fontSize: 14, fontWeight: "700" },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
});
