import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { LABELS, formatDate, termShort, type PaperLabels } from '../lib/labels';
import { groupQuestions, hasInlineBlank, type Group } from '../lib/groups';
import { resolveSigners } from '../lib/people';
import { applyVersion, hasCoverPage, totalMarks, type Paper as PaperT, type Question } from '../lib/quiz';
import quizBg from '../assets/templates/quiz-bg.jpg';
import examBg from '../assets/templates/exam-bg.png';

export type Part = 'all' | 'student' | 'key';
export const TEMPLATE_BG = { quiz: quizBg, exam: examBg };

const mmToPx = (mm: number) => (mm * 96) / 25.4;

/* ---------------------------------------------------------------- pagination */
/** Splits blocks into A4 pages by measuring them at the real width. Blocks are never split; a heading travels with the block after it. */
function usePagination(blocks: { key: string; node: ReactNode }[], contentWidthMm: number, capacityMm: number, dir: 'rtl' | 'ltr', signature: string) {
  const ref = useRef<HTMLDivElement>(null);
  const [pages, setPages] = useState<number[][] | null>(null);
  const compute = () => {
    const el = ref.current; if (!el) return;
    const hs = Array.from(el.children).map((c) => (c as HTMLElement).getBoundingClientRect().height);
    const cap = mmToPx(capacityMm);
    const out: number[][] = [[]]; let used = 0;
    hs.forEach((h, i) => {
      const cur = out[out.length - 1];
      if (cur.length && used + h > cap) { out.push([i]); used = h; } else { cur.push(i); used += h; }
    });
    setPages((prev) => (JSON.stringify(prev) === JSON.stringify(out) ? prev : out));
  };
  useLayoutEffect(() => { compute(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signature, contentWidthMm, capacityMm]);
  useEffect(() => { let on = true; document.fonts?.ready.then(() => { if (on) compute(); }); return () => { on = false; }; /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [signature]);
  const measurer = (
    <div ref={ref} className="measure" dir={dir} style={{ width: `${contentWidthMm}mm` }} aria-hidden="true">
      {blocks.map((b) => <div key={b.key} className="blk">{b.node}</div>)}
    </div>
  );
  return { measurer, pages: pages ?? [blocks.map((_, i) => i)] };
}

/* ---------------------------------------------------------------- one A4 page */
function Page({ bg, dir, lang, box, children, footer, accent }: { bg: string; dir: 'rtl' | 'ltr'; lang: string; box: { top: number; bottom: number; side: number }; children: ReactNode; footer?: ReactNode; accent?: string }) {
  return (
    <section className="pg" dir={dir} lang={lang} style={accent ? ({ '--accent': accent } as CSSProperties) : undefined}>
      <img className="pg__bg" src={bg} alt="" />
      <div className="pg__content" style={{ top: `${box.top}mm`, bottom: `${box.bottom}mm`, left: `${box.side}mm`, right: `${box.side}mm` }}>{children}</div>
      {footer}
    </section>
  );
}

/* ---------------------------------------------------------------- question blocks */
function Item({ q, n, p, showMarks }: { q: Question; n: number; p: PaperT; showMarks: boolean }) {
  const L = LABELS[p.lang];
  const marks = showMarks && q.marks > 0 ? <em className="q__marks">({q.marks})</em> : null;
  return (
    <div className="q">
      <div className="q__head">
        <span className="q__n">{n}.</span>
        <span className="q__text">{q.type === 'tf' && <span className="q__tfbox">(&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;)</span>}{q.text || '—'}</span>{marks}
      </div>
      {q.type === 'mcq' && <ol className="q__opts">{q.options.map((o, i) => <li key={i}><span className="q__l">{L.letters[i]}.</span>{o}</li>)}</ol>}
      {q.type === 'short' && <Lines n={q.lines || 2} />}
      {q.type === 'fill' && !hasInlineBlank(q.text) && <Lines n={1} />}
      {q.type === 'essay' && <Lines n={q.lines || 6} />}
    </div>
  );
}
function Lines({ n }: { n: number }) { return <div className="ans-lines">{Array.from({ length: Math.max(1, n) }, (_, i) => <i key={i} />)}</div>; }

function GroupHead({ g, L }: { g: Group; L: PaperLabels }) {
  return (
    <div className="qh"><span className="qh__t">{L.q}{g.n}/ {L.groupTitle[g.type]}</span><span className="qh__s"><i />/ {g.marks}</span></div>
  );
}

/** The quiz-sheet title: "Term 1 | Quiz no. 1 | Grade 11", the student line and the small details row. */
function QuizHead({ p }: { p: PaperT }) {
  const L = LABELS[p.lang];
  const no = p.quizNo.trim();
  const center = p.kind === 'quiz' ? (no ? `${L.quizNo} ${no}` : L.kind.quiz) : p.kind === 'worksheet' ? (no ? `${L.worksheetNo} ${no}` : L.kind.worksheet) : (no ? `${L.reviewNo} ${no}` : L.kind.review);
  const small = [p.subject && `${L.subject}: ${p.subject}`, p.title && `${L.topic}: ${p.title}`, p.date && `${L.date}: ${formatDate(p.date)}`, p.version && `${L.version} ${p.version}`].filter(Boolean) as string[];
  return (
    <div className="qk">
      <div className="qk__row"><span>{termShort(p.lang, p.term)}</span><span>{center}</span><span>{p.grade}</span></div>
      <div className="qk__name">{L.studentName}: <i /></div>
      {small.length > 0 && <div className="qk__small">{small.map((x, i) => <span key={i}>{x}</span>)}</div>}
      <hr />
    </div>
  );
}

function ExamStrip({ p }: { p: PaperT }) {
  const L = LABELS[p.lang];
  return <div className="qk qk--strip"><div className="qk__row"><span>{L.cover.examName(p.kind as 'midterm' | 'final', p.term)}</span><span>{p.subject}</span><span>{p.grade}</span></div><hr /></div>;
}

/* ---------------------------------------------------------------- exam cover (the school's examination cover sheet) */
function ExamCover({ p }: { p: PaperT }) {
  const L = LABELS[p.lang], C = L.cover;
  const sg = resolveSigners(p);
  const groups = groupQuestions(applyVersion(p));
  const total = totalMarks(p);
  const blank = '…………';
  return (
    <div className="ec">
      {C.vision && <p className="ec__vision">{C.vision}</p>}
      <p className="ec__ministry">{C.ministry}</p>
      <p className="ec__school">{C.school} – {C.section(sg.stage)}</p>
      <p className="ec__school">{C.department[p.track]}</p>
      <div className="ec__banner">{C.sheet}</div>
      <table className="ec__tbl ec__tbl--sand">
        <tbody>
          <tr><th>{C.subject}</th><td colSpan={3}>{p.subject}</td></tr>
          <tr><th>{C.grade}</th><td>{p.grade}</td><th>{C.year}</th><td>{p.year}</td></tr>
          <tr><th>{C.examination}</th><td colSpan={3}>{C.examName(p.kind as 'midterm' | 'final', p.term)}</td></tr>
          <tr><th>{C.pages}</th><td>{p.pages}</td><th>{C.duration}</th><td>{p.duration ? `${p.duration} ${L.minutes}` : `${blank} ${L.minutes}`}</td></tr>
          <tr><th>{C.date}</th><td>{p.date ? formatDate(p.date) : '…… / …… / 20……'}</td><th>{C.totalMarks}</th><td>{total || ''}</td></tr>
        </tbody>
      </table>
      <p className="ec__note">{C.pagesNote}</p>
      <table className="ec__tbl ec__tbl--blue">
        <tbody>
          <tr><th>{C.firstName}</th><td /><th>{C.lastName}</th><td /></tr>
          <tr><th>{C.studentNumber}</th><td /><th>{C.signature}</th><td /></tr>
        </tbody>
      </table>
      <p className="ec__h">{C.instructionsTitle}</p>
      <ol className="ec__instr">{C.instructions.map((x, i) => <li key={i}>{x}</li>)}</ol>
      <p className="ec__h ec__h--it">{C.examiner}</p>
      <table className="ec__tbl ec__tbl--marks">
        <thead><tr><th>{C.question}</th><th>{C.totalMark}</th><th>{C.studentMark}</th></tr></thead>
        <tbody>
          {groups.map((g) => <tr key={g.n}><th>{C.questionNo(g.n)}</th><td>{g.marks}</td><td /></tr>)}
          <tr><th>{C.bonus}</th><td /><td /></tr>
          <tr className="ec__total"><th>{C.total}</th><td>{total}</td><td /></tr>
        </tbody>
      </table>
      <table className="ec__tbl ec__sign">
        <tbody><tr>
          <td>{C.correctedBy} {blank}</td><td>{C.revisedBy} {blank}</td><td>{C.supervisor} {sg.hod}</td><td>{C.principal} {sg.principal || blank}</td>
        </tr></tbody>
      </table>
    </div>
  );
}

/* ---------------------------------------------------------------- answer key */
function keyAnswer(q: Question, L: PaperLabels) {
  return q.type === 'mcq' ? (q.correct === null ? '' : `${L.letters[q.correct]}. ${q.options[q.correct] ?? ''}`) : q.type === 'tf' ? (q.tf ? L.tf[0] : L.tf[1]) : q.answer;
}

/* ---------------------------------------------------------------- the whole paper */
export function PaperView({ paper, part }: { paper: PaperT; part: Part }) {
  const L = LABELS[paper.lang];
  const dir = paper.lang === 'ar' ? 'rtl' : 'ltr';
  const sg = resolveSigners(paper);
  const qs = useMemo(() => applyVersion(paper), [paper]);
  const groups = useMemo(() => groupQuestions(qs), [qs]);
  const cover = hasCoverPage(paper.kind);
  const wantStudent = part === 'all' || part === 'student';
  const wantKey = part === 'all' || part === 'key';

  const qBlocks = useMemo(() => {
    const out: { key: string; node: ReactNode }[] = [{ key: 'head', node: cover ? <ExamStrip p={paper} /> : <QuizHead p={paper} /> }];
    groups.forEach((g) => g.items.forEach((q, i) => {
      const item = <Item q={q} n={i + 1} p={paper} showMarks={g.mixedMarks} />;
      out.push({ key: q.id, node: i === 0 ? <><GroupHead g={g} L={L} />{item}</> : item });
    }));
    return out;
  }, [groups, paper, cover, L]);
  const sigQ = JSON.stringify([paper.lang, paper.kind, paper.title, paper.subject, paper.grade, paper.term, paper.date, paper.quizNo, paper.version, qs.map((q) => [q.text, q.options, q.type, q.marks, q.lines])]);
  const qp = usePagination(qBlocks, 154, 205, dir, sigQ);

  const kBlocks = useMemo(() => {
    const out: { key: string; node: ReactNode }[] = [{ key: 'h', node: <h2 className="key__h">{L.answerKey} — {paper.title || paper.subject || L.kind[paper.kind]}{paper.version ? ` (${L.version} ${paper.version})` : ''}</h2> }];
    groups.forEach((g) => g.items.forEach((q, i) => out.push({ key: `k${q.id}`, node: <div className="key__row"><b>{L.keyOrdinal(g.n, i + 1)}</b><span>{keyAnswer(q, L) || '—'}</span><em>{q.marks}</em></div> })));
    out.push({ key: 'kt', node: <div className="key__row key__row--total"><b>{L.total}</b><span /><em>{totalMarks(paper)}</em></div> });
    return out;
  }, [groups, paper, L]);
  const kp = usePagination(kBlocks, 154, 205, dir, sigQ + 'k');

  const footer = (
    <div className="pg__footer" dir="rtl" lang="ar">
      {sg.viceAr && <div>{LABELS.ar.vice}: {sg.viceAr}</div>}
      <div>{LABELS.ar.principal}: {sg.principalAr || '……………'}</div>
    </div>
  );
  const body = { top: 44, bottom: 48, side: 28 };
  const pagesOf = (pages: number[][], blocks: { key: string; node: ReactNode }[]) => pages.filter((pg) => pg.length).map((pg, i) => (
    { i, nodes: pg.map((bi) => <div key={blocks[bi].key} className="blk">{blocks[bi].node}</div>) }
  ));

  return (
    <div className="paper">
      {wantStudent && cover && (
        <Page bg={examBg} dir={dir} lang={paper.lang} box={{ top: 29, bottom: 26, side: 19 }} accent="#1A2D4C"><ExamCover p={paper} /></Page>
      )}
      {wantStudent && groups.length > 0 && pagesOf(qp.pages, qBlocks).map((pg) => (
        <Page key={`q${pg.i}`} bg={quizBg} dir={dir} lang={paper.lang} box={body} footer={footer}>{pg.nodes}</Page>
      ))}
      {wantKey && groups.length > 0 && pagesOf(kp.pages, kBlocks).map((pg) => (
        <Page key={`k${pg.i}`} bg={quizBg} dir={dir} lang={paper.lang} box={body} footer={footer}>{pg.nodes}</Page>
      ))}
      {qp.measurer}{kp.measurer}
    </div>
  );
}
