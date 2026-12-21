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

interface OrgItem {
  id: string;
  name: string;
  sector?: string;
  city?: string;
  contactEmail?: string;
  verificationStatus: string;
}

export default function AdminOrgsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [orgs, setOrgs] = useState<OrgItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ organizations?: OrgItem[] }>("/api/admin");
      setOrgs(res.organizations ?? []);
    } catch {
      setOrgs([]);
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

  const verifyOrg = async (orgId: string, verified: boolean) => {
    try {
      await apiPatch("/api/admin", {
        action: "verify_org",
        organizationId: orgId,
        verificationStatus: verified ? "verified" : "rejected",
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
          Organisations
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {orgs.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucune organisation enregistrée.
            </Text>
          </Card>
        ) : (
          orgs.map((o) => (
            <Card key={o.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: colors.textMain }]}>
                  {o.name}
                </Text>
                <Badge
                  label={o.verificationStatus}
                  tone={
                    o.verificationStatus === "verified" ? "success" : "warning"
                  }
                />
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {[o.sector, o.city, o.contactEmail].filter(Boolean).join(" • ")}
              </Text>
              <View style={styles.rowGap}>
                <Button
                  title="Vérifier"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => void verifyOrg(o.id, true)}
                />
                <Button
                  title="Rejeter"
                  variant="danger"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => void verifyOrg(o.id, false)}
                />
              </View>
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
  rowGap: { flexDirection: "row", gap: spacing.sm },
  title: { fontSize: 15, fontWeight: "700", flex: 1 },
});
