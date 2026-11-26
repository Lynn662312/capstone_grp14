# Design-school requirements map

References reviewed: `All five pages_explain.pdf` (six annotated pages despite the filename) and `Minor Website.zip` (a design PDF plus PNG screens). These are design references, not executable application code or deployment instructions.

| Reference | Feature | Implementation / boundary |
| --- | --- | --- |
| Page 1 / Home Page.png | Welcome, three services, benefits, movable comparison button | School home, navigation and draggable comparison control |
| Page 2 / care assist screens | Topics, suggestions, follow-ups, copy/edit/save, sources | Real knowledge API for new questions; design fixture chats remain available. API responses retain their returned content rather than inventing separate explanation/advice sections. |
| Page 2 / Profile Icon.png | Account and care profile drawer | Existing registration/login/me handlers; additional design-specific profile fields are stored per account |
| Page 3 / Find care screens | Map, provider detail, price, licences, history | Interactive illustrative map and fixed providers; every search uses the example results, not real matching. Provider website opens a search, not a verified provider link. No live routes/geolocation. |
| Page 4 / Financial assist screens | Categories, details, accordions, application tutorial | Mock programme catalogue and working walkthrough/navigation |
| Page 5 / Financial assist screens | Customization, profile toggle and matches | Form and autofill work; three sample matches, not eligibility logic |
| Page 6 / smart com overlays | Saved chats, care comparison, programme comparison | Database-backed account saves, chat review and comparisons; guests have visit-only storage |
| Other controls | Language, upload, share, download | Navigation translation only; filename-only attachment; URL sharing only; app download placeholder |

## Reuse decisions

Authentication, password hashing, token validation, database models and knowledge retrieval come from `backend/app.py`. The school routes are explicitly allowlisted, so the original homepage, administration and unrelated care-circle APIs are not exposed here.

The shared resource catalogue does not contain the design's map coordinates, room pricing or licence data; those displays use clearly separated fixtures in `frontend/mocks/data.js`. The design's financial programmes and custom profile form have no equivalent complete backend flow, so their financial matching remains a prototype, while profile fields persist in the account database. Existing shared features can be connected through `frontend/js/api.js` and the server route allowlist as requirements grow.

## Walkthrough

1. Open the homepage and navigate through each service.
2. Register a new account, sign out, and log back in. Confirm a wrong password is rejected.
3. Edit the care profile. Open Financial Assistance > Customize and toggle profile autofill.
4. Ask a care question; verify a backend response, then edit/copy/save it and inspect Quick Compare.
5. Try the example care search, open two providers, save them and compare.
6. Browse financial programmes, open the application tutorial, save two and compare.
7. Refresh: account saves/profile reload from the database. Restart: local database accounts remain.

Use fictional data. Provider prices, distances, programme claims and sample advice reproduce demonstration content and have not been verified as current services or eligibility rules.
