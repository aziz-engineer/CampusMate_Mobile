import React from "react";
import { View, type ViewProps, StyleSheet } from "react-native";
import { useTheme } from "../../theme/ThemeContext";
import { radii, spacing } from "../../theme/tokens";

interface CardProps extends ViewProps {
  padded?: boolean;
  muted?: boolean;
}

export function Card({
  children,
  padded = true,
  muted = false,
  style,
  ...rest
}: CardProps) {
  const { colors } = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: muted ? colors.bgMuted : colors.bgSurface,
          borderColor: colors.borderSubtle,
          padding: padded ? spacing.lg : 0,
        },
        style,
      ]}
      {...rest}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.card,
    borderWidth: 1,
  },
});
