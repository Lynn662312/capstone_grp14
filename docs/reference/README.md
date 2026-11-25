# Archived planning references

This folder is not the latest implementation specification. Its only top-level
document is this index; `planning/` contains older source proposals. The current
working documents live directly under `docs/`, and the scheduling branch review
records the additional implemented features on that branch.

## Current replacements

| Historical material | Working replacement |
| --- | --- |
| `planning/API_CONTRACT_DRAFT.md` | [API contract](../API_CONTRACT.md), with its roles-branch scope and the [scheduling branch review](../reviews/SCHEDULING_BRANCH_REVIEW.md) until integration updates the contract |
| `planning/ARCHITECTURE_v2.0.docx` | [Architecture](../ARCHITECTURE.md) and [file ownership plan](../FILE_STRUCTURE_PLAN.md) |
| `planning/MILESTONES_v2.0.docx` | [Milestones](../MILESTONES.md) and [kickoff assignments](../ROLE_SELECTION_AND_KICKOFF.md) |
| `planning/Development_Backbone_and_Milestones.md` | [Development workflow](../DEVELOPMENT.md) and [team roles](../TEAM_ROLES_AND_RESPONSIBILITIES.md) |
| `planning/DOCUMENT_PACKET_README.md` | [Current document index](../README.md) and [group handout](../TEAM_SHARING_PACK.md) |

## Can planning be removed

Yes, the historical folder can be removed from the active documentation if the
team no longer needs the original proposals. It is not an application runtime
dependency. However, the Word originals and original planning text are archival
sources, not identical copies of the working replacements.

Before removing it, retain those originals in an archive or recoverable Git
history. The five planning files are tracked in Git in the reviewed checkout.
Update the direct link in `docs/API_CONTRACT.md`, the directory listing in
`docs/README.md`, this index and the archive-location statements in
`docs/reviews/ATTACHMENT_REVIEW.md`, then check local documentation links.
Keep the review history as a record of the old proposals, with an accurate
archive location rather than a claim that removed files still exist.

The planning files are retained in this update. Their instructions and older
role assignments are historical references; use the working replacements above
for current tasks. The new handout explicitly separates required unfinished
release work from optional unimplemented features.

## Source preservation

Files in `planning/` preserve the supplied non-role documents without rewriting
their contents. Word documents retain their original DOCX format and tables.
The [review](../reviews/ATTACHMENT_REVIEW.md) records the decision to adopt the
current code where these documents differ. The [current contract](../API_CONTRACT.md)
describes this branch, and the [roadmap](../ROADMAP.md) tracks future work.

Role assignments and approval instructions in historical documents are not
active constraints for development. The new
[responsibilities](../TEAM_ROLES_AND_RESPONSIBILITIES.md) and
[role-selection sheet](../ROLE_SELECTION_AND_KICKOFF.md) adapt the supplied role
documents to the current code and the requested team split. They replace the
earlier decision to omit dedicated role documents without adopting the archived
folder tree or API draft.
