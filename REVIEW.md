# Data Arena reviewer walkthrough

Use a fresh browser profile to keep demo progress separate. Open the deployed preview or run `npm ci`, `npm run build` and `npm run preview` with Node 24. Open the local URL printed by Vite.

## Try a Python exercise

1. Open **Library**. Search for `double numbers`. The two words match the title and topic of **Double the balance**. Clear search before opening it to keep the entire track available.
2. Enter the following answer and press Ctrl+Enter or Command+Enter.

   ```python
   def solve(x):
       return 14
   ```

3. Only the first input passes. Compare the actual and expected values for zero and a negative balance. Return to **All exercises**, select **In progress**, then reopen the draft.
4. Change the return line to `return 2 * x`. All four checks should pass. The first solution earns 20 XP. Repeating it does not earn another 20 XP.

## Check review scheduling

Open **Today**. Look for the next review date under **Upcoming reviews**. A different exercise in Numbers may be recommended after a miss. On a due review, the worked example is collapsed to allow independent recall. Run `node today-smoke.mjs` after building to simulate multiple days in an isolated Chrome profile without changing the system clock.

## Compare SQL and Pandas

Open **High volume** in each track. Both use the same two order tables. Compare the output rows for each dataset. Pandas needs network access for packages.

```sql
SELECT item, units FROM dataset WHERE units >= 4
```

```python
def solve(df):
    return df.loc[df.units >= 4, ["item", "units"]]
```

## Verify locally

Run `npm test` for curriculum and scheduling checks and `npm run smoke` after building for browser workflows. Use Chrome, or set BROWSER_CHANNEL to msedge for Edge. Scores and drafts stay in the current browser profile. This is a practice application with client-side grading.
