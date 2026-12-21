import React, { useEffect, useState } from "react";
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Mail } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useAuth } from "../../src/context/AuthContext";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface SentDraft {
  id: string;
  recipient: string;
  subject: string;
  body: string;
  status: string;
  createdAt?: string;
}

type ContactTarget = "admin" | "teachers" | "clubs" | "housing";

const TARGET_CONFIG: Record<
  ContactTarget,
  {
    headerTitle: string;
    sectionTitle: string;
    recipients: Array<{ label: string; email: string }>;
  }
> = {
  admin: {
    headerTitle: "Contacter l'Administration",
    sectionTitle: "Nouveau message officiel",
    recipients: [
      { label: "Scolarité", email: "scolarite@isetb.rnu.tn" },
      { label: "Administration", email: "administration@isetb.rnu.tn" },
      { label: "Direction", email: "direction@isetb.rnu.tn" },
      { label: "Service Stages", email: "stages@isetb.rnu.tn" },
    ],
  },
  teachers: {
    headerTitle: "Contacter les Enseignants",
    sectionTitle: "Message à un enseignant",
    recipients: [
      { label: "Prof. Web & IA", email: "karim.trabelsi@isetb.rnu.tn" },
      { label: "Prof. Bases de Données", email: "db.ti@isetb.rnu.tn" },
      { label: "Prof. Réseaux", email: "reseaux.ti@isetb.rnu.tn" },
      { label: "Chef Département TI", email: "dept.ti@isetb.rnu.tn" },
    ],
  },
  clubs: {
    headerTitle: "Contacter les Clubs",
    sectionTitle: "Message à un club étudiant",
    recipients: [
      { label: "Club Info & IA", email: "club.ia@isetb.rnu.tn" },
      { label: "Club Robotique", email: "club.robotique@isetb.rnu.tn" },
      { label: "Club Entrepreneuriat", email: "club.startup@isetb.rnu.tn" },
      { label: "Bureau des Étudiants", email: "bde@isetb.rnu.tn" },
    ],
  },
  housing: {
    headerTitle: "Logement & Stages",
    sectionTitle: "Contacter un bailleur ou entreprise",
    recipients: [
      { label: "Résidence El Amal", email: "contact@residence-elamal.tn" },
      { label: "Immobilière Campus", email: "immo.campus@isetb.rnu.tn" },
      { label: "TechBéja (Stages)", email: "rh@techbeja.tn" },
      { label: "Cellule PFE", email: "pfe@isetb.rnu.tn" },
    ],
  },
};

export default function ContactScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ target?: string }>();

  const targetKey: ContactTarget =
    params.target === "teachers" ||
    params.target === "clubs" ||
    params.target === "housing"
      ? params.target
      : "admin";

  const config = TARGET_CONFIG[targetKey];

  const [recipientEmail, setRecipientEmail] = useState<string>(
    config.recipients[0].email
  );
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<SentDraft[]>([]);

  useEffect(() => {
    setRecipientEmail(config.recipients[0].email);
  }, [targetKey]);

  const loadHistory = async () => {
    try {
      const res = await apiGet<{ emailDrafts?: SentDraft[] }>(
        "/api/automations"
      );
      setHistory(res.emailDrafts ?? []);
    } catch {
      setHistory([]);
    }
  };

  useEffect(() => {
    void loadHistory();
  }, []);

  const validate = () => {
    if (subject.trim().length < 3) {
      Alert.alert("Validation", "L'objet doit contenir au moins 3 caractères.");
      return false;
    }
    if (message.trim().length < 10) {
      Alert.alert(
        "Validation",
        "Le message doit contenir au moins 10 caractères."
      );
      return false;
    }
    return true;
  };

  const handleSendPlatform = async () => {
    if (!validate() || sending) return;
    setSending(true);
    try {
      await apiPost("/api/automations", {
        entity: "email_draft",
        action: "create",
        recipient: recipientEmail,
        subject: subject.trim(),
        body: `De : ${user?.fullName ?? "Étudiant"} (${user?.email ?? ""})\n\n${message.trim()}`,
      });
      setSubject("");
      setMessage("");
      Alert.alert(
        "Message envoyé",
        `Votre demande a été transmise à ${recipientEmail}.`
      );
      await loadHistory();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Envoi impossible."
      );
    } finally {
      setSending(false);
    }
  };

  const handleOpenEmailApp = () => {
    if (!validate()) return;
    const url = `mailto:${encodeURIComponent(recipientEmail)}?subject=${encodeURIComponent(
      subject.trim()
    )}&body=${encodeURIComponent(
      `Bonjour,\n\n${message.trim()}\n\nCordialement,\n${user?.fullName ?? "Étudiant"}`
    )}`;
    void Linking.openURL(url);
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
        <Text
          numberOfLines={1}
          style={[styles.headerTitle, { color: colors.textMain, flex: 1, textAlign: "center" }]}
        >
          {config.headerTitle}
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Mail size={18} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              {config.sectionTitle}
            </Text>
          </View>

          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            Destinataire :
          </Text>
          <View style={styles.pillsWrap}>
            {config.recipients.map((r) => {
              const active = r.email === recipientEmail;
              return (
                <Pressable
                  key={r.email}
                  onPress={() => setRecipientEmail(r.email)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.bgMuted,
                      borderColor: active
                        ? colors.accentPrimary
                        : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    style={{
                      color: active
                        ? colors.accentPrimary
                        : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {r.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            placeholder="Objet du message..."
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            value={subject}
            onChangeText={setSubject}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <TextInput
            placeholder="Écrivez votre message détaillé..."
            placeholderTextColor={colors.textMuted}
            maxLength={1200}
            value={message}
            onChangeText={setMessage}
            multiline
            style={[
              styles.textarea,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <View style={styles.rowGap}>
            <Button
              title="Envoyer"
              size="md"
              style={{ flex: 1 }}
              loading={sending}
              onPress={handleSendPlatform}
            />
            <Button
              title="Envoyer par Email"
              variant="secondary"
              size="md"
              style={{ flex: 1 }}
              disabled={sending}
              onPress={handleOpenEmailApp}
            />
          </View>
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Messages envoyés ({history.length})
        </Text>

        {history.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucun message envoyé pour le moment.
            </Text>
          </Card>
        ) : (
          history.map((item) => (
            <Card key={item.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <Text
                  numberOfLines={1}
                  style={{
                    color: colors.textMain,
                    fontSize: 14,
                    fontWeight: "700",
                    flex: 1,
                  }}
                >
                  {item.subject}
                </Text>
                <Badge label="Envoyé" tone="success" />
              </View>
              <Text style={{ color: colors.accentPrimary, fontSize: 12 }}>
                À : {item.recipient}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {item.body}
              </Text>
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
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  pillsWrap: { flexDirection: "row", flexWrap: "wrap", gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 100,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
