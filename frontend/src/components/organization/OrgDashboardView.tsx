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
import { Briefcase, ClipboardList, FileText, ShieldCheck } from "lucide-react-native";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { apiGet } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface OrgProfile {
  id: string;
  name: string;
  sector?: string;
  city?: string;
  verificationStatus?: string;
}

interface OrgOffer {
  id: string;
  title: string;
  internshipType: string;
  positionsCount?: number;
  status: string;
}

interface OrgApplication {
  id: string;
  studentName: string;
  offerTitle: string;
  status: string;
}

export function OrgDashboardView() {
  const { colors } = useTheme();
  const router = useRouter();

  const [org, setOrg] = useState<OrgProfile | null>(null);
  const [offers, setOffers] = useState<OrgOffer[]>([]);
  const [applications, setApplications] = useState<OrgApplication[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{
        organization?: OrgProfile | null;
        offers?: OrgOffer[];
        applications?: OrgApplication[];
      }>("/api/internships");
      setOrg(res.organization ?? null);
      setOffers(res.offers ?? []);
      setApplications(res.applications ?? []);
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

  const activeCount = offers.filter((o) => o.status === "published").length;
  const draftCount = offers.filter((o) => o.status === "draft").length;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Hero Card */}
      <Card style={styles.heroCard}>
        <View style={styles.rowBetween}>
          <View style={styles.rowCenter}>
            <ShieldCheck
              size={14}
              color={
                org?.verificationStatus === "verified"
                  ? colors.success
                  : colors.warning
              }
            />
            <Badge
              label={org?.verificationStatus || "pending"}
              tone={
                org?.verificationStatus === "verified" ? "success" : "warning"
              }
            />
          </View>
        </View>
        <Text style={[styles.heroTitle, { color: colors.textMain }]}>
          {org?.name || "Espace Entreprise"}
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          {[org?.sector, org?.city].filter(Boolean).join(" • ") ||
            "Partenaire CampusMate"}
        </Text>
        <Button
          title="+ Publier une offre de stage"
          size="md"
          onPress={() => router.push("/services/org-new-offer")}
        />
      </Card>

      {/* 3 Stats Cards */}
      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <Briefcase size={16} color={colors.accentPrimary} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {activeCount}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Offres actives
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <FileText size={16} color={colors.warning} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {draftCount}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Brouillons
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <ClipboardList size={16} color={colors.success} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {applications.length}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Candidatures
          </Text>
        </Card>
      </View>

      {/* Vos offres de stage */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Vos offres de stage
          </Text>
          <Pressable onPress={() => router.push("/services/org-offers")}>
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Tout voir →
            </Text>
          </Pressable>
        </View>
        {offers.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Aucune offre publiée pour le moment.
          </Text>
        ) : (
          offers.slice(0, 3).map((o) => (
            <View
              key={o.id}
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
                  numberOfLines={1}
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {o.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {o.internshipType} • {o.positionsCount ?? 1} poste(s)
                </Text>
              </View>
              <Badge
                label={o.status}
                tone={o.status === "published" ? "success" : "neutral"}
              />
            </View>
          ))
        )}
      </Card>

      {/* Candidatures récentes */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Candidatures récentes
          </Text>
          <Pressable onPress={() => router.push("/services/org-applications")}>
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Gérer →
            </Text>
          </Pressable>
        </View>
        {applications.length === 0 ? (
          <Text style={{ color: colors.textMuted, fontSize: 13 }}>
            Aucune candidature reçue pour le moment.
          </Text>
        ) : (
          applications.slice(0, 3).map((a) => (
            <View
              key={a.id}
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
                    fontWeight: "600",
                  }}
                >
                  {a.studentName}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {a.offerTitle}
                </Text>
              </View>
              <Badge label={a.status} tone="accent" />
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
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: 6 },
  statsRow: { flexDirection: "row", gap: spacing.sm },
  statCard: { flex: 1, gap: 4 },
  statNum: { fontSize: 22, fontWeight: "800" },
  card: { gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.sm,
  },
});
