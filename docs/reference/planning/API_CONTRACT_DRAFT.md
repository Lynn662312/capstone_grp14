# API Contract

Dementia Care Digital Support and Resource Navigation Platform

Version 2.1 - team agreement draft for M0 freeze

Project: Dementia Care Digital Support and Resource Navigation Platform

Contract version: 2.0 Draft for M0 team approval

Status: Must be reviewed and frozen by all five technical roles before feature coding starts.

## 1. Ownership and change rule

- Approval: all five technical roles approve v1 before M1.
- Canonical file custodian after freeze: Role 2 - Backend & Data Engineer.
- Integration review: Role 5 - Platform, Authentication & Integration Engineer reviews changes that affect auth, shared environment or cross-module flows.
- Breaking change rule: every affected role must agree before implementation. The custodian records the decision; the custodian does not decide it alone.

## 2. Shared conventions to freeze at M0

Recommended defaults below are ready for team approval. Change them before coding if the team prefers another convention.

| Item | Contract draft |
| --- | --- |
| Base path | /api/v1 |
| Format | JSON |
| JSON fields | snake_case |
| Resource IDs | integer IDs in API examples; one consistent type must be used across all endpoints |
| Datetime | ISO 8601, e.g. 2026-11-04T10:30:00Z |
| Boolean | true / false |
| Null | null only when the field is intentionally optional |
| Authentication | protected routes use the current authenticated user; transport (HttpOnly cookie or bearer token) must be selected and frozen at M0 |
| Success body | return the resource/data directly unless pagination metadata is needed |
| Error body | shared error object defined below |
| Pagination | page, page_size, total, total_pages, items |
| Delete | 204 No Content when deletion succeeds and no response body is needed |

