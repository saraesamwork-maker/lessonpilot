/* Prompt templates. A prompt is plain text the teacher copies into ChatGPT, Gemini, Claude, etc. Nothing is sent anywhere by this app. */
export type PLang = 'ar' | 'en';
export type Bi = { ar: string; en: string };
export type Field =
  | { key: string; label: Bi; type: 'text' | 'textarea' | 'number'; placeholder?: Bi; required?: boolean; hint?: Bi }
  | { key: string; label: Bi; type: 'select'; options: { value: string; label: Bi }[]; required?: boolean; hint?: Bi };

export type Values = Record<string, string>;
export interface Template { id: string; title: Bi; desc: Bi; fields: Field[]; build: (v: Values, L: PLang) => string }

const pick = (L: PLang, b: Bi) => b[L];
const line = (label: string, value: string | undefined) => (value && value.trim() ? `- ${label}: ${value.trim()}` : '');
const block = (...lines: string[]) => lines.filter(Boolean).join('\n');
const langName = (code: string, L: PLang) => ({ ar: { ar: 'العربية', en: 'Arabic' }, en: { ar: 'الإنجليزية', en: 'English' }, fr: { ar: 'الفرنسية', en: 'French' } }[code]?.[L] ?? code);

const OUT_LANG: Field = { key: 'outLang', label: { ar: 'لغة الناتج', en: 'Output language' }, type: 'select', options: [
  { value: 'ar', label: { ar: 'العربية', en: 'Arabic' } }, { value: 'en', label: { ar: 'الإنجليزية', en: 'English' } }, { value: 'fr', label: { ar: 'الفرنسية', en: 'French' } }] };
const GRADE: Field = { key: 'grade', label: { ar: 'الصف / المرحلة', en: 'Grade / level' }, type: 'text', required: true, placeholder: { ar: 'مثال: الصف السابع', en: 'e.g. Grade 7' } };
const SUBJECT: Field = { key: 'subject', label: { ar: 'المادة', en: 'Subject' }, type: 'text', required: true, placeholder: { ar: 'مثال: العلوم', en: 'e.g. Science' } };
const TOPIC: Field = { key: 'topic', label: { ar: 'الموضوع / الدرس', en: 'Topic / lesson' }, type: 'text', required: true };
const NEEDS: Field = { key: 'needs', label: { ar: 'ملاحظات عن الصف (اختياري)', en: 'Class notes (optional)' }, type: 'textarea', placeholder: { ar: 'مثال: 4 طالبات متعثرات في القراءة، صف متفاوت المستوى', en: 'e.g. mixed ability, 4 struggling readers' }, hint: { ar: 'لا تكتبي أسماء طلاب.', en: 'Do not write student names.' } };

const METHODS: Record<string, { label: Bi; notes: Bi }> = {
  fiveE: { label: { ar: '5E (استكشاف قبل الشرح)', en: '5E (experience before explanation)' }, notes: {
    ar: 'اتبع نموذج 5E: التهيئة (سؤال أو ظاهرة تثير الفضول دون شرح)، الاستكشاف (نشاط عملي جماعي بسؤال محوري)، الشرح (يشارك الطلاب ما وجدوه أولًا ثم تسمّي المعلمة المفهوم وتنمذج بالتفكير بصوت عالٍ)، التوسّع (تطبيق في سياق جديد وليس تمرينًا مكرّرًا)، التقويم (تذكرة خروج فردية وتغذية راجعة).',
    en: 'Follow the 5E model: Engage (a question or phenomenon, no explaining yet), Explore (hands-on team investigation with a focus question), Explain (students share findings first, then the teacher names the concept and models with a think-aloud), Elaborate (transfer to a NEW context, not repeated practice), Evaluate (individual exit ticket and feedback).' } },
  grr: { label: { ar: 'أنا أفعل – نحن نفعل – أنتم تفعلون', en: 'I do – We do – You do' }, notes: {
    ar: 'اتبع التسليم التدريجي للمسؤولية: أنا أفعل (نموذج واحد مع تفكير بصوت عالٍ وذكر خطأ شائع)، نحن نفعل (أمثلة مع الطلاب بالتدرج: سؤال ثم تلميح ثم إشارة ثم إعادة نمذجة)، أنتم معًا (مهمة جماعية بأدوار)، أنتم وحدكم (مهمة مستقلة مطابقة لمعايير النجاح وتذكرة خروج). انتقلي للمرحلة التالية فقط عند ظهور دليل على الجاهزية.',
    en: 'Follow Gradual Release of Responsibility: I do (ONE model with a think-aloud, name a common mistake), We do (examples with students using question, then prompt, then cue, then re-model), You do together (structured team task with roles), You do alone (independent task that matches the success criteria, plus an exit ticket). Move on only when there is evidence students are ready.' } },
  direct: { label: { ar: 'تدريس مباشر', en: 'Direct instruction' }, notes: { ar: 'استخدم تدريسًا مباشرًا واضحًا: هدف، شرح مختصر بأمثلة، ممارسة موجّهة، ثم ممارسة مستقلة وتقويم.', en: 'Use clear direct instruction: objective, short explanation with examples, guided practice, then independent practice and assessment.' } },
  inquiry: { label: { ar: 'التعلم بالاستقصاء', en: 'Inquiry-based' }, notes: { ar: 'اتبع الاستقصاء: سؤال، تحقيق، استنتاج، ثم تأمّل.', en: 'Follow inquiry: question, investigate, conclude, reflect.' } },
  project: { label: { ar: 'تعلم قائم على المشاريع', en: 'Project-based' }, notes: { ar: 'اتبع المشروع: إطلاق، تخطيط، إنتاج، عرض، تأمّل.', en: 'Follow project-based learning: launch, plan, create, present, reflect.' } },
  free: { label: { ar: 'لا أحدد (اقترح الأنسب)', en: 'No preference (suggest the best fit)' }, notes: { ar: 'اقترح الاستراتيجية الأنسب واذكر السبب في جملة واحدة.', en: 'Suggest the best-fitting strategy and give the reason in one sentence.' } },
};
const methodOptions = Object.entries(METHODS).map(([value, m]) => ({ value, label: m.label }));

