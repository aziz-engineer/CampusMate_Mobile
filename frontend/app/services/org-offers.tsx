import React, { useEffect, useState } from "react";
import {
  Alert,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPatch } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface OrgOffer {
  id: string;
  title: string;
  internshipType: string;
  location?: string;
  deadline?: string;
  status: "draft" | "published" | "closed";
}

export default function OrgOffersScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [offers, setOffers] = useState<OrgOffer[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ offers?: OrgOffer[] }>("/api/internships");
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

  const toggleStatus = async (offer: OrgOffer) => {
    const nextStatus = offer.status === "published" ? "closed" : "published";
    try {
      await apiPatch("/api/internships", {
        action: "update_offer_status",
        offerId: offer.id,
        status: nextStatus,
      });
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Action impossible."
      );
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
          Offres de Stage
        </Text>
        <Button
          title="+ Offre"
          size="sm"
          onPress={() => router.push("/services/org-new-offer")}
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {offers.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucune offre publiée. Créez votre première offre !
            </Text>
          </Card>
        ) : (
          offers.map((offer) => (
            <Card key={offer.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Badge
                  label={offer.status}
                  tone={offer.status === "published" ? "success" : "neutral"}
                />
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {offer.internshipType}
                </Text>
              </View>
              <Text style={[styles.title, { color: colors.textMain }]}>
                {offer.title}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {[offer.location, offer.deadline ? `Limite : ${offer.deadline}` : null]
                  .filter(Boolean)
                  .join(" • ")}
              </Text>
              <Button
                title={offer.status === "published" ? "Clôturer" : "Publier"}
                variant="secondary"
                size="sm"
                onPress={() => void toggleStatus(offer)}
              />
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
  card: { gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 15, fontWeight: "700" },
});
