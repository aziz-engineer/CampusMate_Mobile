# 🎓 CampusMate — Le Portail Universitaire Intelligent

> **La solution tout-en-un pour moderniser et connecter la vie académique.**

![Expo](https://img.shields.io/badge/Expo-SDK_58-000020?style=for-the-badge&logo=expo&logoColor=white)
![React Native](https://img.shields.io/badge/React_Native-0.88-61DAFB?style=for-the-badge&logo=react&logoColor=black)
![Next.js](https://img.shields.io/badge/Next.js-16_API-000000?style=for-the-badge&logo=next.js&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Gemini AI](https://img.shields.io/badge/Google-Gemini_AI-4285F4?style=for-the-badge&logo=google&logoColor=white)

**CampusMate** is a full-stack mobile university platform designed to centralize academic life, connect students and faculty, and supercharge studying and career preparation with Retrieval-Augmented Generation (RAG) and generative AI.

---

## ✨ Key Features

* **🏛️ Vie du Campus & Communauté**
  * Centralized campus updates, institutional resources, and shared public knowledge documents (`community`).
* **🤖 Assistant RAG & IA**
  * Context-aware AI study assistant powered by **Google Gemini**, grounded directly in course documents uploaded by teachers.
* **🎨 Studio Créatif**
  * AI-assisted generation of structured academic documents and slide decks with built-in **PDF & HTML export** (`expo-print`).
* **💼 Carrière & Services**
  * Integrated **CV Builder** with clean exportable layouts and automated workflows (e.g., email draft generation via `/api/automations`).
* **👥 Role-Based Access Control (RBAC)**
  * **Students:** Access courses, query the RAG assistant, use the Creative Studio, and build CVs.
  * **Teachers:** Upload and manage course materials strictly scoped to their assigned subjects.
  * **Organizations:** Publish internship offers, manage applications, and update company verification.
  * **Super Admins:** Approve organizations, manage/suspend users, and inspect audit logs.

---

## 🛡️ Security Architecture

Built and audited against **OWASP Mobile Top 10 (2024)**, **OWASP MASVS**, and **OWASP API Security Top 10**:

* **Token Management & Revocation:** Stateless HMAC-SHA256 session tokens stored securely on mobile via `expo-secure-store`, backed by server-side `sessionVersion` tracking for immediate invalidation on logout.
* **Fail-Closed Authorization (Anti-BOLA):** Strict role and ownership verification on backend routes (e.g., teachers can only publish to their explicitly assigned `assignedSubjectIds`).
* **Injection & XSS Prevention:** HTML escaping applied across all dynamic fields in PDF/HTML exports (`studio` & `cv-builder`), and strict `http(s)://` scheme validation before opening external URLs.
* **Abuse & Transport Protection:** Per-IP + per-email rate limiting on authentication and AI/automation routes, HTTPS enforcement in production builds, and Android `allowBackup: false`.

---

## 🛠️ Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Mobile Client** | React Native 0.88, Expo SDK 58, Expo Router, TypeScript, `expo-secure-store`, `expo-print`, `lucide-react-native` |
| **Backend API** | Next.js 16 (App Router API Routes), TypeScript, HMAC-SHA256 Auth |
| **AI & RAG** | Google Gemini API, Course Document Chunking & Retrieval |
| **Data Layer** | Local JSON Store (`demo_local` — extensible to PostgreSQL / Supabase) |

---

## 📁 Project Structure

```text
campusmate/
├── frontend/                 # Expo React Native mobile application
│   ├── app/                  # Expo Router screens (login, community, studio, cv-builder, ...)
│   ├── src/                  # API client (api.ts), theme tokens, i18n, navigation & role dashboards
│   ├── assets/               # App icons, splash screen & branding
│   ├── app.json              # Expo & platform security configuration
│   └── package.json
└── backend/                  # Next.js 16 API server
    ├── src/
    │   ├── app/api/          # REST endpoints (auth, courses, automations, AI/RAG, ...)
    │   └── lib/              # Session verification (session.ts), rate limiting & data store
    └── package.json
```
