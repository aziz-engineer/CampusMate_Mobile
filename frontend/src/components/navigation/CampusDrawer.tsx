import React, { useState } from "react";
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Calendar,
  CalendarClock,
  ClipboardList,
  FilePlus2,
  FileText,
  GraduationCap,
  Home,
  Home as HomeIcon,
  Layers,
  LayoutDashboard,
  LogOut,
  Megaphone,
  MessageSquare,
  Minus,
  PenTool,
  Plus,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  X,
  Zap,
} from "lucide-react-native";
import { useAuth } from "../../context/AuthContext";
import { useLocale } from "../../context/LocaleContext";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface CampusDrawerProps {
  visible: boolean;
  onClose: () => void;
}

export function CampusDrawer({ visible, onClose }: CampusDrawerProps) {
  const { user, logout } = useAuth();
  const { t } = useLocale();
  const { colors } = useTheme();
  const router = useRouter();

  const [expanded, setExpanded] = useState<Record<string, boolean>>({
    campus: true,
    study: true,
    studio: true,
    services: false,
  });

  const toggleSection = (key: string) => {
    setExpanded((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const go = (route: string) => {
    onClose();
    router.push(route as never);
  };

  const SECTIONS =
    user?.role === "teacher"
      ? [
          {
            key: "campus",
            title: "ESPACE ENSEIGNANT",
            items: [
              { label: "Tableau de bord", route: "/(tabs)", icon: LayoutDashboard },
              { label: "Mes Cours & Matières", route: "/(tabs)/courses", icon: BookOpen },
              { label: "Documents & RAG", route: "/services/teacher-docs", icon: FileText },
              { label: "Quiz IA", route: "/services/teacher-quiz", icon: Sparkles },
              { label: "Annonces", route: "/services/teacher-announcements", icon: Megaphone },
              { label: "Groupes Académiques", route: "/chats", icon: MessageSquare },
              { label: "Mes Points & Cadeaux", route: "/services/teacher-rewards", icon: Award },
              { label: "Paramètres", route: "/(tabs)/more", icon: Settings },
            ],
          },
        ]
      : user?.role === "organization"
      ? [
          {
            key: "campus",
            title: "ESPACE ORGANISATION",
            items: [
              { label: "Tableau de bord", route: "/(tabs)", icon: LayoutDashboard },
              { label: "Offres de Stage", route: "/services/org-offers", icon: Briefcase },
              { label: "Nouvelle Offre", route: "/services/org-new-offer", icon: FilePlus2 },
              { label: "Candidatures Reçues", route: "/services/org-applications", icon: ClipboardList },
              { label: "Profil Organisation", route: "/services/org-profile", icon: Building2 },
              { label: "Vérification", route: "/services/org-profile", icon: ShieldCheck },
              { label: "Paramètres", route: "/(tabs)/more", icon: Settings },
            ],
          },
        ]
      : user?.role === "super_admin" || user?.role === "university_admin"
      ? [
          {
            key: "campus",
            title: "SUPER ADMINISTRATION",
            items: [
              { label: "Vue Plateforme", route: "/(tabs)", icon: LayoutDashboard },
              { label: "Business Control", route: "/services/admin-business", icon: BarChart3 },
              { label: "Universités (Tenants)", route: "/services/admin-tenants", icon: Building2 },
              { label: "Comptes & Rôles", route: "/services/admin-users", icon: Users },
              { label: "Organisations", route: "/services/admin-orgs", icon: Briefcase },
              { label: "Signalements", route: "/services/admin-reports", icon: AlertTriangle },
              { label: "Journaux d'Audit", route: "/services/admin-audit", icon: FileText },
              { label: "Configuration", route: "/services/admin-settings", icon: Settings },
            ],
          },
        ]
      : [
          {
            key: "campus",
            title: t.drawer.campus,
            items: [
              { label: t.drawer.home, route: "/(tabs)", icon: HomeIcon },
              { label: t.drawer.university, route: "/(tabs)/community", icon: Building2 },
              { label: t.drawer.messages, route: "/chats", icon: MessageSquare },
              { label: t.drawer.clubs, route: "/services/clubs", icon: Users },
              { label: t.drawer.events, route: "/(tabs)/community", icon: Calendar },
              { label: t.drawer.marketplace, route: "/services/marketplace", icon: ShoppingBag },
              { label: t.drawer.housing, route: "/services/housing", icon: Home },
            ],
          },
          {
            key: "study",
            title: t.drawer.study,
            items: [
              { label: t.drawer.courses, route: "/(tabs)/courses", icon: BookOpen },
              { label: "Study Planner IA", route: "/services/study-planner", icon: CalendarClock },
              { label: t.drawer.ai, route: "/(tabs)/ai", icon: Bot },
              { label: "CV Builder & Carrière", route: "/services/cv-builder", icon: Award },
              { label: t.drawer.internships, route: "/services/internships", icon: Briefcase },
            ],
          },
          {
            key: "studio",
            title: "IA, STUDIO & LAUNCHPAD",
            items: [
              { label: "AI Agent", route: "/(tabs)/ai", icon: Bot },
              { label: "Creation Studio", route: "/services/studio", icon: Layers },
              { label: "Social Posts Writer", route: "/services/social-writer", icon: PenTool },
              { label: "Automations", route: "/services/automations", icon: Zap },
            ],
          },
          {
            key: "services",
            title: "SERVICES & COMPTE",
            items: [
              { label: t.profile.title, route: "/(tabs)/more", icon: User },
              { label: t.profile.settings, route: "/services/profile", icon: Settings },
            ],
          },
        ];

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent
      onRequestClose={onClose}
    >
      <View style={styles.backdrop}>
        <SafeAreaView
          edges={["top", "bottom"]}
          style={[
            styles.drawer,
            {
              backgroundColor: colors.bgSurface,
              borderRightColor: colors.borderSubtle,
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { borderBottomColor: colors.borderSubtle },
            ]}
          >
            <View style={styles.brandRow}>
              <View
                style={[
                  styles.logoBox,
                  { backgroundColor: colors.accentPrimary },
                ]}
              >
                <GraduationCap size={18} color="#FFFFFF" />
              </View>
              <View>
                <Text style={[styles.brandName, { color: colors.textMain }]}>
                  CampusMate
                </Text>
                <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                  ISET Béja
                </Text>
              </View>
            </View>
            <Pressable onPress={onClose} hitSlop={8}>
              <X size={20} color={colors.textMuted} />
            </Pressable>
          </View>

          {/* Navigation Sections with - / + collapse */}
          <ScrollView contentContainerStyle={styles.scroll}>
            {user?.role === "super_admin" || user?.role === "university_admin" ? (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>
                  {t.drawer.admin}
                </Text>
                <Pressable
                  onPress={() => go("/services/admin-users")}
                  style={[
                    styles.navItem,
                    { backgroundColor: colors.accentSoft },
                  ]}
                >
                  <ShieldCheck size={17} color={colors.accentPrimary} />
                  <Text
                    style={[
                      styles.navLabel,
                      { color: colors.accentPrimary, fontWeight: "700" },
                    ]}
                  >
                    {t.drawer.adminValidation}
                  </Text>
                </Pressable>
              </View>
            ) : null}

            {SECTIONS.map((sec) => {
              const isOpen = expanded[sec.key] !== false;
              return (
                <View key={sec.key} style={styles.section}>
                  <Pressable
                    onPress={() => toggleSection(sec.key)}
                    style={styles.sectionHeaderRow}
                  >
                    <Text
                      style={[styles.sectionTitle, { color: colors.textMuted }]}
                    >
                      {sec.title}
                    </Text>
                    {isOpen ? (
                      <Minus size={14} color={colors.textMuted} />
                    ) : (
                      <Plus size={14} color={colors.textMuted} />
                    )}
                  </Pressable>

                  {isOpen
                    ? sec.items.map((item) => {
                        const Icon = item.icon;
                        return (
                          <Pressable
                            key={item.label}
                            onPress={() => go(item.route)}
                            style={({ pressed }) => [
                              styles.navItem,
                              pressed && { backgroundColor: colors.bgMuted },
                            ]}
                          >
                            <Icon size={17} color={colors.textSecondary} />
                            <Text
                              style={[
                                styles.navLabel,
                                { color: colors.textMain },
                              ]}
                            >
                              {item.label}
                            </Text>
                          </Pressable>
                        );
                      })
                    : null}
                </View>
              );
            })}
          </ScrollView>

          {/* Footer User + Sign out */}
          <View
            style={[
              styles.footer,
              { borderTopColor: colors.borderSubtle },
            ]}
          >
            <Pressable
              onPress={() => go("/(tabs)/more")}
              style={[styles.userBox, { backgroundColor: colors.bgMuted }]}
            >
              <Text
                numberOfLines={1}
                style={{
                  color: colors.textMain,
                  fontSize: 13,
                  fontWeight: "700",
                }}
              >
                {user?.fullName ?? "Utilisateur"}
              </Text>
              <Text style={{ color: colors.textMuted, fontSize: 11 }}>
                {user?.role ?? "student"} • ISET Béja
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                onClose();
                void logout();
              }}
              style={[
                styles.signOutBtn,
                { borderColor: colors.borderSubtle },
              ]}
            >
              <LogOut size={15} color={colors.textSecondary} />
              <Text
                style={{
                  color: colors.textSecondary,
                  fontSize: 13,
                  fontWeight: "600",
                }}
              >
                {t.drawer.signOut}
              </Text>
            </Pressable>
          </View>
        </SafeAreaView>

        <Pressable style={styles.overlayTouch} onPress={onClose} />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  drawer: {
    width: "80%",
    maxWidth: 320,
    borderRightWidth: 1,
  },
  overlayTouch: {
    flex: 1,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  brandRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  logoBox: {
    width: 34,
    height: 34,
    borderRadius: radii.control,
    alignItems: "center",
    justifyContent: "center",
  },
  brandName: {
    fontSize: 15,
    fontWeight: "700",
  },
  scroll: {
    padding: spacing.md,
    gap: spacing.md,
  },
  section: {
    gap: 2,
  },
  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 0.6,
  },
  navItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: 9,
    borderRadius: radii.control,
  },
  navLabel: {
    fontSize: 14,
    fontWeight: "500",
  },
  footer: {
    padding: spacing.md,
    borderTopWidth: 1,
    gap: spacing.sm,
  },
  userBox: {
    padding: spacing.sm,
    borderRadius: radii.control,
    gap: 2,
  },
  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
    paddingVertical: 9,
    borderRadius: radii.control,
    borderWidth: 1,
  },
});
