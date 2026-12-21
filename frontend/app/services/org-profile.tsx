import React, { useEffect, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Building2, ShieldCheck } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPatch } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface OrgData {
  name: string;
  sector?: string;
  city?: string;
  website?: string;
  description?: string;
  registrationNumber?: string;
  verificationStatus?: string;
}

export default function OrgProfileScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [name, setName] = useState("");
  const [sector, setSector] = useState("");
  const [city, setCity] = useState("");
  const [website, setWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [regNumber, setRegNumber] = useState("");
  const [verificationStatus, setVerificationStatus] = useState("pending");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      try {
        const res = await apiGet<{ organization?: OrgData | null }>(
          "/api/internships"
        );
        const o = res.organization;
        if (o) {
          setName(o.name ?? "");
          setSector(o.sector ?? "");
          setCity(o.city ?? "");
          setWebsite(o.website ?? "");
          setDescription(o.description ?? "");
          setRegNumber(o.registrationNumber ?? "");
          setVerificationStatus(o.verificationStatus ?? "pending");
        }
      } catch {
        // ignore
      }
    })();
  }, []);

  const handleSave = async () => {
    if (saving) return;
    if (name.trim().length < 2) {
      Alert.alert("Validation", "Le nom de l'organisation est requis (min 2 caractères).");
      return;
    }
    if (website.trim() && !/^https?:\/\//i.test(website.trim())) {
      Alert.alert("Validation", "Le site web doit commencer par http:// ou https://.");
      return;
    }
    setSaving(true);
    try {
      await apiPatch("/api/internships", {
        action: "update_org_profile",
        name: name.trim(),
        sector: sector.trim() || undefined,
        city: city.trim() || undefined,
        website: website.trim() || undefined,
        description: description.trim() || undefined,
        registrationNumber: regNumber.trim() || undefined,
      });
      Alert.alert("Succès", "Profil et dossier de vérification mis à jour.");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Sauvegarde impossible."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView
      edges={["top"]}
      style={[styles.safe, { backgroundColor: colors.bgPage }]}
    >
      <View
        style={[
          styles.header,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <Button
          title="Retour"
          variant="ghost"
          size="sm"
          onPress={() => router.back()}
        />
        <Text style={[styles.headerTitle, { color: colors.textMain }]}>
          Profil Organisation
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <View style={styles.rowBetween}>
            <View style={styles.rowCenter}>
              <ShieldCheck size={17} color={colors.accentPrimary} />
              <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
                Statut de vérification
              </Text>
            </View>
            <Badge
              label={verificationStatus}
              tone={verificationStatus === "verified" ? "success" : "warning"}
            />
          </View>
          <TextInput
            placeholder="Numéro RC (ex: TN-RC-BEJA-2024-088)"
            placeholderTextColor={colors.textMuted}
            value={regNumber}
            onChangeText={setRegNumber}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
        </Card>

        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Building2 size={17} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Informations de l&apos;Organisation
            </Text>
          </View>

          <TextInput
            placeholder="Nom de l'entreprise"
            placeholderTextColor={colors.textMuted}
            value={name}
            onChangeText={setName}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
          <TextInput
            placeholder="Secteur d'activité"
            placeholderTextColor={colors.textMuted}
            value={sector}
            onChangeText={setSector}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
          <TextInput
            placeholder="Ville"
            placeholderTextColor={colors.textMuted}
            value={city}
            onChangeText={setCity}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
          <TextInput
            placeholder="Site web (https://...)"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            value={website}
            onChangeText={setWebsite}
            style={[
              styles.input,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />
          <TextInput
            placeholder="Description de l'entreprise..."
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            multiline
            style={[
              styles.textarea,
              {
                backgroundColor: colors.bgPage,
                borderColor: colors.borderSubtle,
                color: colors.textMain,
              },
            ]}
          />

          <Button
            title="Enregistrer"
            size="lg"
            loading={saving}
            onPress={handleSave}
          />
        </Card>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  headerTitle: { fontSize: 17, fontWeight: "700" },
  content: { padding: spacing.lg, gap: spacing.md },
  card: { gap: spacing.sm },
  rowCenter: { flexDirection: "row", alignItems: "center", gap: spacing.xs },
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 88,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
});
