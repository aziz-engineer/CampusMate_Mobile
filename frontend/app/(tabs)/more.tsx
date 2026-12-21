import React from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  Bell,
  ChevronRight,
  Globe,
  Moon,
  ShieldCheck,
  Sun,
  UserPen,
} from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ScreenHeader } from "../../src/components/ui/ScreenHeader";
import { useAuth } from "../../src/context/AuthContext";
import { useLocale } from "../../src/context/LocaleContext";
import type { AppLocale } from "../../src/i18n/translations";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

function getInitials(name?: string): string {
  if (!name) return "CM";
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

const LANGS: Array<{ key: AppLocale; label: string }> = [
  { key: "fr", label: "FR" },
  { key: "en", label: "EN" },
  { key: "ar", label: "AR" },
];

export default function ProfileTabScreen() {
  const { user, logout } = useAuth();
  const { locale, setLocale, t } = useLocale();
  const { colors, isDark, toggleTheme } = useTheme();
  const router = useRouter();

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <ScreenHeader
        title={t.profile.title}
        subtitle={user?.email}
        onPressNotifications={() => router.push("/services/notifications")}
      />

      <ScrollView contentContainerStyle={styles.content}>
        {/* Profile Header Card */}
        <Card style={styles.profileCard}>
          <View style={styles.profileTop}>
            <View
              style={[
                styles.avatar,
                { backgroundColor: colors.accentSoft },
              ]}
            >
              <Text
                style={[styles.avatarText, { color: colors.accentPrimary }]}
              >
                {getInitials(user?.fullName)}
              </Text>
            </View>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.name, { color: colors.textMain }]}>
                {user?.fullName ?? "Utilisateur"}
              </Text>
              <Text style={{ color: colors.textSecondary, fontSize: 13 }}>
                {user?.email}
              </Text>
              <Badge label={user?.role ?? "student"} tone="accent" />
            </View>
          </View>

          <Button
            title={t.profile.editBtn}
            variant="secondary"
            size="md"
            onPress={() => router.push("/services/profile")}
          />
        </Card>

        {/* Admin Validation Shortcut */}
        {user?.role === "super_admin" || user?.role === "university_admin" ? (
          <Pressable onPress={() => router.push("/services/admin-users")}>
            <Card style={[styles.rowCard, { borderColor: colors.accentPrimary }]}>
              <View style={styles.rowLeft}>
                <ShieldCheck size={19} color={colors.accentPrimary} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.rowTitle, { color: colors.accentPrimary }]}
                  >
                    {t.profile.adminTitle}
                  </Text>
                  <Text style={{ color: colors.textMuted, fontSize: 12 }}>
                    {t.profile.adminDesc}
                  </Text>
                </View>
              </View>
              <ChevronRight size={18} color={colors.accentPrimary} />
            </Card>
          </Pressable>
        ) : null}

        {/* Language Switcher FR / EN / AR */}
        <Card style={styles.langCard}>
          <View style={styles.rowLeft}>
            <Globe size={18} color={colors.accentPrimary} />
            <Text style={[styles.rowTitle, { color: colors.textMain }]}>
              {t.profile.language}
            </Text>
          </View>
          <View style={styles.langRow}>
            {LANGS.map((l) => {
              const active = locale === l.key;
              return (
                <Pressable
                  key={l.key}
                  onPress={() => setLocale(l.key)}
                  style={[
                    styles.langPill,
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
                      color: active ? "#FFFFFF" : colors.textMain,
                      fontSize: 13,
                      fontWeight: "700",
                    }}
                  >
                    {l.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </Card>

        {/* Preferences */}
        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          {t.profile.settings}
        </Text>

        <Pressable onPress={() => router.push("/services/profile")}>
          <Card style={styles.rowCard}>
            <View style={styles.rowLeft}>
              <UserPen size={18} color={colors.textSecondary} />
              <Text style={[styles.rowTitle, { color: colors.textMain }]}>
                {t.profile.personalInfo}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Card>
        </Pressable>

        <Pressable onPress={() => router.push("/services/notifications")}>
          <Card style={styles.rowCard}>
            <View style={styles.rowLeft}>
              <Bell size={18} color={colors.textSecondary} />
              <Text style={[styles.rowTitle, { color: colors.textMain }]}>
                {t.profile.notifications}
              </Text>
            </View>
            <ChevronRight size={18} color={colors.textMuted} />
          </Card>
        </Pressable>

        <Pressable onPress={toggleTheme}>
          <Card style={styles.rowCard}>
            <View style={styles.rowLeft}>
              {isDark ? (
                <Sun size={18} color={colors.textSecondary} />
              ) : (
                <Moon size={18} color={colors.textSecondary} />
              )}
              <Text style={[styles.rowTitle, { color: colors.textMain }]}>
                {t.profile.theme} : {isDark ? t.profile.dark : t.profile.light}
              </Text>
            </View>
            <Badge label={t.profile.change} tone="neutral" />
          </Card>
        </Pressable>

        <Button
          title={t.profile.logout}
          variant="danger"
          size="lg"
          style={{ marginTop: spacing.md }}
          onPress={logout}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { padding: spacing.lg, paddingBottom: 110, gap: spacing.md },
  profileCard: { gap: spacing.md },
  profileTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: radii.pill,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: 18, fontWeight: "700" },
  name: { fontSize: 18, fontWeight: "700" },
  sectionTitle: { fontSize: 15, fontWeight: "700", marginTop: spacing.xs },
  langCard: { gap: spacing.sm },
  langRow: { flexDirection: "row", gap: spacing.sm },
  langPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.control,
    borderWidth: 1,
    alignItems: "center",
  },
  rowCard: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  rowLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  rowTitle: { fontSize: 14, fontWeight: "600" },
});
