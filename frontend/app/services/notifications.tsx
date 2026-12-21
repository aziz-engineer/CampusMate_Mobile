import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { apiGet } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface NotificationItem {
  id: string;
  title: string;
  message?: string;
  createdAt?: string;
}

export default function NotificationsScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ notifications?: NotificationItem[] }>("/api/notifications");
      setItems(res.notifications ?? []);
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

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>Notifications</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {items.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Vous êtes à jour — aucune notification.
            </Text>
          </Card>
        ) : (
          items.map((item) => (
            <Card key={item.id} style={styles.card}>
              <Text style={[styles.title, { color: colors.textMain }]}>{item.title}</Text>
              {item.message ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{item.message}</Text>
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
  title: { fontSize: 15, fontWeight: "600" },
});
