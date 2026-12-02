# LessonPilot

A free, private toolbox for teachers. It runs entirely in the browser: no server, no account, no API key.

| Tool | What it does |
|---|---|
| **Quiz maker** | Multiple choice, true/false, short answer, fill-in and essay. Edit, reorder, shuffle into versions A–D (the answer key follows), print or export to Word, with a separate answer key. |
| **Covers** | Four cover styles for exams, reviews, worksheets and homework with school logo, name lines, score box and instructions. |
| **Prompt writer** | Short forms that produce complete prompts for ChatGPT / Gemini / Claude (lesson plan with the 5E and I-do/We-do/You-do rules, quiz questions, differentiation, feedback, parent message, rubric). The quiz prompt asks the AI for the exact format the Quiz maker can import. |
| **Results analysis** | Paste or upload class scores (Excel / CSV). Class statistics, score distribution, per-question facility and discrimination, reliability, support / on-track / challenge groups, suggested reteaching groups, printable report and CSV. |

Arabic (RTL) and English. Everything is stored in the browser (`localStorage`); student results are analysed in memory and are never stored or uploaded.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm test           # unit tests
npm run build      # static site in dist/
```

On Windows PowerShell use `npm.cmd` instead of `npm` if scripts are blocked.

## Publish it for free

The build is fully static (`base: './'` and a hash router), so it works on any static host.

- **Netlify (easiest):** drag the `dist` folder onto https://app.netlify.com/drop, or connect the repository (build `npm run build`, publish `dist`; `netlify.toml` is included).
- **GitHub Pages:** push to GitHub, then Settings → Pages → Source: GitHub Actions. `.github/workflows/pages.yml` builds and deploys.

No environment variables or secrets are needed. Do not add API keys to this project: it is a public static site.

## How the pieces work

- `src/lib/quiz.ts`: question model, validation, seeded A–D shuffling that remaps the answer key, and the text importer (`parseQuestions`).
- `src/lib/docx.ts`: Word export (RTL-aware); `src/components/Paper.tsx`: the printable paper (browser Print → Save as PDF).
- `src/lib/analysis.ts`: pure statistics: item facility, upper/lower-27% discrimination (needs 10+ students), Cronbach's alpha, levels and reteach groups.
- `src/lib/prompts.ts`: prompt templates; the lesson template carries the school's 5E / gradual-release / Bloom guidance from the "GRR · 5E · Bloom's · eleot Resource Pack" by Peryhan Mohamed (Future Vision Private Schools). It guides wording only and is not an official standard.

## What was verified, and what was not

Verified: unit tests for the importer, shuffling, statistics and prompts; a browser run (Chromium) covering all four tools in Arabic and English, logo upload, Word export structure, PDF print output, CSV/XLSX input, and no horizontal overflow at phone width; Word output rendered through LibreOffice.

Not verified: opening exported files in Microsoft Word itself; printing on real printers; use by real teachers; screen-reader testing; Safari / Firefox (only Chromium was run). The statistics are standard classroom item-analysis measures and are an aid to judgement, not a verdict on any student.
