import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { ensureStoreHydrated, persistStore, requireUser } from "@/lib/data/store";
import { buildInitialDemoState, type CampusMateStoreState } from "@/lib/demo/seed";
import { checkFeatureEntitlement } from "@/lib/licensing/engine";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { sanitizeText } from "@/lib/utils";
import type { CreationArtifact, StudentWorkspaceProject } from "@/types/domain";

function ensureStudioArrays(store: CampusMateStoreState) {
  const defaults = buildInitialDemoState();
  store.creationArtifacts ??= defaults.creationArtifacts ?? [];
  store.workspaceProjects ??= defaults.workspaceProjects ?? [];
}

export async function GET() {
  try {
    const user = await requireUser(["student"]);
    if (!checkRateLimit(`studio:${user.id}`, 20, 60_000).allowed) {
      return NextResponse.json({ error: "Trop de requêtes. Patientez 1 minute." }, { status: 429 });
    }
    const store = await ensureStoreHydrated();
    ensureStudioArrays(store);
    const entitlement = checkFeatureEntitlement(store, user, "university_pro");
    if (!entitlement.allowed) {
      return NextResponse.json({ error: entitlement.reason }, { status: 403 });
    }
    const artifacts = store.creationArtifacts!.filter((a) => a.ownerId === user.id);
    const projects = store.workspaceProjects!.filter((p) => p.ownerId === user.id);
    return NextResponse.json({ artifacts, projects });
  } catch {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser(["student"]);
    if (!checkRateLimit(`studio:${user.id}`, 20, 60_000).allowed) {
      return NextResponse.json({ error: "Trop de requêtes. Patientez 1 minute." }, { status: 429 });
    }
    const body = await request.json();
    const store = await ensureStoreHydrated();
    ensureStudioArrays(store);
    const entitlement = checkFeatureEntitlement(store, user, "university_pro");
    if (!entitlement.allowed) {
      return NextResponse.json({ error: entitlement.reason }, { status: 403 });
    }
    const now = new Date().toISOString();
    const instId = user.institutionId || "11111111-1111-1111-1111-111111111101";

    if (body.entity === "project") {
      if (body.action === "create") {
        const title = sanitizeText(String(body.title || ""), 120);
        if (!title) return NextResponse.json({ error: "Titre requis." }, { status: 400 });
        const project: StudentWorkspaceProject = {
          id: `wpr-${crypto.randomUUID()}`,
          institutionId: instId,
          ownerId: user.id,
          title,
          category: (["academic", "pfe", "startup", "portfolio", "personal"].includes(body.category)
            ? body.category
            : "academic") as StudentWorkspaceProject["category"],
          description: sanitizeText(String(body.description || ""), 500),
          objectives: ["Objectif principal du projet"],
          tasks: [{ id: `wpt-${crypto.randomUUID()}`, title: "Définir le périmètre initial", status: "todo", priority: "high" }],
          progress: 0,
          isPrivate: true,
          createdAt: now,
          updatedAt: now,
        };
        store.workspaceProjects!.unshift(project);
        await persistStore(store);
        return NextResponse.json({ project }, { status: 201 });
      }

      const project = store.workspaceProjects!.find((p) => p.id === body.id && p.ownerId === user.id);
      if (!project) return NextResponse.json({ error: "Projet introuvable." }, { status: 404 });

      if (body.action === "add_task") {
        const title = sanitizeText(String(body.title || ""), 140);
        if (title) {
          project.tasks.push({
            id: `wpt-${crypto.randomUUID()}`,
            title,
            status: "todo",
            priority: body.priority === "high" || body.priority === "low" ? body.priority : "medium",
            dueDate: body.dueDate ? String(body.dueDate).slice(0, 10) : undefined,
          });
        }
      } else if (body.action === "move_task") {
        const task = project.tasks.find((t) => t.id === body.taskId);
        if (task && ["todo", "in_progress", "under_review", "completed"].includes(body.status)) {
          task.status = body.status;
        }
      } else if (body.action === "delete_task") {
        project.tasks = project.tasks.filter((t) => t.id !== body.taskId);
      }
      const completed = project.tasks.filter((t) => t.status === "completed").length;
      project.progress = project.tasks.length > 0 ? Math.round((completed / project.tasks.length) * 100) : 0;
      project.updatedAt = now;
      await persistStore(store);
      return NextResponse.json({ project });
    }

    // Artifacts CRUD
    if (body.action === "create_artifact") {
      const title = sanitizeText(String(body.title || ""), 120);
      if (!title) return NextResponse.json({ error: "Titre requis." }, { status: 400 });
      const type = (["website", "portfolio_site", "presentation", "document", "brand_kit", "social_post"].includes(body.type)
        ? body.type
        : "website") as CreationArtifact["type"];

      const artifact: CreationArtifact = {
        id: `art-${crypto.randomUUID()}`,
        institutionId: instId,
        ownerId: user.id,
        type,
        title,
        description: sanitizeText(String(body.description || ""), 400),
        version: 1,
        isPrivate: true,
        websiteData:
          type === "website" || type === "portfolio_site"
            ? {
                template: type === "portfolio_site" ? "portfolio" : "saas",
                brandName: title,
                primaryColor: "#2563EB",
                fontFamily: "sans",
                sections: [
                  {
                    id: "s-hero",
                    kind: "hero",
                    heading: title,
                    subheading: sanitizeText(String(body.description || "Créé avec All in One AI Studio"), 200),
                    items: [],
                  },
                  {
                    id: "s-feat",
                    kind: "features",
                    heading: "Points forts",
                    subheading: "Sections modifiables en direct",
                    items: [
                      { title: "Conception claire", description: "Structure adaptée au mobile et au desktop." },
                      { title: "Ancrage universitaire", description: "Relié à vos projets et compétences." },
                    ],
                  },
                ],
                contactPreviewNote: "Formulaire en mode aperçu (aucun backend externe connecté).",
              }
            : undefined,
        slides:
          type === "presentation"
            ? [
                {
                  id: "sl-1",
                  title: title,
                  bullets: [
                    sanitizeText(String(body.description || "Présentation académique & projet"), 180),
                    `Présenté par ${user.fullName}`,
                    "ISET Béja — Année Universitaire 2026-2027",
                  ],
                  speakerNotes: "Introduction et présentation générale du sujet.",
                },
                {
                  id: "sl-2",
                  title: "Problématique & Objectifs",
                  bullets: [
                    "Analyse des besoins actuels et limites existantes",
                    "Objectifs fonctionnels et techniques du projet",
                    "Valeur ajoutée pour les utilisateurs cibles",
                  ],
                  speakerNotes: "Expliquer le contexte et les objectifs.",
                },
                {
                  id: "sl-3",
                  title: "Architecture & Technologies",
                  bullets: [
                    "Frontend moderne responsive & interface intuitive",
                    "Backend API sécurisé et base de données structurée",
                    "Intégration IA et validation des données",
                  ],
                  speakerNotes: "Détailler les choix techniques.",
                },
                {
                  id: "sl-4",
                  title: "Réalisation & Résultats",
                  bullets: [
                    "Modules développés et tests de validation",
                    "Démonstration des fonctionnalités clés",
                    "Performances et sécurité vérifiées",
                  ],
                  speakerNotes: "Présenter les captures et résultats.",
                },
                {
                  id: "sl-5",
                  title: "Conclusion & Perspectives",
                  bullets: [
                    "Bilan des compétences acquises",
                    "Améliorations futures et déploiement continu",
                    "Merci pour votre attention — Questions ?",
                  ],
                  speakerNotes: "Conclusion de la soutenance.",
                },
              ]
            : undefined,
        documentMarkdown:
          type === "document"
            ? `# RAPPORT DE PROJET / STAGE\n\n**Titre :** ${title}\n**Élaboré par :** ${user.fullName}\n**Établissement :** ISET Béja — Technologies de l'Informatique\n**Année Universitaire :** 2026 - 2027\n\n---\n\n## Remerciements\nJe tiens à exprimer toute ma gratitude à mes encadrants académiques et professionnels pour leur accompagnement, leurs conseils précieux et leur disponibilité tout au long de la réalisation de ce projet.\n\n## 1. Introduction Générale\n${sanitizeText(String(body.description || "Ce rapport présente l'étude, la conception et la réalisation du projet."), 500)}\n\n## 2. Chapitre 1 — Contexte & Problématique\n### 2.1 Présentation de l'organisme d'accueil\nPrésentation du cadre académique/professionnel et des enjeux liés à la transformation digitale.\n\n### 2.2 Étude de l'existant & Problématique\nIdentification des limites des solutions actuelles et formulation de la problématique principale à résoudre.\n\n### 2.3 Solution proposée\nConception d'une solution moderne, fiable et évolutive répondant aux besoins identifiés.\n\n## 3. Chapitre 2 — Analyse & Conception\n### 3.1 Spécification des besoins\n- **Besoins fonctionnels :** Authentification sécurisée, gestion des données, tableau de bord interactif.\n- **Besoins non fonctionnels :** Ergonomie, temps de réponse rapide, sécurité des accès et confidentialité.\n\n### 3.2 Architecture & Modélisation\nArchitecture modulaire séparant la couche présentation (Frontend), la logique métier (API REST) et la persistance des données.\n\n## 4. Chapitre 3 — Réalisation & Tests\n### 4.1 Environnement matériel et logiciel\n- Langages & Frameworks modernes (TypeScript, React / Next.js, Node.js).\n- Outils de versioning et validation automatique.\n\n### 4.2 Interfaces réalisées & Validation\nPrésentation des écrans principaux, scénarios de tests fonctionnels et vérification de la qualité.\n\n## 5. Conclusion Générale & Perspectives\nCe projet a permis de mettre en pratique les connaissances théoriques acquises durant la formation et d'aboutir à une application opérationnelle. À court terme, de nouvelles fonctionnalités pourront enrichir la plateforme.`
            : undefined,
        brandKit:
          type === "brand_kit"
            ? {
                brandName: title,
                slogan: "Innover depuis le campus.",
                positioning: sanitizeText(String(body.description || "Solution étudiante accessible."), 200),
                palette: ["#2563EB", "#0F172A", "#10B981", "#F8FAFC"],
                typography: "Plus Jakarta Sans / Inter",
                toneOfVoice: "Clair, professionnel et pragmatique",
              }
            : undefined,
        createdAt: now,
        updatedAt: now,
      };
      store.creationArtifacts!.unshift(artifact);
      await persistStore(store);
      return NextResponse.json({ artifact }, { status: 201 });
    }

    if (body.action === "update_artifact") {
      const artifact = store.creationArtifacts!.find((a) => a.id === body.id && a.ownerId === user.id);
      if (!artifact) return NextResponse.json({ error: "Artifact introuvable." }, { status: 404 });
      if (typeof body.title === "string") artifact.title = sanitizeText(body.title, 120);
      if (typeof body.description === "string") artifact.description = sanitizeText(body.description, 400);
      if (body.websiteData) artifact.websiteData = body.websiteData;
      if (Array.isArray(body.slides)) artifact.slides = body.slides;
      if (typeof body.documentMarkdown === "string") artifact.documentMarkdown = sanitizeText(body.documentMarkdown, 8000);
      if (body.brandKit) artifact.brandKit = body.brandKit;
      artifact.version += 1;
      artifact.updatedAt = now;
      await persistStore(store);
      return NextResponse.json({ artifact });
    }

    if (body.action === "delete_artifact") {
      const idx = store.creationArtifacts!.findIndex((a) => a.id === body.id && a.ownerId === user.id);
      if (idx === -1) return NextResponse.json({ error: "Artifact introuvable." }, { status: 404 });
      store.creationArtifacts!.splice(idx, 1);
      await persistStore(store);
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "Action invalide." }, { status: 400 });
  } catch {
    return NextResponse.json({ error: "Non autorisé." }, { status: 401 });
  }
}
