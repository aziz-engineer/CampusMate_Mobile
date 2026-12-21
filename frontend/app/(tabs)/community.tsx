import React, { useCallback, useEffect, useState } from "react";
import {
  Alert,
  Linking,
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
import {
  Building2,
  ExternalLink,
  Globe,
  Heart,
  Megaphone,
  MessageCircle,
  Pin,
  ShieldCheck,
} from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ScreenHeader } from "../../src/components/ui/ScreenHeader";
import { useAuth } from "../../src/context/AuthContext";
import { useLocale } from "../../src/context/LocaleContext";
import { apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface CampusPost {
  id: string;
  postType: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  sourceAttribution?: string;
  isPinned: boolean;
  likesCount: number;
  likedByMe: boolean;
  comments: Array<{ id: string; authorName: string; content: string }>;
  createdAt: string;
}

interface UniversityConnectData {
  institution?: {
    name: string;
    city: string;
    country: string;
    website?: string;
  };
  departments: Array<{
    id: string;
    name: string;
    code: string;
    description?: string;
  }>;
  specializations: Array<{ id: string; name: string; code: string }>;
  publicKnowledgeDocs: Array<{
    id: string;
    title: string;
    sourceUrl?: string;
    academicYear?: string;
  }>;
  externalSources: Array<{
    id: string;
    name: string;
    sourceUrl: string;
    connectionStatus: string;
    lastSummary: string;
  }>;
}

type CampusFeedFilter = "all" | "official" | "events";

export default function CampusScreen() {
  const { user } = useAuth();
  const { t } = useLocale();
  const { colors } = useTheme();
  const router = useRouter();
  const [refreshing, setRefreshing] = useState(false);
  const [feedFilter, setFeedFilter] = useState<CampusFeedFilter>("all");
  const [posts, setPosts] = useState<CampusPost[]>([]);
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [publishing, setPublishing] = useState(false);

  const [data, setData] = useState<UniversityConnectData>({
    departments: [],
    specializations: [],
    publicKnowledgeDocs: [],
    externalSources: [],
  });

  const load = useCallback(async () => {
    try {
      const [uniRes, feedRes] = await Promise.all([
        apiGet<UniversityConnectData>(
          "/api/university-connect?slug=iset-beja"
        ),
        apiGet<{ items?: CampusPost[] }>(
          `/api/social?filter=${feedFilter}&limit=20`
        ),
      ]);
      setData(uniRes);
      setPosts(feedRes.items ?? []);
    } catch {
      // keep existing state on transient error
    }
  }, [feedFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const canPublishCampus =
    user?.role === "university_admin" ||
    user?.role === "super_admin" ||
    user?.role === "teacher";

  const handlePublish = async () => {
    if (!canPublishCampus || publishing) return;
    if (postContent.trim().length < 5) {
      Alert.alert(
        "Validation",
        "L'annonce doit contenir au moins 5 caractères."
      );
      return;
    }
    setPublishing(true);
    try {
      await apiPost("/api/social", {
        action: "create_post",
        postType: "announcement",
        title: postTitle.trim() || undefined,
        content: postContent.trim(),
      });
      setPostTitle("");
      setPostContent("");
      await load();
    } finally {
      setPublishing(false);
    }
  };

  const toggleLike = async (postId: string) => {
    try {
      await apiPost("/api/social", { action: "toggle_like", postId });
      await load();
    } catch {
      // ignore
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <ScreenHeader
        title={t.campus.title}
        subtitle={data.institution?.name ?? "ISET Béja"}
        onPressNotifications={() => router.push("/services/notifications")}
      />

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Hero Card */}
        <Card style={styles.heroCard}>
          <Text style={[styles.eyebrow, { color: colors.textMuted }]}>
            {t.campus.officialEyebrow}
          </Text>
          <Text style={[styles.heroTitle, { color: colors.textMain }]}>
            {data.institution?.name || "ISET Béja"}
          </Text>
          <Text
            style={{
              color: colors.textSecondary,
              fontSize: 13,
              lineHeight: 19,
            }}
          >
            {t.campus.heroDesc}
          </Text>
          <View style={styles.heroActions}>
            <Button
              title={t.campus.askRag}
              size="sm"
              style={{ flex: 1 }}
              onPress={() => router.push("/(tabs)/ai")}
            />
            {user?.role !== "teacher" ? (
              <Button
                title={t.campus.campusServices}
                variant="secondary"
                size="sm"
                style={{ flex: 1 }}
                onPress={() => router.push("/(tabs)/more")}
              />
            ) : null}
          </View>
        </Card>

        {/* Actualités & Publications du Campus (Direction, Clubs, Page Officielle) */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Megaphone size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              {t.campus.newsTitle}
            </Text>
          </View>

          <View style={styles.filterRow}>
            <Pressable
              onPress={() => setFeedFilter("all")}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    feedFilter === "all" ? colors.accentSoft : colors.bgMuted,
                  borderColor:
                    feedFilter === "all"
                      ? colors.accentPrimary
                      : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    feedFilter === "all"
                      ? colors.accentPrimary
                      : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                Communauté
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFeedFilter("official")}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    feedFilter === "official"
                      ? colors.accentSoft
                      : colors.bgMuted,
                  borderColor:
                    feedFilter === "official"
                      ? colors.accentPrimary
                      : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    feedFilter === "official"
                      ? colors.accentPrimary
                      : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                Direction & Officiel
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setFeedFilter("events")}
              style={[
                styles.filterPill,
                {
                  backgroundColor:
                    feedFilter === "events" ? colors.accentSoft : colors.bgMuted,
                  borderColor:
                    feedFilter === "events"
                      ? colors.accentPrimary
                      : colors.borderSubtle,
                },
              ]}
            >
              <Text
                style={{
                  color:
                    feedFilter === "events"
                      ? colors.accentPrimary
                      : colors.textSecondary,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                Clubs & Événements
              </Text>
            </Pressable>
          </View>

          {canPublishCampus ? (
            <>
              <TextInput
                placeholder="Titre de l'annonce / événement (optionnel)"
                placeholderTextColor={colors.textMuted}
                maxLength={140}
                value={postTitle}
                onChangeText={setPostTitle}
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
                placeholder="Publier une nouvelle du campus, d'un club ou de la direction..."
                placeholderTextColor={colors.textMuted}
                maxLength={1500}
                value={postContent}
                onChangeText={setPostContent}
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
              <View style={{ alignItems: "flex-end" }}>
                <Button
                  title="Publier sur le Campus"
                  size="sm"
                  loading={publishing}
                  onPress={handlePublish}
                />
              </View>
            </>
          ) : (
            <View style={styles.contactGrid}>
              <Button
                title={t.campus.contactAdmin}
                variant="secondary"
                size="sm"
                style={styles.contactBtn}
                onPress={() => router.push("/services/contact-admin?target=admin")}
              />
              <Button
                title={t.campus.contactTeachers}
                variant="secondary"
                size="sm"
                style={styles.contactBtn}
                onPress={() => router.push("/services/contact-admin?target=teachers")}
              />
              <Button
                title={t.campus.contactClubs}
                variant="secondary"
                size="sm"
                style={styles.contactBtn}
                onPress={() => router.push("/services/contact-admin?target=clubs")}
              />
              <Button
                title={t.campus.housingBtn}
                variant="secondary"
                size="sm"
                style={styles.contactBtn}
                onPress={() => router.push("/services/contact-admin?target=housing")}
              />
            </View>
          )}

          {posts.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucune publication dans cette catégorie pour le moment.
            </Text>
          ) : (
            posts.map((post) => (
              <View
                key={post.id}
                style={[
                  styles.postCard,
                  {
                    backgroundColor: colors.bgPage,
                    borderColor: colors.borderSubtle,
                  },
                ]}
              >
                <View style={styles.rowBetween}>
                  <Text
                    style={[
                      styles.subTitle,
                      { color: colors.textMain, flex: 1 },
                    ]}
                  >
                    {post.authorName}
                  </Text>
                  <View style={styles.badgesRow}>
                    <Badge label={post.postType} tone="accent" />
                    {post.isPinned ? (
                      <View
                        style={[
                          styles.pinnedPill,
                          { backgroundColor: colors.accentSoft },
                        ]}
                      >
                        <Pin size={10} color={colors.accentPrimary} />
                        <Text
                          style={{
                            color: colors.accentPrimary,
                            fontSize: 10,
                            fontWeight: "600",
                          }}
                        >
                          Épinglé
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>

                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  {post.createdAt?.slice(0, 10)}
                  {post.sourceAttribution
                    ? ` • ${post.sourceAttribution}`
                    : ""}
                </Text>

                {post.title ? (
                  <Text
                    style={[styles.postTitle, { color: colors.textMain }]}
                  >
                    {post.title}
                  </Text>
                ) : null}
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: 13,
                    lineHeight: 19,
                  }}
                >
                  {post.content}
                </Text>

                <View style={styles.postActions}>
                  <Pressable
                    style={styles.actionBtn}
                    onPress={() => void toggleLike(post.id)}
                  >
                    <Heart
                      size={14}
                      color={post.likedByMe ? colors.danger : colors.textMuted}
                    />
                    <Text
                      style={{
                        color: post.likedByMe
                          ? colors.danger
                          : colors.textMuted,
                        fontSize: 12,
                      }}
                    >
                      {post.likesCount}
                    </Text>
                  </Pressable>
                  <View style={styles.actionBtn}>
                    <MessageCircle size={14} color={colors.textMuted} />
                    <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                      {post.comments?.length ?? 0}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}
        </Card>

        {/* Départements & Parcours */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Building2 size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Départements & Parcours
            </Text>
          </View>

          {data.departments.map((d) => (
            <View
              key={d.id}
              style={[
                styles.subCard,
                {
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Text style={[styles.subTitle, { color: colors.textMain }]}>
                {d.name} ({d.code})
              </Text>
              {d.description ? (
                <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                  {d.description}
                </Text>
              ) : null}
            </View>
          ))}

          {data.specializations.length > 0 ? (
            <View style={styles.pillsWrap}>
              {data.specializations.map((s) => (
                <Badge
                  key={s.id}
                  label={`${s.code} — ${s.name}`}
                  tone="neutral"
                />
              ))}
            </View>
          ) : null}
        </Card>

        {/* Sources Centralisées */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Globe size={17} color={colors.success} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Sources Centralisées (University Connect)
            </Text>
          </View>

          {data.externalSources.map((src) => (
            <View
              key={src.id}
              style={[
                styles.subCard,
                {
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={styles.rowBetween}>
                <Text
                  style={[
                    styles.subTitle,
                    { color: colors.textMain, flex: 1 },
                  ]}
                >
                  {src.name}
                </Text>
                <Badge
                  label={src.connectionStatus}
                  tone={src.connectionStatus === "active" ? "success" : "neutral"}
                />
              </View>
              <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                {src.lastSummary}
              </Text>
            </View>
          ))}
        </Card>

        {/* Base Officielle Indexée */}
        <Card style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <ShieldCheck size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Base Officielle Indexée ({data.publicKnowledgeDocs.length}{" "}
              documents)
            </Text>
          </View>

          {data.publicKnowledgeDocs.map((doc) => (
            <Pressable
              key={doc.id}
              onPress={() => {
                const rawUrl =
                  typeof doc.sourceUrl === "string"
                    ? doc.sourceUrl.trim()
                    : "";
                if (rawUrl && /^https?:\/\//i.test(rawUrl)) {
                  void Linking.openURL(rawUrl);
                }
              }}
              style={[
                styles.docRow,
                {
                  backgroundColor: colors.bgPage,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.subTitle, { color: colors.textMain }]}>
                  {doc.title}
                </Text>
                {doc.academicYear ? (
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {doc.academicYear}
                  </Text>
                ) : null}
              </View>
              {doc.sourceUrl ? (
                <ExternalLink size={16} color={colors.accentPrimary} />
              ) : null}
            </Pressable>
          ))}
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: {
    padding: spacing.lg,
    paddingBottom: 110,
    gap: spacing.md,
  },
  heroCard: {
    gap: spacing.sm,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "600",
  },
  heroTitle: {
    fontSize: 22,
    fontWeight: "700",
  },
  heroActions: {
    flexDirection: "row",
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  contactGrid: {
    gap: spacing.sm,
  },
  contactBtn: {
    width: "100%",
  },
  sectionCard: {
    gap: spacing.sm,
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: "700",
    flex: 1,
  },
  filterRow: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  filterPill: {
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
    minHeight: 62,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
  postCard: {
    padding: spacing.md,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 5,
  },
  postTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  badgesRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  pinnedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  postActions: {
    flexDirection: "row",
    gap: spacing.lg,
    marginTop: 4,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  subCard: {
    padding: spacing.md,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: 4,
  },
  subTitle: {
    fontSize: 13,
    fontWeight: "600",
  },
  pillsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: spacing.sm,
  },
  docRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: spacing.md,
    borderRadius: radii.control,
    borderWidth: 1,
    gap: spacing.sm,
  },
});
