import type { CSSProperties } from 'react';
import { LABELS, OPTION_LETTERS } from '../lib/labels';
import { applyVersion, totalMarks, type Paper as PaperT, type Question } from '../lib/quiz';
import type { School } from '../lib/school';

export type Part = 'all' | 'student' | 'key' | 'cover';

export function paperSchool(p: PaperT, s: School) {
  return { name: p.useSchool ? s.name : '', logo: p.useSchool ? s.logo : '', accent: s.accent || '#0B3048', teacher: p.teacher || (p.useSchool ? s.teacher : '') };
}

function Meta({ p, school }: { p: PaperT; school: ReturnType<typeof paperSchool> }) {
  const L = LABELS[p.lang];
  const rows: [string, string][] = ([
    [L.subject, p.subject], [L.grade, p.grade], [L.section, p.section], [L.term, p.term], [L.date, p.date],
    [L.duration, p.duration ? `${p.duration} ${L.minutes}` : ''], [L.totalMarks, String(totalMarks(p) || '')], [L.teacher, school.teacher],
  ] as [string, string][]).filter(([, v]) => v);
  return (
    <div className="cv-meta">
      {rows.map(([k, v]) => (<div key={k} className="cv-meta__row"><span>{k}</span><b>{v}</b></div>))}
    </div>
  );
}

function Cover({ p, school }: { p: PaperT; school: ReturnType<typeof paperSchool> }) {
  const L = LABELS[p.lang];
  const style = { '--accent': school.accent } as CSSProperties;
  const instr = p.instructions.length ? p.instructions : p.kind === 'exam' || p.kind === 'quiz' ? L.defaultInstructions : [];
  return (
    <section className={`sheet cover cover--${p.coverStyle}`} style={style} dir={p.lang === 'ar' ? 'rtl' : 'ltr'} lang={p.lang}>
      <header className="cv-head">
        {school.logo ? <img src={school.logo} alt="" className="cv-logo" /> : <span className="cv-logo cv-logo--empty" />}
        <div className="cv-school">{school.name}</div>
      </header>
      <div className="cv-body">
        <div className="cv-kind">{L.kind[p.kind]}{p.version ? ` · ${L.version} ${p.version}` : ''}</div>
        <h1 className="cv-title">{p.title || L.kind[p.kind]}</h1>
        <Meta p={p} school={school} />
        {p.showNameLine && (
          <div className="cv-fields">
            <div className="cv-line"><span>{L.name}</span><i /></div>
            <div className="cv-line cv-line--short"><span>{L.number}</span><i /></div>
          </div>
        )}
        {p.showScoreBox && (
          <div className="cv-score"><span>{L.score}</span><b>/ {totalMarks(p) || ''}</b></div>
        )}
        {instr.length > 0 && (
          <div className="cv-instr"><h3>{L.instructions}</h3><ol>{instr.map((x, i) => <li key={i}>{x}</li>)}</ol></div>
        )}
      </div>
    </section>
  );
}

function Lines({ n }: { n: number }) {
  return <div className="ans-lines">{Array.from({ length: Math.max(1, n) }, (_, i) => <i key={i} />)}</div>;
}

function Q({ q, n, p }: { q: Question; n: number; p: PaperT }) {
  const L = LABELS[p.lang];
  const letters = OPTION_LETTERS[p.lang];
  const m = q.marks > 0 ? `${q.marks} ${q.marks === 1 ? L.mark : L.marks}` : '';
  return (
    <div className="q">
      <div className="q__head"><b className="q__n">{n}.</b><span className="q__text">{q.text || '—'}</span>{m && <em className="q__marks">({m})</em>}</div>
      {q.type === 'mcq' && (
        <ol className={`q__opts ${q.options.every((o) => o.length < 28) ? 'q__opts--grid' : ''}`}>
          {q.options.map((o, i) => <li key={i}><span className="q__box" aria-hidden />{letters[i]}) {o}</li>)}
        </ol>
      )}
      {q.type === 'tf' && <div className="q__tf"><span><span className="q__box" aria-hidden />{L.tf[0]}</span><span><span className="q__box" aria-hidden />{L.tf[1]}</span></div>}
      {q.type === 'short' && <Lines n={q.lines || 2} />}
      {q.type === 'fill' && <Lines n={1} />}
      {q.type === 'essay' && <Lines n={q.lines || 6} />}
    </div>
  );
}

function Key({ p, qs }: { p: PaperT; qs: Question[] }) {
  const L = LABELS[p.lang];
  const letters = OPTION_LETTERS[p.lang];
  const ans = (q: Question) => (q.type === 'mcq' ? (q.correct === null ? '' : `${letters[q.correct]}) ${q.options[q.correct] ?? ''}`) : q.type === 'tf' ? (q.tf ? L.tf[0] : L.tf[1]) : q.answer);
  return (
    <section className="sheet key" dir={p.lang === 'ar' ? 'rtl' : 'ltr'} lang={p.lang}>
      <h2>{L.answerKey} — {p.title || L.kind[p.kind]}{p.version ? ` (${L.version} ${p.version})` : ''}</h2>
      <table className="key-table">
        <thead><tr><th>#</th><th>{L.model}</th><th>{L.marks}</th></tr></thead>
        <tbody>
          {qs.map((q, i) => <tr key={q.id}><td>{i + 1}</td><td>{ans(q) || '—'}</td><td>{q.marks}</td></tr>)}
          <tr className="key-total"><td colSpan={2}>{L.totalMarks}</td><td>{totalMarks(p)}</td></tr>
        </tbody>
      </table>
    </section>
  );
}

export function PaperView({ paper, school, part }: { paper: PaperT; school: School; part: Part }) {
  const sc = paperSchool(paper, school);
  const L = LABELS[paper.lang];
  const qs = applyVersion(paper);
  const showCover = part === 'cover' || ((part === 'all' || part === 'student') && paper.showCover);
  const showQs = (part === 'all' || part === 'student') && qs.length > 0;
  const showKey = (part === 'all' || part === 'key') && qs.length > 0;
  return (
    <div className="paper">
      {showCover && <Cover p={paper} school={sc} />}
      {showQs && (
        <section className="sheet body" style={{ '--accent': sc.accent } as CSSProperties} dir={paper.lang === 'ar' ? 'rtl' : 'ltr'} lang={paper.lang}>
          {!paper.showCover && (
            <header className="qp-head">
              <div className="qp-top">
                {sc.logo && <img src={sc.logo} alt="" className="qp-logo" />}
                <div><div className="qp-school">{sc.name}</div><h1 className="qp-title">{paper.title || L.kind[paper.kind]}{paper.version ? ` · ${L.version} ${paper.version}` : ''}</h1></div>
                {paper.showScoreBox && <div className="qp-score"><span>{L.score}</span><b>/ {totalMarks(paper)}</b></div>}
              </div>
              <div className="qp-info">
                {[paper.subject, paper.grade, paper.section, paper.date, paper.duration ? `${paper.duration} ${L.minutes}` : ''].filter(Boolean).map((x, i) => <span key={i}>{x}</span>)}
              </div>
              {paper.showNameLine && <div className="cv-fields cv-fields--row"><div className="cv-line"><span>{L.name}</span><i /></div><div className="cv-line cv-line--short"><span>{L.number}</span><i /></div></div>}
            </header>
          )}
          {qs.map((q, i) => <Q key={q.id} q={q} n={i + 1} p={paper} />)}
        </section>
      )}
      {showKey && <Key p={paper} qs={qs} />}
    </div>
  );
}
