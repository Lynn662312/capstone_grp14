# Development roadmap

The project is still developing. Current code, routes and data models are the
adopted baseline. Items below are retained from the supplied plans as future
enhancements; listing them does not claim implementation, fix a schedule or
require completing them in the current change.

## Accepted current conventions

- Use the existing FastAPI/SQLAlchemy backend and React/TypeScript frontend.
- Keep `/api`, the current request/response shapes and bearer sessions.
- Use care circles and existing membership checks for authorized care data.
- Keep Google-only social sign-in alongside email/password access.
- Develop full stack without the old five-person role-approval process.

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

Long-term assistant context and private favorites already exist. The old draft's
P1 labels do not make those implemented capabilities future work or require
duplicate endpoints under its old names.

## Implemented features awaiting configuration or live validation

These are separate from unimplemented application features:

- Google login: code and integration tests exist; configure the web OAuth
  client/callback and validate it with the actual Google account.
- Password-reset email: recovery and Resend integration exist; configure a
  verified sender and API key, then validate real delivery.
- Deployment: Render configuration exists; verify the deployed service and
  configure persistent storage if accounts must survive restarts.

See [authentication setup](setup/AUTHENTICATION.md) and
[milestones](MILESTONES.md). Update the current contract and architecture as
each enhancement is implemented, keeping implemented and planned behaviour
clearly distinguished.