const BLOOM_VERBS: Record<string, Bi> = {
  remember: { ar: 'اذكر، سمِّ، عرِّف، حدِّد', en: 'list, name, define, identify' },
  understand: { ar: 'فسِّر، لخِّص، صنِّف، قارن', en: 'explain, summarize, classify, compare' },
  apply: { ar: 'حُلّ، استخدم، طبِّق، احسب', en: 'solve, use, apply, calculate' },
  analyze: { ar: 'حلِّل، ميِّز، استنتج، افحص', en: 'analyze, distinguish, infer, examine' },
  evaluate: { ar: 'قيِّم، برِّر، انقد، دافع', en: 'judge, justify, critique, defend' },
  create: { ar: 'صمِّم، ابتكر، خطِّط، اقترح', en: 'design, compose, plan, propose' },
};
const bloomOptions = [{ value: '', label: { ar: 'متنوّع (من التذكر إلى الإبداع)', en: 'Mixed (remember to create)' } },
  ...Object.keys(BLOOM_VERBS).map((value) => ({ value, label: { ar: { remember: 'التذكر', understand: 'الفهم', apply: 'التطبيق', analyze: 'التحليل', evaluate: 'التقويم', create: 'الإبداع' }[value]!, en: value[0].toUpperCase() + value.slice(1) } }))];

const COMMON_RULES: Bi = {
  ar: 'القواعد: لا تخترع معايير أو أرقام صفحات أو مراجع رسمية. إن كانت معلومة ناقصة فاسألني قبل أن تفترض. لا تذكر أسماء طلاب. اجعل المحتوى جاهزًا للاستخدام في الصف.',
  en: 'Rules: do not invent standards, page numbers or official references. If information is missing, ask me before assuming. Do not mention student names. Make the content ready to use in class.',
};

