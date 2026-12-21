import React, { useEffect, useState } from "react";
import {
  Alert,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  CheckCircle2,
  ChevronRight,
  MapPin,
  ShieldCheck,
  X,
} from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { API_BASE_URL, apiGet } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface HousingListing {
  id: string;
  providerName?: string;
  title: string;
  description?: string;
  category?: string;
  generalLocation?: string;
  monthlyRentTnd?: number;
  distanceKm?: number;
  available?: boolean;
  amenities?: string[];
  leaseDuration?: string;
  includedExpenses?: string;
  photos?: string[];
  isVerifiedProvider?: boolean;
}

function resolvePhotoUrl(raw: string): string {
  if (raw.startsWith("http://") || raw.startsWith("https://")) return raw;
  return `${API_BASE_URL}${raw.startsWith("/") ? "" : "/"}${raw}`;
}

export default function HousingScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [listings, setListings] = useState<HousingListing[]>([]);
  const [selected, setSelected] = useState<HousingListing | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ listings?: HousingListing[] }>("/api/housing");
      setListings(res.listings ?? []);
    } catch {
      setListings([]);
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
          Logement Étudiant
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {listings.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucune offre de logement approuvée pour le moment.
            </Text>
          </Card>
        ) : (
          listings.map((item) => {
            const thumb = item.photos?.[0]
              ? resolvePhotoUrl(item.photos[0])
              : null;
            return (
              <Pressable key={item.id} onPress={() => setSelected(item)}>
                <Card padded={false} style={styles.card}>
                  {thumb ? (
                    <Image
                      source={{ uri: thumb }}
                      style={styles.thumb}
                      resizeMode="cover"
                    />
                  ) : null}
                  <View style={styles.cardBody}>
                    <View style={styles.rowBetween}>
                      <Badge
                        label={item.category || "Logement"}
                        tone="accent"
                      />
                      {item.monthlyRentTnd ? (
                        <Text
                          style={[
                            styles.price,
                            { color: colors.accentPrimary },
                          ]}
                        >
                          {item.monthlyRentTnd} TND/mois
                        </Text>
                      ) : null}
                    </View>

                    <Text style={[styles.title, { color: colors.textMain }]}>
                      {item.title}
                    </Text>

                    {item.generalLocation ? (
                      <View style={styles.locRow}>
                        <MapPin size={14} color={colors.textMuted} />
                        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                          {item.generalLocation}
                          {item.distanceKm !== undefined
                            ? ` • ${item.distanceKm} km du campus`
                            : ""}
                        </Text>
                      </View>
                    ) : null}

                    {item.description ? (
                      <Text
                        numberOfLines={2}
                        style={{ color: colors.textMuted, fontSize: 13 }}
                      >
                        {item.description}
                      </Text>
                    ) : null}

                    <View style={styles.viewMoreRow}>
                      <Text
                        style={{
                          color: colors.accentPrimary,
                          fontSize: 12,
                          fontWeight: "700",
                        }}
                      >
                        Voir photos & détails ({item.photos?.length ?? 0})
                      </Text>
                      <ChevronRight size={15} color={colors.accentPrimary} />
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })
        )}
      </ScrollView>

      {/* Full Housing Detail Modal with Photo Gallery */}
      <Modal
        visible={Boolean(selected)}
        animationType="slide"
        onRequestClose={() => setSelected(null)}
      >
        <SafeAreaView
          edges={["top", "bottom"]}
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
            <Text
              numberOfLines={1}
              style={[styles.headerTitle, { color: colors.textMain, flex: 1 }]}
            >
              {selected?.title ?? "Détails du logement"}
            </Text>
            <Pressable onPress={() => setSelected(null)} hitSlop={8}>
              <X size={22} color={colors.textMain} />
            </Pressable>
          </View>

          {selected ? (
            <ScrollView contentContainerStyle={styles.detailContent}>
              {/* Photo Gallery */}
              {selected.photos && selected.photos.length > 0 ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: spacing.sm }}
                >
                  {selected.photos.map((p, idx) => (
                    <Image
                      key={`${p}-${idx}`}
                      source={{ uri: resolvePhotoUrl(p) }}
                      style={styles.galleryImg}
                      resizeMode="cover"
                    />
                  ))}
                </ScrollView>
              ) : (
                <Card muted>
                  <Text style={{ color: colors.textMuted, fontSize: 13 }}>
                    Aucune photo fournie par le propriétaire.
                  </Text>
                </Card>
              )}

              <Card style={styles.detailCard}>
                <View style={styles.rowBetween}>
                  <Badge
                    label={selected.category || "Logement"}
                    tone="accent"
                  />
                  {selected.monthlyRentTnd ? (
                    <Text
                      style={[
                        styles.detailPrice,
                        { color: colors.accentPrimary },
                      ]}
                    >
                      {selected.monthlyRentTnd} TND / mois
                    </Text>
                  ) : null}
                </View>

                <Text style={[styles.detailTitle, { color: colors.textMain }]}>
                  {selected.title}
                </Text>

                {selected.generalLocation ? (
                  <View style={styles.locRow}>
                    <MapPin size={15} color={colors.textMuted} />
                    <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                      {selected.generalLocation}
                      {selected.distanceKm !== undefined
                        ? ` (${selected.distanceKm} km du campus)`
                        : ""}
                    </Text>
                  </View>
                ) : null}

                <View style={styles.badgesRow}>
                  {selected.isVerifiedProvider ? (
                    <View style={styles.locRow}>
                      <ShieldCheck size={14} color={colors.success} />
                      <Text
                        style={{
                          color: colors.success,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        Bailleur vérifié
                      </Text>
                    </View>
                  ) : null}
                  {selected.available !== false ? (
                    <View style={styles.locRow}>
                      <CheckCircle2 size={14} color={colors.accentPrimary} />
                      <Text
                        style={{
                          color: colors.accentPrimary,
                          fontSize: 12,
                          fontWeight: "600",
                        }}
                      >
                        Disponible
                      </Text>
                    </View>
                  ) : null}
                </View>

                {selected.description ? (
                  <Text
                    style={{
                      color: colors.textSecondary,
                      fontSize: 14,
                      lineHeight: 20,
                    }}
                  >
                    {selected.description}
                  </Text>
                ) : null}
              </Card>

              {selected.amenities && selected.amenities.length > 0 ? (
                <Card style={styles.detailCard}>
                  <Text style={[styles.subTitle, { color: colors.textMain }]}>
                    Équipements inclus
                  </Text>
                  <View style={styles.pillsWrap}>
                    {selected.amenities.map((am) => (
                      <Badge key={am} label={am} tone="neutral" />
                    ))}
                  </View>
                </Card>
              ) : null}

              <Card style={styles.detailCard}>
                <Text style={[styles.subTitle, { color: colors.textMain }]}>
                  Conditions & Bailleur
                </Text>
                {selected.providerName ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    Propriétaire : {selected.providerName}
                  </Text>
                ) : null}
                {selected.leaseDuration ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    Durée du bail : {selected.leaseDuration}
                  </Text>
                ) : null}
                {selected.includedExpenses ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    Charges incluses : {selected.includedExpenses}
                  </Text>
                ) : null}
              </Card>

              <Button
                title="Contacter le propriétaire"
                size="lg"
                onPress={() => {
                  Alert.alert(
                    "Demande envoyée",
                    `Votre message pour « ${selected.title} » a été transmis à ${selected.providerName || "l'annonceur"}.`
                  );
                }}
              />
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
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
    gap: spacing.sm,
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  content: { padding: spacing.lg, gap: spacing.md },
  card: { overflow: "hidden" },
  thumb: { width: "100%", height: 170 },
  cardBody: { padding: spacing.lg, gap: spacing.xs },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: { fontSize: 14, fontWeight: "700" },
  title: { fontSize: 16, fontWeight: "700" },
  locRow: { flexDirection: "row", alignItems: "center", gap: 4 },
  viewMoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: spacing.xs,
  },
  detailContent: { padding: spacing.lg, gap: spacing.md },
  galleryImg: {
    width: 300,
    height: 210,
    borderRadius: radii.card,
  },
  detailCard: { gap: spacing.sm },
  detailPrice: { fontSize: 16, fontWeight: "800" },
  detailTitle: { fontSize: 19, fontWeight: "700" },
  badgesRow: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  subTitle: { fontSize: 15, fontWeight: "700" },
  pillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
});
