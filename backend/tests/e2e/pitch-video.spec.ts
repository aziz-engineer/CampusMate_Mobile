import { test } from "@playwright/test";

test.use({
  video: {
    mode: "on",
    size: { width: 1280, height: 720 },
  },
  viewport: { width: 1280, height: 720 },
});

test("Generate All in One 2x Pitch Showcase Video for Jury", async ({ page }) => {
  test.setTimeout(90_000);

  const setBanner = async (badge: string, title: string, subtitle: string) => {
    await page.evaluate(
      ({ badge, title, subtitle }) => {
        let el = document.getElementById("jury-pitch-banner");
        if (!el) {
          el = document.createElement("div");
          el.id = "jury-pitch-banner";
          el.style.position = "fixed";
          el.style.bottom = "20px";
          el.style.left = "50%";
          el.style.transform = "translateX(-50%)";
          el.style.zIndex = "999999";
          el.style.backgroundColor = "rgba(15, 23, 42, 0.95)";
          el.style.color = "#ffffff";
          el.style.padding = "10px 24px";
          el.style.borderRadius = "14px";
          el.style.boxShadow = "0 20px 35px -5px rgba(0, 0, 0, 0.5), 0 0 0 1px rgba(255, 255, 255, 0.15)";
          el.style.backdropFilter = "blur(12px)";
          el.style.fontFamily = "system-ui, -apple-system, sans-serif";
          el.style.display = "flex";
          el.style.alignItems = "center";
          el.style.gap = "14px";
          el.style.pointerEvents = "none";
          document.body.appendChild(el);
        }
        el.innerHTML = `
          <div style="background: #2563eb; color: #fff; font-size: 11px; font-weight: 700; padding: 4px 10px; border-radius: 8px; text-transform: uppercase;">
            ${badge}
          </div>
          <div style="text-align: left;">
            <div style="font-size: 14px; font-weight: 700; color: #ffffff;">${title}</div>
            <div style="font-size: 11px; color: #94a3b8; font-weight: 500;">${subtitle}</div>
          </div>
          <div style="margin-left: 8px; background: rgba(37, 99, 235, 0.25); border: 1px solid rgba(37, 99, 235, 0.5); color: #60a5fa; font-size: 10px; font-weight: 700; padding: 3px 8px; border-radius: 6px;">
            ⚡ 2x PITCH MODE
          </div>
        `;
      },
      { badge, title, subtitle }
    );
  };

  const smoothScroll = async (distance: number, steps = 10, delay = 20) => {
    for (let i = 0; i < steps; i++) {
      await page.evaluate((d) => window.scrollBy(0, d), distance / steps);
      await page.waitForTimeout(delay);
    }
  };

  // 1. LANDING PAGE
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await setBanner("01 • IDENTITÉ", "ALL IN ONE — Super-App Universitaire IA", "Plateforme B2B2C unifiée pour étudiants, enseignants et administration (ISET Béja)");
  await page.waitForTimeout(1400);
  await smoothScroll(600, 10, 20);
  await setBanner("02 • CAPACITÉS", "20 Modules Intégrés dans un Seul Écosystème", "Apprentissage IA, Documents administratifs, Logement & Entrepreneuriat");
  await page.waitForTimeout(1400);
  await smoothScroll(700, 10, 20);
  await setBanner("03 • MODÈLE SAAS", "Licence Institutionnelle Financée par l'Université", "100% Gratuit pour étudiants & enseignants • Hébergement local sans frais cachés");
  await page.waitForTimeout(1400);

  // 2. STUDENT LOGIN
  await page.goto("/login/student", { waitUntil: "domcontentloaded" });
  await setBanner("04 • AUTHENTIFICATION", "Portail Dédié Étudiant & Sécurité", "Contrôle d'accès basé sur les rôles (RBAC) & Sessions sécurisées HMAC");
  await page.waitForTimeout(800);
  await page.getByLabel("Adresse e-mail").fill("amira.benali@isetb.rnu.tn");
  await page.waitForTimeout(200);
  await page.getByLabel("Mot de passe").fill("Student@2026!");
  await page.waitForTimeout(200);
  await page.getByRole("button", { name: /Se connecter/i }).click();
  await page.waitForTimeout(1200);

  // 3. SOCIAL CAMPUS FEED
  await page.goto("/student/home", { waitUntil: "domcontentloaded" });
  await setBanner("05 • VIE DE CAMPUS", "Fil d'Actualité & Clubs Universitaires", "Échanges en temps réel, annonces de stages et collaboration étudiante");
  await page.waitForTimeout(1400);
  await smoothScroll(400, 10, 20);
  await page.waitForTimeout(800);

  // 4. AI UNIVERSITY ASSISTANT (RAG)
  await page.goto("/student/ai-assistant", { waitUntil: "domcontentloaded" });
  await setBanner("06 • IA RAG OFFICIELLE", "Assistant IA Universitaire ISET Béja", "RAG avec sources institutionnelles vérifiées et liens d'action directs");
  await page.waitForTimeout(1400);
  const sampleBtn = page.getByRole("button", { name: /attestation d'inscription/i });
  if (await sampleBtn.isVisible()) {
    await sampleBtn.click();
    await page.waitForTimeout(2000);
  }

  // 5. AI LEARNING HUB & COURSES
  await page.goto("/student/courses", { waitUntil: "domcontentloaded" });
  await setBanner("07 • LEARNING HUB IA", "Cours & Générateur de Quiz", "Résumés IA 5 modes, flashcards et auto-évaluation continue");
  await page.waitForTimeout(1400);
  await smoothScroll(350, 10, 20);
  await page.waitForTimeout(800);

  // 6. ALL IN ONE LAUNCHPAD
  await page.goto("/student/launchpad", { waitUntil: "domcontentloaded" });
  await setBanner("08 • LAUNCHPAD & STARTUP", "Du Cours Académique à la Vraie Startup", "Compétences extraites, Business Model Canvas et simulateur de rentabilité");
  await page.waitForTimeout(1500);
  await smoothScroll(450, 10, 20);
  await page.waitForTimeout(1000);

  // 7. CREATION STUDIO (SANDBOXED AI)
  await page.goto("/student/studio", { waitUntil: "domcontentloaded" });
  await setBanner("09 • STUDIO DE CRÉATION IA", "Génération de Sites Web en Sandbox Sécurisée", "Prévisualisation isolée sans fuite de cookies, export ZIP et PDF");
  await page.waitForTimeout(1500);
  await smoothScroll(300, 10, 20);
  await page.waitForTimeout(800);

  // 8. ALL IN ONE HOUSING
  await page.goto("/student/housing", { waitUntil: "domcontentloaded" });
  await setBanner("10 • LOGEMENT ÉTUDIANT", "All in One Housing à Béja", "Plateforme sans commission pour étudiants avec vérification stricte");
  await page.waitForTimeout(1400);
  await smoothScroll(350, 10, 20);
  await page.waitForTimeout(800);

  // 9. SUPER ADMIN DASHBOARD
  await page.goto("/admin/dashboard", { waitUntil: "domcontentloaded" });
  await setBanner("11 • SUPER ADMINISTRATION", "Pilotage Global & Statistiques Établissement", "Supervision multi-établissements, licences institutionnelles et audit logs");
  await page.waitForTimeout(1400);
  await smoothScroll(300, 10, 20);
  await page.waitForTimeout(800);

  // 10. CONCLUSION & JURY HIGHLIGHTS
  await page.goto("/features", { waitUntil: "domcontentloaded" });
  await setBanner("✨ CONCLUSION", "ALL IN ONE : Prêt pour Déploiement Immédiat", "0 dépendance payante • Mode démo 100% autonome • Conçu pour l'ISET Béja");
  await page.waitForTimeout(2200);
});
