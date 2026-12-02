import type { PaperKind, QType } from './quiz';

/** Labels printed on the paper itself. They follow the PAPER language, not the app language. */
export interface PaperLabels {
  kind: Record<PaperKind, string>;
  name: string; number: string; section: string; date: string; duration: string; totalMarks: string; score: string; teacher: string;
  grade: string; subject: string; term: string; year: string; department: string; principal: string; school: string; signature: string; instructions: string; marks: string; mark: string; answerKey: string; version: string; of: string;
  tf: [string, string]; fillHint: string; qtype: Record<QType, string>; minutes: string; page: string; model: string; studentCopy: string;
  defaultInstructions: string[];
}

export const LABELS: Record<'ar' | 'en', PaperLabels> = {
  ar: {
    kind: { quiz: 'اختبار قصير', midterm: 'اختبار منتصف الفصل', final: 'الاختبار النهائي', review: 'ورقة مراجعة', worksheet: 'ورقة عمل' },
    name: 'اسم الطالب/ة', number: 'الرقم', section: 'الشعبة', date: 'التاريخ', duration: 'الزمن', totalMarks: 'الدرجة الكلية', score: 'الدرجة', teacher: 'المعلم/ة',
    grade: 'الصف', subject: 'المادة', term: 'الفصل الدراسي', year: 'العام الدراسي', department: 'القسم', principal: 'مديرة المدرسة', school: 'المدرسة', signature: 'التوقيع', instructions: 'تعليمات', marks: 'درجات', mark: 'درجة', answerKey: 'نموذج الإجابة', version: 'النموذج', of: 'من',
    tf: ['صح', 'خطأ'], fillHint: 'أكمل الفراغ', qtype: { mcq: 'اختيار من متعدد', tf: 'صح وخطأ', short: 'إجابة قصيرة', fill: 'أكمل', essay: 'مقالي' }, minutes: 'دقيقة', page: 'صفحة', model: 'الإجابة النموذجية', studentCopy: 'نسخة الطالب/ة',
    defaultInstructions: ['اقرأ كل سؤال بتمعّن قبل الإجابة.', 'اكتب إجابتك بوضوح وبقلم واحد.', 'تأكد من الإجابة عن جميع الأسئلة.'],
  },
  en: {
    kind: { quiz: 'Quiz', midterm: 'Midterm Exam', final: 'Final Exam', review: 'Review Sheet', worksheet: 'Worksheet' },
    name: 'Student name', number: 'No.', section: 'Section', date: 'Date', duration: 'Time', totalMarks: 'Total marks', score: 'Score', teacher: 'Teacher',
    grade: 'Grade', subject: 'Subject', term: 'Term', year: 'Academic year', department: 'Department', principal: 'Principal', school: 'School', signature: 'Signature', instructions: 'Instructions', marks: 'marks', mark: 'mark', answerKey: 'Answer key', version: 'Version', of: 'of',
    tf: ['True', 'False'], fillHint: 'Fill in the blank', qtype: { mcq: 'Multiple choice', tf: 'True / False', short: 'Short answer', fill: 'Fill in the blank', essay: 'Essay' }, minutes: 'min', page: 'Page', model: 'Model answer', studentCopy: 'Student copy',
    defaultInstructions: ['Read each question carefully before answering.', 'Write your answers clearly with one pen.', 'Make sure you answer every question.'],
  },
};

export const OPTION_LETTERS: Record<'ar' | 'en', string[]> = { ar: ['أ', 'ب', 'ج', 'د', 'هـ', 'و'], en: ['A', 'B', 'C', 'D', 'E', 'F'] };
