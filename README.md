# Data Arena v02.2

This release includes the v02.1 library. Open **Today** for a daily challenge, due reviews and a recommendation. Your local calendar determines the daily problem. Each exercise appears once per 132-day rotation.

- A miss makes the exercise due immediately. Each successful due review schedules the next one in 1, 3, 7, 14 and then 30 days. A second success before the due date does not advance the schedule.
- Recommendations prioritize unseen problems in the same language and topic as previous mistakes. Repeated successful recalls reduce the weight of those misses. The original six guided lessons and Quick Revision are separate from this schedule.
- Today's answer editor starts fresh each day and preserves the library draft separately. Exercises attempted on v02.1 without a review date enter the due queue. Resetting progress clears both.
- First solves earn 20 XP. A successful review on a later date can maintain the practice streak without awarding XP. Misses inform the schedule without lowering global accuracy. History stays in this browser, without an account or reminders.
- Run npm test for curriculum and scheduling checks. After npm run build, npm run smoke checks all three browser flows including simulated days in Chrome.

## Data Arena v02.1

Open **Library** to search 108 Python, 12 SQL and 12 Pandas exercises. Choose a topic or filter by completion. Each exercise has a worked example, a saved local draft, per-case feedback and 20 XP for first completion. SQL uses AlaSQL with a table called dataset. Pandas uses a DataFrame and downloads packages from jsDelivr on first use.

Use Node 24. Run npm ci, npm test, npm run build and npm run smoke. Chrome must be installed for smoke tests. Use npm run dev for development. For Vercel use npm run build and publish dist at the domain root.

### Curriculum checks

- Edit curriculum.py, then run python curriculum.py to regenerate Python cases from trusted author expressions. Never run submitted answers through this script.
- Edit src/data/tables.ts and run node table-bank.mjs --write for the paired table tasks. Run python check-bank.py with pandas installed to check both datasets against the SQL outputs.
- Commit the generated JSON. Python is unnecessary on the production server. These checks are for practice and the answers are visible in the browser.

# Data Arena v02

See [the v02 release notes](VERSION-02.md) for setup, testing, changes and the beta checklist. The previous README below describes v01.

---

# Data-arena — DATA SKILLS ARENA

> **Don't just learn data. Prove you can work with it.**

**DATA SKILLS ARENA** is an adaptive, gamified practice and technical assessment platform for data science and analytics professionals.

---

## 🚀 Key Arenas

1. **Arena 01 — Quick Revision**: Technical drills across Python, NumPy, Pandas, and Visualization with instant execution and rubric-based evaluations.
2. **Arena 02 — Data Analyst Challenges**: Real-world dataset challenges simulating production data analyst tasks (Cleaning, EDA, SQL & Pandas manipulation).
3. **Arena 03 — Technical Interview Battles**: Live timed coding, algorithmic problems, and system design interviews with instant feedback.
4. **Arena 04 — Python Workspace**: A full-featured in-browser Python IDE powered by Pyodide (WebAssembly), featuring Monaco Editor, package presets (NumPy, Pandas, Matplotlib), interactive output terminals, and base64 plot rendering.

---

## 🛠️ Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide React
- **Editor**: Monaco Editor (`@monaco-editor/react`)
- **Python Execution Runtime**: Pyodide (WebAssembly v0.26.4 in a dedicated Web Worker)
- **Local Data Processing**: PapaParse, AlaSQL (in-browser SQL engine)
- **Design System**: Editorial Minimal Palette inspired by Figma specs (`#f8f8f6`, `#5546d9`, `#242434`, `#e4e4e1`)

---

## 📦 Getting Started

### Prerequisites
- Node.js (v18 or higher recommended)
- npm or pnpm

### Installation

```bash
# Clone the repository
git clone https://github.com/SanchitKRai/Data-arena.git
cd Data-arena

# Install dependencies
npm install

# Start local development server
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

---

## 🔒 Evaluation Engine & Security

- **Strict Functional Scoring**: Functional correctness awarded independently of written explanations.
- **Hardcode Rejection Engine**: Actively prevents static literal dictionary/Series assignment bypasses.
- **Buffer & Loop Protection**: Worker-level 500KB stdout ceiling prevents browser freeze from runaway print loops.
- **Zero-Network Pyodide Isolation**: Python code executes in an isolated client-side Web Worker without server execution vulnerabilities.
