import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import { Award, Eye, FileEdit, Sparkles } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { useAuth } from "../../src/context/AuthContext";
import { useLocale } from "../../src/context/LocaleContext";
import { API_BASE_URL, ApiError, apiGet, apiPost } from "../../src/lib/api";
import { getAuthToken } from "../../src/lib/storage";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface CVProfile {
  id: string;
  title: string;
  fullName: string;
  email: string;
  phone?: string;
  city?: string;
  headline: string;
  summary: string;
  skills?: string[];
  languages?: string[];
  education?: Array<{ school: string; degree: string; period: string }>;
  experience?: Array<{
    role: string;
    company: string;
    period: string;
    details: string;
  }>;
}

type EditorTab = "identite" | "parcours" | "competences" | "ia";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export default function CvBuilderScreen() {
  const { user } = useAuth();
  const { colors } = useTheme();
  const { locale } = useLocale();
  const router = useRouter();

  const [viewMode, setViewMode] = useState<"editor" | "preview">("editor");
  const [editorTab, setEditorTab] = useState<EditorTab>("identite");

  const [cvId, setCvId] = useState<string | undefined>(undefined);
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Béja, Tunisie");
  const [headline, setHeadline] = useState("Étudiant(e) Universitaire");
  const [summary, setSummary] = useState("");
  const [skillsText, setSkillsText] = useState("TypeScript, React, Node.js");
  const [languagesText, setLanguagesText] = useState(
    "Français (Courant), Arabe (Natif), Anglais (B2)"
  );
  const [educationText, setEducationText] = useState(
    "ISET Béja — Licence DSI (2025 - Présent)"
  );
  const [experienceText, setExperienceText] = useState("");
  const [aiScore, setAiScore] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ cv?: CVProfile; cvs?: CVProfile[] }>(
        "/api/ai/career"
      );
      const current = res.cv ?? res.cvs?.[0] ?? null;
      if (current) {
        setCvId(current.id);
        setFullName(current.fullName || user?.fullName || "");
        setEmail(current.email || user?.email || "");
        setPhone(current.phone || "");
        setCity(current.city || "Béja, Tunisie");
        setHeadline(current.headline || "Étudiant(e) Universitaire");
        setSummary(current.summary || "");
        if (current.skills?.length) setSkillsText(current.skills.join(", "));
        if (current.languages?.length) {
          setLanguagesText(current.languages.join(", "));
        }
        if (current.education?.length) {
          setEducationText(
            current.education
              .map((e) => `${e.school} — ${e.degree} (${e.period})`)
              .join("\n")
          );
        }
        if (current.experience?.length) {
          setExperienceText(
            current.experience
              .map((x) => `${x.role} @ ${x.company} (${x.period}): ${x.details}`)
              .join("\n")
          );
        }
      }
    } catch {
      // keep defaults
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const skillsList = skillsText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const languagesList = languagesText
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

  const buildPayload = () => ({
    id: cvId,
    title: "CV Principal",
    fullName: fullName.trim() || user?.fullName || "Étudiant",
    email: email.trim() || user?.email || "student@campusmate.tn",
    phone: phone.trim(),
    city: city.trim(),
    headline: headline.trim() || "Étudiant(e) Universitaire",
    summary: summary.trim(),
    skills: skillsList,
    languages: languagesList,
    education: educationText.trim()
      ? [
          {
            school: educationText.split("—")[0]?.trim() || "ISET Béja",
            degree:
              educationText.split("—")[1]?.trim() || educationText.trim(),
            period: "2025 - Présent",
          },
        ]
      : [],
    experience: experienceText.trim()
      ? [
          {
            role: "Stagiaire / Projet",
            company: "CampusMate",
            period: "2026",
            details: experienceText.trim(),
          },
        ]
      : [],
    language: locale,
    isDefault: true,
  });

  const handleSave = async () => {
    if (busy) return;
    if (fullName.trim().length < 2) {
      Alert.alert("Validation", "Le nom complet doit contenir au moins 2 caractères.");
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      Alert.alert("Validation", "Veuillez saisir une adresse e-mail valide.");
      return;
    }
    const digitsOnly = phone.replace(/\D/g, "");
    if (phone.trim() && digitsOnly.length < 8) {
      Alert.alert("Validation", "Le numéro de téléphone doit contenir au moins 8 chiffres.");
      return;
    }
    if (headline.trim().length < 2) {
      Alert.alert("Validation", "Le titre professionnel est requis (min 2 caractères).");
      return;
    }
    setBusy(true);
    try {
      const token = await getAuthToken();
      const response = await fetch(`${API_BASE_URL}/api/ai/career`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(buildPayload()),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new ApiError(data?.error || "Erreur sauvegarde CV", response.status);
      }
      if (data.cv?.id) setCvId(data.cv.id);
      Alert.alert("CV enregistré", "Votre CV a été sauvegardé avec succès.");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Sauvegarde impossible."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleTailorAI = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiPost<{
        improvedSummary?: string;
        text?: string;
        result?: string;
        suggestion?: string;
      }>("/api/ai/career", {
        action: "ai_assist",
        task: "improve_summary",
        cvId,
        targetLocale: locale,
      });
      const nextSummary =
        res.improvedSummary || res.text || res.result || res.suggestion;
      if (nextSummary) setSummary(nextSummary);
      Alert.alert("CV optimisé par l'IA", "Votre résumé a été amélioré.");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Optimisation impossible."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEvaluate = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const res = await apiPost<{
        evaluation?: { score?: number; improvements?: string[] };
      }>("/api/ai/career", { action: "evaluate", cvId });
      const ev = res.evaluation;
      const tips = ev?.improvements?.slice(0, 2).join(" • ");
      setAiScore(`Score IA : ${ev?.score ?? 85}/100${tips ? `\n${tips}` : ""}`);
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Évaluation impossible."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadPdf = async () => {
    if (busy) return;
    setBusy(true);
    const html = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <style>
            * { box-sizing: border-box; }
            body { font-family: Arial, sans-serif; margin: 0; padding: 0; color: #171A21; }
            .page { display: flex; min-height: 100vh; }
            .sidebar { width: 34%; background: #F1F5F9; padding: 28px 20px; }
            .main { width: 66%; padding: 28px 26px; }
            h1 { margin: 0 0 4px 0; font-size: 24px; color: #171A21; }
            .headline { color: #2457D6; font-size: 14px; font-weight: 700; margin-bottom: 12px; }
            .divider { height: 2px; background: #2457D6; margin-bottom: 16px; }
            h2 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.8px; color: #2457D6; margin: 16px 0 6px 0; }
            p, li { font-size: 12px; color: #334155; line-height: 1.5; margin: 4px 0; }
            .chip { display: inline-block; background: #FFFFFF; border: 1px solid #CBD5E1; padding: 3px 8px; border-radius: 6px; font-size: 11px; margin: 2px 3px 2px 0; }
          </style>
        </head>
        <body>
          <div class="page">
            <div class="sidebar">
              <h2>Contact</h2>
              <p>${escapeHtml(email || "")}</p>
              ${phone ? `<p>${escapeHtml(phone)}</p>` : ""}
              ${city ? `<p>${escapeHtml(city)}</p>` : ""}
              <h2>Compétences</h2>
              <div>${skillsList.map((s) => `<span class="chip">${escapeHtml(s)}</span>`).join("")}</div>
              <h2>Langues</h2>
              ${languagesList.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}
            </div>
            <div class="main">
              <h1>${escapeHtml(fullName || "Étudiant")}</h1>
              <div class="headline">${escapeHtml(headline)}</div>
              <div class="divider"></div>
              <h2>Profil</h2>
              <p>${escapeHtml(summary || "Étudiant(e) motivé(e) à la recherche d'une opportunité de stage.")}</p>
              <h2>Formation</h2>
              <p>${escapeHtml(educationText)}</p>
              ${experienceText ? `<h2>Expériences & Projets</h2><p>${escapeHtml(experienceText)}</p>` : ""}
            </div>
          </div>
        </body>
      </html>
    `;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          UTI: ".pdf",
          dialogTitle: `CV_${fullName || "CampusMate"}.pdf`,
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      try {
        await Print.printAsync({ html });
      } catch {
        await Share.share({
          title: `CV — ${fullName}`,
          message: `${fullName}\n${headline}\n${email} | ${phone} | ${city}\n\nProfil:\n${summary}\n\nCompétences: ${skillsText}\n\nFormation:\n${educationText}\n\nExpériences:\n${experienceText}`,
        });
      }
    } finally {
      setBusy(false);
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
          Studio CV & Carrière IA
        </Text>
        <View style={{ width: 64 }} />
      </View>

      {/* Top Mode Switcher: Éditeur vs Aperçu A4 (Canva-style) */}
      <View
        style={[
          styles.modeBar,
          {
            backgroundColor: colors.bgSurface,
            borderBottomColor: colors.borderSubtle,
          },
        ]}
      >
        <Pressable
          onPress={() => setViewMode("editor")}
          style={[
            styles.modeBtn,
            {
              backgroundColor:
                viewMode === "editor" ? colors.accentPrimary : colors.bgMuted,
            },
          ]}
        >
          <FileEdit
            size={15}
            color={viewMode === "editor" ? "#FFFFFF" : colors.textSecondary}
          />
          <Text
            style={{
              color: viewMode === "editor" ? "#FFFFFF" : colors.textSecondary,
              fontSize: 13,
              fontWeight: "700",
            }}
          >
            Éditeur
          </Text>
        </Pressable>

        <Pressable
          onPress={() => setViewMode("preview")}
          style={[
            styles.modeBtn,
            {
              backgroundColor:
                viewMode === "preview" ? colors.accentPrimary : colors.bgMuted,
            },
          ]}
        >
          <Eye
            size={15}
            color={viewMode === "preview" ? "#FFFFFF" : colors.textSecondary}
          />
          <Text
            style={{
              color: viewMode === "preview" ? "#FFFFFF" : colors.textSecondary,
              fontSize: 13,
              fontWeight: "700",
            }}
          >
            Aperçu A4 (Canva)
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {viewMode === "preview" ? (
          <>
            {/* Live 2-Column A4 Paper Preview */}
            <View style={styles.a4Sheet}>
              <View style={styles.a4Sidebar}>
                <Text style={styles.a4SideHeading}>CONTACT</Text>
                <Text style={styles.a4SideText}>{email || "email@iset.tn"}</Text>
                {phone ? <Text style={styles.a4SideText}>{phone}</Text> : null}
                {city ? <Text style={styles.a4SideText}>{city}</Text> : null}

                <Text style={[styles.a4SideHeading, { marginTop: 14 }]}>
                  COMPÉTENCES
                </Text>
                <View style={styles.a4ChipsWrap}>
                  {skillsList.map((s) => (
                    <View key={s} style={styles.a4Chip}>
                      <Text style={styles.a4ChipText}>{s}</Text>
                    </View>
                  ))}
                </View>

                <Text style={[styles.a4SideHeading, { marginTop: 14 }]}>
                  LANGUES
                </Text>
                {languagesList.map((l) => (
                  <Text key={l} style={styles.a4SideText}>
                    • {l}
                  </Text>
                ))}
              </View>

              <View style={styles.a4Main}>
                <Text style={styles.a4Name}>{fullName || "Votre Nom"}</Text>
                <Text style={styles.a4Headline}>{headline}</Text>
                <View style={styles.a4Divider} />

                <Text style={styles.a4MainHeading}>PROFIL</Text>
                <Text style={styles.a4MainText}>
                  {summary ||
                    "Étudiant(e) motivé(e) à la recherche d'une opportunité de stage."}
                </Text>

                <Text style={styles.a4MainHeading}>FORMATION</Text>
                <Text style={styles.a4MainText}>{educationText}</Text>

                {experienceText ? (
                  <>
                    <Text style={styles.a4MainHeading}>EXPÉRIENCES</Text>
                    <Text style={styles.a4MainText}>{experienceText}</Text>
                  </>
                ) : null}
              </View>
            </View>

            <View style={styles.rowGap}>
              <Button
                title="Enregistrer"
                size="md"
                style={{ flex: 1 }}
                loading={busy}
                onPress={handleSave}
              />
              <Button
                title="Télécharger PDF"
                variant="secondary"
                size="md"
                style={{ flex: 1 }}
                disabled={busy}
                onPress={handleDownloadPdf}
              />
            </View>
          </>
        ) : (
          <Card style={styles.card}>
            {/* Sub-tabs matching Web CV Builder */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: spacing.xs }}
            >
              {(
                [
                  { id: "identite", label: "Identité" },
                  { id: "parcours", label: "Parcours" },
                  { id: "competences", label: "Compétences" },
                  { id: "ia", label: "IA & Score" },
                ] as const
              ).map((t) => {
                const active = editorTab === t.id;
                return (
                  <Pressable
                    key={t.id}
                    onPress={() => setEditorTab(t.id)}
                    style={[
                      styles.subTabPill,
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
                        color: active
                          ? colors.accentPrimary
                          : colors.textSecondary,
                        fontSize: 12,
                        fontWeight: "600",
                      }}
                    >
                      {t.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            {editorTab === "identite" ? (
              <>
                <TextInput
                  placeholder="Nom complet"
                  placeholderTextColor={colors.textMuted}
                  value={fullName}
                  onChangeText={setFullName}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.bgPage,
                      borderColor: colors.borderSubtle,
                      color: colors.textMain,
                    },
                  ]}
                />
                <View style={styles.rowGap}>
                  <TextInput
                    placeholder="Email"
                    placeholderTextColor={colors.textMuted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    value={email}
                    onChangeText={setEmail}
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: colors.bgPage,
                        borderColor: colors.borderSubtle,
                        color: colors.textMain,
                      },
                    ]}
                  />
                  <TextInput
                    placeholder="+216 ..."
                    placeholderTextColor={colors.textMuted}
                    keyboardType="phone-pad"
                    maxLength={20}
                    value={phone}
                    onChangeText={(txt) =>
                      setPhone(txt.replace(/[^0-9+\s()-]/g, ""))
                    }
                    style={[
                      styles.input,
                      {
                        flex: 1,
                        backgroundColor: colors.bgPage,
                        borderColor: colors.borderSubtle,
                        color: colors.textMain,
                      },
                    ]}
                  />
                </View>
                <TextInput
                  placeholder="Ville (ex: Béja, Tunisie)"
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
                  placeholder="Titre professionnel"
                  placeholderTextColor={colors.textMuted}
                  value={headline}
                  onChangeText={setHeadline}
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
                  placeholder="Résumé professionnel..."
                  placeholderTextColor={colors.textMuted}
                  value={summary}
                  onChangeText={setSummary}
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
              </>
            ) : null}

            {editorTab === "parcours" ? (
              <>
                <TextInput
                  placeholder="Formation (ex: ISET Béja — Licence DSI)"
                  placeholderTextColor={colors.textMuted}
                  value={educationText}
                  onChangeText={setEducationText}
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
                <TextInput
                  placeholder="Expériences & Projets..."
                  placeholderTextColor={colors.textMuted}
                  value={experienceText}
                  onChangeText={setExperienceText}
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
              </>
            ) : null}

            {editorTab === "competences" ? (
              <>
                <TextInput
                  placeholder="Compétences (séparées par virgule)"
                  placeholderTextColor={colors.textMuted}
                  value={skillsText}
                  onChangeText={setSkillsText}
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
                <TextInput
                  placeholder="Langues (séparées par virgule)"
                  placeholderTextColor={colors.textMuted}
                  value={languagesText}
                  onChangeText={setLanguagesText}
                  style={[
                    styles.input,
                    {
                      backgroundColor: colors.bgPage,
                      borderColor: colors.borderSubtle,
                      color: colors.textMain,
                    },
                  ]}
                />
              </>
            ) : null}

            {editorTab === "ia" ? (
              <View style={{ gap: spacing.sm }}>
                <View style={styles.rowGap}>
                  <Button
                    title="Adapter avec IA"
                    size="sm"
                    style={{ flex: 1 }}
                    loading={busy}
                    onPress={handleTailorAI}
                  />
                  <Button
                    title="Score IA"
                    variant="secondary"
                    size="sm"
                    style={{ flex: 1 }}
                    disabled={busy}
                    onPress={handleEvaluate}
                  />
                </View>
                {aiScore ? (
                  <View
                    style={[
                      styles.scoreBox,
                      { backgroundColor: colors.accentSoft },
                    ]}
                  >
                    <Sparkles size={15} color={colors.accentPrimary} />
                    <Text style={{ color: colors.textMain, fontSize: 13, flex: 1 }}>
                      {aiScore}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : null}

            <View style={styles.rowGap}>
              <Button
                title="Enregistrer"
                size="sm"
                style={{ flex: 1 }}
                loading={busy}
                onPress={handleSave}
              />
              <Button
                title="Télécharger PDF"
                variant="secondary"
                size="sm"
                style={{ flex: 1 }}
                disabled={busy}
                onPress={handleDownloadPdf}
              />
            </View>
          </Card>
        )}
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
  modeBar: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
  },
  modeBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 8,
    borderRadius: radii.control,
  },
  content: { padding: spacing.lg, gap: spacing.md },
  card: { gap: spacing.sm },
  subTabPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
  rowGap: { flexDirection: "row", gap: spacing.sm },
  input: {
    height: 38,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    fontSize: 13,
  },
  textarea: {
    minHeight: 72,
    borderRadius: radii.control,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: 13,
    textAlignVertical: "top",
  },
  scoreBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.control,
  },
  // Canva-style A4 Paper Sheet
  a4Sheet: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#E2E6EC",
    minHeight: 480,
    overflow: "hidden",
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 10,
    elevation: 4,
  },
  a4Sidebar: {
    width: "35%",
    backgroundColor: "#F1F5F9",
    padding: 12,
    gap: 4,
  },
  a4SideHeading: {
    fontSize: 10,
    fontWeight: "800",
    color: "#2457D6",
    letterSpacing: 0.6,
  },
  a4SideText: {
    fontSize: 10,
    color: "#334155",
    lineHeight: 14,
  },
  a4ChipsWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 4,
    marginTop: 2,
  },
  a4Chip: {
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#CBD5E1",
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 2,
  },
  a4ChipText: {
    fontSize: 9,
    color: "#1E293B",
    fontWeight: "600",
  },
  a4Main: {
    width: "65%",
    padding: 14,
    gap: 5,
  },
  a4Name: {
    fontSize: 17,
    fontWeight: "800",
    color: "#171A21",
  },
  a4Headline: {
    fontSize: 11,
    fontWeight: "700",
    color: "#2457D6",
  },
  a4Divider: {
    height: 2,
    backgroundColor: "#2457D6",
    marginVertical: 4,
  },
  a4MainHeading: {
    fontSize: 10,
    fontWeight: "800",
    color: "#2457D6",
    letterSpacing: 0.6,
    marginTop: 6,
  },
  a4MainText: {
    fontSize: 10,
    color: "#334155",
    lineHeight: 14,
  },
});
