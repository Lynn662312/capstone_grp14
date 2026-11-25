# Development roadmap

The project is still developing. Current code, routes and data models are the
adopted baseline. Items below are retained from the supplied plans as future
enhancements; listing them does not claim implementation, fix a schedule or
require completing them in the current change.

## Accepted current conventions

The role plan now includes a second baseline:
`feature/carebridge-agent-scheduling` at `dc498ef` already implements caregiver
availability, roster publication/replanning, handovers, patient status, the
facility map, a unified assistant and three-layer memory with separate clearing
and preference controls. **Skip rebuilding these features.** Google/reset,
theme/navigation refinements and Render setup already exist on `roles` at
`a469337`. The next release needs later integration of finished work, scoped
verification and hosting. See the
[implementation inventory](reviews/SCHEDULING_BRANCH_REVIEW.md).

Sections below retain the roles-checkout foundation. Scheduled notifications
are distinct from the existing caregiver roster planner. Optional enhancements
are not automatically required for this documentation task.

- Use the existing FastAPI/SQLAlchemy backend and React/TypeScript frontend.
- Keep `/api`, the current request/response shapes and bearer sessions.
- Use care circles and existing membership checks for authorized care data.
- Community-circle creation is outside the current required product scope.
  Existing private care-circle code remains a storage/access dependency; it
  does not make a public community feature an assigned deliverable.
- Keep Google-only social sign-in alongside email/password access.
- Develop within the existing full-stack layout using the
  [current role allocation](TEAM_ROLES_AND_RESPONSIBILITIES.md). Affected owners
  review interface changes; historical pre-coding approval steps are not reinstated.

Moving to `/api/v1`, replacing working interfaces, splitting services or
reorganizing the repository is not required by the archived drafts.

## Planned enhancements

| Area | Current foundation | Future work |
| --- | --- | --- |
| Care-profile management | Circles include care-recipient information; some profiles are imported by scripts. | Design additional profile editing/management around current circle permissions. |
| Home safety checklists | Safety guidance can be retrieved from demo tutorials. | Add structured checklist storage, history and UI when developed. |
| Tasks and reminders | Tasks support a title, due date and completion flag. | Consider richer task states and scheduled notifications; choose delivery behaviour before implementation. |
| Professional verification | Caregiver/admin roles and access checks exist. | Add professional account and approval workflows if retained in the product scope. |
| Content lifecycle | Existing resource/knowledge administration and verification flags form the demo foundation. | Extend review/publish/archive workflows and replace demo content with reviewed sources as needed. |
| List scalability | Current lists return direct arrays and existing filters. | Add pagination only with an explicit compatible API/UI design; the draft envelope is not adopted automatically. |
| Data deletion/archive | Current care information is accessed through authorized circles. | Define ownership, retention and deletion/archive behaviour before adding management endpoints. |

If future care-profile, log/task, checklist or reminder features are selected,
Role 1 owns UI, Role 2 APIs/storage, Role 4 access/privacy controls and Role 5
delivery/runtime. Role 3 owns knowledge lifecycle and AI enhancements; Role 2
owns resource lifecycle. Role 4 owns professional/account verification if added.
The [role document](TEAM_ROLES_AND_RESPONSIBILITIES.md) separates current
responsibilities from these optional additions.

Long-term assistant context and private favorites already exist. The old draft's
P1 labels do not make those implemented capabilities future work or require
duplicate endpoints under its old names.

## Implemented features awaiting configuration or live validation

These are separate from unimplemented application features:

- Google login: code and integration tests exist; configure the web OAuth
  client/callback and validate it with the actual Google account. Role 4 owns
  behavior/verification and Role 5 hosted configuration.
- Password-reset email: recovery and Resend integration exist; reconcile the
  Gmail-oriented `.env.example` with the implemented adapter, configure a
  supported sender/key, then validate real delivery. Role 4 owns the adapter
  requirements and verification; Role 5 configures the host.
- Deployment: Render configuration exists; Role 5 owns verified hosting,
  with Role 2 supporting persistence and Role 3 supplying LLM/model/vector
  requirements. Follow [DEPLOYMENT_HANDOFF.md](DEPLOYMENT_HANDOFF.md).

See [authentication setup](setup/AUTHENTICATION.md) and
[milestones](MILESTONES.md). Update the current contract and architecture as
each enhancement is implemented, keeping implemented and planned behaviour
clearly distinguished.
