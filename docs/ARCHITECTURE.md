# Interactive Learning Platform — Architecture & Folder Structure

> This document defines the folder structure, engine design, and phased roadmap for scaling the single-file [`android-internals-mockup/index.html`](../android-internals-mockup/index.html) prototype into a production **Next.js (App Router + TypeScript)** interactive learning website.
>
> **Phase 1 Decisions:**
> - **Framework:** Next.js (App Router, TypeScript, static-export ready)
> - **Scope:** Single-concept site (**Android Internals**) built on a reusable multi-course engine underneath
> - **Backend:** Static, zero-backend Phase 1 (`localStorage` persistence behind a clean storage adapter)

---

## 1. Core Architectural Principle: Engine vs. Content Packs

We strictly separate:

1. **The Workbench & Isometric Engine (`src/engine` + `src/components`):**
   - Renders the `100vh` 3-column workbench, cool blueprint SVG stage, dynamic HUD chips, live docked console (`Logcat`, or future `Network Trace` / `SQL Explain`), stepper, `What Changed` diffs, `You'll Learn` tracker, `Ctrl+K` Command Palette, `Practice` quiz runner, and `Cheatsheets`.
   - Completely topic-agnostic.
2. **Declarative Course Packs (`src/content/courses/<course-id>/`):**
   - Pure typed data (`.ts`) describing modules, lessons, isometric scenes, animation sequences, HUD states, quizzes, and cheatsheets.
   - Adding a new lesson or future learning track requires **zero layout or workbench code**—only declarative nodes, links, steps, and optional domain-specific SVG primitives.

```mermaid
flowchart TD
    subgraph Content ["Course Content Packs (Declarative Data)"]
        C1["courses/android-internals/"]
        C2["courses/<future-concept>/"]
    end

    subgraph Build ["Build-Time Pipeline"]
        ZOD["Zod Schema Validator"]
        IDX["Search Index Generator (Ctrl+K)"]
        SSG["Next.js Static Export (SSG)"]
    end

    subgraph Runtime ["Client 100vh Workbench"]
        SHELL["Workbench Shell (Topbar, Sidebar, Sheet, Rail)"]
        ENG["Isometric SVG Stage Engine"]
        CLK["Deterministic Clock & Sequence Runner"]
        CON["Live Console Adapter (Logcat)"]
        PRAC["Practice Quiz & Cheatsheet Views"]
        STORE["Progress & Preferences Store (localStorage)"]
    end

    subgraph Cloud ["Optional Phase-3 Services"]
        AUTH["Auth & Cloud Progress Sync"]
        PAY["Payments & Course Unlocks"]
    end

    C1 & C2 --> ZOD
    ZOD --> IDX & SSG
    SSG --> SHELL
    IDX --> SHELL
    SHELL --> ENG & CLK & CON & PRAC & STORE
    CLK --> ENG & CON
    STORE -.-> AUTH
    SHELL -.-> PAY
```

---

## 2. Tech Stack

| Layer | Choice | Rationale |
| :--- | :--- | :--- |
| **Framework** | **Next.js (App Router) + TypeScript** | Static prerendering (`output: 'export'`) for instant zero-backend hosting on Vercel/Cloudflare Pages, clean lesson URLs, SEO metadata, and smooth client interactivity. |
| **Styling** | **CSS Custom Properties + Tailwind CSS** | Preserves the warm paper (`#f4ebe0`), parchment sheet (`#f9f3ea`), cool blueprint stage (`#e9f0ec` / `#152326`), and tactile hard-shadow ink design system in Light & Dark modes. |
| **Diagram Engine** | **Pure TypeScript + SVG + `rAF` Clock** | Crisp vector graphics at any DPI, deterministic `viewBox` layout (zero overlap regressions), tiny bundle, and interactive node hover inspection. |
| **Validation** | **Zod** | Validates lesson graphs at build time—catching broken node IDs, invalid link targets, or out-of-range step indices before deploy. |
| **State & Persistence** | **Zustand + Storage Adapter** | Zero-backend `localStorage` persistence (`seen`, `done`, `lastStep`, `theme`, `quizScores`) with a drop-in adapter interface for future cloud sync. |
| **Search (`Ctrl+K`)** | **Static Client Search Index** | Instant zero-latency search across all lessons, steps, callbacks, and concepts without external search infrastructure. |
| **Testing & QA** | **TypeScript + Playwright (Phase 2)** | Automated SVG bounding-box overlap checks and `100vh` viewport verification in CI. |

---

## 3. Folder Structure