export const TEMPLATES: Template[] = [
  {
    id: 'lesson',
    title: { ar: 'تحضير درس', en: 'Lesson plan' },
    desc: { ar: 'خطة درس مفصّلة بنص المعلمة وفحص فهم في كل مرحلة.', en: 'A detailed lesson plan with teacher script and a check for understanding in every phase.' },
    fields: [SUBJECT, GRADE, TOPIC,
      { key: 'minutes', label: { ar: 'مدة الحصة (دقيقة)', en: 'Lesson length (minutes)' }, type: 'number', required: true, placeholder: { ar: '45', en: '45' } },
      { key: 'method', label: { ar: 'استراتيجية التدريس', en: 'Teaching strategy' }, type: 'select', options: methodOptions },
      { key: 'bloom', label: { ar: 'مستوى التفكير المستهدف (بلوم)', en: "Target thinking level (Bloom's)" }, type: 'select', options: bloomOptions },
      { key: 'objective', label: { ar: 'الهدف أو المعيار (إن وُجد)', en: 'Objective or standard (if you have one)' }, type: 'textarea', hint: { ar: 'انسخيه من منهجك كما هو. لن يخترع الذكاء الاصطناعي معايير.', en: 'Paste it from your curriculum as written. The AI must not invent standards.' } },
      { key: 'resources', label: { ar: 'المواد المتاحة', en: 'Available materials' }, type: 'text', placeholder: { ar: 'سبورة ذكية، أوراق عمل، أجهزة...', en: 'smartboard, worksheets, devices...' } },
      NEEDS, OUT_LANG],
    build: (v, L) => {
      const m = METHODS[v.method || 'fiveE'] ?? METHODS.fiveE;
      const verbs = v.bloom ? BLOOM_VERBS[v.bloom]?.[L] : '';
      return block(
        pick(L, { ar: 'أنت مصمّم مناهج ومعلم خبير. ساعدني في تحضير درس جاهز للتنفيذ.', en: 'You are an expert curriculum designer and teacher. Help me prepare a lesson I can teach straight away.' }),
        '', pick(L, { ar: 'معلومات الدرس:', en: 'Lesson details:' }),
        line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), line(pick(L, { ar: 'الموضوع', en: 'Topic' }), v.topic),
        line(pick(L, { ar: 'مدة الحصة', en: 'Length' }), v.minutes ? `${v.minutes} ${pick(L, { ar: 'دقيقة (مجموع أزمنة المراحل يجب أن يساوي هذه المدة بالضبط)', en: 'minutes (phase times must add up to exactly this)' })}` : ''),
        line(pick(L, { ar: 'الهدف / المعيار من المنهج', en: 'Objective / standard from my curriculum' }), v.objective),
        line(pick(L, { ar: 'المواد المتاحة', en: 'Available materials' }), v.resources), line(pick(L, { ar: 'ملاحظات عن الصف', en: 'Class notes' }), v.needs),
        '', pick(L, { ar: 'الاستراتيجية:', en: 'Strategy:' }), m.notes[L],
        v.bloom ? pick(L, { ar: `استخدم أفعال بلوم (${verbs}) في صياغة الأهداف، واجعل الهدف والنشاط والتقويم في المستوى نفسه.`, en: `Use Bloom's verbs (${verbs}) for the objectives, and keep objective, activity and assessment at the same level.` })
          : pick(L, { ar: 'اكتب أهدافًا قابلة للقياس بأفعال بلوم (لا تستخدم "يفهم" أو "يعرف")، وأدرج مهمة واحدة على الأقل في مستوى التحليل أو التقويم أو الإبداع.', en: 'Write measurable objectives with Bloom verbs (avoid "understand" or "know") and include at least one task at analyze, evaluate or create level.' }),
        '', pick(L, { ar: 'أريد في الناتج:', en: 'Please give me:' }),
        pick(L, { ar: '1) أهداف قابلة للقياس + معايير نجاح بلغة الطالب ("أستطيع...").\n2) مفردات أساسية.\n3) المعرفة السابقة وسوء الفهم المتوقع وكيف أعالجه.\n4) جدول المراحل بالزمن: لكل مرحلة ما أقوله (نص قصير وأسئلة مع الإجابات المتوقعة)، ما يفعله الطلاب، وفحص فهم محدد.\n5) مسار دعم ومسار تحدٍّ.\n6) تذكرة خروج من 3 أسئلة مطابقة للأهداف مع الإجابات.', en: '1) Measurable objectives + student-friendly success criteria ("I can...").\n2) Key vocabulary.\n3) Prior knowledge and likely misconceptions with how to address them.\n4) A timed phase table: for each phase what I say (a short script and questions with expected answers), what students do, and a concrete check for understanding.\n5) A support route and a challenge route.\n6) A 3-question exit ticket matched to the objectives, with answers.' }),
        '', pick(L, COMMON_RULES), pick(L, { ar: `اكتب الناتج بـ${langName(v.outLang || 'ar', L)}.`, en: `Write the output in ${langName(v.outLang || 'en', L)}.` }));
    },
  },
  {
    id: 'quiz',
    title: { ar: 'أسئلة اختبار / كويز', en: 'Quiz questions' },
    desc: { ar: 'يطلب أسئلة بصيغة جاهزة تلصقينها في «صانع الاختبارات» فتتحول إلى ورقة.', en: 'Asks for questions in a format you can paste into the Quiz maker to get a ready paper.' },
    fields: [SUBJECT, GRADE, TOPIC,
      { key: 'count', label: { ar: 'عدد الأسئلة', en: 'Number of questions' }, type: 'number', required: true, placeholder: { ar: '10', en: '10' } },
      { key: 'types', label: { ar: 'نوع الأسئلة', en: 'Question types' }, type: 'select', options: [
        { value: 'mixed', label: { ar: 'متنوعة (اختيار من متعدد + صح/خطأ + قصيرة)', en: 'Mixed (MCQ + true/false + short)' } },
        { value: 'mcq', label: { ar: 'اختيار من متعدد فقط', en: 'Multiple choice only' } },
        { value: 'tf', label: { ar: 'صح وخطأ فقط', en: 'True/false only' } },
        { value: 'short', label: { ar: 'إجابة قصيرة فقط', en: 'Short answer only' } }] },
      { key: 'bloom', label: { ar: 'مستوى الصعوبة (بلوم)', en: "Difficulty (Bloom's)" }, type: 'select', options: bloomOptions },
      { key: 'source', label: { ar: 'المحتوى الذي تُبنى عليه الأسئلة (اختياري)', en: 'Content to base the questions on (optional)' }, type: 'textarea', hint: { ar: 'الصقي نص الدرس أو ملخصه. إن تركتِه فارغًا ستعتمد الأسئلة على معرفة النموذج العامة.', en: 'Paste the lesson text or a summary. If empty, questions rely on the model\'s general knowledge.' } },
      OUT_LANG],
    build: (v, L) => {
      const types = v.types || 'mixed';
      const typeLine = { mixed: pick(L, { ar: 'اختيار من متعدد (الغالبية)، وبعض أسئلة صح/خطأ، وسؤالان قصيران', en: 'mostly multiple choice, some true/false, and two short-answer questions' }),
        mcq: pick(L, { ar: 'اختيار من متعدد فقط (4 خيارات)', en: 'multiple choice only (4 options)' }), tf: pick(L, { ar: 'صح وخطأ فقط', en: 'true/false only' }), short: pick(L, { ar: 'إجابة قصيرة فقط', en: 'short answer only' }) }[types]!;
      const fmt = L === 'ar'
        ? `1. نص السؤال؟\nأ) الخيار الأول\nب) الخيار الثاني\nج) الخيار الثالث\nد) الخيار الرابع\nالإجابة: ب\n\n2. [صح/خطأ] جملة تُحكم عليها.\nالإجابة: صح\n\n3. [قصير] سؤال إجابته كلمة أو جملة.\nالإجابة: الإجابة النموذجية`
        : `1. Question text?\na) First option\nb) Second option\nc) Third option\nd) Fourth option\nAnswer: b\n\n2. [T/F] A statement to judge.\nAnswer: True\n\n3. [Short] A question with a short answer.\nAnswer: the model answer`;
      return block(
        pick(L, { ar: 'أنت معلم خبير في بناء الاختبارات. اكتب لي أسئلة اختبار.', en: 'You are an expert teacher who writes assessments. Write quiz questions for me.' }),
        '', line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), line(pick(L, { ar: 'الموضوع', en: 'Topic' }), v.topic),
        line(pick(L, { ar: 'عدد الأسئلة', en: 'Number of questions' }), v.count), line(pick(L, { ar: 'الأنواع', en: 'Types' }), typeLine),
        v.bloom ? line(pick(L, { ar: 'المستوى', en: 'Level' }), `${v.bloom} (${BLOOM_VERBS[v.bloom][L]})`) : pick(L, { ar: '- المستوى: نوّعي بين التذكر والفهم والتطبيق، واجعلي سؤالين على الأقل في التحليل أو التقويم.', en: '- Level: mix remember, understand and apply, with at least two analyze or evaluate questions.' }),
        v.source ? `\n${pick(L, { ar: 'اعتمد على هذا المحتوى فقط:', en: 'Base the questions only on this content:' })}\n"""\n${v.source.trim()}\n"""` : '',
        '', pick(L, { ar: 'قواعد الجودة: سؤال واحد = فكرة واحدة؛ الخيارات الخاطئة معقولة وليست مضحكة؛ لا تستخدم "كل ما سبق" أو "لا شيء مما سبق"؛ وزّع الإجابات الصحيحة على الخيارات بشكل متوازن؛ لا تكرر الصياغة بين الأسئلة.', en: 'Quality rules: one idea per question; plausible distractors; no "all of the above" or "none of the above"; spread the correct answers evenly across the options; do not repeat wording between questions.' }),
        '', pick(L, { ar: 'اكتب الناتج بهذه الصيغة بالضبط (بدون مقدمة وبدون تنسيق إضافي) ليسهل لصقه في أداة الاختبارات:', en: 'Write the output in EXACTLY this format (no introduction, no extra formatting) so it can be pasted into a quiz tool:' }),
        fmt, '', pick(L, COMMON_RULES), pick(L, { ar: `اكتب الأسئلة بـ${langName(v.outLang || 'ar', L)}.`, en: `Write the questions in ${langName(v.outLang || 'en', L)}.` }));
    },
  },
  {
    id: 'differentiate',
    title: { ar: 'تمايز: ثلاثة مستويات لمهمة واحدة', en: 'Differentiate one task into 3 levels' },
    desc: { ar: 'تلصقين مهمة أو ورقة عمل فتحصلين على نسخة مدعومة وأساسية ومتحدية بالهدف نفسه.', en: 'Paste a task or worksheet and get a supported, core and challenge version with the same objective.' },
    fields: [SUBJECT, GRADE,
      { key: 'task', label: { ar: 'المهمة الأصلية', en: 'Original task' }, type: 'textarea', required: true },
      { key: 'objective', label: { ar: 'الهدف الذي لا يتغير', en: 'The objective that must stay the same' }, type: 'text', required: true },
      NEEDS, OUT_LANG],
    build: (v, L) => block(
      pick(L, { ar: 'أنت خبير في التمايز التعليمي. حوّل المهمة التالية إلى ثلاثة مستويات تحقق الهدف نفسه.', en: 'You are an expert in differentiated instruction. Turn the task below into three levels that all reach the same objective.' }),
      '', line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), line(pick(L, { ar: 'الهدف الثابت', en: 'Fixed objective' }), v.objective), line(pick(L, { ar: 'ملاحظات عن الصف', en: 'Class notes' }), v.needs),
      '', pick(L, { ar: 'المهمة الأصلية:', en: 'Original task:' }), '"""', (v.task || '').trim(), '"""', '',
      pick(L, { ar: 'أريد: (أ) نسخة مدعومة: جمل مساعدة، مثال محلول، خطوات مقسّمة؛ (ب) النسخة الأساسية؛ (ج) نسخة متحدية تتطلب نقل الفكرة لسياق جديد وليست مجرد مسائل أكثر. ثم اذكر في سطرين كيف أقرر أي طالبة تأخذ أي نسخة اعتمادًا على فحص سريع.', en: 'I want: (a) a supported version with sentence frames, a worked example and chunked steps; (b) the core version; (c) a challenge version that needs transfer to a new context, not just more problems. Then say in two lines how I can decide which student gets which version from a quick check.' }),
      '', pick(L, COMMON_RULES), pick(L, { ar: `اكتب بـ${langName(v.outLang || 'ar', L)}.`, en: `Write in ${langName(v.outLang || 'en', L)}.` })),
  },
  {
    id: 'feedback',
    title: { ar: 'تغذية راجعة على عمل طالب', en: 'Feedback on student work' },
    desc: { ar: 'تعليقات محددة وقابلة للتنفيذ بدل "أحسنتِ" فقط.', en: 'Specific, actionable comments instead of just "good job".' },
    fields: [SUBJECT, GRADE,
      { key: 'criteria', label: { ar: 'معايير النجاح / الرُّبرك', en: 'Success criteria / rubric' }, type: 'textarea', required: true },
      { key: 'work', label: { ar: 'نص عمل الطالب (بدون اسمه)', en: "Student's work (without their name)" }, type: 'textarea', required: true, hint: { ar: 'احذفي الاسم وأي بيانات تعريفية قبل اللصق.', en: 'Remove the name and any identifying details before pasting.' } },
      { key: 'tone', label: { ar: 'نبرة التعليق', en: 'Tone' }, type: 'select', options: [{ value: 'warm', label: { ar: 'مشجعة ومباشرة', en: 'Warm and direct' } }, { value: 'formal', label: { ar: 'رسمية', en: 'Formal' } }] },
      OUT_LANG],
    build: (v, L) => block(
      pick(L, { ar: 'أنت معلم يقدّم تغذية راجعة تربوية. قيّم عمل الطالب مقابل المعايير فقط.', en: "You are a teacher giving formative feedback. Judge the student's work against the criteria only." }),
      '', line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), '', pick(L, { ar: 'المعايير:', en: 'Criteria:' }), '"""', (v.criteria || '').trim(), '"""', '', pick(L, { ar: 'عمل الطالب:', en: "Student's work:" }), '"""', (v.work || '').trim(), '"""', '',
      pick(L, { ar: `أعطني: نقطتا قوة محددتان مع دليل من النص؛ نقطة واحدة للتطوير بخطوة تالية واضحة؛ سؤال واحد يدفع الطالب للتفكير؛ ثم تعليقًا من 3 جمل بنبرة ${v.tone === 'formal' ? 'رسمية' : 'مشجعة ومباشرة'} أستطيع كتابته للطالب. لا تعطِ درجة رقمية إلا إن طلبتُ.`, en: `Give me: two specific strengths with evidence from the text; one area to improve with a clear next step; one question that makes the student think; then a 3-sentence comment in a ${v.tone === 'formal' ? 'formal' : 'warm and direct'} tone that I can write to the student. Do not give a numeric grade unless I ask.` }),
      '', pick(L, COMMON_RULES), pick(L, { ar: `اكتب بـ${langName(v.outLang || 'ar', L)}.`, en: `Write in ${langName(v.outLang || 'en', L)}.` })),
  },
  {
    id: 'parent',
    title: { ar: 'رسالة لولي الأمر', en: 'Message to a parent' },
    desc: { ar: 'رسالة قصيرة محترمة وواضحة، بدون بيانات تعريفية.', en: 'A short, respectful and clear message, without identifying details.' },
    fields: [
      { key: 'purpose', label: { ar: 'الغرض', en: 'Purpose' }, type: 'select', required: true, options: [
        { value: 'progress', label: { ar: 'تقدّم الطالبة', en: 'Progress update' } }, { value: 'concern', label: { ar: 'قلق أكاديمي', en: 'Academic concern' } },
        { value: 'praise', label: { ar: 'إشادة', en: 'Praise' } }, { value: 'reminder', label: { ar: 'تذكير بواجب أو اختبار', en: 'Reminder about homework or a test' } }] },
      { key: 'details', label: { ar: 'ما حدث (بدون اسم)', en: 'What happened (no name)' }, type: 'textarea', required: true },
      { key: 'ask', label: { ar: 'ما المطلوب من ولي الأمر؟', en: 'What do you need from the parent?' }, type: 'text' },
      OUT_LANG],
    build: (v, L) => block(
      pick(L, { ar: 'اكتب رسالة لولي أمر من معلمة. يجب أن تكون محترمة وإيجابية وواضحة ولا تتجاوز 120 كلمة.', en: 'Write a message from a teacher to a parent. It must be respectful, positive and clear, and no longer than 120 words.' }),
      '', line(pick(L, { ar: 'الغرض', en: 'Purpose' }), v.purpose), line(pick(L, { ar: 'التفاصيل', en: 'Details' }), v.details), line(pick(L, { ar: 'المطلوب من ولي الأمر', en: 'Request to the parent' }), v.ask), '',
      pick(L, { ar: 'ابدأ بنقطة إيجابية، اذكر الحقائق بلا أحكام، واختم بخطوة واحدة محددة. استخدم "الطالبة/الطالب" بدل الاسم.', en: 'Start with something positive, state facts without judgment, end with one specific next step. Use "your child" instead of a name.' }),
      '', pick(L, { ar: `اكتب بـ${langName(v.outLang || 'ar', L)}.`, en: `Write in ${langName(v.outLang || 'en', L)}.` })),
  },
  {
    id: 'rubric',
    title: { ar: 'رُبرك تقييم', en: 'Assessment rubric' },
    desc: { ar: 'جدول معايير بأربعة مستويات بلغة قابلة للقياس.', en: 'A four-level criteria table in measurable language.' },
    fields: [SUBJECT, GRADE,
      { key: 'task', label: { ar: 'المهمة التي ستُقيَّم', en: 'Task being assessed' }, type: 'text', required: true, placeholder: { ar: 'مثال: عرض تقديمي عن دورة الماء', en: 'e.g. a presentation on the water cycle' } },
      { key: 'criteria', label: { ar: 'عدد المعايير', en: 'Number of criteria' }, type: 'number', placeholder: { ar: '4', en: '4' } },
      OUT_LANG],
    build: (v, L) => block(
      pick(L, { ar: 'أنت خبير تقويم. صمّم رُبرك لمهمة صفية.', en: 'You are an assessment expert. Design a rubric for a classroom task.' }),
      '', line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), line(pick(L, { ar: 'المهمة', en: 'Task' }), v.task), line(pick(L, { ar: 'عدد المعايير', en: 'Criteria count' }), v.criteria || '4'), '',
      pick(L, { ar: 'اجعل الجدول بأربعة مستويات (4 متميز، 3 جيد، 2 يقترب، 1 بداية). صف كل مستوى بسلوك قابل للملاحظة وليس بأوصاف مبهمة مثل "جيد جدًا". اكتب نسخة مبسطة بلغة الطالب ("أستطيع...") تناسب التقييم الذاتي.', en: 'Use four levels (4 excellent, 3 proficient, 2 approaching, 1 beginning). Describe every level with observable behaviour, not vague words like "very good". Add a simplified student-friendly version ("I can...") for self-assessment.' }),
      '', pick(L, COMMON_RULES), pick(L, { ar: `اكتب بـ${langName(v.outLang || 'ar', L)}.`, en: `Write in ${langName(v.outLang || 'en', L)}.` })),
  },
];


