# CareBridge project documents

These documents describe the current full-stack application and its team
ownership. Start with the [five technical roles](TEAM_ROLES_AND_RESPONSIBILITIES.md),
assign people in the [kickoff sheet](ROLE_SELECTION_AND_KICKOFF.md), and use the
[deployment handoff](DEPLOYMENT_HANDOFF.md) to plan the hosted release.
The [attachment review](reviews/ATTACHMENT_REVIEW.md) explains differences between
the uploaded planning documents and the code.

## Adopted baseline

The review also covers `feature/carebridge-agent-scheduling` at `dc498ef`,
alongside the current `roles` checkout at `a469337`. Read the
[scheduling branch review](reviews/SCHEDULING_BRANCH_REVIEW.md) before assigning
new work: scheduling, memory, maps, status and the unified assistant are already
implemented there. Auth/recovery and Render configuration exist on `roles`.
They require later integration, not duplicate implementation.

Share the [team handout](TEAM_SHARING_PACK.md), its
[Word copy](share/CareBridge_Team_Roles_and_Release_Plan_v2.docx), or its
[PDF copy](share/CareBridge_Team_Roles_and_Release_Plan.pdf).
The handout now lists outstanding release tasks, owners and completion checks,
plus optional features that have not been implemented. See the
[reference index](reference/README.md) for which older planning files are
superseded and what to update if the archive is removed.
Use the [file structure plan](FILE_STRUCTURE_PLAN.md) for ownership and future
additions while preserving completed code and existing paths.

The current project and code are the accepted baseline. Where an uploaded
document disagrees with the implementation, the active documentation follows
the implementation. Features that have not been built are tracked as future
development in the [roadmap](ROADMAP.md); their absence is expected while the
project is in development.

```text
docs/
  TEAM_ROLES_AND_RESPONSIBILITIES.md  Five domains and actual code ownership
  ROLE_SELECTION_AND_KICKOFF.md      Owner assignments and release decisions
  DEPLOYMENT_HANDOFF.md              Deployment gaps, owners and release checks
  weakness_improve.md                Examiner-view weaknesses, fixes and progress log
  FILE_STRUCTURE_PLAN.md            Existing paths and additive future work
  TEAM_SHARING_PACK.md              Group handout source
  share/                            Shareable Word and PDF copies
  API_CONTRACT.md             Current API behaviour
  ARCHITECTURE.md             Implemented components and data flow
  MILESTONES.md               Evidence and remaining work
  ROADMAP.md                  Planned enhancements and configuration checks
  DEVELOPMENT.md             Full-stack development workflow
  api/openapi.json           Generated API schema snapshot
  setup/AUTHENTICATION.md     Google OAuth and password-reset email setup
  reviews/                   Document compatibility reviews
  reference/planning/        Original proposals, not the live API contract
  incoming/                  Future documents awaiting review
```

The application README remains at the [repository root](../README.md), with
links to existing setup and evaluation guides. The older
[Render guide](../DEPLOY_RENDER.md) provides deployment background; the current
[handoff](DEPLOYMENT_HANDOFF.md) records its branch/database differences from
the checked-in configuration and the additional requirements for the assistant.

Importing a proposal does not implement its features. Compare new uploads with
the code, adapt active documents to the accepted baseline, record the decision
in `reviews/`, and label features as implemented or planned. The five-role
allocation follows the existing full-stack layout. Role 4 owns security,
authentication and privacy; Role 5 owns deployment, operations and integration.
Role 1 owns care-log/task UI and Role 2 its APIs/storage. Community-circle
creation is outside the required scope. No code restructuring is required.
