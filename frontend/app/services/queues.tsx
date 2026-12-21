import React, { useEffect, useState } from "react";
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

interface QueueService {
  id: string;
  name: string;
  description?: string;
  isOpen: boolean;
  lastIssuedNumber: number;
}

interface QueueTicket {
  id: string;
  queueId: string;
  serviceName: string;
  ticketCode: string;
  status: "waiting" | "called" | "done" | "cancelled";
}

export default function QueuesScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const [services, setServices] = useState<QueueService[]>([]);
  const [tickets, setTickets] = useState<QueueTicket[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const load = async () => {
    try {
      const res = await apiGet<{ services?: QueueService[]; tickets?: QueueTicket[] }>("/api/queues");
      setServices(res.services ?? []);
      setTickets(res.tickets ?? []);
    } catch {
      setServices([]);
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

  const joinQueue = async (queueId: string) => {
    setJoiningId(queueId);
    try {
      const res = await apiPost<{ ticket: QueueTicket; alreadyJoined?: boolean }>("/api/queues", {
        queueId,
      });
      Alert.alert(
        res.alreadyJoined ? "Ticket déjà actif" : "Ticket créé",
        `Votre numéro : ${res.ticket.ticketCode}`
      );
      await load();
    } catch (err) {
      Alert.alert("Erreur", err instanceof ApiError ? err.message : "Impossible de prendre un ticket.");
    } finally {
      setJoiningId(null);
    }
  };

  return (
    <SafeAreaView edges={["top"]} style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <View style={[styles.header, { borderBottomColor: colors.borderSubtle }]}>
        <Button title="Retour" variant="ghost" size="sm" onPress={() => router.back()} />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>File d&apos;attente</Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {tickets.length > 0 ? (
          <View style={{ gap: spacing.sm }}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Mes Tickets</Text>
            {tickets.map((tk) => (
              <Card key={tk.id} muted style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.title, { color: colors.accentPrimary }]}>{tk.ticketCode}</Text>
                  <Badge
                    label={tk.status === "called" ? "Appelé" : "En attente"}
                    tone={tk.status === "called" ? "success" : "warning"}
                  />
                </View>
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{tk.serviceName}</Text>
              </Card>
            ))}
          </View>
        ) : null}

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>Guichets disponibles</Text>
        {services.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun guichet configuré pour votre établissement.
            </Text>
          </Card>
        ) : (
          services.map((svc) => (
            <Card key={svc.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text style={[styles.title, { color: colors.textMain }]}>{svc.name}</Text>
                <Badge label={svc.isOpen ? "Ouvert" : "Fermé"} tone={svc.isOpen ? "success" : "danger"} />
              </View>
              {svc.description ? (
                <Text style={{ color: colors.textSecondary, fontSize: 13 }}>{svc.description}</Text>
              ) : null}
              <Button
                title="Prendre un ticket"
                size="sm"
                disabled={!svc.isOpen}
                loading={joiningId === svc.id}
                onPress={() => joinQueue(svc.id)}
              />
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
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  title: { fontSize: 16, fontWeight: "700" },
});
