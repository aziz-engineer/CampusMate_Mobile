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
import { useLocalSearchParams, useRouter } from "expo-router";
import { FileText, UploadCloud } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useAuth } from "../../src/context/AuthContext";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface SubjectItem {
  id: string;
  name: string;
  code?: string;
}

interface CourseDoc {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  isPublished: boolean;
  isTeacherOnly?: boolean;
  docKind?: string;
}

const DOC_KINDS = [
  { id: "lecture", label: "Support de cours" },
  { id: "exercise", label: "TD / TP" },
  { id: "correction", label: "Corrigé" },
  { id: "exam_sample", label: "Examen" },
] as const;

export default function TeacherDocsScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ subjectId?: string }>();

  const [subjects, setSubjects] = useState<SubjectItem[]>([]);
  const [docs, setDocs] = useState<CourseDoc[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [inlineText, setInlineText] = useState("");
  const [subjectId, setSubjectId] = useState(params.subjectId ?? "");
  const [docKind, setDocKind] = useState<
    "lecture" | "exercise" | "correction" | "exam_sample"
  >("lecture");
  const [publishNow, setPublishNow] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{
        subjects?: SubjectItem[];
        documents?: CourseDoc[];
      }>("/api/courses");
      const allSubjects = res.subjects ?? [];
      const assigned = user?.assignedSubjectIds?.length
        ? allSubjects.filter((s) => user.assignedSubjectIds!.includes(s.id))
        : allSubjects;
      setSubjects(assigned);
      if (!subjectId && assigned.length > 0) {
        setSubjectId(assigned[0].id);
      }
      const myDocs = (res.documents ?? []).filter(
        (d) =>
          !user?.assignedSubjectIds?.length ||
          user.assignedSubjectIds.includes(d.subjectId)
      );
      setDocs(myDocs);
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

  const handleUpload = async () => {
    if (submitting) return;
    if (title.trim().length < 3) {
      Alert.alert("Validation", "Le titre du document doit contenir au moins 3 caractères.");
      return;
    }
    if (!subjectId) {
      Alert.alert("Validation", "Sélectionnez une de vos matières.");
      return;
    }
    if (inlineText.trim().length < 20) {
      Alert.alert(
        "Validation",
        "Saisissez le contenu du cours (minimum 20 caractères) pour l'indexation RAG et les étudiants."
      );
      return;
    }

    setSubmitting(true);
    try {
      await apiPost("/api/courses", {
        title: title.trim(),
        description: description.trim() || title.trim(),
        subjectId,
        docKind,
        isPublished: publishNow,
        isTeacherOnly: !publishNow,
        inlineText: inlineText.trim(),
      });
      setTitle("");
      setDescription("");
      setInlineText("");
      Alert.alert(
        "Support publié (+50 pts)",
        publishNow
          ? "Le cours a été ajouté dans la matière des étudiants et indexé dans l'IA !"
          : "Enregistré comme brouillon réservé enseignant."
      );
      await load();
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Impossible de déposer le support."
      );
    } finally {
      setSubmitting(false);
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
          Documents & RAG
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
            <UploadCloud size={18} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Nouveau support de cours
            </Text>
          </View>

          <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
            Matière assignée :
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {subjects.map((sub) => {
              const active = sub.id === subjectId;
              return (
                <Pressable
                  key={sub.id}
                  onPress={() => setSubjectId(sub.id)}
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
                    style={{
                      color: active ? "#FFFFFF" : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {sub.name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.xs }}
          >
            {DOC_KINDS.map((k) => {
              const active = k.id === docKind;
              return (
                <Pressable
                  key={k.id}
                  onPress={() => setDocKind(k.id)}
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
                    {k.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <TextInput
            placeholder="Titre du document (ex: Chapitre 2 — SQL Avancé)"
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            value={title}
            onChangeText={setTitle}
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
            placeholder="Description courte (optionnel)"
            placeholderTextColor={colors.textMuted}
            maxLength={240}
            value={description}
            onChangeText={setDescription}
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
            placeholder="Contenu du cours / support (envoyé aux étudiants & RAG)..."
            placeholderTextColor={colors.textMuted}
            maxLength={8000}
            value={inlineText}
            onChangeText={setInlineText}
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
            <Pressable
              onPress={() => setPublishNow(true)}
              style={[
                styles.pill,
                {
                  flex: 1,
                  alignItems: "center",
                  backgroundColor: publishNow
                    ? colors.successSoft
                    : colors.bgMuted,
                  borderColor: publishNow ? colors.success : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={{
                  color: publishNow ? colors.success : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                Publier aux étudiants
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setPublishNow(false)}
              style={[
                styles.pill,
                {
                  flex: 1,
                  alignItems: "center",
                  backgroundColor: !publishNow
                    ? colors.warningSoft
                    : colors.bgMuted,
                  borderColor: !publishNow ? colors.warning : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={{
                  color: !publishNow ? colors.warning : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                Réservé enseignant
              </Text>
            </Pressable>
          </View>

          <Button
            title="Téléverser et traiter (+50 pts)"
            size="md"
            loading={submitting}
            onPress={handleUpload}
          />
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Mes dépôts ({docs.length})
        </Text>

        {docs.map((doc) => (
          <Card key={doc.id} style={styles.card}>
            <View style={styles.rowBetween}>
              <View style={[styles.rowCenter, { flex: 1 }]}>
                <FileText size={15} color={colors.accentPrimary} />
                <Text
                  numberOfLines={1}
                  style={{
                    color: colors.textMain,
                    fontSize: 14,
                    fontWeight: "700",
                    flex: 1,
                  }}
                >
                  {doc.title}
                </Text>
              </View>
              <Badge
                label={
                  doc.isTeacherOnly || !doc.isPublished
                    ? "Réservé enseignant"
                    : "Publié"
                }
                tone={
                  doc.isTeacherOnly || !doc.isPublished ? "warning" : "success"
                }
              />
            </View>
            <Text style={{ color: colors.textMuted, fontSize: 12 }}>
              {doc.subjectName}
            </Text>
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
  rowGap: { flexDirection: "row", gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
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
