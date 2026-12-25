# Contributing to Mars Biodome / योगदान कैसे करें

Thanks for helping. This project has one non-negotiable rule and one warm
invitation.

## Factual claims need sources

Every factual claim — in the UI, the evidence data, the README, or code
comments — must carry a source. In `src/data/evidence.ts` that means:

- an honest tag: `measured-mars`, `earth-experiment`, `assumption`, or
  `proposed`;
- a `sourceUrl` pointing at a primary or reputable source (space agency,
  peer-reviewed paper, university). New URLs must also be added to the
  allowed list in `tests/i18n.test.ts` in the same pull request, with a
  one-line justification in the PR description;
- uncertainty stated in the text where the science is unsettled.

Simulation parameters are assumptions, not facts: label them as such, keep
them adjustable in the UI, and never present a simulation result as measured
Mars data, a survival guarantee, or engineering guidance.

## Hindi review is especially welcome

Hindi (Devanagari) is the default language of this project, and it should
read like natural Hindi, not word-for-word translation. Native and fluent
speakers: corrections to wording, tone, and terminology in
`src/i18n/strings.ts` and `src/data/evidence.ts` are very welcome. When you
change a Hindi string, check whether the English string still says the same
thing — both dictionaries must keep identical keys (the test suite enforces
this, and `npm test` must pass).

## Practical notes

- Node.js 20+. Run `npm install`, then `npm run dev`.
- Before opening a PR: `npm run typecheck`, `npm test`, and `npm run build`
  must all pass (CI runs the same).
- The simulation model (`src/model/`) is pure and deterministic — no
  randomness, no `Date.now()`, SI units throughout. Model changes need tests
  showing the before/after behaviour.
- Keep the disclaimer intact. It is a feature, not boilerplate.
