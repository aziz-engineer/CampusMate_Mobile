import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

type Tone = "neutral" | "accent" | "success" | "warning" | "danger";

interface BadgeProps {
  label: string;
  tone?: Tone;
}

export function Badge({ label, tone = "neutral" }: BadgeProps) {
  const { colors } = useTheme();

  const palette: Record<Tone, { bg: string; text: string }> = {
    neutral: { bg: colors.bgMuted, text: colors.textSecondary },
    accent: { bg: colors.accentSoft, text: colors.accentPrimary },
    success: { bg: colors.successSoft, text: colors.success },
    warning: { bg: colors.warningSoft, text: colors.warning },
    danger: { bg: colors.dangerSoft, text: colors.danger },
  };

  return (
    <View style={[styles.badge, { backgroundColor: palette[tone].bg }]}>
      <Text style={[styles.text, { color: palette[tone].text }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.pill,
  },
  text: {
    fontSize: 12,
    fontWeight: "600",
  },
});
