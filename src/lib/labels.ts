import type { PaperKind, QType } from './quiz';

/** Text printed on the paper itself. It follows the PAPER language, not the app language. */
export interface PaperLabels {
  kind: Record<PaperKind, string>;
  /** Heading of each question block, e.g. "Select the correct answer:" */
  groupTitle: Record<QType, string>;
  q: string; // "Q" / "س"
  term: string; quizNo: string; worksheetNo: string; reviewNo: string; grade: string; subject: string; topic: string; studentName: string; date: string; version: string;
  tf: [string, string]; letters: string[]; minutes: string; answerKey: string; model: string; marks: string; total: string;
  keyOrdinal: (g: number, i: number) => string;
  /** The footer names on the quiz sheet */
  vice: string; principal: string;
  cover: {
    vision: string; ministry: string; school: string; section: (stage: string) => string; department: Record<'general' | 'international', string>; sheet: string;
    subject: string; grade: string; year: string; examination: string; examName: (kind: 'midterm' | 'final', term: string) => string; pages: string; duration: string; date: string; totalMarks: string; pagesNote: string;
    firstName: string; lastName: string; studentNumber: string; signature: string;
    instructionsTitle: string; instructions: string[];
    examiner: string; question: string; totalMark: string; studentMark: string; questionNo: (n: number) => string; bonus: string; total: string;
    correctedBy: string; revisedBy: string; supervisor: string; principal: string;
  };
}

const ordinal = {
  en: (term: string) => (/second|2/i.test(term) ? 'Second' : /third|3/i.test(term) ? 'Third' : /first|1/i.test(term) ? 'First' : term),
  ar: (term: string) => (/الثاني|2/.test(term) ? 'الثاني' : /الثالث|3/.test(term) ? 'الثالث' : /الأول|الاول|1/.test(term) ? 'الأول' : term),
};

