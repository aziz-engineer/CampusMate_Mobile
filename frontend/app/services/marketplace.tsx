import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Search } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useLocale } from "../../src/context/LocaleContext";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface MarketplaceItem {
  id: string;
  title: string;
  description: string;
  priceTnd: number;
  category: string;
  sellerName: string;
  condition?: string;
}

const CATEGORIES = [
  { id: "all", label: "Toutes" },
  { id: "textbooks", label: "Manuels & Livres" },
  { id: "calculators", label: "Calculatrices" },
  { id: "electronics", label: "Électronique" },
  { id: "other", label: "Autre" },
];

export default function MarketplaceScreen() {
  const { colors } = useTheme();
  const { t } = useLocale();
  const router = useRouter();

  const [items, setItems] = useState<MarketplaceItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [catFilter, setCatFilter] = useState("all");

  const [title, setTitle] = useState("");
  const [priceTnd, setPriceTnd] = useState("20");
  const [newCat, setNewCat] = useState("textbooks");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ marketplace?: MarketplaceItem[] }>(
        "/api/community"
      );
      setItems(res.marketplace ?? []);
    } catch {
      setItems([]);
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

  const handlePublish = async () => {
    if (submitting) return;
    if (title.trim().length < 3) {
      Alert.alert("Validation", "Le titre doit contenir au moins 3 caractères.");
      return;
    }
    const numericPrice = Number(priceTnd);
    if (!priceTnd.trim() || Number.isNaN(numericPrice) || numericPrice < 0) {
      Alert.alert("Validation", "Veuillez saisir un prix valide en TND.");
      return;
    }
    if (description.trim().length < 5) {
      Alert.alert("Validation", "La description doit contenir au moins 5 caractères.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await apiPost<{ pendingModeration?: boolean }>(
        "/api/community",
        {
          module: "marketplace",
          title: title.trim(),
          priceTnd: Number(priceTnd) || 0,
          category: newCat,
          description: description.trim(),
        }
      );
      setTitle("");
      setDescription("");
      Alert.alert(
        "Marketplace",
        res.pendingModeration
          ? "Annonce soumise ! Elle sera visible après validation."
          : "Annonce publiée sur le Marketplace !"
      );
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Publication impossible."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = items.filter((item) => {
    const matchCat = catFilter === "all" || item.category === catFilter;
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      item.title.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q);
    return matchCat && matchSearch;
  });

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
          title={t.marketplace.back}
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
        />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>
          {t.marketplace.header}
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Publish Card */}
        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            {t.marketplace.publishCard}
          </Text>

          <View style={styles.rowGap}>
            <TextInput
              placeholder={t.marketplace.titlePlaceholder}
              placeholderTextColor={colors.textMuted}
              value={title}
              onChangeText={setTitle}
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
              placeholder={t.marketplace.pricePlaceholder}
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              maxLength={7}
              value={priceTnd}
              onChangeText={(txt) => setPriceTnd(txt.replace(/[^0-9.]/g, ""))}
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

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {CATEGORIES.filter((c) => c.id !== "all").map((c) => {
              const active = newCat === c.id;
              return (
                <Pressable
                  key={c.id}
                  onPress={() => setNewCat(c.id)}
                  style={[
                    styles.pill,
                    {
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
                      color: active ? colors.accentPrimary : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {c.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TextInput
            placeholder={t.marketplace.descPlaceholder}
            placeholderTextColor={colors.textMuted}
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
            title={t.marketplace.publishBtn}
            size="md"
            loading={submitting}
            onPress={handlePublish}
          />
        </Card>

        {/* Search & Filter */}
        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Search size={15} color={colors.textMuted} />
          <TextInput
            placeholder={t.marketplace.searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            value={search}
            onChangeText={setSearch}
            style={[styles.searchInput, { color: colors.textMain }]}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: spacing.xs }}
        >
          {CATEGORIES.map((c) => {
            const active = catFilter === c.id;
            return (
              <Pressable
                key={c.id}
                onPress={() => setCatFilter(c.id)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active
                      ? colors.textMain
                      : colors.bgSurface,
                    borderColor: active
                      ? colors.textMain
                      : colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.bgSurface : colors.textSecondary,
                    fontSize: 12,
                    fontWeight: "600",
                  }}
                >
                  {c.id === "all" ? t.marketplace.allCategories : c.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Listings */}
        {filtered.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              {t.marketplace.empty}
            </Text>
          </Card>
        ) : (
          filtered.map((item) => (
            <Card key={item.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Badge label={item.category} tone="accent" />
                <Text
                  style={{
                    color: colors.accentPrimary,
                    fontSize: 15,
                    fontWeight: "700",
                  }}
                >
                  {item.priceTnd} TND
                </Text>
              </View>
              <Text style={[styles.itemTitle, { color: colors.textMain }]}>
                {item.title}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {item.description}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {t.marketplace.seller} : {item.sellerName}
                {item.condition ? ` • ${item.condition}` : ""}
              </Text>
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
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 62,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  searchBox: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    gap: 6,
  },
  searchInput: { flex: 1, fontSize: 13, height: "100%" },
  itemTitle: { fontSize: 16, fontWeight: "700" },
});
