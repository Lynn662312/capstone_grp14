# Development Backbone & Milestones

Dementia Care Digital Support and Resource Navigation Platform

Version 1.3 - simplified repository and pre-development backbone

> This document is intentionally lightweight. The backbone exists only to let five people work in parallel without repeatedly renegotiating interfaces or setup.

## 1. Minimum Backbone Before Feature Coding

| File / item | Owner | What must be ready before M1 |
| --- | --- | --- |
| docs/API_CONTRACT.md | All approve; Role 2 maintains after freeze | Routes, shared request/response rules, auth behaviour, endpoint ownership and P0 schemas are agreed. |
| docs/ARCHITECTURE.md | All approve; Role 5 maintains | High-level modules, communication paths and deployment boundaries are agreed. |
| docs/MILESTONES.md | Project leader/coordinator | Real dates are entered for M0-M5 and every role knows its M1 deliverable. |
| README.md | Role 5, with input from all | Clone/setup/run skeleton is written. |
| .env.example | Role 5, with input from all | Required variable names are listed; no secret values are committed. |
| Repository skeleton | Whole team | Folders exist and every role knows its owned area. |

## 2. Recommended Repository Structure

```text
dementia-care-platform/
├── frontend/
│   └── src/
│       ├── shared/                 # Role 1
│       └── features/
│           ├── resources/          # Role 1
│           ├── ai/                 # Role 3
│           ├── care/               # Role 4
│           └── auth/               # Role 5
├── backend/
│   └── app/
│       ├── core/                   # Role 2
│       ├── resources/              # Role 2
│       ├── ai/                     # Role 3, if hosted in main backend
│       ├── care/                   # Role 4
│       └── auth/                   # Role 5
├── ai/                             # Role 3, optional separate AI scripts/service
├── platform/                       # Role 5, deployment/environment/integration assets
├── docs/
│   ├── API_CONTRACT.md             # all approve; Role 2 maintains
│   ├── ARCHITECTURE.md             # all approve; Role 5 maintains
│   └── MILESTONES.md               # project leader/coordinator maintains
├── .env.example                    # Role 5
├── docker-compose.yml              # Role 5, only if the team uses Docker Compose
└── README.md                       # Role 5, all roles contribute setup notes
```

> The folder structure separates ownership without forcing different programming languages. If the team chooses a single backend service, the AI/care/auth domains can live inside backend/app. The separate ai/ and platform/ folders are only for assets that genuinely belong outside the main application.

## 3. M0 - Backbone Freeze Checklist

- [ ] Five technical role owners are selected.
- [ ] Repository structure is agreed and created.
- [ ] API_CONTRACT.md v1 is reviewed and approved by all five roles.
- [ ] Authentication/current-user behaviour is frozen in the API contract.
- [ ] Common API ID, time, error and pagination rules are frozen.
- [ ] ARCHITECTURE.md v1 is approved.
- [ ] README.md contains skeleton setup/run instructions.
- [ ] .env.example exists without real secrets.
- [ ] Actual milestone dates are entered in MILESTONES.md.
- [ ] Each role knows exactly what it must demonstrate at M1.

## 4. Minimal Collaboration Rules

- Work in separate feature branches; do not place unfinished feature work directly on main.
- Pull/update from main before merging a large change.
- Do not change another role's public interface without agreement.
- If an agreed API changes, update API_CONTRACT.md before dependent code is merged.
- Each role tests its own feature; Role 5 owns cross-module smoke tests and deployment verification.
- The goal is independent development first, collaborative integration later.

## 5. Milestones

| Milestone | When | Focus | Exit condition |
| --- | --- | --- | --- |
| M0 - Backbone Freeze | Before coding | Roles, contract, architecture, repository skeleton and dates frozen | Everyone can start without waiting for another unfinished module. |
| M1 - Independent Prototype | Early development | Each role proves its domain works independently | Frontend mock flow; backend real API; AI answer+sources; care workflow; auth flow all demonstrable separately. |
| M2 - First Integration | After M1 | Connect first real cross-role user flow | At least one login -> real feature -> stored/retrieved result flow works. |
| M3 - P0 Feature Complete | Before final test phase | Finish agreed MVP features | No mandatory P0 domain is missing; avoid adding major new scope. |
| M4 - Integration & Evaluation | Testing phase | Regression, permissions, responsive UI, RAG evaluation, error handling | Cross-module tests and AI evaluation evidence are recorded. |
| M5 - Freeze & Deployment | Final phase | Stabilise, deploy, document and rehearse demo | Deployment repeatable; known issues documented; demo stable. |

## 6. Definition of Done for a Feature

- [ ] Feature works locally.
- [ ] Expected happy path is tested.
- [ ] Important validation/error/empty state is handled.
- [ ] Any public API matches API_CONTRACT.md.
- [ ] No real secret or personal test data is committed.
- [ ] Feature owner can demonstrate the feature independently or through the agreed integration point.
- [ ] After M2, the feature also passes its required integration smoke flow.
