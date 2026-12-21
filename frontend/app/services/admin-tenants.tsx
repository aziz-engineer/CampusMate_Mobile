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
import { Building2 } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface Institution {
  id: string;
  code: string;
  name: string;
  city: string;
}

export default function AdminTenantsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [adding, setAdding] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ institutions?: Institution[] }>("/api/admin");
      setInstitutions(res.institutions ?? []);
    } catch {
      setInstitutions([]);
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

  const handleAdd = async () => {
    if (adding) return;
    if (code.trim().length < 2 || name.trim().length < 3 || city.trim().length < 2) {
      Alert.alert("Validation", "Code, nom et ville de l'université requis.");
      return;
    }
    setAdding(true);
    try {
      await apiPost("/api/admin", {
        action: "add_institution",
        code: code.trim().toUpperCase(),
        name: name.trim(),
        city: city.trim(),
      });
      setCode("");
      setName("");
      setCity("");
      Alert.alert("Tenant ajouté", "L'université a été créée avec succès.");
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Création impossible."
      );
    } finally {
      setAdding(false);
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
          Universités (Tenants)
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
            <Building2 size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Ajouter un tenant
            </Text>
          </View>
          <TextInput
            placeholder="Code (ex: ISET-SFAX)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="characters"
            value={code}
            onChangeText={setCode}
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
            placeholder="Nom de l'institution"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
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
            placeholder="Ville"
            placeholderTextColor={colors.textMuted}
            value={city}
            onChangeText={setCity}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
          <Button
            title="Ajouter un tenant"
            size="md"
            loading={adding}
            onPress={handleAdd}
          />
        </Card>

        {institutions.map((inst) => (
          <Card key={inst.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text style={[styles.instTitle, { color: colors.textMain }]}>
                {inst.name}
              </Text>
              <Badge label={inst.code} tone="accent" />
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {inst.city}
            </Text>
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
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  instTitle: { fontSize: 15, fontWeight: "700", flex: 1 },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
});
