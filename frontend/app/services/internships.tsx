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

interface InternshipOffer {
  id: string;
  title: string;
  companyName?: string;
  internshipType?: string;
  location?: string;
  description?: string;
}

export default function InternshipsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [offers, setOffers] = useState<InternshipOffer[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ offers?: InternshipOffer[] }>("/api/internships");
      setOffers(res.offers ?? []);
    } catch {
      setOffers([]);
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
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Stages & PFE</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {offers.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucune offre de stage publiée pour le moment.
            </Text>
          </Card>
        ) : (
          offers.map((offer) => (
            <Card key={offer.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Badge label={(offer.internshipType || "stage").toUpperCase()} tone="accent" />
                {offer.location ? (
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>{offer.location}</Text>
                ) : null}
              </View>
              <Text style={[styles.title, { color: colors.textMain }]}>{offer.title}</Text>
              {offer.companyName ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13, fontWeight: "600" }}>
                  {offer.companyName}
                </Text>
              ) : null}
              {offer.description ? (
                <Text numberOfLines={3} style={{ color: colors.textMuted, fontSize: 13 }}>
                  {offer.description}
                </Text>
              ) : null}
            </Card>
          ))
        )}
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
  card: { gap: spacing.xs },
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
});
