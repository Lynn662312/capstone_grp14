# Team milestones and release evidence

Adapted from the supplied M0–M5 plans. Target dates are unassigned; no dates
or completed approvals are inferred from blank source checklists.

The [role allocation](TEAM_ROLES_AND_RESPONSIBILITIES.md) now defines five
technical domains, including security/authentication/privacy for Role 4 and
deployment/operations/integration for Role 5. Assign names in the
[kickoff sheet](ROLE_SELECTION_AND_KICKOFF.md).
The coordinator maintains dates here; each role supplies its own evidence.

Community-circle creation is not a required milestone. Existing care-log/task
checks use fictional fixtures, with Role 1 owning UI, Role 2 APIs/storage and
Role 4 verifying access restrictions.

The project is still developing. The current implementation is the adopted
baseline; [planned enhancements](ROADMAP.md) are expected remaining work,
not documentation conflicts or a requirement to complete the entire original
draft now. Milestone status applies to the evolving project scope.

| Milestone | Evidence / remaining work | Target |
| --- | --- | --- |
| M0: ownership and scope | Checkout, commands and current API/architecture exist. Five domains are documented; assign owners, acknowledge current interfaces and select release scope. No repository restructure is required. | Unassigned |
| M1: domain readiness | Existing UI, resource/care APIs, auth and retrieval provide the baseline. Demonstrate each assigned domain, including Role 4's access-denied and recovery cases; verify current behavior rather than assuming the code proves live readiness. | Unassigned |
| M2: integration | Email login and resource/care APIs are integrated. Recovery can be exercised using captured email in a test environment. | Unassigned |
| M3: feature development | In progress. Current modules form the working baseline; profile management, checklists, reminders and verification enhancements remain planned. The original draft's P0 list is not an automatic completion gate. | Unassigned |
| M4: evaluation | Record regression/UI evidence, Role 4's auth/access/privacy findings and fixes, and Role 3's AI evaluation. Synthetic evaluation is not clinical validation. | Unassigned |
| M5: deployment | Role 5 owns the public HTTPS release and evidence in DEPLOYMENT_HANDOFF.md. Verify branch/configuration, storage persistence, included AI/auth features and recovery. Configuration exists, but this review does not establish live readiness. | Unassigned |

Next release checks: reconcile the deployment branch/database instructions and
Gmail/Resend configuration mismatch; prepare LLM/vector dependencies for the
selected assistant scope; configure Google callbacks and a supported reset-email
sender when included; verify the hosted flows, persistence and recovery. See the
[deployment handoff](DEPLOYMENT_HANDOFF.md) for owners and acceptance criteria.
Importing a planning document does not mark its proposed features complete.
