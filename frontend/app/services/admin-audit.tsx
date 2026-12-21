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

interface AuditLog {
  id: string;
  actorName: string;
  action: string;
  resourceType?: string;
  details?: string;
  createdAt?: string;
}

export default function AdminAuditScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ auditLogs?: AuditLog[] }>("/api/admin");
      setLogs(res.auditLogs ?? []);
    } catch {
      setLogs([]);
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
          Journaux d&apos;Audit
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {logs.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun journal d&apos;audit enregistré.
            </Text>
          </Card>
        ) : (
          logs.map((log) => (
            <Card key={log.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Badge label={log.action} tone="accent" />
                {log.createdAt ? (
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {log.createdAt.slice(0, 10)}
                  </Text>
                ) : null}
              </View>
              <Text style={{ color: colors.textMain, fontSize: 13, fontWeight: "600" }}>
                {log.actorName}
              </Text>
              {log.details ? (
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  {log.details}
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
  card: { gap: 4 },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
});
