# SutraStep — Concept-Grounded Socratic Binary Search Tutor

**Live Demo:** https://sutra-step.vercel.app

**Chosen Vertical:** The AI Learning Companion (Teach, Don't Tell — Binary Search Concept Card)

## 7-Axis Stage-1 Evaluation Evidence Table

| Axis | Implementation & Pedagogical Evidence | Key Source Files |
| :--- | :--- | :--- |
| **1. Problem Alignment & Learning Experience** | Grounded strictly in the Binary Search Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`) with a `5-Point Question Box` (`What your explanation should cover` / `Practice Task — 5 Things to Include`), `Insert sample attempt for testing` presets accordion, factual Mission HUD (`Verified X/5`, `Streak`, `Moves`, `Stage`, `Search Range Eliminated` `0/9`–`9/9` bar), interactive `Boundary Arena` (`Smart \| LOW \| HIGH` modes, mid-gated half-cut buttons, dual `low`/`high` range sliders, zero-spoiler `Pin low -> high -> mid` scratchpad, `Hide Scratchpad`/`Show Scratchpad`), `+ Trace Table` starter, Section F Trace Simulator with `Predict Mode`, Synchronized `JS \| Python` Code View, zero-eval 6-Test-Case Logic Lab, and hard-enforced `<= 3` turns, `<= 2` hints, and `<= 1` clarification. | `src/data/conceptCard.ts`, `src/data/hindiCopy.ts`, `src/logic/tutorStateMachine.ts`, `src/components/ArrayTraceBoard.tsx`, `src/components/CodeLogicLab.tsx` |
| **2. AI & Prompt Design** | Structured Gemini JSON `responseSchema`, `<untrusted_input>` isolation, server-constrained `allowedActions`, misconception-targeted Socratic Why-Prompts, and pure standard Devanagari Hindi (शुद्ध एवं सहज मानक हिंदी in `src/data/hindiCopy.ts` keeping universal code terms in English) with zero arbitrary mastery percentages. | `api/tutor.ts`, `src/data/hindiCopy.ts`, `src/types/tutor.ts` |
| **3. Code Quality & Architecture** | Clean modular separation across pure TypeScript domain logic (`src/logic/`, including bounded `sectionFLab.ts`), cleanly ASCII-structured Concept Card data (`src/data/conceptCard.ts`) paired with `src/data/hindiCopy.ts`, responsive SaaS shell (`AppSidebar.tsx` + `ProblemBanner.tsx`), `React.lazy` + `Suspense` bundle-split workspace views (`Study Bench`, `Trace Simulator`, `Architecture & Card`) synced with `?tab=` URL state, and zero-shared-import serverless routes (`api/tutor.ts`, `api/health.ts`). | `src/App.tsx`, `src/components/`, `api/tutor.ts`, `api/health.ts`, `server.ts` |
| **4. Security & Privacy** | Server-side `GEMINI_API_KEY` / `GEMINI_API_KEYS` only, strict browser PII masking (`+91` phone -> 12-digit Aadhaar -> email) plus server ASCII control-character stripping before prompt/hash, zero `eval` in the 25-step bounded Logic Lab, zero login walls, and plain Show Solution vs. prompt-override separation. | `api/tutor.ts`, `src/logic/inputGuard.ts`, `src/logic/sectionFLab.ts` |
| **5. Testing & Reliability** | Offline Vitest suite covering all 6 evaluation scenarios, `Pin low` auto-advance scratchpad, `+ Trace Table`, optimistic turn sync, `Predict Mode`, Synchronized `JS \| Python` Code View, 6-Test-Case Logic Lab (`PASS`, `FAIL`, `INFINITE_LOOP` at 25 steps), `?tab=` & 3-tab persistence, Turn-1 clarification hint cap, API `200`/SHA-256 cache `MISS -> HIT` & `priorTurns` `MISS`/`400`/`429`/`502`/`503` checks, and Offline Concept-Check Fallback. | `src/tests/tutorFlow.test.ts`, `src/tests/uiInteraction.test.tsx`, `scripts/smoke.mjs` |
| **6. Accessibility & Usability** | High-chroma SocraticLab Light/Dark semantic tokens (`color-scheme: light/dark`, `>= 4.5:1` UI/text contrast including `#052E16` on `#10B981` and `#FFFFFF` on `#A21CAF`), `Plus Jakarta Sans` + `IBM Plex Sans` + `JetBrains Mono` + `Noto Sans Devanagari` typography, `Skip to main content` landmark link, `Escape`-dismissible `role="dialog"` mobile drawer, `44×44px` `touch-action: manipulation` targets, `320px`-safe compact array pointer tokens (`L`/`M↓`/`H`), SVG `[` `]` range calipers, `Search Range Eliminated` bar, Play/Pause solution stepper + O(log n) vs O(n) comparison, live privacy shield, `Ctrl/Cmd+Enter` submit, and `prefers-reduced-motion` support via `MotionConfig`. | `src/index.css`, `src/App.tsx`, `src/components/AppSidebar.tsx`, `src/components/ArrayTraceBoard.tsx`, `src/components/TutorDialogue.tsx` |
| **7. Deployment & Live Demonstration** | Zero-login Express + Vite architecture (`Zero-Login Incognito`), silent `/api/health` pre-warmer, `AppSidebar.tsx` (`Aarav Kulkarni` / `Gaurav Kumar` profile switcher with factual `Checkpoints: X/5`), 3 unified one-click Sample Presets, and interactive `"Run 6 Verification Checks"` harness in `Architecture & Card`. | `vercel.json`, `api/health.ts`, `src/components/AppSidebar.tsx`, `src/components/ArchitectureView.tsx` |

---

## Plain-English Overview

**SutraStep** is a Concept-Grounded Socratic Binary Search Tutor designed for Indian students and self-taught placement aspirants. Instead of leaking answers when learners paste a prompt, SutraStep guides them to trace `low`, `high`, and `mid = floor((low + high) / 2)` on `[3, 8, 12, 17, 23, 31, 38, 42, 56]` for target `31` within at most 3 turns and 2 hints.

## Local Setup

```bash
npm install
cp .env.example .env.local
# Add GEMINI_API_KEY or comma-separated GEMINI_API_KEYS in .env.local
npm run lint
npm test
npx tsx scripts/smoke.mjs
npm run dev
```

## Tech Stack

- **Frontend:** React 19 (`React.lazy` + `Suspense`), TypeScript, Tailwind CSS v4 (high-chroma SocraticLab Light/Dark tokens with `Plus Jakarta Sans` + `IBM Plex Sans` + `JetBrains Mono` + `Noto Sans Devanagari`), Motion (`motion/react`), Lucide React, responsive `AppSidebar.tsx` (`Aarav Kulkarni` / `Gaurav Kumar` profile switcher).
- **Backend:** Node.js, Express, Vercel Serverless API (`/api/tutor`, `/api/health`), Zod validation.
- **AI Integration:** Google Gen AI SDK (`@google/genai`), `gemini-3.5-flash-lite` (with `ThinkingLevel.MINIMAL`) -> `gemini-3.8-flash` -> `gemini-3.7-flash` with key rotation/fallback.
- **Testing & Verification:** Vitest, Testing Library (`@testing-library/react`), jsdom, custom smoke script.

## Interaction Flow

1. **Turn 1 (Exploration & Guard Check):** Learner reviews the spoiler-free `5-Point Question Box` (`What your explanation should cover`), explores the foldable `Boundary Arena` (`Smart | LOW | HIGH` modes, quick half-cut buttons, dual range sliders, `Search Range Eliminated` bar, and auto-advancing `Pin low -> high -> mid` scratchpad), uses `+ Trace Table`, or expands the `Insert sample attempt for testing` presets accordion (`Preset 1: Linear-Scan Trap`, `Preset 2: Hinglish Partial Trace`, `Preset 3: Complete Trace`). The local input guard masks PII, strips injection attempts, and tracks `Your Deduced Checkpoints (X/5)`. If ambiguous, a neutral clarification (`CLARIFY`) is triggered (capping total hints for the run at 1).
2. **Turn 2 & 3 (Socratic Why-Prompts & Hint Cap):** A toggleable 5-Point Task Reminder stays synced above the textarea while Socratic Why-Prompts ask why half the array can be discarded alongside boundary updates without leaking future iterations. If unsolved by Turn 3, the worked solution is revealed.
3. **Completion & Understanding Summary:** Upon successful completion or solution reveal, the UI locks further typing, presents the Understanding Summary card (with copy and `.txt` export options) categorizing performance into one of three official labels with zero arbitrary mastery percentages: `Demonstrated Understanding` (0 hints, including after Turn-1 `CLARIFY`), `Developing` (solved after 1–2 hints), or `Getting Started` (Turn-3 auto-reveal or `Show Worked Solution`). The view also displays the replay solution stepper, efficiency comparison (`Binary Search: 3 inspections` vs `Linear Scan: 6 inspections`), and a clean `Start New Run` button. Learners can also switch via `AppSidebar.tsx` to `Trace Simulator` with `Predict Mode`, a synchronized `JS | Python` Code View, and a safe zero-eval 6-Test-Case Logic Lab to verify loop conditions and boundary updates.

## Prompt Architecture

1. **System Prompt (`buildSystemInstruction`):** Grounds the model strictly in the single Concept Card (`[3, 8, 12, 17, 23, 31, 38, 42, 56]`, target `31`, iterations `4 -> 6 -> 5`), constrains `actionTaken` via schema `enum` to server-validated `allowedActions`, enforces neutral single-question `CLARIFY` rules (no midpoint/direction clues), encourages Why-Prompts in `HINT_1`/`HINT_2`, and forbids mastery percentages.
2. **Untrusted Boundary & Local Guard:** Learner text is PII-masked in-browser (`Phone -> Aadhaar -> Email`), isolated from instruction-override sentences, and wrapped in `<untrusted_input>...</untrusted_input>`.
3. **Structured Output & State Guard (`applyTutorResponseToRunState`):** Gemini returns structured JSON (`verdict`, `actionTaken`, `detectedMisconception`, `verifiedSteps`, `tutorReply`), which the TypeScript state machine validates against turn limits (`<= 3`), hint caps (`<= 2`, or `1` after `CLARIFY`), and checkpoint verification before updating the board.

## AI Pipeline & State Machine

1. **Browser Guard (`src/logic/inputGuard.ts`)**: Masks Indian phone numbers (`+91` / 10-digit), 12-digit Aadhaar IDs, and emails locally; isolates instruction-override attempts; verifies deterministic Binary Search checkpoints (`mid` `4 -> 6 -> 5`, `low = 5`, `high = 5`, `3` middle elements inspected).
2. **State Machine (`src/logic/tutorStateMachine.ts`)**: Computes `allowedActions` per turn (`<= 3` turns, `<= 2` hints, capped at `1` if Turn 1 used `CLARIFY`), treats partial answers as incorrect for flow, and overrides any disallowed model action.
3. **Serverless Endpoint (`api/tutor.ts`)**: Strips ASCII control characters from `learnerMessage` prior to prompt construction and SHA-256 caching, and enforces a shared `21s` deadline across key rotation (`GEMINI_API_KEYS` -> `GEMINI_API_KEY`) and model fallback (`gemini-3.5-flash-lite` with `ThinkingLevel.MINIMAL` -> `gemini-3.8-flash` -> `gemini-3.7-flash`). If keys are absent or quota-exhausted, the UI switches transparently to the **Offline Concept-Check Fallback**.

## Assumptions & Known Limitations

- **Assumption 1 (Canonical Problem Scope):** Scope is focused exclusively on the iterative 0-indexed distinct ascending array `[3, 8, 12, 17, 23, 31, 38, 42, 56]` (`[3..56]`) targeting `31`, matching the Binary Search Concept Card.
- **Assumption 2 (Zero-Login Privacy-First Persistence):** Practice runs persist only in the learner's local browser session with zero student PII stored, and Indian phone, Aadhaar, and email tokens are masked in-browser prior to API transmission.
- **Assumption 3 (Offline Concept-Check Fallback):** When Gemini free-tier quota is absent, exhausted, or unreachable, the tutor transitions seamlessly to a deterministic offline Concept-Check fallback so learning continues without interruption.

## 150-Word Project Description

SutraStep is a Concept-Grounded Socratic Binary Search Tutor built for Indian students preparing for lab vivas and technical placements without leaking spoilers. Using a deterministic TypeScript state machine paired with Gemini structured JSON output, SutraStep coaches learners across at most three turns and two hints to trace `low`, `high`, and `mid = floor((low + high) / 2)` on `[3, 8, 12, 17, 23, 31, 38, 42, 56]` for target `31`. A spoiler-free trace board reveals only deduced checkpoints, while a separate Trace Simulator offers a synchronized `JS | Python` Code View and zero-eval 6-Test-Case Logic Lab. Browser-side privacy masking scrubs Indian phone numbers, Aadhaar IDs, and emails before any API call, prompt-override attempts are neutralized safely, and an `English | हिंदी` interface plus Offline Concept-Check Fallback ensures reliable learning on ₹0 budgets.
