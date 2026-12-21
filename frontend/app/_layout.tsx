import React, { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Easing,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GraduationCap } from "lucide-react-native";
import { AuthProvider, useAuth } from "../src/context/AuthContext";
import { LocaleProvider } from "../src/context/LocaleContext";
import { ThemeProvider, useTheme } from "../src/theme/ThemeContext";

function BrandedSplash() {
  const spinAnim = useRef(new Animated.Value(0)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.timing(spinAnim, {
        toValue: 1,
        duration: 5000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    ).start();

    Animated.timing(progressAnim, {
      toValue: 1,
      duration: 1800,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [spinAnim, progressAnim]);

  const spin = spinAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  const barWidth = progressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["8%", "100%"],
  });

  return (
    <View style={styles.splash}>
      <StatusBar style="light" />

      {/* Glowing Orbital Rings + Logo */}
      <View style={styles.logoStage}>
        <Animated.View
          style={[styles.orbitRing, { transform: [{ rotate: spin }] }]}
        >
          <View style={styles.orbitDot} />
        </Animated.View>
        <View style={styles.orbitGlow} />
        <View style={styles.logoCard}>
          <GraduationCap size={46} color="#FFFFFF" />
        </View>
      </View>

      {/* Brand Title & Tagline */}
      <View style={styles.textBlock}>
        <Text style={styles.splashTitle}>CampusMate</Text>
        <View style={styles.accentLine} />
        <Text style={styles.tagline}>LE PORTAIL UNIVERSITAIRE INTELLIGENT</Text>
        <Text style={styles.subtitle}>
          La solution tout-en-un pour moderniser et{"\n"}connecter la vie
          académique
        </Text>
      </View>

      {/* Loading Indicator & Progress Bar */}
      <View style={styles.loaderBlock}>
        <ActivityIndicator size="small" color="#60A5FA" />
        <View style={styles.progressTrack}>
          <Animated.View style={[styles.progressFill, { width: barWidth }]} />
        </View>
        <Text style={styles.loadingText}>Chargement...</Text>
      </View>
    </View>
  );
}

function RootNavigator() {
  const { isAuthenticated, isLoading } = useAuth();
  const { isDark } = useTheme();
  const segments = useSegments();
  const router = useRouter();
  const [minSplashDone, setMinSplashDone] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMinSplashDone(true), 1900);
    return () => clearTimeout(timer);
  }, []);

  const showSplash = isLoading || !minSplashDone;

  useEffect(() => {
    if (showSplash) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, showSplash, segments, router]);

  if (showSplash) {
    return <BrandedSplash />;
  }

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(tabs)" />
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <LocaleProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </LocaleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  splash: {
    flex: 1,
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#070D1F",
    paddingVertical: 72,
    paddingHorizontal: 28,
  },
  logoStage: {
    marginTop: 32,
    width: 170,
    height: 170,
    alignItems: "center",
    justifyContent: "center",
  },
  orbitGlow: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(36, 87, 214, 0.22)",
  },
  orbitRing: {
    position: "absolute",
    width: 156,
    height: 156,
    borderRadius: 78,
    borderWidth: 1.5,
    borderColor: "rgba(96, 165, 250, 0.45)",
    alignItems: "center",
  },
  orbitDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#93C5FD",
    marginTop: -4,
  },
  logoCard: {
    width: 92,
    height: 92,
    borderRadius: 24,
    backgroundColor: "#2457D6",
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#3B82F6",
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: 22,
    elevation: 12,
  },
  textBlock: {
    alignItems: "center",
    gap: 10,
  },
  splashTitle: {
    fontSize: 34,
    fontWeight: "800",
    color: "#FFFFFF",
    letterSpacing: -0.6,
  },
  accentLine: {
    width: 140,
    height: 2,
    backgroundColor: "#2457D6",
    borderRadius: 2,
  },
  tagline: {
    fontSize: 12,
    fontWeight: "700",
    color: "#60A5FA",
    letterSpacing: 1.1,
    textAlign: "center",
    marginTop: 2,
  },
  subtitle: {
    fontSize: 13,
    color: "#CBD5E1",
    textAlign: "center",
    lineHeight: 20,
    marginTop: 4,
  },
  loaderBlock: {
    width: "75%",
    alignItems: "center",
    gap: 12,
  },
  progressTrack: {
    width: "100%",
    height: 3,
    backgroundColor: "rgba(148, 163, 184, 0.2)",
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#60A5FA",
    borderRadius: 3,
  },
  loadingText: {
    fontSize: 12,
    color: "#94A3B8",
    letterSpacing: 0.4,
  },
});
