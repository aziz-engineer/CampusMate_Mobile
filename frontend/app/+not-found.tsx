import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { Link, Stack } from "expo-router";
import { Button } from "../src/components/ui/Button";
import { useTheme } from "../src/theme/ThemeContext";
import { spacing } from "../src/theme/tokens";

export default function NotFoundScreen() {
  const { colors } = useTheme();

  return (
    <>
      <Stack.Screen options={{ title: "Page introuvable" }} />
      <View style={[styles.container, { backgroundColor: colors.bgPage }]}>
        <Text style={[styles.title, { color: colors.textMain }]}>
          Page introuvable
        </Text>
        <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
          Cet écran n&apos;existe pas dans CampusMate.
        </Text>
        <Link href="/(tabs)" asChild>
          <Button title="Retour à l'accueil" size="md" />
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: spacing.xl,
    gap: spacing.md,
  },
  title: {
    fontSize: 20,
    fontWeight: "700",
  },
});
