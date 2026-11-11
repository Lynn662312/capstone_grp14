# CareBridge project documents

These documents describe the current full-stack application. Start with the
[attachment review](reviews/ATTACHMENT_REVIEW.md) for differences between the
uploaded planning documents and the code.

## Adopted baseline

The current project and code are the accepted baseline. Where an uploaded
document disagrees with the implementation, the active documentation follows
the implementation. Features that have not been built are tracked as future
development in the [roadmap](ROADMAP.md); their absence is expected while the
project is in development.

```text
docs/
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
links to existing setup and evaluation guides. Deployment is described in
[DEPLOY_RENDER.md](../DEPLOY_RENDER.md).

Importing a proposal does not implement its features. Compare new uploads with
the code, adapt active documents to the accepted baseline, record the decision
in `reviews/`, and label features as implemented or planned. Dedicated team-role documents are omitted because development
is now handled as a full-stack workflow.
