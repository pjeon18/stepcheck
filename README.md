# StepCheck prototype

A coded, interactive version of the CS79 team's StepCheck wireframe: an iPad homework helper
that checks a student's own steps and gives hints, never the answer for free.

```bash
npm install
```

```bash
npm run dev
```

Opens on http://localhost:5640. `npm run build` type-checks and builds to `dist/`.

## What is real and what is scripted

| Part | Behaviour |
| --- | --- |
| Algebra, Type and Speak modes | Real. Any linear equation you type is evaluated (`src/lib/math.ts`). Nudges and guiding questions are written from your own last step. |
| Chemistry, Type mode | Real. Coefficients are tallied atom by atom. |
| Social Studies | Rule-based. Sentences with absolutes or claims without evidence are flagged, and edits are re-read. |
| Pen mode | Scripted. The page starts with sample handwriting that contains one planted mistake. Erasing the flagged lines and writing in that area counts as the fix. Handwriting is not read. |
| Read aloud | Real browser speech with captions and a transcript. |
| Accessibility settings | Real: text size, line spacing, dyslexia-friendly font, dark and high contrast, reduce motion, default input. |
| District settings | Real: the help ceiling per grade band locks rungs of the student's hint ladder. |
| Insights, Materials, Progress | Sample data. The "Demo student" row in Progress reflects what was done in the student app. |

State is saved in `localStorage` (`stepcheck`, `stepcheck-staff`). "Restart demo" under the iPad clears it.

## Layout

- `src/lib/` engine, content, and the Zustand store
- `src/components/` icons, the character, shared UI
- `src/screens/entry/` landing, district search, sign in, AI safety module, setup, Prompt Coach, Essay Studio
- `src/screens/student/` home, work canvas, hint ladder, hints, coins, twin problem, assigned work, accessibility
- `src/screens/staff/` Settings, Insights, Materials, Progress
- `docs/` wireframe text and build notes