#### Common error response

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable message",
    "field_errors": [
      {"field": "email", "message": "Invalid email"}
    ]
  }
}
```

Suggested shared error codes: VALIDATION_ERROR, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, CONFLICT, RATE_LIMITED, INTERNAL_ERROR, AI_UNAVAILABLE.

#### Paginated list response

```json
{
  "items": [],
  "page": 1,
  "page_size": 20,
  "total": 0,
  "total_pages": 0
}
```

## 3. Authentication and current user - Role 5

#### POST `/api/v1/auth/register`

Creates a normal user account. Admin accounts are not self-created.

Request:

```json
{
  "name": "Example User",
  "email": "user@example.com",
  "password": "example-password",
  "account_type": "family_caregiver"
}
```

account_type allowed values for self-registration should be frozen at M0, e.g. family_caregiver and professional. Professional access may remain restricted until verification.

Response 201:

```json
{
  "user": {
    "id": 1,
    "name": "Example User",
    "email": "user@example.com",
    "account_type": "family_caregiver",
    "verification_status": "not_required"
  }
}
```

#### POST `/api/v1/auth/login`

Request:

```json
{"email":"user@example.com","password":"example-password"}
```

Response 200:

```json
{
  "user": {
    "id": 1,
    "name": "Example User",
    "email": "user@example.com",
    "account_type": "family_caregiver",
    "roles": ["caregiver"]
  }
}
```

Authentication credentials/session are returned or set according to the transport frozen at M0.

#### POST `/api/v1/auth/logout`

Ends the current authenticated session. Response 204.

#### GET `/api/v1/auth/me`

Returns the current authenticated user.

#### PATCH `/api/v1/users/me`

Updates allowed profile fields such as name or basic preferences. Role/verification fields cannot be self-promoted.

## 4. Resource navigation and recommendation - Role 2

#### GET `/api/v1/resources`

Lists/searches verified dementia-care resources.

Query parameters:

- q - keyword search
- service_type - optional category/type filter
- location - optional location filter
- verified - defaults to true for normal users
- page - default 1
- page_size - agreed maximum at M0

Response item shape:

```json
{
  "id": 21,
  "name": "Example Dementia Day Care Centre",
  "service_type": "day_care",
  "description": "...",
  "location": "Selangor",
  "contact_phone": "+60...",
  "website": "https://example.org",
  "verified": true,
  "last_verified_at": "2026-10-30T08:00:00Z"
}
```

#### GET `/api/v1/resources/{resource_id}`

Returns one resource including full available contact/service/eligibility information.

#### GET `/api/v1/resource-categories`

Returns available service categories/filter options.

#### GET `/api/v1/bookmarks` *(P1 unless promoted to P0)*

Returns the current user's saved resources.

#### POST `/api/v1/bookmarks/{resource_id}` *(P1 unless promoted to P0)*

Saves a resource for the current user. Response 201 or idempotent 200 - choose one behaviour at M0.

#### DELETE `/api/v1/bookmarks/{resource_id}` *(P1 unless promoted to P0)*

Removes a bookmark. Response 204.

#### POST `/api/v1/recommendations/resources`

Returns ranked services based on structured inputs. The recommendation engine must not use an LLM as the only matching mechanism.

Request:

```json
{
  "location": "Selangor",
  "service_types": ["respite_care", "day_care"],
  "care_needs": ["supervision", "caregiver_break"],
  "dementia_stage": "moderate"
}
```

Response:

```json
{
  "items": [
    {
      "resource": {"id": 21, "name": "Example Centre", "service_type": "day_care"},
      "score": 0.86,
      "match_reasons": ["location_match", "service_type_match", "care_need_match"]
    }
  ]
}
```

## 5. Knowledge Hub and AI/RAG - Role 3

#### GET `/api/v1/articles`

Lists/searches published and verified knowledge articles.

Query parameters: q, category, page, page_size.

Article list item:

```json
{
  "id": 10,
  "title": "Managing Repetitive Questioning",
  "category": "behaviour_management",
  "summary": "...",
  "verified": true,
  "published_at": "2026-10-30T08:00:00Z"
}
```

#### GET `/api/v1/articles/{article_id}`

Returns the full article plus source/verification metadata.

#### GET `/api/v1/article-categories`

Returns categories used by the Knowledge Hub.

#### POST `/api/v1/ai/chat`

RAG caregiver assistant. P0 does not require long-term conversation memory.

Request:

```json
{
  "message": "How should I respond to repetitive questioning?",
  "care_profile_id": 3
}
```

care_profile_id is optional. If supplied, the authenticated user must be authorized to access that profile.

Response 200:

```json
{
  "answer": "...",
  "sources": [
    {
      "source_type": "article",
      "source_id": 10,
      "title": "Managing Repetitive Questioning"
    }
  ],
  "safety": {
    "medical_disclaimer_shown": false,
    "escalation_type": null
  }
}
```

Required behaviour:

- Answers should be grounded in retrieved verified/published content.
- If relevant verified content is insufficient, return a clear insufficient-information response rather than inventing an answer.
- The assistant must not diagnose, prescribe medication or provide treatment plans.
- Emergency/safety-critical prompts must return the agreed escalation response.
- If the AI provider is unavailable, return AI_UNAVAILABLE without breaking non-AI platform features.

## 6. Care workflow - Role 4

#### POST `/api/v1/care-profiles`

Creates a care profile.

Request:

```json
{
  "display_name": "Mum",
  "age_range": "70_79",
  "dementia_stage": "moderate",
  "behavioural_challenges": ["repetitive_questioning"],
  "care_needs": ["supervision", "home_safety"]
}
```

#### GET `/api/v1/care-profiles`

Returns care profiles accessible to the current user.

#### GET `/api/v1/care-profiles/{profile_id}`

Returns one authorized care profile.

#### PATCH `/api/v1/care-profiles/{profile_id}`

Updates editable care profile fields.

#### DELETE `/api/v1/care-profiles/{profile_id}`

Optional for P0; if implemented, define whether it is hard-delete or archive before coding.

#### POST `/api/v1/care-logs`

Request:

```json
{
  "care_profile_id": 3,
  "occurred_at": "2026-11-04T09:30:00Z",
  "mood": "restless",
  "behaviour": "repetitive_questioning",
  "action_taken": "Reassurance and distraction",
  "notes": "..."
}
```

#### GET `/api/v1/care-logs`

Query parameters: care_profile_id, optional from, optional to, pagination.

#### GET `/api/v1/care-logs/{log_id}`

Returns one authorized care log.

#### PATCH `/api/v1/care-logs/{log_id}`

Updates a care log.

#### DELETE `/api/v1/care-logs/{log_id}`

Deletes a care log. Response 204.

#### POST `/api/v1/safety-checklists`

Creates/completes a home safety checklist for a care profile.

Request:

```json
{
  "care_profile_id": 3,
  "items": [
    {"item_key":"bathroom_non_slip_surface","status":"safe","note":null},
    {"item_key":"stair_lighting","status":"needs_attention","note":"Dim at night"}
  ]
}
```

#### GET `/api/v1/safety-checklists`

Query by care_profile_id; returns checklist history.

#### GET `/api/v1/safety-checklists/{checklist_id}`

Returns one checklist.

#### POST `/api/v1/care-tasks`

Request:

```json
{
  "care_profile_id": 3,
  "title": "Complete home safety check",
  "description": "Review bathroom and stairs",
  "priority": "medium",
  "due_at": "2026-11-05T10:00:00Z",
  "reminder_at": "2026-11-05T09:00:00Z"
}
```

For P0, reminder behaviour may be represented by reminder_at on a task instead of a separate reminder resource.

#### GET `/api/v1/care-tasks`

Filters: care_profile_id, status, optional date range.

#### PATCH `/api/v1/care-tasks/{task_id}`

Updates fields/status. Agreed statuses: pending, in_progress, completed, cancelled unless changed at M0.

#### DELETE `/api/v1/care-tasks/{task_id}`

Response 204.

## 7. Administration and verification

Administration is split by domain so it does not become one person's entire workload.

#### Article administration - Role 3

- POST /api/v1/admin/articles
- PATCH /api/v1/admin/articles/{article_id}
- POST /api/v1/admin/articles/{article_id}/verify
- POST /api/v1/admin/articles/{article_id}/publish
- POST /api/v1/admin/articles/{article_id}/unpublish

Only verified/published content may enter the production RAG knowledge index.

#### Resource administration - Role 2

- POST /api/v1/admin/resources
- PATCH /api/v1/admin/resources/{resource_id}
- POST /api/v1/admin/resources/{resource_id}/verify
- POST /api/v1/admin/resources/{resource_id}/archive

#### Account/staff verification - Role 5

- GET /api/v1/admin/verifications
- GET /api/v1/admin/verifications/{verification_id}
- POST /api/v1/admin/verifications/{verification_id}/approve
- POST /api/v1/admin/verifications/{verification_id}/reject

All /admin/* routes require the agreed administrator permission.

## 8. P1 endpoints - do not block P0

These are defined only so the team has a direction. They should not delay the MVP unless the team promotes them at M0.

#### Care groups / family collaboration - Role 4

- POST /api/v1/care-groups
- GET /api/v1/care-groups
- GET /api/v1/care-groups/{group_id}
- POST /api/v1/care-groups/{group_id}/members
- DELETE /api/v1/care-groups/{group_id}/members/{user_id}

#### Resource comparison

Prefer client-side comparison using already-fetched resource records. Add a dedicated endpoint only if the team identifies a real backend need.

#### AI chat history

Long-term chat history is P1. Do not make the P0 /ai/chat endpoint depend on it.

## 9. Status code agreement

| Situation | Status |
| --- | --- |
| Read/update success | 200 |
| Create success | 201 |
| Successful delete/logout with no body | 204 |
| Invalid request/validation | 400 or 422 - choose one project-wide rule at M0 |
| Not authenticated | 401 |
| Authenticated but not allowed | 403 |
| Resource not found | 404 |
| Duplicate/conflict | 409 |
| Rate limited | 429 |
| Unexpected server failure | 500 |
| AI provider unavailable | 503 |

## 10. M0 decisions that must be signed off before coding

- [ ] Authentication transport: HttpOnly cookie or bearer token.
- [ ] JSON field naming convention.
- [ ] ID type.
- [ ] Whether validation uses `400` or `422` consistently.
- [ ] Pagination default/max page size.
- [ ] Allowed self-registration account types.
- [ ] Professional/staff verification rules.
- [ ] Bookmark priority: P0 or P1.
- [ ] Care profile deletion behaviour: archive or hard delete.
- [ ] Task/reminder representation for P0.
- [ ] Exact admin permission/role names.
- [ ] All endpoint names and required fields reviewed against planned screens.

## 11. Approval record

| Technical role | Name | Approved date |
| --- | --- | --- |
| Frontend & UI |  |  |
| Backend & Data |  |  |
| AI / RAG |  |  |
| Care Workflow |  |  |
| Platform / Auth / Integration |  |  |
