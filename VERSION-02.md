# Data Arena v02 | Release candidate

Built from SanchitKRai/Data-arena at 7f14f3a. This is a browser-based learning tool. Scores are practice feedback. They should never be used to screen applicants.

## Run locally

Use Node 24 and npm. From the repo root run the following commands.

```sh
npm ci
npm test
npm run build
npm run smoke
npm run preview
```

Smoke tests need installed Chrome or BROWSER_CHANNEL=msedge with Edge installed. For development run `npm run dev`. Serve the build over HTTP at the domain root. The npm build copies the Pyodide core from the installed dependency. Opening index.html as a file will break workers and module imports.

## Findings and changes

| Priority | v01 finding | v02 response |
|---|---|---|
| Critical | The Python fallback evaluated translated code as JavaScript on the UI thread. Previous kernel state could affect grading. | New worker for every graded submission, execution limit, Python comparisons, no JS fallback. The playground still has its own persistent kernel. |
| Critical | Code rubrics rewarded syntax patterns. Interview code was assessed against sorting-specific logic. | Grade by passing test cases, require all for full credit, show failures. |
| Critical | The SQL answer appeared as starter text while grading read an empty value. Keyword checks accepted wrong totals. | Blank learner editor and reference output comparison. Column order and rounding specified. Row order enforced for the glucose task. |
| High | Switching challenges could keep the previous grid. Two CSV filenames collided. | Remount the viewer per challenge and map each dataset to a different file. |
| High | Analyst reflections passed at 30 words. Eight words in Review could earn Python XP regardless of topic. | Self-review against examples. Reflection and manual mastery are ungraded. |
| High | Every multiple-choice key was A. Review could show opt-a. | Shuffle choices and relabel per session. Use answer text for new feedback and mistake records. |
| High | The reshape question asked for a definition while expecting a tuple. A correlation question overlooked constant columns. | Corrected prompts and numeric output whitespace handling. |
| High | Beginners had to jump into tests without guided practice. | Six example and exercise pairs with draft recovery, hints, three tests per exercise and 40 XP once per lesson. |
| Medium | The revision timer ignored saved preferences. A timer could submit the displayed snippet as a blank response. | Default to untimed practice for new users. Use the saved default and grade only the relevant field. |
| Medium | A session returned to setup without a result. The learner could not use keyboard buttons for options. | Session summary, selected state, native buttons, responsive navigation and feedback scrolling. |
| Medium | Fresh profiles showed an achievement and 150 XP. Settings offered an unused API key and audio switch. | Start at zero. Remove those controls. Existing v01 history is preserved. Saving settings clears a legacy key. |
| Medium | Reload always returned home. All arenas loaded up front. | Hash routes, lazy-loaded arenas and a separate SQL bundle. |

## Public beta checklist

1. Run the checks above in CI, including lint on a supported host. Confirm every worked example has the documented output. Add reference submissions for the Pandas task and both interview tracks.
2. Create a Vercel preview with Vite, Node 24, install command `npm ci`, build command `npm run build`, output `dist`. No new environment variables. Verify /#path on a fresh device, Python worker assets, mobile keyboard, slow connection, back navigation and old profile migration.
3. Have a reviewer independently solve all question types. Check legitimate alternatives, deliberately wrong submissions, hints and feedback. The 20-question structural test cannot establish that every answer is pedagogically correct.
4. Review privacy and isolation before public promotion. Local data includes learner code and mistakes. Do not paste private data or untrusted scripts. Workers and browser SQL are not security boundaries. Advanced libraries and the playground depend on external services. Use a dedicated origin for code execution before adding accounts or sharing runnable submissions.
5. Run a pilot with ten beginners. Observe completion without coaching, incorrect grading and repeat visits. Suggested gate is eight of ten finishing the first lesson independently and no reproducible false passes on reference exercises. Fix blockers before promoting the preview. Keep the prior deployment available for rollback.

## After the pilot

- Add a second problem per concept for delayed review. Prioritize concepts people miss after seeing the example. Give each question a stable ID, accepted variants, tests and a report button.
- Validate free-text feedback against human-reviewed examples. Existing open-ended scoring uses keywords and heuristics. Interview results are practice estimates. Keep them separate from hiring decisions.
- Offer optional accounts and export/import for cross-device progress after defining retention and deletion. Preserve guest mode. A quiz in progress currently resets on page reload. Streaks use UTC.
- Track first exercise completion, second exercise starts, seven-day return and confirmed grading reports with consent. No analytics service has been added.
