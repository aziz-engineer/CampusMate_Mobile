import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Calendar, CheckSquare, Plus, Sparkles } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useLocale } from "../../src/context/LocaleContext";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface StudySession {
  id: string;
  subjectName: string;
  topic?: string;
  sessionDate: string;
  durationMinutes: number;
  isCompleted?: boolean;
}

interface StudyPlan {
  id: string;
  title: string;
  sessions?: StudySession[];
}

interface ExamItem {
  id: string;
  title: string;
  examDate?: string;
  room?: string;
}

interface PersonalTask {
  id: string;
  title: string;
  dueDate?: string;
  completed?: boolean;
}

export default function StudyPlannerScreen() {
  const { colors } = useTheme();
  const { locale } = useLocale();
  const router = useRouter();

  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [tasks, setTasks] = useState<PersonalTask[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [planTitle, setPlanTitle] = useState("Plan Révision Examens");
  const [dailyHours, setDailyHours] = useState("2.5");
  const [subjectName, setSubjectName] = useState("Développement Web");
  const [examDate, setExamDate] = useState("2027-01-14");
  const [generating, setGenerating] = useState(false);

  const [newTask, setNewTask] = useState("");
  const [addingTask, setAddingTask] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{
        plans?: StudyPlan[];
        exams?: ExamItem[];
        tasks?: PersonalTask[];
      }>("/api/ai/study-plan");
      setPlans(res.plans ?? []);
      setExams(res.exams ?? []);
      setTasks(res.tasks ?? []);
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
    if (generating) return;
    if (planTitle.trim().length < 2 || subjectName.trim().length < 2) {
      Alert.alert("Validation", "Titre du plan et matière requis (min 2 caractères).");
      return;
    }
    const hrs = Number(dailyHours);
    if (Number.isNaN(hrs) || hrs < 0.5 || hrs > 8) {
      Alert.alert("Validation", "Les heures par jour doivent être entre 0.5 et 8.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(examDate.trim())) {
      Alert.alert("Validation", "Date d'examen invalide (format attendu : YYYY-MM-DD).");
      return;
    }
    setGenerating(true);
    try {
      await apiPost("/api/ai/study-plan", {
        action: "generate_plan",
        title: planTitle.trim(),
        dailyHours: Number(dailyHours) || 2,
        preferredPeriod: "evening",
        locale,
        subjects: [
          {
            name: subjectName.trim(),
            difficulty: "medium",
            examDate: examDate.trim() || "2027-01-15",
          },
        ],
      });
      Alert.alert(
        "Planning IA généré",
        "Votre planning de révision et rappels d'examen ont été enregistrés."
      );
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Impossible de générer le plan."
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleAddTask = async () => {
    if (addingTask) return;
    if (newTask.trim().length < 2) {
      Alert.alert(
        "Validation",
        "La tâche doit contenir au moins 2 caractères."
      );
      return;
    }
    setAddingTask(true);
    try {
      await apiPost("/api/ai/study-plan", {
        action: "add_task",
        title: newTask.trim(),
        dueDate: examDate.trim() || "2027-01-14",
      });
      setNewTask("");
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Impossible d'ajouter la tâche."
      );
    } finally {
      setAddingTask(false);
    }
  };

  const latestPlan = plans[plans.length - 1];
  const sessions = latestPlan?.sessions ?? [];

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
          Study Planner IA
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Generator Card */}
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Sparkles size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Générer un planning personnalisé IA
            </Text>
          </View>

          <TextInput
            placeholder="Titre du plan (ex: Révision S1)"
            placeholderTextColor={colors.textMuted}
            value={planTitle}
            onChangeText={setPlanTitle}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <View style={styles.rowGap}>
            <TextInput
              placeholder="Matière (ex: Web)"
              placeholderTextColor={colors.textMuted}
              value={subjectName}
              onChangeText={setSubjectName}
              style={[
                styles.input,
                {
                  flex: 2,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
            <TextInput
              placeholder="Heures/j"
              placeholderTextColor={colors.textMuted}
              keyboardType="numeric"
              maxLength={4}
              value={dailyHours}
              onChangeText={(txt) => setDailyHours(txt.replace(/[^0-9.]/g, ""))}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
          </View>

          <TextInput
            placeholder="Date de l'examen (YYYY-MM-DD)"
            placeholderTextColor={colors.textMuted}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            value={examDate}
            onChangeText={(txt) => setExamDate(txt.replace(/[^0-9-]/g, ""))}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <Button
            title="Générer mon planning IA"
            size="md"
            loading={generating}
            onPress={handleGenerate}
          />
        </Card>

        {/* Generated Sessions */}
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Sessions de révision ({sessions.length})
            </Text>
            <Badge label="IA" tone="accent" />
          </View>
          {sessions.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucune session planifiée. Générez un planning ci-dessus.
            </Text>
          ) : (
            sessions.slice(0, 6).map((s) => (
              <View
                key={s.id}
                style={[
                  styles.miniRow,
                  {
                    backgroundColor: colors.bgPage,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {s.subjectName} {s.topic ? `— ${s.topic}` : ""}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {s.sessionDate} • {s.durationMinutes} min
                </Text>
              </View>
            ))
          )}
        </Card>

        {/* Exams Countdown */}
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Calendar size={16} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Examens programmés ({exams.length})
            </Text>
          </View>
          {exams.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucun examen programmé.
            </Text>
          ) : (
            exams.map((ex) => (
              <View
                key={ex.id}
                style={[
                  styles.miniRow,
                  {
                    backgroundColor: colors.bgPage,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {ex.title}
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {[ex.examDate, ex.room].filter(Boolean).join(" • ")}
                </Text>
              </View>
            ))
          )}
        </Card>

        {/* Personal Tasks */}
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <CheckSquare size={16} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Tâches personnelles
            </Text>
          </View>

          <View style={styles.rowGap}>
            <TextInput
              placeholder="Nouvelle tâche de révision..."
              placeholderTextColor={colors.textMuted}
              maxLength={140}
              value={newTask}
              onChangeText={setNewTask}
              style={[
                styles.input,
                {
                  flex: 1,
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                  color: colors.textMain,
                },
              ]}
            />
            <Pressable
              onPress={handleAddTask}
              style={[
                styles.plusBtn,
                { backgroundColor: colors.accentPrimary },
              ]}
            >
              <Plus size={18} color="#FFFFFF" />
            </Pressable>
          </View>

          {tasks.map((tk) => (
            <View
              key={tk.id}
              style={[
                styles.miniRow,
                {
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Text style={{ color: colors.textMain, fontSize: 13 }}>
                {tk.title}
              </Text>
            </View>
          ))}
        </Card>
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
  },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  plusBtn: {
    width: 38,
    height: 38,
    borderRadius: radii.control,
    alignItems: "center",
    justifyContent: "center",
  },
  miniRow: {
    padding: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 2,
  },
});
