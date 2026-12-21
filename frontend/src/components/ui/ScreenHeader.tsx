import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Bell, Moon, Sun } from "lucide-react-native";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  onPressNotifications?: () => void;
}

export function ScreenHeader({
  title,
  subtitle,
  onPressNotifications,
}: ScreenHeaderProps) {
  const { colors, isDark, toggleTheme } = useTheme();

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: colors.bgPage,
          borderBottomColor: colors.borderSubtle,
        },
      ]}
    >
      <View style={styles.titleBlock}>
        <Text style={[styles.title, { color: colors.textMain }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      <View style={styles.actions}>
        {onPressNotifications ? (
          <Pressable
            onPress={onPressNotifications}
            style={[
              styles.iconBtn,
              {
                backgroundColor: colors.bgSurface,
                borderColor: colors.borderSubtle,
              },
            ]}
          >
            <Bell size={18} color={colors.textMain} />
          </Pressable>
        ) : null}
        <Pressable
          onPress={toggleTheme}
          style={[
            styles.iconBtn,
            {
              backgroundColor: colors.bgSurface,
              borderColor: colors.borderSubtle,
            },
          ]}
        >
          {isDark ? (
            <Sun size={18} color={colors.textMain} />
          ) : (
            <Moon size={18} color={colors.textMain} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 13,
  },
  actions: {
    flexDirection: "row",
    gap: spacing.sm,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: radii.control,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