const GAME_FORMATS: Record<string, { label: Bi; ask: Bi }> = {
  web: { label: { ar: 'لعبة على الشاشة (ملف HTML واحد)', en: 'Screen game (one HTML file)' }, ask: {
    ar: 'أنشئ لعبة تفاعلية كاملة في ملف HTML واحد مستقل (HTML وCSS وJavaScript فقط، بدون أي مكتبات خارجية ولا اتصال بالإنترنت)، تعمل على جهاز لوحي وحاسوب وعلى السبورة التفاعلية. ضع كل الأسئلة والمحتوى في مصفوفة واضحة في أعلى الملف بتعليق يشرح كيف تعدّلها المعلمة. أزرار كبيرة، نص واضح، نتيجة ظاهرة، شاشة بداية وشاشة نهاية، وبدون صوت افتراضيًا. لا تجمع أي بيانات ولا تطلب أسماء. ثم اشرح في ثلاثة أسطر كيف أحفظ الملف وأفتحه.',
    en: 'Build a complete interactive game as ONE self-contained HTML file (HTML, CSS and JavaScript only, no external libraries, works offline) that runs on a tablet, a laptop and an interactive whiteboard. Put all questions and content in a clearly labelled array at the top of the file with a comment explaining how the teacher edits it. Large buttons, clear text, a visible score, a start screen and an end screen, and no sound by default. Collect no data and ask for no names. Then explain in three lines how to save and open the file.' } },
  printable: { label: { ar: 'لعبة مطبوعة (بطاقات / لوحة)', en: 'Printable game (cards / board)' }, ask: {
    ar: 'صمّم لعبة مطبوعة: اكتب محتوى كل بطاقة أو خانة جاهزًا للنسخ (جدول أو قائمة مرقّمة)، وقواعد اللعب في خطوات قصيرة، وما يلزم من أدوات بسيطة (نرد، قطع، أقلام)، وطريقة تحديد الفائز. اجعل الصفحات قابلة للطباعة بالأبيض والأسود.',
    en: 'Design a printable game: write the content of every card or square ready to copy (a table or numbered list), the rules in short steps, the simple materials needed (dice, tokens, pens) and how a winner is decided. Make the pages printable in black and white.' } },
  movement: { label: { ar: 'نشاط حركي في الصف (بدون تقنية)', en: 'Classroom movement activity (no tech)' }, ask: {
    ar: 'صمّم نشاطًا حركيًا بدون تقنية: التجهيز قبل الحصة، وخطوات التنفيذ بالتوقيت، وكيف أقسّم الطالبات، وأسئلة أو مهام لكل جولة، وكيف أحافظ على الهدوء والأمان، وكيف أربط النهاية بسؤال تقويم سريع.',
    en: 'Design a no-tech movement activity: preparation before the lesson, step-by-step instructions with timing, how to group the students, questions or tasks for each round, how to keep it calm and safe, and how to end with a quick assessment question.' } },
};
const GAME_STYLES: Record<string, Bi> = {
  quizshow: { ar: 'مسابقة أسئلة (مثل برنامج المسابقات)', en: 'Quiz show' }, matching: { ar: 'مطابقة وذاكرة', en: 'Matching / memory' },
  escape: { ar: 'غرفة هروب (ألغاز متتابعة)', en: 'Escape room (chained puzzles)' }, race: { ar: 'سباق بين فرق', en: 'Team race' },
  bingo: { ar: 'بنجو', en: 'Bingo' }, story: { ar: 'قصة ومغامرة', en: 'Story adventure' }, puzzle: { ar: 'ألغاز كلمات', en: 'Word puzzles' }, board: { ar: 'لعبة لوحة', en: 'Board game' },
};
const opt = (m: Record<string, Bi>) => Object.entries(m).map(([value, label]) => ({ value, label }));

