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

interface OrgApplication {
  id: string;
  studentName: string;
  offerTitle: string;
  motivationLetter: string;
  status: string;
}

export default function OrgApplicationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [applications, setApplications] = useState<OrgApplication[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ applications?: OrgApplication[] }>(
        "/api/internships"
      );
      setApplications(res.applications ?? []);
    } catch {
      setApplications([]);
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

  const updateStatus = async (
    applicationId: string,
    status: "interview_requested" | "accepted" | "rejected"
  ) => {
    try {
      await apiPatch("/api/internships", {
        action: "update_application",
        applicationId,
        status,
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
          Candidatures Reçues
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {applications.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucune candidature reçue. Les candidatures soumises à vos offres
              apparaîtront ici.
            </Text>
          </Card>
        ) : (
          applications.map((app) => (
            <Card key={app.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: colors.textMain }]}>
                  {app.studentName}
                </Text>
                <Badge label={app.status} tone="accent" />
              </View>
              <Text style={{ color: colors.accentPrimary, fontSize: 13 }}>
                {app.offerTitle}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {app.motivationLetter}
              </Text>
              <View style={styles.rowGap}>
                <Button
                  title="Entretien"
                  variant="secondary"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() =>
                    void updateStatus(app.id, "interview_requested")
                  }
                />
                <Button
                  title="Accepter"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => void updateStatus(app.id, "accepted")}
                />
                <Button
                  title="Refuser"
                  variant="danger"
                  size="sm"
                  style={{ flex: 1 }}
                  onPress={() => void updateStatus(app.id, "rejected")}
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
  rowGap: { flexDirection: "row", gap: spacing.xs },
  title: { fontSize: 16, fontWeight: "700" },
});
