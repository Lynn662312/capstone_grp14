# CareBridge project documents

These documents describe the current full-stack application. Start with the
[attachment review](reviews/ATTACHMENT_REVIEW.md) for differences between the
uploaded planning documents and the code.

```text
docs/
  API_CONTRACT.md             Current API behaviour
  ARCHITECTURE.md             Implemented components and data flow
  MILESTONES.md               Evidence and remaining work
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
the code, record differences in `reviews/`, and label them as current, planned
or historical. Dedicated team-role documents are omitted because development
is now handled as a full-stack workflow.
