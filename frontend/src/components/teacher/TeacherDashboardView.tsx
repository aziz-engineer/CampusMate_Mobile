import React, { useCallback, useEffect, useState } from "react";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import {
  Award,
  BookOpen,
  FileText,
  Megaphone,
  MessageSquare,
  Sparkles,
  UploadCloud,
} from "lucide-react-native";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Card } from "../ui/Card";
import { useAuth } from "../../context/AuthContext";
import { apiGet } from "../../lib/api";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface CourseItem {
  id: string;
  code?: string;
  title: string;
  subjectId?: string;
  sectionName?: string;
}

interface CourseDoc {
  id: string;
  title: string;
  subjectId: string;
  subjectName: string;
  isPublished: boolean;
  isTeacherOnly?: boolean;
}

interface AnnouncementItem {
  id: string;
  title?: string;
  content: string;
}

export function TeacherDashboardView() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [docs, setDocs] = useState<CourseDoc[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const [cRes, aRes] = await Promise.all([
        apiGet<{ courses?: CourseItem[]; documents?: CourseDoc[] }>(
          "/api/courses"
        ),
        apiGet<{ items?: AnnouncementItem[] }>(
          "/api/social?filter=official&limit=5"
        ),
      ]);
      const assignedIds = user?.assignedSubjectIds ?? [];
      const myCourses = (cRes.courses ?? []).filter(
        (c) =>
          assignedIds.length === 0 ||
          (c.subjectId && assignedIds.includes(c.subjectId))
      );
      const myDocs = (cRes.documents ?? []).filter(
        (d) => assignedIds.length === 0 || assignedIds.includes(d.subjectId)
      );
      setCourses(myCourses);
      setDocs(myDocs);
      setAnnouncements(aRes.items ?? []);
    } catch {
      // ignore
    }
  }, [user?.assignedSubjectIds]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const publishedCount = docs.filter(
    (d) => d.isPublished && !d.isTeacherOnly
  ).length;
  const draftCount = docs.length - publishedCount;
  const points = publishedCount * 50 + 60;

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
    >
      {/* Hero Card */}
      <Card style={styles.heroCard}>
        <Badge label="Espace Pédagogique" tone="accent" />
        <Text style={[styles.heroTitle, { color: colors.textMain }]}>
          Espace Enseignant — Tableau de bord
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
          Publiez vos supports de cours, générez des quiz IA et communiquez avec
          vos sections.
        </Text>
        <View style={styles.rowGap}>
          <Button
            title="Déposer un support"
            size="sm"
            style={{ flex: 1 }}
            onPress={() => router.push("/services/teacher-docs")}
          />
          <Button
            title="Générer un quiz IA"
            variant="secondary"
            size="sm"
            style={{ flex: 1 }}
            onPress={() => router.push("/services/teacher-quiz")}
          />
        </View>
      </Card>

      {/* Teacher Points & Rewards Banner */}
      <Pressable onPress={() => router.push("/services/teacher-rewards")}>
        <Card
          style={[
            styles.pointsBanner,
            {
              backgroundColor: colors.accentSoft,
              borderColor: colors.accentPrimary,
            },
          ]}
        >
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Award size={22} color={colors.accentPrimary} />
              <View>
                <Text
                  style={{
                    color: colors.accentPrimary,
                    fontSize: 12,
                    fontWeight: "700",
                  }}
                >
                  MES POINTS ENSEIGNANT
                </Text>
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 18,
                    fontWeight: "800",
                  }}
                >
                  {points} pts
                </Text>
              </View>
            </View>
            <Badge label="Voir Cadeaux →" tone="accent" />
          </View>
        </Card>
      </Pressable>

      {/* 4 Stats Grid */}
      <View style={styles.statsGrid}>
        <Card style={styles.statCard}>
          <BookOpen size={16} color={colors.accentPrimary} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {courses.length}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Cours assignés
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <FileText size={16} color={colors.success} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {publishedCount}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Documents publiés
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <UploadCloud size={16} color={colors.warning} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {draftCount}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Brouillons / Réservés
          </Text>
        </Card>
        <Card style={styles.statCard}>
          <MessageSquare size={16} color={colors.accentPrimary} />
          <Text style={[styles.statNum, { color: colors.textMain }]}>
            {announcements.length}
          </Text>
          <Text style={{ color: colors.textMuted, fontSize: 11 }}>
            Groupes & Annonces
          </Text>
        </Card>
      </View>

      {/* Dépôts récents */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
            Dépôts récents
          </Text>
          <Pressable onPress={() => router.push("/services/teacher-docs")}>
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Gérer →
            </Text>
          </Pressable>
        </View>
        {docs.slice(0, 3).map((d) => (
          <View
            key={d.id}
            style={[
              styles.subRow,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                numberOfLines={1}
                style={{
                  color: colors.textMain,
                  fontSize: 13,
                  fontWeight: "600",
                }}
              >
                {d.title}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                {d.subjectName}
              </Text>
            </View>
            <Badge
              label={
                d.isTeacherOnly || !d.isPublished ? "Réservé" : "Publié"
              }
              tone={
                d.isTeacherOnly || !d.isPublished ? "warning" : "success"
              }
            />
          </View>
        ))}
      </Card>

      {/* Annonces récentes */}
      <Card style={styles.card}>
        <View style={styles.rowBetween}>
          <View style={styles.rowCenter}>
            <Megaphone size={16} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Annonces récentes
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/services/teacher-announcements")}
          >
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "600",
              }}
            >
              Publier →
            </Text>
          </Pressable>
        </View>
        {announcements.slice(0, 2).map((a) => (
          <View
            key={a.id}
            style={[
              styles.subRow,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={{ flex: 1, gap: 2 }}>
              {a.title ? (
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {a.title}
                </Text>
              ) : null}
              <Text
                numberOfLines={2}
                style={{ color: colors.textSecondary, fontSize: 12 }}
              >
                {a.content}
              </Text>
            </View>
          </View>
        ))}
      </Card>

      {/* Mes Cours */}
      <Card style={styles.card}>
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          Mes Cours
        </Text>
        {courses.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => router.push("/(tabs)/courses")}
            style={[
              styles.subRow,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text
                style={{
                  color: colors.textMain,
                  fontSize: 13,
                  fontWeight: "700",
                }}
              >
                {c.title}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                {[c.code, c.sectionName].filter(Boolean).join(" • ")}
              </Text>
            </View>
          </Pressable>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  heroCard: { gap: spacing.sm },
  heroTitle: { fontSize: 19, fontWeight: "700" },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  pointsBanner: { gap: spacing.xs },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  statCard: {
    width: "48.5%",
    gap: 4,
  },
  statNum: { fontSize: 22, fontWeight: "800" },
  card: { gap: spacing.sm },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  subRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.sm,
  },
});
