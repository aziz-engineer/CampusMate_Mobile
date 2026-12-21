import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Bell,
  Bookmark,
  Bot,
  Calendar,
  EyeOff,
  Flag,
  GraduationCap,
  Heart,
  MessageCircle,
  MessageSquare,
  Moon,
  Pin,
  Search,
  Send,
  Share2,
  Sparkles,
  Sun,
  Users,
} from "lucide-react-native";
import { AdminDashboardView } from "../../src/components/admin/AdminDashboardView";
import { CampusDrawer } from "../../src/components/navigation/CampusDrawer";
import { OrgDashboardView } from "../../src/components/organization/OrgDashboardView";
import { TeacherDashboardView } from "../../src/components/teacher/TeacherDashboardView";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useAuth } from "../../src/context/AuthContext";
import { useLocale } from "../../src/context/LocaleContext";
import { apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface FeedItem {
  id: string;
  sourceKind: string;
  postType: string;
  authorId: string;
  authorName: string;
  authorRole: string;
  title: string;
  content: string;
  sourceAttribution?: string;
  isPinned: boolean;
  likesCount: number;
  likedByMe: boolean;
  bookmarkedByMe: boolean;
  comments: Array<{
    id: string;
    authorName: string;
    content: string;
    createdAt: string;
  }>;
  createdAt: string;
}

interface FeedContext {
  upcomingExams: Array<{
    id: string;
    title: string;
    examDate?: string;
    date?: string;
    room?: string;
  }>;
  pendingTasks: Array<{ id: string; title: string; dueDate: string }>;
  clubs: Array<{
    id: string;
    name: string;
    upcomingActivity?: string;
  }>;
}

const FILTERS = [
  { id: "all", label: "All" },
  { id: "official", label: "Official" },
  { id: "courses", label: "Courses" },
  { id: "events", label: "Events" },
  { id: "discussions", label: "Discussions" },
  { id: "projects", label: "Projects" },
  { id: "marketplace", label: "Marketplace" },
  { id: "housing", label: "Housing" },
  { id: "opportunities", label: "Internships" },
];

const POST_TYPES = [
  { id: "post", labelKey: "post" },
  { id: "question", labelKey: "question" },
  { id: "project", labelKey: "project" },
] as const;

type ReactionKey = "like" | "love" | "support" | "celebrate" | "sad";

const REACTIONS: Array<{ key: ReactionKey; emoji: string; label: string }> = [
  { key: "like", emoji: "👍", label: "J'aime" },
  { key: "love", emoji: "❤️", label: "J'adore" },
  { key: "support", emoji: "🤝", label: "Solidaire" },
  { key: "celebrate", emoji: "💡", label: "Bravo" },
  { key: "sad", emoji: "😢", label: "Triste" },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "CM";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

export default function HomeScreen() {
  const { user } = useAuth();
  const { t } = useLocale();
  const { colors, isDark, toggleTheme } = useTheme();
  const router = useRouter();

  const [searchQuery, setSearchQuery] = useState("");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [showLogoHint, setShowLogoHint] = useState(true);
  const [filter, setFilter] = useState("all");
  const [items, setItems] = useState<FeedItem[]>([]);
  const [context, setContext] = useState<FeedContext>({
    upcomingExams: [],
    pendingTasks: [],
    clubs: [],
  });
  const [refreshing, setRefreshing] = useState(false);

  const [postType, setPostType] = useState<"post" | "question" | "project">("post");
  const [postTitle, setPostTitle] = useState("");
  const [postContent, setPostContent] = useState("");
  const [publishing, setPublishing] = useState(false);
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [openComments, setOpenComments] = useState<Record<string, boolean>>({});
  const [openReactionBar, setOpenReactionBar] = useState<string | null>(null);
  const [myReactions, setMyReactions] = useState<Record<string, ReactionKey>>({});
  const commentRefs = useRef<Record<string, React.ComponentRef<typeof TextInput> | null>>({});

  const loadFeed = useCallback(async () => {
    try {
      const data = await apiGet<{
        items?: FeedItem[];
        context?: FeedContext;
      }>(`/api/social?filter=${encodeURIComponent(filter)}&limit=20`);
      setItems(data.items ?? []);
      if (data.context) setContext(data.context);
    } catch {
      setItems([]);
    }
  }, [filter]);

  useEffect(() => {
    void loadFeed();
  }, [loadFeed]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadFeed();
    setRefreshing(false);
  };

  const handlePublish = async () => {
    if (publishing) return;
    if (postContent.trim().length < 5) {
      Alert.alert(
        "Validation",
        "Votre publication doit contenir au moins 5 caractères."
      );
      return;
    }
    setPublishing(true);
    try {
      await apiPost("/api/social", {
        action: "create_post",
        postType,
        title: postTitle.trim() || undefined,
        content: postContent.trim(),
      });
      setPostTitle("");
      setPostContent("");
      await loadFeed();
    } finally {
      setPublishing(false);
    }
  };

  const handleSocialAction = async (payload: Record<string, unknown>) => {
    try {
      await apiPost("/api/social", payload);
      await loadFeed();
    } catch {
      // ignore
    }
  };

  const handleSelectReaction = async (item: FeedItem, key: ReactionKey) => {
    const prev = myReactions[item.id];
    setOpenReactionBar(null);
    if (prev === key) {
      setMyReactions((m) => {
        const copy = { ...m };
        delete copy[item.id];
        return copy;
      });
      if (item.likedByMe) {
        await handleSocialAction({ action: "toggle_like", postId: item.id });
      }
    } else {
      setMyReactions((m) => ({ ...m, [item.id]: key }));
      if (!item.likedByMe) {
        await handleSocialAction({ action: "toggle_like", postId: item.id });
      }
    }
  };

  const handleSharePost = (item: FeedItem) => {
    Alert.alert("Partager la publication", item.title || "Publication CampusMate", [
      {
        text: "Partager avec la communauté",
        onPress: () => {
          void (async () => {
            await handleSocialAction({
              action: "create_post",
              postType: "post",
              title: item.title ? `Partagé : ${item.title}` : "Publication partagée",
              content: `Partagé depuis ${item.authorName} :\n${item.content}`,
            });
            Alert.alert("Partagé", "Publication partagée dans le fil Campus !");
          })();
        },
      },
      {
        text: "Partager ailleurs",
        onPress: () => {
          void Share.share({
            title: item.title || "CampusMate",
            message: `${item.authorName}${item.title ? ` — ${item.title}` : ""}\n\n${item.content}`,
          });
        },
      },
      { text: "Annuler", style: "cancel" },
    ]);
  };

  const visibleItems = searchQuery.trim()
    ? items.filter((it) => {
        const q = searchQuery.trim().toLowerCase();
        return (
          it.title?.toLowerCase().includes(q) ||
          it.content?.toLowerCase().includes(q) ||
          it.authorName?.toLowerCase().includes(q)
        );
      })
    : items;

  const ROLE_LABEL: Record<string, string> = {
    student: "Student",
    teacher: "Teacher",
    organization: "Organization",
    university_admin: "Administration",
    super_admin: "Super Admin",
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      {/* Top Bar matching CampusMate Web */}
      <View
        style={[
          styles.topBar,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <Pressable
          onPress={() => {
            setShowLogoHint(false);
            setDrawerOpen(true);
          }}
          style={[
            styles.logoBtn,
            { backgroundColor: colors.accentPrimary },
          ]}
        >
          <GraduationCap size={18} color="#FFFFFF" />
        </Pressable>

        <View
          style={[
            styles.searchBox,
            {
              backgroundColor: colors.bgMuted,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Search size={15} color={colors.textMuted} />
          <TextInput
            placeholder={t.home.searchPlaceholder}
            placeholderTextColor={colors.textMuted}
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { color: colors.textMain }]}
          />
        </View>

        <Pressable
          onPress={() => router.push("/chats")}
          style={[
            styles.topIconBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <MessageSquare size={17} color={colors.textMain} />
        </Pressable>

        <Pressable
          onPress={toggleTheme}
          style={[
            styles.topIconBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {isDark ? (
            <Sun size={17} color={colors.textMain} />
          ) : (
            <Moon size={17} color={colors.textMain} />
          )}
        </Pressable>

        <Pressable
          onPress={() => router.push("/services/notifications")}
          style={[
            styles.topIconBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          <Bell size={17} color={colors.textMain} />
        </Pressable>
      </View>

      {user?.role === "super_admin" || user?.role === "university_admin" ? (
        <AdminDashboardView />
      ) : user?.role === "teacher" ? (
        <TeacherDashboardView />
      ) : user?.role === "organization" ? (
        <OrgDashboardView />
      ) : (
        <>
      {showLogoHint ? (
        <View
          style={[
            styles.logoHintBar,
            {
              backgroundColor: colors.accentSoft,
              borderBottomColor: colors.borderSubtle,
            },
          ]}
        >
          <Text
            style={{
              color: colors.accentPrimary,
              fontSize: 12,
              fontWeight: "600",
              flex: 1,
            }}
          >
            Astuce : Cliquez sur le logo CampusMate (en haut à gauche) pour
            ouvrir tous les services.
          </Text>
          <Pressable onPress={() => setShowLogoHint(false)} hitSlop={8}>
            <Text
              style={{
                color: colors.accentPrimary,
                fontSize: 12,
                fontWeight: "700",
              }}
            >
              OK
            </Text>
          </Pressable>
        </View>
      ) : null}

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Role Label */}
        <Text style={[styles.roleLabel, { color: colors.textMain }]}>
          {ROLE_LABEL[user?.role ?? "student"] ?? "Student"}
        </Text>

        {/* Campus Feed Composer */}
        <Card style={styles.composerCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <View
                style={[
                  styles.avatarCircle,
                  { backgroundColor: colors.bgMuted },
                ]}
              >
                <Text style={[styles.avatarText, { color: colors.textMain }]}>
                  {getInitials(user?.fullName ?? "CM")}
                </Text>
              </View>
              <Text style={[styles.cardHeaderTitle, { color: colors.textMain }]}>
                {t.home.campusFeed}
              </Text>
            </View>

            <Pressable
              onPress={() => router.push("/(tabs)/ai")}
              style={[
                styles.agentChip,
                {
                  backgroundColor: colors.bgSurface,
                  borderColor: colors.borderSubtle,
                },
              ]}
            >
              <Sparkles size={13} color={colors.accentPrimary} />
              <Text
                style={{
                  color: colors.textMain,
                  fontSize: 12,
                  fontWeight: "600",
                }}
              >
                {t.home.agentBtn}
              </Text>
            </Pressable>
          </View>

          <View style={styles.postTypeRow}>
            {POST_TYPES.map((pt) => {
              const active = pt.id === postType;
              return (
                <Pressable
                  key={pt.id}
                  onPress={() => setPostType(pt.id)}
                  style={[
                    styles.smallPill,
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
                      color: active ? colors.accentPrimary : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {t.home.postTypes[pt.labelKey]}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            placeholder={t.home.titleOptional}
            placeholderTextColor={colors.textMuted}
            maxLength={140}
            value={postTitle}
            onChangeText={setPostTitle}
            style={[
              styles.composerInput,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <TextInput
            placeholder={t.home.whatsHappening}
            placeholderTextColor={colors.textMuted}
            maxLength={1500}
            value={postContent}
            onChangeText={setPostContent}
            multiline
            style={[
              styles.composerTextarea,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Pressable onPress={() => router.push("/services/marketplace")}>
                <Text style={{ color: colors.accentPrimary, fontSize: 12, fontWeight: "600" }}>
                  + Marketplace
                </Text>
              </Pressable>
              <Pressable onPress={() => router.push("/services/housing")}>
                <Text style={{ color: colors.accentPrimary, fontSize: 12, fontWeight: "600" }}>
                  + Logement
                </Text>
              </Pressable>
            </View>
            <Button
              title={t.home.publish}
              size="sm"
              loading={publishing}
              onPress={handlePublish}
            />
          </View>
        </Card>

        {/* Horizontal Filter Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersRow}
        >
          {FILTERS.map((f) => {
            const active = f.id === filter;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFilter(f.id)}
                style={[
                  styles.filterPill,
                  {
                    backgroundColor: active
                      ? colors.textMain
                      : colors.bgSurface,
                    borderColor: active
                      ? colors.textMain
                      : colors.borderSubtle,
                  },
                ]}
              >
                <Text
                  style={{
                    color: active ? colors.bgSurface : colors.textSecondary,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {t.home.filters[f.id as keyof typeof t.home.filters] ?? f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Feed Posts */}
        {visibleItems.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 14 }}>
              {t.home.emptyFeed}
            </Text>
          </Card>
        ) : (
          visibleItems.map((item) => (
            <Card key={item.id} style={styles.postCard}>
              <View style={styles.rowBetween}>
                <View style={[styles.rowCenter, { flex: 1 }]}>
                  <View
                    style={[
                      styles.avatarCircle,
                      { backgroundColor: colors.bgMuted },
                    ]}
                  >
                    <Text style={[styles.avatarText, { color: colors.textMain }]}>
                      {getInitials(item.authorName)}
                    </Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={styles.rowCenter}>
                      <Text
                        numberOfLines={1}
                        style={[styles.authorName, { color: colors.textMain }]}
                      >
                        {item.authorName}
                      </Text>
                      <Badge label={item.postType} tone="neutral" />
                      {item.isPinned ? (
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
                              fontSize: 11,
                              fontWeight: "600",
                            }}
                          >
                            Épinglé
                          </Text>
                        </View>
                      ) : null}
                    </View>
                    <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                      {item.createdAt?.slice(0, 10)}
                      {item.sourceAttribution
                        ? ` • ${item.sourceAttribution}`
                        : ""}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowCenter}>
                  <Pressable
                    onPress={() =>
                      void handleSocialAction({
                        action: "hide_post",
                        postId: item.id,
                      })
                    }
                  >
                    <EyeOff size={15} color={colors.textMuted} />
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      void handleSocialAction({
                        action: "report_post",
                        postId: item.id,
                      })
                    }
                  >
                    <Flag size={15} color={colors.textMuted} />
                  </Pressable>
                </View>
              </View>

              {item.title ? (
                <Text style={[styles.postTitle, { color: colors.textMain }]}>
                  {item.title}
                </Text>
              ) : null}
              <Text style={{ color: colors.textSecondary, fontSize: 14, lineHeight: 21 }}>
                {item.content}
              </Text>

              {/* Reaction Picker Bar (LinkedIn / Facebook style) */}
              {openReactionBar === item.id ? (
                <View
                  style={[
                    styles.reactionBar,
                    {
                      backgroundColor: colors.bgSurface,
                      borderColor: colors.borderSubtle,
                    },
                  ]}
                >
                  {REACTIONS.map((r) => (
                    <Pressable
                      key={r.key}
                      onPress={() => void handleSelectReaction(item, r.key)}
                      style={styles.reactionOption}
                    >
                      <Text style={{ fontSize: 20 }}>{r.emoji}</Text>
                      <Text style={{ color: colors.textMuted, fontSize: 10 }}>
                        {r.label}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}

              <View
                style={[
                  styles.postFooter,
                  { borderTopColor: colors.borderSubtle },
                ]}
              >
                {(() => {
                  const chosenKey =
                    myReactions[item.id] ?? (item.likedByMe ? "like" : null);
                  const chosen = chosenKey
                    ? REACTIONS.find((r) => r.key === chosenKey)
                    : null;
                  return (
                    <Pressable
                      style={styles.actionBtn}
                      onPress={() =>
                        setOpenReactionBar((cur) =>
                          cur === item.id ? null : item.id
                        )
                      }
                    >
                      {chosen ? (
                        <Text style={{ fontSize: 15 }}>{chosen.emoji}</Text>
                      ) : (
                        <Heart size={16} color={colors.textMuted} />
                      )}
                      <Text
                        style={{
                          color: chosen ? colors.accentPrimary : colors.textMuted,
                          fontSize: 12,
                          fontWeight: chosen ? "700" : "500",
                        }}
                      >
                        {chosen ? chosen.label : "Réagir"} ({item.likesCount})
                      </Text>
                    </Pressable>
                  );
                })()}

                <Pressable
                  style={styles.actionBtn}
                  onPress={() => {
                    setOpenComments((prev) => ({
                      ...prev,
                      [item.id]: true,
                    }));
                    setTimeout(() => {
                      commentRefs.current[item.id]?.focus();
                    }, 50);
                  }}
                >
                  <MessageCircle size={16} color={colors.textMuted} />
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    Commenter ({item.comments?.length ?? 0})
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.actionBtn}
                  onPress={() => handleSharePost(item)}
                >
                  <Share2 size={15} color={colors.textMuted} />
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    Partager
                  </Text>
                </Pressable>

                <Pressable
                  style={styles.actionBtn}
                  onPress={() =>
                    void handleSocialAction({
                      action: "toggle_bookmark",
                      postId: item.id,
                    })
                  }
                >
                  <Bookmark
                    size={15}
                    color={
                      item.bookmarkedByMe
                        ? colors.accentPrimary
                        : colors.textMuted
                    }
                  />
                </Pressable>
              </View>

              {(openComments[item.id] || (item.comments?.length ?? 0) > 0) &&
              item.comments?.slice(-3).map((c) => (
                <View
                  key={c.id}
                  style={[
                    styles.commentBox,
                    { backgroundColor: colors.bgMuted },
                  ]}
                >
                  <Text style={{ color: colors.textMain, fontSize: 12 }}>
                    <Text style={{ fontWeight: "700" }}>{c.authorName}: </Text>
                    {c.content}
                  </Text>
                </View>
              ))}

              <View style={styles.commentRow}>
                <TextInput
                  ref={(el) => {
                    commentRefs.current[item.id] = el;
                  }}
                  placeholder={t.home.commentPlaceholder}
                  placeholderTextColor={colors.textMuted}
                  maxLength={500}
                  value={commentInputs[item.id] ?? ""}
                  onChangeText={(txt) =>
                    setCommentInputs((prev) => ({ ...prev, [item.id]: txt }))
                  }
                  style={[
                    styles.commentInput,
                    {
                      backgroundColor: colors.bgPage,
                      borderColor: colors.borderSubtle,
                      color: colors.textMain,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => {
                    const txt = (commentInputs[item.id] ?? "").trim();
                    if (txt.length < 2) {
                      Alert.alert(
                        "Validation",
                        "Le commentaire doit contenir au moins 2 caractères."
                      );
                      return;
                    }
                    setCommentInputs((prev) => ({ ...prev, [item.id]: "" }));
                    void handleSocialAction({
                      action: "add_comment",
                      postId: item.id,
                      content: txt,
                    });
                  }}
                  style={[
                    styles.sendCommentBtn,
                    { backgroundColor: colors.accentPrimary },
                  ]}
                >
                  <Send size={14} color="#FFFFFF" />
                </Pressable>
              </View>
            </Card>
          ))
        )}

        {/* Sidebar Widgets (AI Assistant, Exams & Tasks, Recognized Clubs) */}
        <Card style={styles.widgetCard}>
          <View style={styles.rowCenter}>
            <Bot size={18} color={colors.accentPrimary} />
            <Text style={[styles.widgetTitle, { color: colors.textMain }]}>
              {t.home.aiTitle}
            </Text>
          </View>
          <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
            {t.home.aiDesc}
          </Text>
          <View style={styles.twoButtons}>
            <Button
              title={t.home.ragBtn}
              variant="secondary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => router.push("/(tabs)/ai")}
            />
            <Button
              title={t.home.agentIaBtn}
              variant="primary"
              size="sm"
              style={{ flex: 1 }}
              onPress={() => router.push("/(tabs)/ai")}
            />
          </View>
        </Card>

        <Card style={styles.widgetCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Calendar size={17} color={colors.accentPrimary} />
              <Text style={[styles.widgetTitle, { color: colors.textMain }]}>
                {t.home.examsTitle}
              </Text>
            </View>
            <Pressable onPress={() => router.push("/(tabs)/courses")}>
              <Text style={{ color: colors.accentPrimary, fontSize: 12, fontWeight: "600" }}>
                {t.home.seeAll}
              </Text>
            </Pressable>
          </View>
          {context.upcomingExams.length === 0 &&
          context.pendingTasks.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              {t.home.noExams}
            </Text>
          ) : (
            <>
              {context.upcomingExams.slice(0, 3).map((ex) => (
                <View
                  key={ex.id}
                  style={[styles.miniItem, { backgroundColor: colors.bgMuted }]}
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
                    {[ex.examDate || ex.date, ex.room].filter(Boolean).join(" — ")}
                  </Text>
                </View>
              ))}
              {context.pendingTasks.slice(0, 2).map((tk) => (
                <View
                  key={tk.id}
                  style={[styles.miniItem, { backgroundColor: colors.bgMuted }]}
                >
                  <Text
                    style={{
                      color: colors.textMain,
                      fontSize: 13,
                      fontWeight: "600",
                    }}
                  >
                    {tk.title}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {tk.dueDate}
                  </Text>
                </View>
              ))}
            </>
          )}
        </Card>

        <Card style={styles.widgetCard}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <Users size={17} color={colors.accentPrimary} />
              <Text style={[styles.widgetTitle, { color: colors.textMain }]}>
                {t.home.clubsTitle}
              </Text>
            </View>
            <Pressable onPress={() => router.push("/services/clubs")}>
              <Text style={{ color: colors.accentPrimary, fontSize: 12, fontWeight: "600" }}>
                {t.home.seeAll}
              </Text>
            </Pressable>
          </View>
          {context.clubs.length === 0 ? (
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              {t.home.noClubs}
            </Text>
          ) : (
            context.clubs.slice(0, 3).map((club) => (
              <View
                key={club.id}
                style={[styles.miniItem, { backgroundColor: colors.bgMuted }]}
              >
                <Text
                  style={{
                    color: colors.textMain,
                    fontSize: 13,
                    fontWeight: "600",
                  }}
                >
                  {club.name}
                </Text>
                {club.upcomingActivity ? (
                  <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                    {club.upcomingActivity}
                  </Text>
                ) : null}
              </View>
            ))
          )}
        </Card>
      </ScrollView>
        </>
      )}

      <CampusDrawer
        visible={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  searchBox: {
    flex: 1,
    height: 36,
    borderRadius: radii.control,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    gap: 6,
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    height: "100%",
  },
  topIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  logoBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    alignItems: "center",
    justifyContent: "center",
  },
  logoHintBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 8,
    borderBottomWidth: 1,
  },
  content: {
    padding: spacing.lg,
    paddingBottom: 110,
    gap: spacing.md,
  },
  roleLabel: {
    fontSize: 13,
    fontWeight: "700",
  },
  composerCard: {
    gap: spacing.sm,
  },
  rowBetween: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: spacing.sm,
  },
  rowCenter: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    flexWrap: "wrap",
  },
  avatarCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: {
    fontSize: 12,
    fontWeight: "700",
  },
  cardHeaderTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  agentChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.control,
    borderWidth: 1,
  },
  postTypeRow: {
    flexDirection: "row",
    gap: spacing.xs,
  },
  smallPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radii.control,
    borderWidth: 1,
  },
  composerInput: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  composerTextarea: {
    minHeight: 70,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 14,
    textAlignVertical: "top",
  },
  filtersRow: {
    gap: spacing.sm,
    paddingVertical: 2,
  },
  filterPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  postCard: {
    gap: spacing.sm,
  },
  authorName: {
    fontSize: 14,
    fontWeight: "700",
  },
  pinnedPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radii.pill,
  },
  postTitle: {
    fontSize: 16,
    fontWeight: "700",
  },
  postFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: spacing.sm,
    borderTopWidth: 1,
  },
  reactionBar: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: spacing.sm,
    borderRadius: radii.card,
    borderWidth: 1,
    marginTop: 4,
  },
  reactionOption: {
    alignItems: "center",
    gap: 2,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  commentBox: {
    padding: spacing.sm,
    borderRadius: radii.control,
  },
  commentRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  commentInput: {
    flex: 1,
    height: 36,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.sm,
    fontSize: 13,
  },
  sendCommentBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    alignItems: "center",
    justifyContent: "center",
  },
  widgetCard: {
    gap: spacing.sm,
  },
  widgetTitle: {
    fontSize: 15,
    fontWeight: "700",
  },
  twoButtons: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  miniItem: {
    padding: spacing.sm,
    borderRadius: radii.control,
    gap: 2,
  },
});
