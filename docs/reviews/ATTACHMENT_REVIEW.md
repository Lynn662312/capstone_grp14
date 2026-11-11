# Uploaded document compatibility review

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
