import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Sparkles } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useLocale } from "../../src/context/LocaleContext";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface CourseDoc {
  id: string;
  title: string;
  subjectName: string;
}

interface QuizItem {
  id: string;
  title: string;
  questions: Array<{ id: string; type: string; prompt: string }>;
}

export default function TeacherQuizScreen() {
  const { colors } = useTheme();
  const { locale } = useLocale();
  const router = useRouter();

  const [docs, setDocs] = useState<CourseDoc[]>([]);
  const [selectedDocId, setSelectedDocId] = useState("");
  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [generating, setGenerating] = useState(false);

  const load = async () => {
    try {
      const [cRes, qRes] = await Promise.all([
        apiGet<{ documents?: CourseDoc[] }>("/api/courses"),
        apiGet<{ quizzes?: QuizItem[] }>("/api/ai/quiz"),
      ]);
      const dList = cRes.documents ?? [];
      setDocs(dList);
      if (!selectedDocId && dList.length > 0) {
        setSelectedDocId(dList[0].id);
      }
      setQuizzes(qRes.quizzes ?? []);
    } catch {
      // ignore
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

  const handleGenerate = async () => {
    if (!selectedDocId || generating) {
      if (!selectedDocId) {
        Alert.alert("Validation", "Sélectionnez un document de cours.");
      }
      return;
    }
    setGenerating(true);
    try {
      await apiPost("/api/ai/quiz", {
        action: "generate",
        documentId: selectedDocId,
        locale,
      });
      Alert.alert("Quiz IA généré (+40 pts)", "Le quiz a été créé avec succès !");
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Génération impossible."
      );
    } finally {
      setGenerating(false);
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
          Générateur de Quiz IA
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Sparkles size={18} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Choisir un support de cours
            </Text>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {docs.map((d) => {
              const active = d.id === selectedDocId;
              return (
                <Pressable
                  key={d.id}
                  onPress={() => setSelectedDocId(d.id)}
                  style={[
                    styles.pill,
                    {
                      backgroundColor: active
                        ? colors.accentPrimary
                        : colors.bgMuted,
                      borderColor: active
                        ? colors.accentPrimary
                        : colors.borderSubtle,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={{
                      color: active ? "#FFFFFF" : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                      maxWidth: 200,
                    }}
                  >
                    {d.title}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Button
            title="Générer un Quiz IA (+40 pts)"
            size="md"
            loading={generating}
            onPress={handleGenerate}
          />
        </Card>

        {quizzes.map((q) => (
          <Card key={q.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <Text
                style={[
                  styles.sectionTitle,
                  { color: colors.textMain, flex: 1 },
                ]}
              >
                {q.title}
              </Text>
              <Badge label={`${q.questions.length} questions`} tone="success" />
            </View>
            {q.questions.map((ques, i) => (
              <Text
                key={ques.id}
                style={{ color: colors.textSecondary, fontSize: 13 }}
              >
                {i + 1}. [{ques.type}] {ques.prompt}
              </Text>
            ))}
          </Card>
        ))}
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
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
});