export const GAME_TEMPLATE: Template = {
  id: 'game',
  title: { ar: 'لعبة تعليمية', en: 'Educational game' },
  desc: { ar: 'اختاري نوع اللعبة والمحتوى، وخذي برومبتًا تلصقينه في Gemini أو ChatGPT ليصنع اللعبة.', en: 'Pick the game and the content, then paste the prompt into Gemini or ChatGPT to build it.' },
  fields: [
    { key: 'format', label: { ar: 'نوع اللعبة', en: 'Game format' }, type: 'select', options: Object.entries(GAME_FORMATS).map(([value, f]) => ({ value, label: f.label })) },
    { key: 'style', label: { ar: 'أسلوب اللعبة', en: 'Game style' }, type: 'select', options: opt(GAME_STYLES) },
    SUBJECT, GRADE, TOPIC,
    { key: 'players', label: { ar: 'طريقة اللعب', en: 'How they play' }, type: 'select', options: [
      { value: 'solo', label: { ar: 'فردي', en: 'Individually' } }, { value: 'pairs', label: { ar: 'ثنائي', en: 'In pairs' } }, { value: 'teams', label: { ar: 'فرق', en: 'In teams' } }] },
    { key: 'minutes', label: { ar: 'مدة اللعبة (دقيقة)', en: 'Game length (minutes)' }, type: 'number', placeholder: { ar: '10', en: '10' } },
    { key: 'level', label: { ar: 'مستوى الصعوبة', en: 'Difficulty' }, type: 'select', options: [
      { value: 'mixed', label: { ar: 'متدرج (سهل ثم أصعب)', en: 'Graded (easy to hard)' } }, { value: 'easy', label: { ar: 'سهل (مراجعة)', en: 'Easy (revision)' } }, { value: 'hard', label: { ar: 'متحدٍّ', en: 'Challenging' } }] },
    { key: 'notes', label: { ar: 'تفاصيل إضافية (اختياري)', en: 'Extra details (optional)' }, type: 'textarea', placeholder: { ar: 'مثال: الألوان أزرق وأخضر، شخصية قطة، 12 سؤالًا…', en: 'e.g. blue and green colours, a cat character, 12 questions…' } },
    OUT_LANG,
  ],
  build: (v, L) => {
    const f = GAME_FORMATS[v.format || 'web'] ?? GAME_FORMATS.web;
    const style = GAME_STYLES[v.style || 'quizshow'] ?? GAME_STYLES.quizshow;
    const players = { solo: { ar: 'فردي', en: 'individual' }, pairs: { ar: 'ثنائي', en: 'in pairs' }, teams: { ar: 'فرق', en: 'in teams' } }[v.players || 'solo']![L];
    const level = { mixed: { ar: 'متدرج من السهل إلى الأصعب', en: 'graded from easy to hard' }, easy: { ar: 'سهل للمراجعة', en: 'easy, for revision' }, hard: { ar: 'متحدٍّ', en: 'challenging' } }[v.level || 'mixed']![L];
    const out = v.outLang || (L === 'ar' ? 'ar' : 'en');
    return block(
      pick(L, { ar: 'أنت مصمّم ألعاب تعليمية ومعلم خبير. أريد لعبة صفية قصيرة تخدم هدف الدرس وليست للتسلية فقط.', en: 'You are an educational game designer and expert teacher. I want a short classroom game that serves the lesson objective, not just entertainment.' }),
      '', line(pick(L, { ar: 'المادة', en: 'Subject' }), v.subject), line(pick(L, { ar: 'الصف', en: 'Grade' }), v.grade), line(pick(L, { ar: 'الموضوع', en: 'Topic' }), v.topic),
      line(pick(L, { ar: 'أسلوب اللعبة', en: 'Style' }), style[L]), line(pick(L, { ar: 'طريقة اللعب', en: 'Play mode' }), players), line(pick(L, { ar: 'المدة', en: 'Length' }), v.minutes ? `${v.minutes} ${pick(L, { ar: 'دقيقة', en: 'minutes' })}` : ''),
      line(pick(L, { ar: 'الصعوبة', en: 'Difficulty' }), level), line(pick(L, { ar: 'تفاصيل إضافية', en: 'Extra details' }), v.notes),
      '', f.ask[L], '',
      pick(L, { ar: 'القواعد: المحتوى العلمي يجب أن يكون صحيحًا ومناسبًا للعمر؛ لا تخترع معلومات؛ إن لم تكن متأكدًا من معلومة فاسألني. أضف في النهاية سؤالين تأمليين أطرحهما على الطالبات بعد اللعبة لربطها بهدف الدرس.', en: 'Rules: the content must be accurate and age-appropriate; do not invent facts; if unsure about a fact, ask me. At the end add two reflection questions I can ask students after the game to connect it to the lesson objective.' }),
      pick(L, { ar: `اكتب كل النصوص بـ${langName(out, L)}.`, en: `Write all text in ${langName(out, L)}.` }));
  },
};

export function missingRequired(t: Template, v: Values): string[] {
  return t.fields.filter((f) => f.required && !(v[f.key] ?? '').trim()).map((f) => f.key);
}
export const defaultValues = (t: Template): Values => Object.fromEntries(t.fields.map((f) => [f.key, f.type === 'select' ? f.options[0].value : '']));
TEMPLATES.push(GAME_TEMPLATE);
