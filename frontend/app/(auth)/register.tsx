import React, { useState } from "react";
import {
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
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { Input } from "../../src/components/ui/Input";
import { useAuth } from "../../src/context/AuthContext";
import { ApiError } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

type RegisterRole = "student" | "teacher" | "organization";

const ROLES: Array<{ key: RegisterRole; label: string }> = [
  { key: "student", label: "Étudiant" },
  { key: "teacher", label: "Enseignant" },
  { key: "organization", label: "Entreprise" },
];

export default function RegisterScreen() {
  const { register } = useAuth();
  const { colors } = useTheme();
  const router = useRouter();

  const [role, setRole] = useState<RegisterRole>("student");
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleRegister = async () => {
    setError(null);
    setSuccessMsg(null);
    if (fullName.trim().length < 2) {
      setError("Le nom complet doit contenir au moins 2 caractères.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError("Veuillez saisir une adresse e-mail valide.");
      return;
    }
    if (password.length < 8) {
      setError("Mot de passe : 8 caractères minimum.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        role,
      });
      setSuccessMsg(res.message);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Erreur lors de l'inscription."
      );
    } finally {
      setSubmitting(false);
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
          <Card style={styles.card}>
            <Text style={[styles.title, { color: colors.textMain }]}>
              Créer un compte
            </Text>

            <View style={styles.roleGrid}>
              {ROLES.map((item) => {
                const active = item.key === role;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setRole(item.key)}
                    style={[
                      styles.rolePill,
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
                        color: active ? colors.accentPrimary : colors.textMain,
                        fontSize: 13,
                        fontWeight: "600",
                      }}
                    >
                      {item.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {error ? (
              <View
                style={[styles.box, { backgroundColor: colors.dangerSoft }]}
              >
                <Text style={{ color: colors.danger, fontSize: 13 }}>
                  {error}
                </Text>
              </View>
            ) : null}

            {successMsg ? (
              <View
                style={[styles.box, { backgroundColor: colors.successSoft }]}
              >
                <Text style={{ color: colors.success, fontSize: 13 }}>
                  {successMsg}
                </Text>
                <Button
                  title="Aller à la connexion"
                  size="sm"
                  style={{ marginTop: spacing.sm }}
                  onPress={() => router.replace("/(auth)/login")}
                />
              </View>
            ) : null}

            <Input
              label="Nom complet"
              placeholder="Votre nom complet"
              value={fullName}
              onChangeText={setFullName}
            />

            <Input
              label="Email"
              placeholder="votre.email@universite.tn"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
            />

            <Input
              label="Mot de passe (8+ caractères)"
              placeholder="Minimum 8 caractères"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
            />

            <Button
              title="S'inscrire"
              size="lg"
              loading={submitting}
              onPress={handleRegister}
            />
          </Card>

          <View style={styles.footer}>
            <Text style={{ color: colors.textSecondary, fontSize: 14 }}>
              Déjà inscrit ?{" "}
            </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable>
                <Text
                  style={{
                    color: colors.accentPrimary,
                    fontSize: 14,
                    fontWeight: "600",
                  }}
                >
                  Se connecter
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
    padding: spacing.xl,
    gap: spacing.xl,
  },
  card: { gap: spacing.lg },
  title: { fontSize: 20, fontWeight: "700" },
  roleGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.sm,
  },
  rolePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radii.control,
    borderWidth: 1,
  },
  box: { padding: spacing.md, borderRadius: radii.control },
  footer: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
  },
});
