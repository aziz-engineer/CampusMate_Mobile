import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { apiGet } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

export default function AdminBusinessScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [summary, setSummary] = useState({
    confirmedArrTnd: 0,
    simulatedArrTnd: 0,
    usedSeats: 0,
    totalSeats: 0,
    activeLicenses: 0,
    quotesCount: 0,
  });

  const load = async () => {
    try {
      const res = await apiGet<{
        confirmedArrTnd?: number;
        simulatedArrTnd?: number;
        usedSeats?: number;
        totalSeats?: number;
        licenses?: unknown[];
        quotes?: unknown[];
      }>("/api/business");
      setSummary({
        confirmedArrTnd: res.confirmedArrTnd ?? 0,
        simulatedArrTnd: res.simulatedArrTnd ?? 0,
        usedSeats: res.usedSeats ?? 0,
        totalSeats: res.totalSeats ?? 0,
        activeLicenses: res.licenses?.length ?? 0,
        quotesCount: res.quotes?.length ?? 0,
      });
    } catch {
      // ignore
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
          Business Control Center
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
          <Badge label="Super Admin SaaS" tone="accent" />
          <Text style={[styles.title, { color: colors.textMain }]}>
            Pilotage Commercial & Licences
          </Text>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            Plans institutionnels, devis, licences universitaires et sponsoring.
          </Text>
        </Card>

        <View style={styles.grid}>
          <Card style={styles.statCard}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              ARR Confirmé
            </Text>
            <Text style={[styles.statVal, { color: colors.textMain }]}>
              {summary.confirmedArrTnd} TND
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              ARR Simulé
            </Text>
            <Text style={[styles.statVal, { color: colors.accentPrimary }]}>
              {summary.simulatedArrTnd} TND
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Sièges Licenciés
            </Text>
            <Text style={[styles.statVal, { color: colors.textMain }]}>
              {summary.usedSeats} / {summary.totalSeats}
            </Text>
          </Card>
          <Card style={styles.statCard}>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Licences Actives
            </Text>
            <Text style={[styles.statVal, { color: colors.textMain }]}>
              {summary.activeLicenses}
            </Text>
          </Card>
        </View>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Demandes de Devis ({summary.quotesCount})
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            {summary.quotesCount === 0
              ? "Aucune demande de devis enregistrée."
              : `${summary.quotesCount} devis institutionnels actifs.`}
          </Text>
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
  title: { fontSize: 18, fontWeight: "700" },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  statCard: { width: "48.5%", gap: 4 },
  statVal: { fontSize: 20, fontWeight: "800" },
});
