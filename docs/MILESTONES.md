# Full-stack milestones and evidence

Adapted from the supplied M0–M5 plans. Target dates are unassigned; no dates
or completed approvals are inferred from blank source checklists.

The project is still developing. The current implementation is the adopted
baseline; [planned enhancements](ROADMAP.md) are expected remaining work,
not documentation conflicts or a requirement to complete the entire original
draft now. Milestone status applies to the evolving project scope.

| Milestone | Evidence / remaining work | Target |
| --- | --- | --- |
| M0: backbone | Checkout, commands, environment template and current API/architecture exist. Planning conflicts are reviewed; no five-role freeze is required. | Unassigned |
| M1: prototype | UI, search, care circles/logs/tasks, demo auth and retrieval run locally. Google/reset implementations have mock-provider tests; live credentials remain needed. | Unassigned |
| M2: integration | Email login and resource/care APIs are integrated. Recovery can be exercised using captured email in a test environment. | Unassigned |
| M3: feature development | In progress. Current modules form the working baseline; profile management, checklists, reminders and verification enhancements remain planned. The original draft's P0 list is not an automatic completion gate. | Unassigned |
| M4: evaluation | Tests cover implemented API/auth/evaluation scope. Browser checks cover revised forms and collapse controls. Synthetic evaluation is not clinical validation. | Unassigned |
| M5: deployment | Render config exists. Live host, Google and email still require deployment/account verification. Durable storage is separate; no final freeze is claimed. | Unassigned |

Next external checks: configure Google and exact callbacks; configure a Resend
verified sender and receive/use a real reset email; verify deployment health
and the main demo flow; configure persistent storage if needed. Importing a
planning document does not mark its proposed features complete.
