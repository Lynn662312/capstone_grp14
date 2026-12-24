# Questions no guide answers: privacy design

When the care assistant or the Care guides search finds no guide for a question,
CareBridge asks the person whether they want to send that question to the
CareBridge team. The team uses these questions to write new guides and to help
the assistant answer similar questions. This note explains what is collected,
why, and how the design follows the Personal Data Protection Act 2010 (PDPA,
as amended by Act A1727) and the ACM Code of Ethics and Professional Conduct.

## What the person sees

The question is never sent automatically. A card under the answer, or under an
empty Care guides search, shows:

1. **The question:** "Send this question to the CareBridge team?"
2. **The purpose**, in two bullet points: to write a guide that answers it, and
   to help the assistant answer similar questions from other families.
3. **What will be sent**: the exact text, after names, phone numbers, emails,
   MyKad numbers and addresses have been removed. Each removed detail is shown
   as a label such as "phone removed". The person can edit the text before
   sending.
4. **What is not sent, and how long it is kept** (expandable):
   - No name, account, email, care circle, person cared for, IP address or time.
   - The team sees only the question, its language and how many people asked it.
   - It is deleted 12 months after it was last asked.
   - It can be taken back while the page is open.
5. **The choice**: "Sending is your choice. If you don't send it, nothing else
   changes." Two equal buttons: **Send without my name** and **Don't send**.

After sending, a **Take it back** button withdraws the question. The same
information is on the Security & privacy page under "Questions you send to the
CareBridge team". Every string is available in English, Bahasa Melayu and
Chinese.

A question can be offered for sending in three places:

| Where | `source` | When |
| --- | --- | --- |
| Assistant answer | `knowledge_search`, `embedding_retrieval`, `retrieval_only` | No guide matched, or the best semantic match scored below `EMBEDDING_MIN_SIMILARITY` (0.53) |
| "This didn't answer my question" under a guide-based answer | `user_flagged` | The person decides the guides that were found did not help |
| Care guides search with no results | `guide_search` | "Ask the team to write a guide on this" |

## What is stored

| Stored | Not stored |
| --- | --- |
| The scrubbed question (at most 1,000 characters) | Account, user id, email, name |
| Language and where it was asked (`source_mode`) | Care circle, person cared for |
| How many times it was asked (repeats share one row, matched by SHA-256 of the scrubbed text) | IP address, session, device, cookie |
| First and last day asked (no time) | Exact time asked |
| The version of the notice the person agreed to (`consent_notice`) | Anything that links the receipt to a person |
| SHA-256 of the take-back receipt, for 24 hours | The receipt itself |

The rate limit (10 sends an hour) keys on an HMAC of the IP address in a
separate table. That entry expires at the end of the hour and is never stored
with the question.

## PDPA 2010 principles

| Principle | How the design meets it |
| --- | --- |
| **General (consent), s.6** | Nothing is stored until the person presses "Send without my name". The server refuses a send without `consent: true` (422). Questions are processed only to write and improve guides. |
| **Notice and Choice, s.7** | The card states the purpose, what is sent, what is not sent, how long it is kept and that sending is optional, before the choice, in the person's language. The server refuses a send that names an old notice version (409), so a changed notice is always shown first. |
| **Disclosure, s.8** | Only platform administrators see the queue. Questions are not shared with third parties or sent to the external AI provider. |
| **Security, s.9** | Personal details are scrubbed twice: once to build the preview and again on the server when the question is sent, plus the signed-in person's own name and the names in their care circles. Admin routes need the admin role. Sends are rate-limited. Receipts are stored only as hashes. |
| **Retention, s.10** | Rows are deleted 365 days after they were last asked, on every send and every admin list. Receipts expire after 24 hours. Admins can delete any question at once. |
| **Data Integrity, s.11** | The person sees and can correct the exact text before it is sent. |
| **Access, s.12** | While the page is open the person can take the question back. After that nothing links it to them, so there is nothing to find by account. The Security & privacy page explains this. |

Strictly, a question with no identifying details may not be personal data
under the PDPA. CareBridge treats it as if it were, because free text can still
identify someone (for example a rare condition and a small town together).
That is why the person sees and can edit the text before sending.

## ACM Code of Ethics

| Clause | How the design meets it |
| --- | --- |
| **1.2 Avoid harm** | The only effect of saying no is that the team does not see the question. Collection is limited to what is needed to write a guide. |
| **1.3 Be honest and trustworthy** | The card says exactly what is sent and kept, and the answer says plainly that no guide was used. The admin console marks questions recorded before permission was asked. |
| **1.6 Respect privacy** | Explicit opt-in each time, data minimisation, no identity, day-only dates, deletion after 12 months. |
| **1.7 Honor confidentiality** | Questions are used only for guide writing, are visible only to administrators and are never sent to the external AI provider. |
| **2.9 Robustly and usably secure** | Server-side scrubbing and consent checks do not trust the page. Hashed receipts, rate limiting and automatic deletion are on by default. Privacy choices are plain buttons, not hidden settings. |

## Known limits

- Scrubbing uses patterns for Malaysian phone numbers, MyKad numbers, emails,
  addresses and known names. It cannot catch every identifying detail in free
  text, which is why the person sees and can edit the exact text first.
- Rows recorded before this design (no `consent_notice`) have no consent
  record. The admin console labels them "recorded before permission was
  asked". They can be deleted from the admin console.
- A take-back works only while the page is open (up to 24 hours), because the
  receipt is never saved, so it is never linked to an account.

## Tests

`backend/tests/test_unanswered_share.py` covers: a miss stores nothing; the
preview scrubs and stores nothing; consent and the current notice are
required; a sent question has no identity columns and a day-only date; a
receipt is stored only as a hash and can be used once; withdrawing a repeated
question lowers its count; retention deletes old rows; weak semantic matches
count as unanswered; the offline router sends uncovered care questions to the
guides; and the rate limit. `test_security.py` checks that a miss with a MyKad
and phone number offers a scrubbed question and stores nothing until agreed.
