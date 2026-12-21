import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useAuth } from "../../src/context/AuthContext";
import { apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface ClubProfile {
  id: string;
  name: string;
  category: string;
  description?: string;
  memberIds: string[];
  upcomingActivity?: string;
}

export default function ClubsScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const [clubs, setClubs] = useState<ClubProfile[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ clubs?: ClubProfile[] }>("/api/clubs");
      setClubs(res.clubs ?? []);
    } catch {
      setClubs([]);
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

  const toggleJoin = async (clubId: string) => {
    try {
      const res = await apiPost<{ club: ClubProfile }>("/api/clubs", {
        action: "toggle_membership",
        clubId,
      });
      setClubs((prev) => prev.map((c) => (c.id === clubId ? res.club : c)));
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Clubs Étudiants</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {clubs.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun club disponible pour le moment.
            </Text>
          </Card>
        ) : (
          clubs.map((club) => {
            const isMember = user ? club.memberIds.includes(user.id) : false;
            return (
              <Card key={club.id} style={styles.card}>
                <View style={styles.rowBetween}>
                  <Badge label={club.category} tone="accent" />
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {club.memberIds.length} membres
                  </Text>
                </View>
                <Text style={[styles.title, { color: colors.textMain }]}>{club.name}</Text>
                {club.description ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    {club.description}
                  </Text>
                ) : null}
                <Button
                  title={isMember ? "Quitter le club" : "Rejoindre"}
                  variant={isMember ? "secondary" : "primary"}
                  size="sm"
                  onPress={() => toggleJoin(club.id)}
                />
              </Card>
            );
          })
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
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
});
