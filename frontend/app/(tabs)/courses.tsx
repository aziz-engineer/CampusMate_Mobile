import React, { useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  BookOpen,
  Bot,
  CheckCircle2,
  FileText,
  PlayCircle,
  Sparkles,
} from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ScreenHeader } from "../../src/components/ui/ScreenHeader";
import { useAuth } from "../../src/context/AuthContext";
import { useLocale } from "../../src/context/LocaleContext";
import { apiGet } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface CourseItem {
  id: string;
  title: string;
  code?: string;
  subjectId?: string;
  subjectName?: string;
  teacherName?: string;
  description?: string;
  semester?: string;
  chaptersCount?: number;
  progressPercent?: number;
}

const SUBJECT_FILTERS = ["Tous", "Web", "Bases de Données", "IA", "Réseaux"];

export default function CoursesScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { t } = useLocale();
  const router = useRouter();
  const isTeacher = user?.role === "teacher";
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [selectedFilter, setSelectedFilter] = useState("Tous");
  const [refreshing, setRefreshing] = useState(false);

  const loadCourses = async () => {
    try {
      const res = await apiGet<{ courses?: CourseItem[] }>("/api/courses");
      const all = res.courses ?? [];
      if (user?.role === "teacher" && user.assignedSubjectIds?.length) {
        setCourses(
          all.filter(
            (c) => c.subjectId && user.assignedSubjectIds!.includes(c.subjectId)
          )
        );
      } else {
        setCourses(all);
      }
    } catch {
      setCourses([]);
    }
  };

  useEffect(() => {
    void loadCourses();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadCourses();
    setRefreshing(false);
  };

  const filteredCourses =
    selectedFilter === "Tous"
      ? courses
      : courses.filter((c) => {
          const hay = `${c.title} ${c.subjectName ?? ""} ${c.description ?? ""}`.toLowerCase();
          return hay.includes(selectedFilter.toLowerCase());
        });

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <ScreenHeader
        title={t.courses.title}
        subtitle={t.courses.subtitle}
        onPressNotifications={() => router.push("/services/notifications")}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Taki Academy Style Progress Banner */}
        <Card
          style={[
            styles.banner,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.accentPrimary,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                style={{
                  color: colors.accentPrimary,
                  fontSize: 12,
                  fontWeight: "700",
                }}
              >
                {t.courses.bannerEyebrow}
              </Text>
              <Text style={[styles.bannerTitle, { color: colors.textMain }]}>
                {courses.length} {t.courses.subjectsCount}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 12 }}>
                {t.courses.bannerDesc}
              </Text>
            </View>
            <View
              style={[
                styles.bannerIcon,
                { backgroundColor: colors.accentPrimary },
              ]}
            >
              <BookOpen size={22} color="#FFFFFF" />
            </View>
          </View>
        </Card>

        {/* Subject Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {SUBJECT_FILTERS.map((f) => {
            const active = f === selectedFilter;
            return (
              <Pressable
                key={f}
                onPress={() => setSelectedFilter(f)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active
                      ? colors.accentPrimary
                      : colors.bgSurface,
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
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Course Cards */}
        {filteredCourses.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              Aucun cours trouvé pour cette catégorie.
            </Text>
          </Card>
        ) : (
          filteredCourses.map((course, idx) => {
            const progress = course.progressPercent ?? (idx === 0 ? 65 : 35);
            return (
              <Card key={course.id} style={styles.courseCard}>
                <View style={styles.rowBetween}>
                  <Badge
                    label={course.code || course.subjectName || "Matière"}
                    tone="accent"
                  />
                  <View style={styles.rowCenter}>
                    <CheckCircle2 size={14} color={colors.success} />
                    <Text
                      style={{
                        color: colors.success,
                        fontSize: 12,
                        fontWeight: "700",
                      }}
                    >
                      {progress}%
                    </Text>
                  </View>
                </View>

                <Text style={[styles.courseTitle, { color: colors.textMain }]}>
                  {course.title}
                </Text>

                {course.teacherName ? (
                  <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                    Prof. {course.teacherName}
                  </Text>
                ) : null}

                {course.description ? (
                  <Text
                    numberOfLines={2}
                    style={{ color: colors.textMuted, fontSize: 13 }}
                  >
                    {course.description}
                  </Text>
                ) : null}

                {/* Progress Bar */}
                <View
                  style={[
                    styles.progressTrack,
                    { backgroundColor: colors.bgMuted },
                  ]}
                >
                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${progress}%`,
                        backgroundColor: colors.accentPrimary,
                      },
                    ]}
                  />
                </View>

                {/* Meta Row */}
                <View style={styles.metaRow}>
                  <View style={styles.rowCenter}>
                    <PlayCircle size={14} color={colors.textMuted} />
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {course.chaptersCount ?? 4} {t.courses.chapters}
                    </Text>
                  </View>
                  <View style={styles.rowCenter}>
                    <FileText size={14} color={colors.textMuted} />
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {t.courses.summaries}
                    </Text>
                  </View>
                </View>

                {/* Action Buttons */}
                <View style={styles.cardActions}>
                  {isTeacher ? (
                    <Button
                      title="+ Déposer un support"
                      size="sm"
                      style={{ flex: 1 }}
                      onPress={() =>
                        router.push(
                          `/services/teacher-docs?subjectId=${encodeURIComponent(
                            course.subjectId || ""
                          )}` as never
                        )
                      }
                    />
                  ) : (
                    <>
                      <Button
                        title={t.courses.reviseAi}
                        size="sm"
                        style={{ flex: 1 }}
                        onPress={() => router.push("/(tabs)/ai")}
                      />
                      <Button
                        title={t.courses.questions}
                        variant="secondary"
                        size="sm"
                        style={{ flex: 1 }}
                        onPress={() => router.push("/chats")}
                      />
                    </>
                  )}
                </View>
              </Card>
            );
          })
        )}

        {/* Quick AI Quiz Card */}
        <Card style={styles.quizCard}>
          <View style={styles.rowCenter}>
            <Sparkles size={17} color={colors.accentPrimary} />
            <Text style={[styles.quizTitle, { color: colors.textMain }]}>
              Besoin d&apos;un résumé ou Quiz rapide ?
            </Text>
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            Demandez à l&apos;assistant IA de générer un quiz sur vos chapitres.
          </Text>
          <Button
            title="Ouvrir Assistant IA"
            variant="secondary"
            size="sm"
            onPress={() => router.push("/(tabs)/ai")}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  banner: { gap: spacing.sm },
  bannerTitle: { fontSize: 18, fontWeight: "700" },
  bannerIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.card,
    alignItems: "center",
    justifyContent: "center",
  },
  filtersRow: { gap: spacing.sm, paddingVertical: 2 },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  courseCard: { gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: 5 },
  courseTitle: { fontSize: 16, fontWeight: "700" },
  progressTrack: {
    height: 6,
    borderRadius: radii.pill,
    overflow: "hidden",
    marginTop: 2,
  },
  progressFill: {
    height: "100%",
    borderRadius: radii.pill,
  },
  metaRow: {
    flexDirection: "row",
    gap: spacing.lg,
    marginTop: 2,
  },
  cardActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  quizCard: { gap: spacing.sm },
  quizTitle: { fontSize: 15, fontWeight: "700" },
});
