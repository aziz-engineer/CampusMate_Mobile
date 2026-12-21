import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  AlertTriangle,
  Building2,
  ShieldCheck,
  Users,
} from "lucide-react-native";
import { Badge } from "../ui/Badge";
import { Card } from "../ui/Card";
import { apiGet } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface AuditLog {
  id: string;
  actorName: string;
  action: string;
  details?: string;
  createdAt?: string;
}

export function AdminDashboardView() {
  const { colors } = useTheme();
  const router = useRouter();

  const [counts, setCounts] = useState({
    institutions: 0,
    users: 0,
    organizations: 0,
    reports: 0,
  });
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{
        institutions?: unknown[];
        users?: unknown[];
        organizations?: unknown[];
        reports?: Array<{ status?: string }>;
        auditLogs?: AuditLog[];
      }>("/api/admin");
      setCounts({
        institutions: res.institutions?.length ?? 0,
        users: res.users?.length ?? 0,
        organizations: res.organizations?.length ?? 0,
        reports:
          res.reports?.filter((r) => r.status !== "resolved").length ?? 0,
      });
      setAuditLogs((res.auditLogs ?? []).slice(0, 5));
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      <Card style={styles.heroCard}>
        <Badge label="Gouvernance Plateforme Multi-Tenant" tone="accent" />
        <Text style={[styles.heroTitle, { color: colors.textMain }]}>
          Super Administration CampusMate
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Supervision des universités, comptes, organisations et journaux
          d&apos;audit.
        </Text>
      </Card>

      {/* 4 Stats Grid */}
      <View style={styles.statsGrid}>
        <Pressable
          style={styles.statWrap}
          onPress={() => router.push("/services/admin-tenants")}
        >
          <Card style={styles.statCard}>
            <Building2 size={16} color={colors.accentPrimary} />
            <Text style={[styles.statNum, { color: colors.textMain }]}>
              {counts.institutions}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Universités
            </Text>
          </Card>
        </Pressable>

        <Pressable
          style={styles.statWrap}
          onPress={() => router.push("/services/admin-users")}
        >
          <Card style={styles.statCard}>
            <Users size={16} color={colors.accentPrimary} />
            <Text style={[styles.statNum, { color: colors.textMain }]}>
              {counts.users}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Comptes plateforme
            </Text>
          </Card>
        </Pressable>

        <Pressable
          style={styles.statWrap}
          onPress={() => router.push("/services/admin-orgs")}
        >
          <Card style={styles.statCard}>
            <ShieldCheck size={16} color={colors.success} />
            <Text style={[styles.statNum, { color: colors.textMain }]}>
              {counts.organizations}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Organisations
            </Text>
          </Card>
        </Pressable>

        <Pressable
          style={styles.statWrap}
          onPress={() => router.push("/services/admin-reports")}
        >
          <Card style={styles.statCard}>
            <AlertTriangle size={16} color={colors.warning} />
            <Text style={[styles.statNum, { color: colors.warning }]}>
              {counts.reports}
            </Text>
            <Text style={{ color: colors.textMuted, fontSize: 11 }}>
              Signalements ouverts
            </Text>
          </Card>
        </Pressable>
      </View>

      {/* Audit Logs Preview */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Derniers événements d&apos;audit
          </Text>
          <Pressable onPress={() => router.push("/services/admin-audit")}>
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Voir tout →
            </Text>
          </Pressable>
        </View>

        {auditLogs.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Aucun événement récent.
          </Text>
        ) : (
          auditLogs.map((log) => (
            <View
              key={log.id}
              style={[
                styles.subRow,
                {
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "700",
                  }}
                >
                  {log.action}
                </Text>
                <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                  {log.actorName} {log.details ? `• ${log.details}` : ""}
                </Text>
              </View>
            </View>
          ))
        )}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  heroCard: { gap: spacing.sm },
  heroTitle: { fontSize: 20, fontWeight: "800" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  statWrap: { width: "48.5%" },
  statCard: { gap: 4 },
  statNum: { fontSize: 22, fontWeight: "800" },
  card: { gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  subRow: {
    padding: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
  },
});
