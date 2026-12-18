# ForeverLearning Learn: the contract unit L1 uses

Retrieved 2026-12-18 from the public developer documentation, by a reading agent; I did not read the pages myself,
and its report said plainly what it could not confirm. Field names below are the documentation's. Where the
documentation was silent the entry says **not documented**, and unit L1 does not depend on it.

Pages read: `https://developers.foreverlearning.ai/docs/learn/` (whole), `/reference`, `/schemas/quest-v1.json`
(whole), `/openapi/learn.openapi.json` (first 40 000 of 70 528 characters), `/openapi/developer-runtime.openapi.json`
(first 40 000 of 210 265 characters: **the `/v1/chat` request body's component schema was not reached**, so the types
and required flags of its fields are unconfirmed). Not read: `/build/`, `/security/`, `/docs/safety/`,
`/docs/performance/`, the runnable examples.

## Measured with the owner's key (2026-12-18)

`GET /v1/quest/catalog`, no `X-Assignment-Id`: 200, `mode: "live"`, price 50 000 micro-USD per `governed_turn`,
postures `guided, explain, feedback, diagnostic`. See the governing document, "What the key grants".

## Calls L1 makes (server only: `apps/activity/src/guidance/server/turns.ts`)

Origin: `https://developers-api.foreverlearning.ai` (production; a staging host exists and is not used).

| Step | Call | Charged? |
|---|---|---|
| 1 | `POST /v1/quest/sessions`, body `{ "setup": { "task": { "kind": "practice", "subject": …, "assignment": <the catalog question's text> } } }`. Returns a session (`schema: "fl.quest.session.v1"`, `session_id`). | No ("Preparing uses no charge"). |
| 2 | `POST /v1/chat`, body `{ "session_id", "prompt": <the answer as typed>, "posture": "feedback", "quest": { "operation": "turn", "requested_support": "auto", "team_dialog": false } }`. The 200 response is a **server-sent event stream**; no non-streaming mode is documented. | **Yes: one governed turn, US$0.05**, when it succeeds. |

Not called by L1: an opening turn (`prompt: ""`, `quest.operation: "opening"`; charged), a closeout
(`POST /v1/sessions/{id}/end`; charged), uploads (`POST /v1/quest/attachments`; free), Diagnostic (needs
`setup.posture: "diagnostic"` and `setup.assessment`, whose schema was not read).

Headers sent: `Authorization: Bearer <key>`; `FL-API-Version: 2026-12-01`; `X-User-Id` (the learner's opaque alias, 1
to 200 characters); `Content-Type: application/json`; `Idempotency-Key` (required on sessions; on chat it makes a
retry find the original); `User-Agent` (the hosts refuse some default client identifiers with 403). `X-Assignment-Id`
is **not sent**: the reference says it may be omitted "only when key resolution can select one unambiguously", the
OpenAPI says it is required, and the catalog answered without it.

Limits read: `prompt` at most 10 000 UTF-16 code units; body at most 131 072 bytes; unknown body fields are refused.

## The event stream

Lines `data: <JSON>`; each object has `type`:
`metadata` (`sessionId`, `request_id`) · `content` (`part`: `conversation`, `display`, or `frame`; `text`) ·
`display_complete` · `safety_status` (`level`: `clear`, `watch`, `warning`, `critical`, `unknown`;
`response_action`) · `safety_update` · `quest_receipt` · `done` (`stopReason`, `commercial` with
`charge.amount_micro_usd` and `settlement`) · `error` (`code`, `message`, `request_id`; in place of `done`).

L1 shows the `display` parts' text (the `conversation` parts' if there is no `display`), never `frame`. A turn counts
as answered only when `done` arrived; an `error` event, a missing `done` or an empty text is a failure and nothing is
shown.

## Refusals

JSON `{ "error": true, "code", "message", "request_id" }`. Codes read: 400 `DEVELOPER_INVALID_REQUEST`; 401
`DEVELOPER_AUTHENTICATION_REQUIRED`; 402 `DEVELOPER_BALANCE_EXHAUSTED`, `KEY_BUDGET_EXHAUSTED`; 403
`DEVELOPER_OPERATION_REFUSED`, `DEVELOPER_POLICY_BLOCKED` (the learner's message was stopped; not charged); 409
`REQUEST_IN_PROGRESS`, `SESSION_BUSY`; 422 `IDEMPOTENCY_KEY_REUSED`; 429 `DEVELOPER_CAPACITY_LIMIT`,
`DEVELOPER_SANDBOX_LIMIT`; 503 `DEVELOPER_UNAVAILABLE`. L1 passes on the status and the code only, never the message,
and never retries.

## What the documentation asks of a host, and what L1 does

| The documentation | L1 |
|---|---|
| Show the reply as written; never hide, delay or replace it on a safety signal. | The reply is shown as text, unchanged, in the tutor window. |
| Tell learners they are working with an AI tutor. | **Not met in words**: the window's heading is "ForeverLearning tutor", without "AI". |
| Always offer an "Ask a person" or "Flag this reply" control. | **Not met.** No such control exists. |
| At `warning`, bring a human support path forward; at `critical`, offer escalation. | **Not met.** The level is returned to the page and not acted on. |

These three are acceptable only because this build is for reviewers and synthetic learners; they must be met before
any learner uses the live route.
