import React, { useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPatch } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface DirectoryUser {
  id: string;
  fullName: string;
  email: string;
  role: string;
  isVerified?: boolean;
  isDemoAccount?: boolean;
  approvalStatus?: "pending" | "approved" | "rejected";
}

export default function AdminUsersScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [users, setUsers] = useState<DirectoryUser[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      const res = await apiGet<{ users?: DirectoryUser[] }>("/api/admin");
      setUsers(res.users ?? []);
    } catch (err) {
      setUsers([]);
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de charger les comptes."
      );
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

  const handleDecision = async (userId: string, approve: boolean) => {
    setBusyId(userId);
    try {
      await apiPatch("/api/admin", {
        action: "verify_user",
        userId,
        isVerified: approve,
        approvalStatus: approve ? "approved" : "rejected",
      });
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Action impossible."
      );
    } finally {
      setBusyId(null);
    }
  };

  const pendingUsers = users.filter(
    (u) =>
      u.approvalStatus === "pending" ||
      (!u.isDemoAccount && !u.isVerified && u.approvalStatus !== "rejected")
  );

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button
          title="Retour"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
        />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>
          Validation Comptes
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          En attente ({pendingUsers.length})
        </Text>

        {error ? (
          <Card style={{ backgroundColor: colors.dangerSoft }}>
            <Text style={{ color: colors.danger, fontSize: 13 }}>{error}</Text>
          </Card>
        ) : null}

        {pendingUsers.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun compte en attente de validation.
            </Text>
          </Card>
        ) : (
          pendingUsers.map((u) => (
            <Card key={u.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: colors.textMain }]}>
                  {u.fullName}
                </Text>
                <Badge label={u.role} tone="warning" />
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {u.email}
              </Text>
              <View style={styles.actions}>
                <Button
                  title="Approuver"
                  size="sm"
                  style={{ flex: 1 }}
                  loading={busyId === u.id}
                  onPress={() => handleDecision(u.id, true)}
                />
                <Button
                  title="Refuser"
                  variant="danger"
                  size="sm"
                  style={{ flex: 1 }}
                  disabled={busyId === u.id}
                  onPress={() => handleDecision(u.id, false)}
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
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  card: { gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  title: { fontSize: 16, fontWeight: "700" },
  actions: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.xs },
});
