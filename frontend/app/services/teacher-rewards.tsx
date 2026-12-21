import React, { useEffect, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Award, Gift, Star } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { apiGet } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { spacing } from "../../src/theme/tokens";

const REWARDS = [
  {
    id: "rew-coffee",
    title: "Bon Café & Buvette Campus",
    cost: 100,
    desc: "5 cafés offerts à l'espace enseignants du campus.",
  },
  {
    id: "rew-ai",
    title: "Accès CampusMate IA Pro Illimité",
    cost: 200,
    desc: "Génération illimitée de quiz, résumés et supports pédagogiques.",
  },
  {
    id: "rew-kit",
    title: "Kit Pédagogique & Clé USB 64 Go",
    cost: 350,
    desc: "Matériel offert par la direction pour les enseignants actifs.",
  },
  {
    id: "rew-cert",
    title: "Trophée & Certificat Enseignant Innovant",
    cost: 500,
    desc: "Reconnaissance officielle de l'ISET Béja.",
  },
];

export default function TeacherRewardsScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [earnedPoints, setEarnedPoints] = useState(0);
  const [spentPoints, setSpentPoints] = useState(0);
  const [claimedIds, setClaimedIds] = useState<string[]>([]);
  const [stats, setStats] = useState({ docs: 0, quizzes: 0 });

  useEffect(() => {
    void (async () => {
      try {
        const [cRes, qRes] = await Promise.all([
          apiGet<{ documents?: Array<{ id: string }> }>("/api/courses"),
          apiGet<{ quizzes?: Array<{ id: string }> }>("/api/ai/quiz"),
        ]);
        const docsCount = cRes.documents?.length ?? 0;
        const quizCount = qRes.quizzes?.length ?? 0;
        setStats({ docs: docsCount, quizzes: quizCount });
        setEarnedPoints(docsCount * 50 + quizCount * 40 + 60);
      } catch {
        setEarnedPoints(150);
      }
    })();
  }, []);

  const balance = Math.max(0, earnedPoints - spentPoints);

  const handleClaim = (reward: (typeof REWARDS)[number]) => {
    if (claimedIds.includes(reward.id)) {
      Alert.alert("Déjà obtenu", "Vous avez déjà réclamé ce cadeau.");
      return;
    }
    if (balance < reward.cost) {
      Alert.alert(
        "Points insuffisants",
        `Il vous faut ${reward.cost} pts (solde actuel : ${balance} pts). Publiez plus de cours ou quiz !`
      );
      return;
    }
    setSpentPoints((prev) => prev + reward.cost);
    setClaimedIds((prev) => [...prev, reward.id]);
    Alert.alert(
      "Cadeau débloqué !",
      `Félicitations ! Votre cadeau « ${reward.title} » a été validé.`
    );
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
          Points & Cadeaux Prof
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card
          style={[
            styles.heroCard,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.accentPrimary,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View>
              <Text
                style={{
                  color: colors.accentPrimary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                SOLDE ENSEIGNANT ACTIF
              </Text>
              <Text style={[styles.pointsValue, { color: colors.textMain }]}>
                {balance} Points
              </Text>
            </View>
            <Award size={36} color={colors.accentPrimary} />
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            • Support de cours publié : +50 pts{"\n"}• Quiz IA généré : +40 pts
            {"\n"}• Annonce / Réponse étudiant : +20 pts
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Activité détectée : {stats.docs} supports • {stats.quizzes} quiz
          </Text>
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Boutique Cadeaux Enseignant
        </Text>

        {REWARDS.map((rew) => {
          const claimed = claimedIds.includes(rew.id);
          return (
            <Card key={rew.id} style={styles.card}>
              <View style={styles.rowBetween}>
                <View style={[styles.rowCenter, { flex: 1 }]}>
                  <Gift size={16} color={colors.accentPrimary} />
                  <Text style={[styles.rewTitle, { color: colors.textMain }]}>
                    {rew.title}
                  </Text>
                </View>
                <Badge label={`${rew.cost} pts`} tone="accent" />
              </View>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {rew.desc}
              </Text>
              <Button
                title={claimed ? "Cadeau réclamé ✓" : "Échanger mes points"}
                variant={claimed ? "secondary" : "primary"}
                size="sm"
                disabled={claimed}
                onPress={() => handleClaim(rew)}
              />
            </Card>
          );
        })}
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
  heroCard: { gap: spacing.sm },
  pointsValue: { fontSize: 28, fontWeight: "800" },
  card: { gap: spacing.sm },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  rewTitle: { fontSize: 14, fontWeight: "700", flex: 1 },
});