```text
ilearn/
├── android-internals-mockup/        # Original interactive HTML prototype (preserved)
│   └── index.html
├── docs/
│   └── ARCHITECTURE.md              # This architecture & folder blueprint
├── public/
│   └── icons/
├── scripts/
│   └── validate-content.ts          # Zod schema & graph integrity validation
├── src/
│   ├── app/                         # Next.js App Router (static export)
│   │   ├── layout.tsx               # Root layout, JetBrains Mono font, theme bootstrap
│   │   ├── globals.css              # Warm paper / blueprint / tactile ink design tokens
│   │   ├── page.tsx                 # Entry route -> Activity Lifecycle workbench
│   │   ├── lessons/
│   │   │   └── [lesson]/
│   │   │       └── page.tsx         # Static prerendered lesson workbench pages
│   │   ├── practice/
│   │   │   └── page.tsx             # Interactive scenario practice quiz
│   │   └── cheatsheets/
│   │       └── page.tsx             # Survival matrices, callback order & adb commands
│   │
│   ├── engine/                      # Reusable topic-agnostic isometric engine
│   │   ├── types.ts                 # CourseConfig, LessonSpec, SceneDef, StepSpec, Action
│   │   ├── schema.ts                # Zod schemas mirroring types.ts
│   │   ├── iso-math.ts              # Isometric projection, box polygons, ports, depth sort
│   │   ├── clock.ts                 # Pausable, speed-scalable rAF scheduler
│   │   ├── runner.ts                # Async sequence runner (tokens, flows, HUD, console)
│   │   ├── primitives/              # Composable isometric SVG node renderers
│   │   │   ├── registry.ts
│   │   │   ├── Block.ts
│   │   │   ├── Slab.ts
│   │   │   ├── ObjectCube.ts
│   │   │   └── Phone.ts
│   │   └── StageCanvas.tsx          # Interactive SVG stage, hover inspector, HUD & legend
│   │
│   ├── components/                  # Workbench UI components
│   │   ├── layout/
│   │   │   ├── AppShell.tsx         # Shared Topbar + CommandPalette + Toast provider
│   │   │   ├── Topbar.tsx           # Brand, nav tabs, Ctrl+K trigger, language, theme
│   │   │   ├── SidebarTree.tsx      # Collapsible module tree + mobile drawer
│   │   │   └── ProgressDrawer.tsx   # Expandable bottom PROGRESS card
│   │   ├── lesson/
│   │   │   ├── LessonWorkbench.tsx  # 100vh 3-column workbench & keyboard shortcuts
│   │   │   ├── LessonHeader.tsx     # Breadcrumb, title, chips, summary
│   │   │   ├── LiveConsole.tsx      # Docked expandable Logcat strip with LIVE status
│   │   │   ├── StepTrack.tsx        # Horizontal stepper with filled completion track
│   │   │   ├── GuideCard.tsx        # Step prose, callouts, What Changed, Recap, nav
│   │   │   └── GoalsCard.tsx        # Always-visible step-synced "You'll learn" checklist
│   │   ├── search/
│   │   │   └── CommandPalette.tsx   # Ctrl+K modal (Recent, Steps, Lessons)
│   │   ├── practice/
│   │   │   └── QuizRunner.tsx       # Scenario quiz with jump-to-step links
│   │   └── cheatsheets/
│   │       └── CheatsheetView.tsx   # Survival matrix, callback order & adb commands
│   │
│   ├── content/                     # Declarative course & lesson packs
│   │   ├── registry.ts              # Course & lesson lookup helpers
│   │   └── courses/
│   │       └── android-internals/
│   │           ├── course.ts        # Modules, metadata, Logcat preset
│   │           ├── cheatsheet.ts    # Survival matrix, callback table & adb commands
│   │           └── lessons/
│   │               └── activity-lifecycle/
│   │                   ├── index.ts
│   │                   ├── scenes.ts
│   │                   ├── steps.ts
│   │                   └── quiz.ts
│   │
│   ├── store/
│   │   ├── useAppStore.ts           # Seen steps, completed lessons, theme, quiz scores, toast
│   │   └── storageAdapter.ts        # localStorage now -> cloud sync adapter later
│   │
│   └── lib/
│       └── icons.tsx                # Crisp inline SVG icon components
│
├── next.config.ts                   # output: 'export', images: { unoptimized: true }
├── package.json
└── tsconfig.json
```

---

## 4. Phased Rollout

1. **Phase 1 (Current):** Next.js static export (`output: 'export'`), zero backend (`localStorage`), single-concept **Android Internals** site with the complete reusable isometric engine, **Activity Lifecycle** 8-step interactive lesson, Practice Quiz, Cheatsheets, and `Ctrl+K` Command Palette.
2. **Phase 2:** Author remaining Module 01 lessons (`Fragment Lifecycle`, `Services`, `Broadcast Receivers`, `Content Providers`), add below-the-fold SEO course overview & FAQ, interactive Sandbox mode, and automated Playwright SVG overlap CI checks.
3. **Phase 3:** Optional multi-course landing page, Auth + Cloud progress sync behind `storageAdapter.ts`, course gating/payments, and multi-language i18n packs.
