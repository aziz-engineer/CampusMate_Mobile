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

interface PendingPost {
  id: string;
  module: string;
  title: string;
  authorName: string;
  summary: string;
}

interface ContentReport {
  id: string;
  targetType: string;
  reason: string;
  status: string;
}

export default function AdminReportsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [pendingPosts, setPendingPosts] = useState<PendingPost[]>([]);
  const [reports, setReports] = useState<ContentReport[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{
        pendingPosts?: PendingPost[];
        reports?: ContentReport[];
      }>("/api/admin");
      setPendingPosts(res.pendingPosts ?? []);
      setReports(res.reports ?? []);
    } catch {
      setPendingPosts([]);
      setReports([]);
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

  const moderatePost = async (
    post: PendingPost,
    decision: "approved" | "rejected"
  ) => {
    try {
      await apiPatch("/api/admin", {
        action: "moderate_post",
        module: post.module,
        id: post.id,
        decision,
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
          Signalements & Modération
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
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Publications en attente ({pendingPosts.length})
            </Text>
            <Badge label="Marketplace • Promos" tone="accent" />
          </View>
          {pendingPosts.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Toutes les publications ont été vérifiées.
            </Text>
          ) : (
            pendingPosts.map((p) => (
              <Card key={p.id} muted style={styles.card}>
                <Text style={[styles.title, { color: colors.textMain }]}>
                  {p.title}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  {p.authorName} • {p.summary}
                </Text>
                <View style={styles.rowGap}>
                  <Button
                    title="Approuver"
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => void moderatePost(p, "approved")}
                  />
                  <Button
                    title="Refuser"
                    variant="danger"
                    size="sm"
                    style={{ flex: 1 }}
                    onPress={() => void moderatePost(p, "rejected")}
                  />
                </View>
              </Card>
            ))
          )}
        </Card>

        <Card style={styles.card}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Signalements ({reports.length})
          </Text>
          {reports.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucun contenu signalé actuellement.
            </Text>
          ) : (
            reports.map((r) => (
              <Card key={r.id} muted style={styles.card}>
                <View style={styles.rowBetween}>
                  <Badge label={r.targetType} tone="warning" />
                  <Badge label={r.status} tone="neutral" />
                </View>
                <Text style={{ color: colors.textMain, fontSize: 13 }}>
                  {r.reason}
                </Text>
              </Card>
            ))
          )}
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
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  title: { fontSize: 14, fontWeight: "700" },
});
