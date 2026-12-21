import React, { useState } from "react";
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Link, useRouter } from "expo-router";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  BookOpen,
  Building2,
  GraduationCap,
  ShieldCheck,
} from "lucide-react-native";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { useAuth } from "../../src/context/AuthContext";
import { ApiError } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

type PortalKey = "student" | "teacher" | "organization" | "admin";

const PORTALS: Array<{
  key: PortalKey;
  label: string;
  desc: string;
  demoEmail?: string;
}> = [
  {
    key: "student",
    label: "Étudiant",
    desc: "Cours, IA, Stages, Logement",
    demoEmail: "azizomrani222@gmail.com",
  },
  {
    key: "teacher",
    label: "Enseignant",
    desc: "Cours, Documents, Quiz, Chats",
  },
  {
    key: "organization",
    label: "Entreprise",
    desc: "Offres de stages & PFE",
  },
  {
    key: "admin",
    label: "Admin",
    desc: "Gestion campus & validations",
    demoEmail: "superadmin222@gmail.com",
  },
];

export default function LoginScreen() {
  const { login, demoLogin } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [selectedPortal, setSelectedPortal] = useState<PortalKey>("student");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activePortal =
    PORTALS.find((p) => p.key === selectedPortal) ?? PORTALS[0];

  const handleLogin = async () => {
    Keyboard.dismiss();
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Veuillez saisir une adresse e-mail valide.");
      return;
    }
    if (password.length < 4) {
      setError("Mot de passe trop court (min 4 caractères).");
      return;
    }
    setSubmitting(true);
    try {
      // No expectedRole sent: any account can log in from any space
      await login(email.trim(), password);
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Impossible de joindre le serveur CampusMate."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoPortal = async () => {
    if (!__DEV__ || !activePortal.demoEmail) return;
    Keyboard.dismiss();
    setError(null);
    setSubmitting(true);
    try {
      await demoLogin(activePortal.demoEmail);
      router.replace("/(tabs)");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Connexion démo indisponible."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const renderIcon = (key: PortalKey, active: boolean) => {
    const color = active ? colors.accentPrimary : colors.textMuted;
    switch (key) {
      case "student":
        return <GraduationCap size={20} color={color} />;
      case "teacher":
        return <BookOpen size={20} color={color} />;
      case "organization":
        return <Building2 size={20} color={color} />;
      case "admin":
        return <ShieldCheck size={20} color={color} />;
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.bgPage }]}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.brand}>
            <View
              style={[styles.logoBox, { backgroundColor: colors.accentSoft }]}
            >
              <GraduationCap size={28} color={colors.accentPrimary} />
            </View>
            <Text style={[styles.title, { color: colors.textMain }]}>
              CampusMate
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Choisissez votre espace pour vous connecter
            </Text>
          </View>

          <View style={styles.portalGrid}>
            {PORTALS.map((portal) => {
              const active = portal.key === selectedPortal;
              return (
                <Pressable
                  key={portal.key}
                  onPress={() => setSelectedPortal(portal.key)}
                  style={[
                    styles.portalItem,
                    {
                      backgroundColor: active
                        ? colors.accentSoft
                        : colors.bgSurface,
                      borderColor: active
                        ? colors.accentPrimary
                        : colors.borderSubtle,
                    },
                  ]}
                >
                  {renderIcon(portal.key, active)}
                  <Text
                    style={[
                      styles.portalLabel,
                      {
                        color: active ? colors.accentPrimary : colors.textMain,
                      },
                    ]}
                  >
                    {portal.label}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={{ color: colors.textMuted, fontSize: 11 }}
                  >
                    {portal.desc}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Card style={styles.card}>
            <Text style={[styles.cardTitle, { color: colors.textMain }]}>
              Connexion — Espace {activePortal.label}
            </Text>

            {error ? (
              <View
                style={[styles.errorBox, { backgroundColor: colors.dangerSoft }]}
              >
                <Text style={[styles.errorText, { color: colors.danger }]}>
                  {error}
                </Text>
              </View>
            ) : null}

            <Input
              label="Email"
              placeholder="Entrez votre adresse e-mail"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={(txt) => {
                if (error) setError(null);
                setEmail(txt);
              }}
            />

            <Input
              label="Mot de passe"
              placeholder="Entrez votre mot de passe"
              secureTextEntry
              value={password}
              onChangeText={(txt) => {
                if (error) setError(null);
                setPassword(txt);
              }}
            />

            <Button
              title="Se connecter"
              size="lg"
              loading={submitting}
              onPress={handleLogin}
            />

            {__DEV__ && activePortal.demoEmail ? (
              <Button
                title={`Accès Démo ${activePortal.label}`}
                variant="secondary"
                size="md"
                disabled={submitting}
                onPress={handleDemoPortal}
              />
            ) : null}
          </Card>

          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              Pas encore de compte ?{" "}
            </Text>
            <Link href="/(auth)/register" asChild>
              <Pressable>
                <Text
                  style={{
                    color: colors.accentPrimary,
                    fontSize: 14,
                    fontWeight: "600",
                  }}
                >
                  Créer un compte
                </Text>
              </Pressable>
            </Link>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  flex: { flex: 1 },
  scroll: {
    flexGrow: 1,
    justifyContent: "center",
    padding: spacing.lg,
    gap: spacing.lg,
  },
  brand: {
    alignItems: "center",
    gap: spacing.xs,
  },
  logoBox: {
    width: 52,
    height: 52,
    borderRadius: radii.card,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    textAlign: "center",
  },
  portalGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  portalItem: {
    width: "48.5%",
    padding: spacing.md,
    borderRadius: radii.card,
    borderWidth: 1,
    gap: 4,
  },
  portalLabel: {
    fontSize: 14,
    fontWeight: "700",
  },
  card: {
    gap: spacing.md,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: "700",
  },
  errorBox: {
    padding: spacing.md,
    borderRadius: radii.control,
  },
  errorText: {
    fontSize: 13,
    fontWeight: "500",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
});
