import React, { useEffect, useState } from "react";
import {
  Alert,
  Pressable,
  RefreshControl,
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
import { Download, FileText, Globe, Layers } from "lucide-react-native";
import { Badge } from "../../src/components/ui/Badge";
import { Button } from "../../src/components/ui/Button";
import { Card } from "../../src/components/ui/Card";
import { ApiError, apiGet, apiPost } from "../../src/lib/api";
import { useTheme } from "../../src/theme/ThemeContext";
import { radii, spacing } from "../../src/theme/tokens";

interface WebsiteSection {
  id: string;
  kind: string;
  heading: string;
  subheading?: string;
  items?: Array<{ title: string; description: string }>;
}

interface ArtifactItem {
  id: string;
  title: string;
  type: string;
  description?: string;
  websiteData?: {
    brandName: string;
    primaryColor?: string;
    sections?: WebsiteSection[];
    contactPreviewNote?: string;
  };
  slides?: Array<{
    id: string;
    title: string;
    bullets: string[];
  }>;
  documentMarkdown?: string;
}

const ARTIFACT_TYPES = [
  { id: "website", label: "Site Web" },
  { id: "presentation", label: "Présentation" },
  { id: "document", label: "Rapport PFE" },
] as const;

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function safeHexColor(color?: string): string {
  return color && /^#[0-9a-fA-F]{6}$/.test(color) ? color : "#2457D6";
}

function sanitizeMarkdownHtmlLine(line: string): string {
  const escaped = escapeHtml(line).replace(
    /(?:javascript|data):/gi,
    "blocked:"
  );
  return escaped.replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>");
}

export default function StudioScreen() {
  const { colors } = useTheme();
  const router = useRouter();

  const [artifacts, setArtifacts] = useState<ArtifactItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [title, setTitle] = useState("");
  const [courseContext, setCourseContext] = useState("");
  const [artifactType, setArtifactType] = useState<
    "website" | "presentation" | "document"
  >("website");
  const [creating, setCreating] = useState(false);

  const load = async () => {
    try {
      const res = await apiGet<{ artifacts?: ArtifactItem[] }>("/api/studio");
      const list = res.artifacts ?? [];
      setArtifacts(list);
      if (list.length > 0 && !selectedId) {
        setSelectedId(list[0].id);
      }
    } catch {
      setArtifacts([]);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const handleCreate = async () => {
    if (creating) return;
    if (title.trim().length < 3) {
      Alert.alert(
        "Validation",
        "Le nom du livrable doit contenir au moins 3 caractères."
      );
      return;
    }
    if (courseContext.trim().length < 5) {
      Alert.alert(
        "Validation",
        "Décrivez le cours ou l'idée de base (min 5 caractères)."
      );
      return;
    }
    setCreating(true);
    try {
      const res = await apiPost<{ artifact?: ArtifactItem }>("/api/studio", {
        action: "create_artifact",
        type: artifactType,
        title: title.trim(),
        description: courseContext.trim(),
      });
      setTitle("");
      setCourseContext("");
      await load();
      if (res.artifact?.id) {
        setSelectedId(res.artifact.id);
      }
      Alert.alert("Création Studio", "Projet généré avec succès !");
    } catch (err) {
      Alert.alert(
        "Erreur",
        err instanceof ApiError ? err.message : "Création impossible."
      );
    } finally {
      setCreating(false);
    }
  };

  const selected =
    artifacts.find((a) => a.id === selectedId) ?? artifacts[0] ?? null;

  const handleExportPdf = async (art: ArtifactItem) => {
    let bodyHtml = "";
    if (art.slides?.length) {
      bodyHtml = art.slides
        .map(
          (sl, i) => `
          <div style="page-break-after: always; border: 2px solid #2457D6; border-radius: 12px; padding: 36px; margin-bottom: 24px; min-height: 420px; background: #F8FAFC;">
            <div style="color: #2457D6; font-size: 13px; font-weight: 700; margin-bottom: 12px;">SLIDE ${i + 1} / ${art.slides?.length}</div>
            <h1 style="font-size: 26px; color: #0F172A; margin-bottom: 20px;">${escapeHtml(sl.title)}</h1>
            <ul style="font-size: 16px; color: #334155; line-height: 1.8;">
              ${sl.bullets.map((b) => `<li>${escapeHtml(b)}</li>`).join("")}
            </ul>
          </div>`
        )
        .join("");
    } else if (art.documentMarkdown) {
      const htmlLines = art.documentMarkdown
        .split("\n")
        .map((line) => {
          if (line.startsWith("# ")) return `<h1 style="color:#2457D6;border-bottom:2px solid #2457D6;padding-bottom:6px;">${sanitizeMarkdownHtmlLine(line.slice(2))}</h1>`;
          if (line.startsWith("## ")) return `<h2 style="color:#0F172A;margin-top:20px;">${sanitizeMarkdownHtmlLine(line.slice(3))}</h2>`;
          if (line.startsWith("### ")) return `<h3 style="color:#334155;margin-top:14px;">${sanitizeMarkdownHtmlLine(line.slice(4))}</h3>`;
          if (line.startsWith("- ")) return `<li>${sanitizeMarkdownHtmlLine(line.slice(2))}</li>`;
          if (line.trim() === "---") return `<hr style="border:none;border-top:1px solid #CBD5E1;margin:16px 0;" />`;
          return line.trim() ? `<p style="font-size:13px;line-height:1.6;color:#334155;">${sanitizeMarkdownHtmlLine(line)}</p>` : "";
        })
        .join("");
      bodyHtml = `<div style="padding:24px;">${htmlLines}</div>`;
    } else {
      bodyHtml = `<div style="padding:24px;"><h1>${escapeHtml(art.title)}</h1><p>${escapeHtml(art.description ?? "")}</p></div>`;
    }

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#171A21;}</style></head><body>${bodyHtml}</body></html>`;

    try {
      const { uri } = await Print.printToFileAsync({ html });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          UTI: ".pdf",
          dialogTitle: `${art.title}.pdf`,
        });
      } else {
        await Print.printAsync({ html });
      }
    } catch {
      try {
        await Print.printAsync({ html });
      } catch {
        await Share.share({
          title: art.title,
          message: art.documentMarkdown || art.title,
        });
      }
    }
  };

  const handleExportHtml = async (art: ArtifactItem) => {
    const brand = escapeHtml(art.websiteData?.brandName || art.title);
    const accent = safeHexColor(art.websiteData?.primaryColor);
    const sectionsHtml = (art.websiteData?.sections ?? [])
      .map(
        (s) =>
          `<section style="margin:24px 0;"><h2>${escapeHtml(s.heading)}</h2><p>${escapeHtml(s.subheading ?? "")}</p>${
            s.items?.length
              ? `<div>${s.items
                  .map(
                    (it) =>
                      `<div style="border:1px solid #e2e8f0;padding:12px;border-radius:8px;margin:8px 0;"><strong>${escapeHtml(it.title)}</strong><p>${escapeHtml(it.description)}</p></div>`
                  )
                  .join("")}</div>`
              : ""
          }</section>`
      )
      .join("");

    const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${brand}</title></head><body style="font-family:sans-serif;max-width:800px;margin:auto;padding:24px;"><h1 style="color:${accent};">${brand}</h1>${sectionsHtml}</body></html>`;
    await Share.share({ title: `${art.websiteData?.brandName || art.title}.html`, message: html });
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
          AI Creation Studio
        </Text>
        <View style={{ width: 64 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <Card style={styles.card}>
          <View style={styles.rowCenter}>
            <Globe size={18} color={colors.accentPrimary} />
            <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
              Transformer un cours en projet
            </Text>
          </View>

          <View style={styles.pillsRow}>
            {ARTIFACT_TYPES.map((t) => {
              const active = t.id === artifactType;
              return (
                <Pressable
                  key={t.id}
                  onPress={() => setArtifactType(t.id)}
                  style={[
                    styles.pill,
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
                      color: active ? colors.accentPrimary : colors.textSecondary,
                      fontSize: 12,
                      fontWeight: "600",
                    }}
                  >
                    {t.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <TextInput
            placeholder="Nom du livrable (ex: Portfolio PFE, Pitch Deck...)"
            placeholderTextColor={colors.textMuted}
            maxLength={120}
            value={title}
            onChangeText={setTitle}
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
            placeholder="Cours ou idée de base pour générer le projet..."
            placeholderTextColor={colors.textMuted}
            maxLength={600}
            value={courseContext}
            onChangeText={setCourseContext}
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
            title="+ Créer avec IA"
            size="md"
            loading={creating}
            onPress={handleCreate}
          />
        </Card>

        <Text style={[styles.sectionTitle, { color: colors.textMain }]}>
          My creations ({artifacts.length})
        </Text>

        {artifacts.length === 0 ? (
          <Card muted>
            <Text style={{ color: colors.textMuted, fontSize: 13 }}>
              Aucune création pour le moment.
            </Text>
          </Card>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: spacing.sm }}
          >
            {artifacts.map((art) => {
              const isSelected = selected?.id === art.id;
              return (
                <Pressable
                  key={art.id}
                  onPress={() => setSelectedId(art.id)}
                >
                  <Card
                    style={[
                      styles.creationChip,
                      isSelected && {
                        borderColor: colors.accentPrimary,
                        backgroundColor: colors.accentSoft,
                      },
                    ]}
                  >
                    <View style={styles.rowCenter}>
                      <Layers
                        size={14}
                        color={
                          isSelected ? colors.accentPrimary : colors.textMuted
                        }
                      />
                      <Text
                        numberOfLines={1}
                        style={{
                          color: colors.textMain,
                          fontSize: 13,
                          fontWeight: "700",
                          maxWidth: 150,
                        }}
                      >
                        {art.title}
                      </Text>
                      <Badge label={art.type} tone="neutral" />
                    </View>
                  </Card>
                </Pressable>
              );
            })}
          </ScrollView>
        )}

        {/* Live Website / Slide / Document Preview matching Web Studio */}
        {selected ? (
          <Card style={styles.card}>
            <View style={styles.rowBetween}>
              <Text
                numberOfLines={1}
                style={[styles.sectionTitle, { color: colors.textMain, flex: 1 }]}
              >
                {selected.title}
              </Text>
              <View style={{ flexDirection: "row", gap: 6 }}>
                <Pressable
                  onPress={() => void handleExportPdf(selected)}
                  style={[
                    styles.exportBtn,
                    { backgroundColor: colors.accentPrimary },
                  ]}
                >
                  <FileText size={13} color="#FFFFFF" />
                  <Text
                    style={{
                      color: "#FFFFFF",
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    PDF
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void handleExportHtml(selected)}
                  style={[
                    styles.exportBtn,
                    { backgroundColor: colors.textMain },
                  ]}
                >
                  <Download size={13} color={colors.bgSurface} />
                  <Text
                    style={{
                      color: colors.bgSurface,
                      fontSize: 11,
                      fontWeight: "700",
                    }}
                  >
                    HTML
                  </Text>
                </Pressable>
              </View>
            </View>

            {selected.websiteData ? (
              <View style={styles.siteFrame}>
                {/* Site Header */}
                <View style={styles.siteHeader}>
                  <Text
                    style={{
                      color: selected.websiteData.primaryColor || "#2457D6",
                      fontSize: 14,
                      fontWeight: "800",
                    }}
                  >
                    {selected.websiteData.brandName}
                  </Text>
                  <Text style={{ color: "#64748B", fontSize: 10 }}>
                    Aperçu généré par CampusMate Studio
                  </Text>
                </View>

                {/* Sections */}
                {(selected.websiteData.sections ?? []).map((sec) => (
                  <View key={sec.id} style={styles.siteSection}>
                    {sec.kind === "hero" ? (
                      <View style={styles.siteHero}>
                        <View style={styles.sitePill}>
                          <Text
                            style={{
                              color:
                                selected.websiteData?.primaryColor || "#2457D6",
                              fontSize: 10,
                              fontWeight: "700",
                            }}
                          >
                            {selected.websiteData?.brandName}
                          </Text>
                        </View>
                        <Text style={styles.siteHeroTitle}>{sec.heading}</Text>
                        {sec.subheading ? (
                          <Text style={styles.siteSub}>{sec.subheading}</Text>
                        ) : null}
                        <View
                          style={[
                            styles.siteCta,
                            {
                              backgroundColor:
                                selected.websiteData?.primaryColor || "#2457D6",
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: "#FFFFFF",
                              fontSize: 11,
                              fontWeight: "700",
                            }}
                          >
                            Découvrir
                          </Text>
                        </View>
                      </View>
                    ) : (
                      <View style={{ gap: 8 }}>
                        <Text style={styles.siteSecTitle}>{sec.heading}</Text>
                        {sec.subheading ? (
                          <Text style={styles.siteSub}>{sec.subheading}</Text>
                        ) : null}
                        {(sec.items ?? []).map((item, idx) => (
                          <View key={idx} style={styles.siteFeatCard}>
                            <Text style={styles.siteFeatTitle}>
                              {item.title}
                            </Text>
                            <Text style={styles.siteSub}>
                              {item.description}
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                ))}

                {/* Contact Box */}
                <View style={styles.siteContact}>
                  <Text style={styles.siteSecTitle}>Contact</Text>
                  <Text style={styles.siteSub}>
                    {selected.websiteData.contactPreviewNote ||
                      "Formulaire de contact prêt."}
                  </Text>
                </View>
              </View>
            ) : selected.slides?.length ? (
              <View style={{ gap: spacing.sm }}>
                {selected.slides.map((sl, i) => (
                  <View
                    key={sl.id}
                    style={[
                      styles.siteFrame,
                      { padding: spacing.md, gap: 4 },
                    ]}
                  >
                    <Text
                      style={{
                        color: "#2457D6",
                        fontSize: 11,
                        fontWeight: "700",
                      }}
                    >
                      Slide {i + 1}
                    </Text>
                    <Text style={styles.siteSecTitle}>{sl.title}</Text>
                    {sl.bullets.map((b, bi) => (
                      <Text key={bi} style={styles.siteSub}>
                        • {b}
                      </Text>
                    ))}
                  </View>
                ))}
              </View>
            ) : (
              <View style={[styles.siteFrame, { padding: spacing.md }]}>
                <Text style={styles.siteSub}>
                  {selected.documentMarkdown || selected.description}
                </Text>
              </View>
            )}
          </Card>
        ) : null}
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
    gap: spacing.sm,
  },
  sectionTitle: { fontSize: 15, fontWeight: "700" },
  pillsRow: { flexDirection: "row", gap: spacing.xs },
  pill: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radii.pill,
    borderWidth: 1,
  },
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
  creationChip: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: spacing.sm,
    paddingVertical: 6,
    borderRadius: radii.control,
  },
  // Live Website Preview Frame
  siteFrame: {
    backgroundColor: "#FFFFFF",
    borderRadius: radii.card,
    borderWidth: 1,
    borderColor: "#E2E6EC",
    overflow: "hidden",
  },
  siteHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: "#F1F5F9",
  },
  siteSection: {
    padding: 14,
  },
  siteHero: {
    alignItems: "center",
    gap: 8,
    paddingVertical: 10,
  },
  sitePill: {
    backgroundColor: "#EEF3FF",
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
  },
  siteHeroTitle: {
    fontSize: 18,
    fontWeight: "800",
    color: "#0F172A",
    textAlign: "center",
  },
  siteSecTitle: {
    fontSize: 15,
    fontWeight: "700",
    color: "#0F172A",
  },
  siteSub: {
    fontSize: 12,
    color: "#475569",
    lineHeight: 17,
  },
  siteCta: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 4,
  },
  siteFeatCard: {
    backgroundColor: "#F8FAFC",
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 8,
    padding: 10,
    gap: 2,
  },
  siteFeatTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: "#0F172A",
  },
  siteContact: {
    margin: 14,
    marginTop: 4,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    backgroundColor: "#F8FAFC",
    gap: 4,
  },
});
