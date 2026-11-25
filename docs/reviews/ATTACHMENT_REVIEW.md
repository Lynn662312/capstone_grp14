# Uploaded document compatibility review

## Scheduling branch follow-up on 25 November 2026

The original review below covered `roles` at `a469337`, not the scheduling
branch. The follow-up reviewed `feature/carebridge-agent-scheduling` at
`dc498ef` without switching or merging branches. See the
[branch inventory](SCHEDULING_BRANCH_REVIEW.md) for implemented scheduling,
memory, patient status, facility maps and the unified assistant, as well as
auth/theme/deployment work present only on roles. Completed work is skipped
for new implementation and preserved for later integration.

The [file structure plan](../FILE_STRUCTURE_PLAN.md) preserves source paths.
The [team handout](../TEAM_SHARING_PACK.md) has editable Word and shareable PDF
exports under `docs/share/`. This update changes documentation only.

## Role allocation update on 25 November 2026

The requested team split supersedes the earlier decision below to omit role
documents. Reviewed `Role_Selection_and_Kickoff_v1.docx` and
`Team_Roles_and_Responsibilities.docx` (version 2.3) against the `roles` checkout
at commit `a469337`. The source documents remain references; their instructions
are not independent requests to change code or deploy services.

The revised [role allocation](../TEAM_ROLES_AND_RESPONSIBILITIES.md) follows the
user's correction: Role 4 is **Security, Authentication and Privacy Engineer**;
Role 5 is **Deployment, Operations and Integration Engineer**. Care-log/task UI
moves to Role 1 and its APIs/storage to Role 2. Release gates are in the
[deployment handoff](../DEPLOYMENT_HANDOFF.md). The current
[kickoff sheet](../ROLE_SELECTION_AND_KICKOFF.md) records Kean Fong, Eian, PF,
James and Lynn as the five primary owners. Backup reviewers and dates remain
unassigned.

Community-circle creation is outside the required scope. The local checkout
contains private care-circle code (`create_circle`, `renderCircles` and related
storage), but this does not establish a separate community feature on the
website. Circle creation/invitation has been removed from required role demos;
existing care APIs can be demonstrated with fictional fixtures. No application
code is changed by this allocation.

The repository review covered the first-party backend/frontend, tests, data and
evaluation scripts, startup/configuration files, current docs and archived
planning documents. JSON/JSONL datasets, vectors, OpenAPI and reports were
inspected for structure, counts and role relevance. The compiled frontend and
vendored React are deployment artifacts/dependencies. Local `.env`, databases,
virtual environments and model caches are not sources for team role assignments.

The deployment handoff records branch/database guide drift, unsupported Gmail
delivery settings, the current UI's LLM requirement, vector provisioning and
family seeding. Stored reports include 150 retrieval cases, a six-case answer
sample with one error, and 15 routing attempts with one error. Both stored
human-review CSVs have empty rating fields. These are historical artifacts,
not newly run tests or verified release evidence.

## Original review on 11 November 2026

Reviewed on 11 November 2026 against `login_ui_update`, based on main commit
`5f975cc`, social-login commit `a03719f`, and this branch's Google-only login
and password recovery changes.

## Result

Adopted decision, 11 November 2026: the current project and code take precedence
where the uploaded documents differ. Active API, architecture and development
documents follow that baseline. Unimplemented feature proposals are future
development items, not unresolved specification conflicts or current defects.
They are tracked separately in the [roadmap](../ROADMAP.md).

Original non-role documents remain unchanged under `reference/planning` for
provenance. Their old route/schema choices and role-approval instructions do
not override this decision or freeze ongoing development.

| Source | Finding and handling |
| --- | --- |
| `README (1).md` | Index for an older team packet, not the app README. Preserved as `DOCUMENT_PACKET_README.md`; current reading order is in the new docs index. |
| `API_CONTRACT (2).md` | Conflicts in paths, schemas, auth, status codes, pagination and scope; also calls itself versions 2.1 and 2.0. Preserved as `API_CONTRACT_DRAFT.md`; current contract is separate. |
| `Development_Backbone_and_Milestones.md` | Proposed folder tree and five-role process differ from the code. Preserved as a proposal; current development guide uses actual paths. |
| `ARCHITECTURE_v2.0.docx` | Browser/API/database model is compatible. Ownership and service separation are proposals. Original DOCX preserved; actual architecture documented separately. |
| `MILESTONES_v2.0.docx` | Useful M0–M5 criteria, but empty dates/checklists and missing features prevent a completion claim. Original DOCX preserved; current evidence tracker is separate. |
| `Role_Selection_and_Kickoff.md` | Role meeting/approval sheet superseded by full-stack development; omitted. |
| `Team_Roles_and_Responsibilities.md` | Five-person ownership allocation outside the requested workflow; omitted. |

## Review findings and adopted treatment

Existing implementation choices in the right column are accepted for the
current application. Rows describing unimplemented features are planned work;
they do not require implementation as part of this documentation update.

| Planning draft | Current implementation |
| --- | --- |
| `/api/v1` | `/api`; no aliases or version migration. |
| `{error: {code, message, field_errors}}` | FastAPI `{detail: ...}`; validation generally uses 422. |
| Paginated list envelopes | Most list routes return direct arrays without server pagination. |
| Registration 201, account-type and verification fields | Registration 200 with `{user, token}`; user has `id`, `name`, `email`, `role`. |
| Cookie/bearer transport undecided | Bearer JWT sessions; temporary HttpOnly cookie for Google OAuth only. |
| Server logout endpoint | Client sign-out removes its token; password reset revokes existing sessions through an account version. |
| Professional accounts and staff-verification workflow | Self-registration creates `caregiver`; separate `admin` role exists. Professional verification is not implemented. |
| Verified-only production resource/article lists and RAG | Preloaded data is explicitly fictional/unreviewed demo material, not clinically verified content. |
| `/articles`, `/ai/chat`, standalone `/care-profiles` | `/knowledge`, `/knowledge/ask`, `/agent/run`; care information belongs to authorized `/circles`. |
| Resource `q`, `location`, `service_type` filters | Current API uses `search`, `city`, `type`, `stage`; schemas differ. |
| Task states and scheduled reminders | Tasks use `done` and `due_date`; no reminder scheduler. |
| Safety checklists, profile deletion, staff approval, publishing/archive flows | Not implemented as specified by the draft. |
| Generic bookmark endpoints | Existing private favorites use `/api/agent/favorites` and different schemas. |
| Long-term AI memory deferred | Context and saved summaries already exist in the demo. |

## Explicit changes in this branch

- Apple login/registration removed; Google moved below email login.
- Password recovery uses Resend HTTPS email, 15-minute single-use tokens,
  request throttling and session invalidation. Live credentials remain needed.
- Sidebar controls retained; resource-filter and knowledge-library panels
  gain independent collapse/expand controls.
- Google/email configuration is listed in `.env.example` without secrets.

The adopted API remains `/api`; changing it to `/api/v1` or replacing response
envelopes is not a migration requirement inherited from the old draft.
Enhancements are designed against the current project when implemented. No
schedule or completion status is inferred from unchecked source documents.
