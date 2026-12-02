/* Suggestion lists for the paper details. Fields accept free text too (HTML datalist), so a teacher is never blocked by a missing option. */
export type L = 'ar' | 'en';
const num = (en: string[], ar: string[]) => ({ en, ar });

export const GRADES = num(
  ['KG 1', 'KG 2', 'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6', 'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12'],
  ['الروضة الأولى', 'الروضة الثانية', 'الصف الأول', 'الصف الثاني', 'الصف الثالث', 'الصف الرابع', 'الصف الخامس', 'الصف السادس', 'الصف السابع', 'الصف الثامن', 'الصف التاسع', 'الصف العاشر', 'الصف الحادي عشر', 'الصف الثاني عشر'],
);
export const SUBJECTS = num(
  ['Arabic', 'English', 'Mathematics', 'Science', 'Physics', 'Chemistry', 'Biology', 'Social Studies', 'Islamic Studies', 'Quran', 'Computer Science', 'Art', 'Physical Education', 'French', 'History', 'Geography'],
  ['اللغة العربية', 'اللغة الإنجليزية', 'الرياضيات', 'العلوم', 'الفيزياء', 'الكيمياء', 'الأحياء', 'الدراسات الاجتماعية', 'التربية الإسلامية', 'القرآن الكريم', 'الحاسب الآلي', 'التربية الفنية', 'التربية البدنية', 'اللغة الفرنسية', 'التاريخ', 'الجغرافيا'],
);
export const DEPARTMENTS = num(
  ['Primary', 'Middle School', 'High School', 'Science Department', 'Mathematics Department', 'Languages Department', 'Humanities Department', 'Islamic Studies Department', 'Technology Department'],
  ['المرحلة الابتدائية', 'المرحلة المتوسطة', 'المرحلة الثانوية', 'قسم العلوم', 'قسم الرياضيات', 'قسم اللغات', 'قسم الإنسانيات', 'قسم الدراسات الإسلامية', 'قسم التقنية'],
);
export const TERMS = num(['First Term', 'Second Term', 'Third Term'], ['الفصل الدراسي الأول', 'الفصل الدراسي الثاني', 'الفصل الدراسي الثالث']);

/** Three academic years around today, in school-year form (e.g. 2026-2027). */
export function yearOptions(now = new Date()): string[] {
  const y = now.getMonth() >= 7 ? now.getFullYear() : now.getFullYear() - 1; // the school year starts around August/September
  return [y - 1, y, y + 1].map((a) => `${a}-${a + 1}`);
}
export const defaultYear = (now = new Date()) => yearOptions(now)[1];
