# LessonPilot

A free, private toolbox for teachers. It runs entirely in the browser: no server, no account, no API key.

| Tool | What it does |
|---|---|
| **Exam** | Pick quiz, midterm, final or review. Fill the details (section National/International, language, year, term, grade, subject, date, duration, pages). Paste or upload all the questions in one box (or write them one by one), then download PDF or Word. **Midterm and final** use the school's *Examination Cover Sheet*; **quizzes, worksheets and review sheets** use the school's quiz sheet. Questions are grouped like the sheet (Q1/ Select the correct answer: … / 4). |
| **Worksheet** | The same flow on the quiz sheet. |
| **Class game** | Choose format (screen game as one HTML file, printable, or no-tech movement activity), style, subject, grade and topic. You get a complete prompt to paste into Gemini or ChatGPT. |
| **Data analysis** | Upload or paste class scores (Excel / CSV). Charts, class statistics, per-question difficulty and discrimination, groups (support / on track / challenge), suggested reteaching groups, printable report and CSV. |
| More | Prompts for lesson plans, quiz questions, differentiation, feedback, parent messages and rubrics. School name, logo, principal and teacher defaults. |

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

- `src/lib/quiz.ts`: question model, validation, seeded A–D shuffling that remaps the answer key, the text importer (`parseQuestions`) and `normalizePaper` (upgrades papers saved by older versions).
- `src/components/Paper.tsx`: the exam cover (`.cover`, the placeholder for the school's own cover artwork) and the compact quiz/worksheet header.
- `src/lib/docx.ts`: Word export (RTL-aware); `src/components/Paper.tsx`: the printable paper (browser Print → Save as PDF).
- `src/lib/analysis.ts`: pure statistics: item facility, upper/lower-27% discrimination (needs 10+ students), Cronbach's alpha, levels and reteach groups.
- `src/lib/prompts.ts`: prompt templates; the lesson template carries the school's 5E / gradual-release / Bloom guidance from the "GRR · 5E · Bloom's · eleot Resource Pack" by Peryhan Mohamed (Future Vision Private Schools). It guides wording only and is not an official standard.

## What was verified, and what was not

Verified: unit tests for the importer, shuffling, statistics and prompts; a browser run (Chromium) covering all four tools in Arabic and English, logo upload, Word export structure, PDF print output, CSV/XLSX input, and no horizontal overflow at phone width; Word output rendered through LibreOffice.

Not verified: opening exported files in Microsoft Word itself; printing on real printers; use by real teachers; screen-reader testing; Safari / Firefox (only Chromium was run). The statistics are standard classroom item-analysis measures and are an aid to judgement, not a verdict on any student.

## School templates and who signs

The two page backgrounds are the school's own Word templates (`src/assets/templates/quiz-bg.jpg`, `exam-bg.png`), used as full-page backgrounds in the preview, the PDF (browser print) and the Word file. Names are filled by rule (`src/lib/people.ts`), and can be overridden under "More" in the details step:

- Principal: grades 1-6 Ms. Maryam Abdulqader; grades 7-12 Ms. Najlaa Almulhim.
- Academic supervisor / head of department on the exam cover: National section Ms. Fatimah AlAsaaf; International section Ms. Peryhan Mohamed.
- Vice principal on the quiz footer: suggested only for grades 7-12 (Ms. Maryam Almulhim, as on the school's sample quiz); blank for grades 1-6.
- "( … ) Section" on the exam cover: suggested from the grade (Primary 1-6, Intermediate 7-9, Secondary 10-12).

To be confirmed by the school: Arabic spellings of names given only in English, the Arabic translation of the exam cover (the school's template is English only), and the stage names above.