export const LABELS: Record<'ar' | 'en', PaperLabels> = {
  en: {
    kind: { quiz: 'Quiz', midterm: 'Midterm Exam', final: 'Final Exam', review: 'Review Sheet', worksheet: 'Worksheet' },
    groupTitle: { mcq: 'Select the correct answer:', tf: 'Write True or False:', short: 'Answer the following questions:', fill: 'Complete the following:', essay: 'Answer the following:' },
    q: 'Q', term: 'Term', quizNo: 'Quiz no.', worksheetNo: 'Worksheet no.', reviewNo: 'Review no.', grade: 'Grade', subject: 'Subject', topic: 'Topic', studentName: 'Student Name', date: 'Date', version: 'Version',
    tf: ['True', 'False'], letters: ['a', 'b', 'c', 'd', 'e', 'f'], minutes: 'min', answerKey: 'Answer key', model: 'Model answer', marks: 'Marks', total: 'Total',
    keyOrdinal: (g, i) => `Q${g}.${i}`,
    vice: 'Vice Principal', principal: 'Principal',
    cover: {
      vision: 'Our Vision: Building an aware, technologically advanced generation capable of development, innovation, and facing future challenges to compete locally and globally.',
      ministry: 'Ministry of Education', school: 'Future Vision Private Schools', section: (stage) => `( ${stage || '……………'} ) Section`,
      department: { general: 'National Department', international: 'International Department' }, sheet: 'EXAMINATION COVER SHEET',
      subject: 'Subject', grade: 'Grade', year: 'Academic Year', examination: 'Examination',
      examName: (kind, term) => `( ${ordinal.en(term) || '        '} ) Semester ${kind === 'midterm' ? 'Midterm' : 'Final'} Exam`,
      pages: 'No. of Pages *', duration: 'Duration', date: 'Date', totalMarks: 'Total Marks', pagesNote: '* Number of pages does not include this cover sheet.',
      firstName: 'FIRST NAME', lastName: 'LAST NAME', studentNumber: 'STUDENT NUMBER', signature: 'SIGNATURE',
      instructionsTitle: 'Instructions for Students',
      instructions: [
        'Write your First Name, Last Name, Student Number and Signature where indicated. If not, the examination cannot be marked.',
        'Do not speak to any other student during the examination. If you speak to another student, your examination will be cancelled.',
        'Use a pen, not a pencil. No whitener (correction fluid) is allowed.',
        'Write neatly and clearly.',
      ],
      examiner: "For Examiner's Use Only", question: 'Question', totalMark: 'Total Mark', studentMark: "Student's Mark", questionNo: (n) => `Question No. ${n}`, bonus: 'Bonus Mark', total: 'Total',
      correctedBy: 'Corrected By:', revisedBy: 'Revised By:', supervisor: 'Academic Supervisor:', principal: 'Principal:',
    },
  },
  ar: {
    kind: { quiz: 'اختبار قصير', midterm: 'اختبار منتصف الفصل', final: 'الاختبار النهائي', review: 'ورقة مراجعة', worksheet: 'ورقة عمل' },
    groupTitle: { mcq: 'اختر الإجابة الصحيحة:', tf: 'ضع علامة (صح) أو (خطأ):', short: 'أجب عن الأسئلة التالية:', fill: 'أكمل الفراغات التالية:', essay: 'أجب عما يلي:' },
    q: 'س', term: 'الفصل', quizNo: 'اختبار قصير رقم', worksheetNo: 'ورقة عمل رقم', reviewNo: 'مراجعة رقم', grade: 'الصف', subject: 'المادة', topic: 'الموضوع', studentName: 'اسم الطالب/ة', date: 'التاريخ', version: 'النموذج',
    tf: ['صح', 'خطأ'], letters: ['أ', 'ب', 'ج', 'د', 'هـ', 'و'], minutes: 'دقيقة', answerKey: 'نموذج الإجابة', model: 'الإجابة النموذجية', marks: 'الدرجة', total: 'المجموع',
    keyOrdinal: (g, i) => `س${g}.${i}`,
    vice: 'وكيلة الشؤون التعليمية', principal: 'مديرة المدرسة',
    cover: {
      vision: '',
      ministry: 'وزارة التعليم', school: 'مدارس رؤية المستقبل الأهلية', section: (stage) => `قسم ( ${stage || '……………'} )`,
      department: { general: 'القسم الوطني', international: 'القسم الدولي' }, sheet: 'غلاف ورقة الاختبار',
      subject: 'المادة', grade: 'الصف', year: 'العام الدراسي', examination: 'الاختبار',
      examName: (kind, term) => `${kind === 'midterm' ? 'اختبار منتصف الفصل الدراسي' : 'اختبار نهاية الفصل الدراسي'} ( ${ordinal.ar(term) || '        '} )`,
      pages: 'عدد الصفحات *', duration: 'الزمن', date: 'التاريخ', totalMarks: 'الدرجة الكلية', pagesNote: '* عدد الصفحات لا يشمل صفحة الغلاف.',
      firstName: 'الاسم الأول', lastName: 'اسم العائلة', studentNumber: 'رقم الطالب/ة', signature: 'التوقيع',
      instructionsTitle: 'تعليمات للطلاب',
      instructions: [
        'اكتب اسمك الأول واسم العائلة ورقمك وتوقيعك في الأماكن المخصصة. وإلا لا يمكن تصحيح الاختبار.',
        'لا تتحدث مع أي طالب آخر أثناء الاختبار. من يتحدث يُلغى اختباره.',
        'استخدم قلم حبر وليس قلم رصاص. يمنع استخدام المصحح (البيّاض).',
        'اكتب بخط مرتب وواضح.',
      ],
      examiner: 'لاستخدام المصحح فقط', question: 'السؤال', totalMark: 'الدرجة الكلية', studentMark: 'درجة الطالب/ة', questionNo: (n) => `السؤال ${n}`, bonus: 'درجة إضافية', total: 'المجموع',
      correctedBy: 'المصحح:', revisedBy: 'المراجع:', supervisor: 'المشرفة الأكاديمية:', principal: 'مديرة المدرسة:',
    },
  },
};

export const OPTION_LETTERS: Record<'ar' | 'en', string[]> = { ar: LABELS.ar.letters, en: LABELS.en.letters };

/** "First" / "الأول" from a stored term value such as "First Term" or "الفصل الدراسي الأول". */
export const termWord = (lang: 'ar' | 'en', term: string) => ordinal[lang](term);

/** "Term 1" / "الفصل الأول" for the quiz sheet header. */
export function termShort(lang: 'ar' | 'en', term: string): string {
  if (!term.trim()) return '';
  const n = /second|2|ثاني/i.test(term) ? 2 : /third|3|ثالث/i.test(term) ? 3 : /first|1|أول|اول/i.test(term) ? 1 : 0;
  if (!n) return term;
  return lang === 'ar' ? `الفصل ${['', 'الأول', 'الثاني', 'الثالث'][n]}` : `Term ${n}`;
}

/** dd / mm / yyyy from an ISO date; anything else (older free-text dates) is shown as typed. */
export function formatDate(d: string): string {
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  return m ? `${m[3]} / ${m[2]} / ${m[1]}` : d;
}
