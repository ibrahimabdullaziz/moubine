import type { WhatsAppTemplate } from '@/globals/WhatsAppTemplates'

/**
 * The starter content of plan 09, in the three languages. Everything here is marked
 * `isPlaceholder` and replaced before launch. Rules: no testimonial, no number of students,
 * no credential, no price (0 and the "price to be set" label), no verse. What only the client
 * can say stays [between square brackets].
 */

export type Localized = { fr: string; ar: string; en: string }

const NB = '\u00a0'

export const SUBJECTS = [
  {
    key: 'quran',
    icon: 'book',
    order: 1,
    name: { fr: 'Coran', ar: 'القرآن الكريم', en: 'Quran' },
    description: {
      fr: 'Lire, comprendre le tajwid, corriger sa récitation et mémoriser à son rythme.',
      ar: 'القراءة الصحيحة، وأحكام التجويد، وتصحيح التلاوة، والحفظ على مهل.',
      en: 'Read, understand tajweed, correct your recitation and memorise at your own pace.',
    },
    archWord: 'قرآن',
    cardLink: {
      fr: 'Voir les cours de Coran',
      ar: 'دورات القرآن',
      en: 'See the Quran courses',
    },
  },
  {
    key: 'arabic',
    icon: 'chat',
    order: 2,
    name: { fr: 'Langue arabe', ar: 'اللغة العربية', en: 'Arabic' },
    description: {
      fr: 'Déchiffrer, écrire, puis tenir une vraie conversation. La grammaire vient avec la pratique.',
      ar: 'قراءة الحروف وكتابتها، ثم محادثة حقيقية. والقواعد تأتي مع الممارسة.',
      en: 'Decode, write, then hold a real conversation. Grammar comes with practice.',
    },
    archWord: 'عربي',
    cardLink: {
      fr: 'Voir les cours d’arabe',
      ar: 'دورات العربية',
      en: 'See the Arabic courses',
    },
  },
] as const

export type SubjectKey = (typeof SUBJECTS)[number]['key']

type CourseSeed = {
  subject: SubjectKey
  audience: 'kids' | 'teens' | 'adults' | 'women'
  level: 'beginner' | 'intermediate' | 'advanced'
  title: Localized
  /** The line under the title in lists (home "Les cours"). */
  forWhom: Localized
  summary: Localized
  outcomes: Localized[]
  /** The letters in the hero's arch (plan 12); the subject's word when missing. */
  archText?: string
  /** The stages of "Le programme", each with its Arabic letter or word. */
  syllabus?: { glyph: string; title: Localized; description: Localized }[]
}

export const COURSES: CourseSeed[] = [
  {
    subject: 'quran',
    audience: 'adults',
    level: 'beginner',
    forWhom: {
      fr: 'Adultes, grands débutants',
      ar: 'للكبار المبتدئين',
      en: 'Adults, complete beginners',
    },
    title: {
      fr: 'Apprendre à lire le Coran depuis zéro',
      ar: 'تعلّم قراءة القرآن من الصفر',
      en: 'Learn to read the Quran from scratch',
    },
    // The arch and the syllabus of Course.html.
    archText: 'ا ب ت',
    syllabus: [
      {
        glyph: 'ب',
        title: { fr: 'Les lettres seules', ar: 'الحروف المفردة', en: 'Letters on their own' },
        description: {
          fr: 'Vingt-huit formes, vingt-huit sons, et les paires qu’on confond.',
          ar: 'ثمانية وعشرون شكلًا وثمانية وعشرون صوتًا، والحروف المتشابهة التي يُخلط بينها.',
          en: 'Twenty-eight shapes, twenty-eight sounds, and the pairs people mix up.',
        },
      },
      {
        glyph: 'ـبـ',
        title: { fr: 'Les lettres liées', ar: 'الحروف المتصلة', en: 'Joined letters' },
        description: {
          fr: 'Début, milieu, fin de mot. Les premières voyelles courtes.',
          ar: 'في أول الكلمة ووسطها وآخرها، مع أول الحركات القصيرة.',
          en: 'Start, middle and end of a word. The first short vowels.',
        },
      },
      {
        glyph: 'بّ',
        title: { fr: 'Les signes', ar: 'العلامات', en: 'The signs' },
        description: {
          fr: 'Sukūn, shadda, tanwīn et voyelles longues.',
          ar: 'السكون والشدة والتنوين والمدود.',
          en: 'Sukoon, shadda, tanween and long vowels.',
        },
      },
      {
        glyph: 'باب',
        title: { fr: 'La lecture suivie', ar: 'القراءة المتصلة', en: 'Continuous reading' },
        description: {
          fr: 'Vous lisez à voix haute, d’abord des mots, puis des sourates courtes.',
          ar: 'تقرأ بصوت مسموع، كلمات أولًا ثم سورًا قصيرة.',
          en: 'You read aloud, words first, then short surahs.',
        },
      },
    ],
    summary: {
      fr: `Pour les adultes qui ne lisent pas encore l’arabe${NB}: des lettres jusqu’à la lecture de courtes sourates, à votre rythme.`,
      ar: 'للكبار الذين لا يقرؤون العربية بعد: من الحروف إلى قراءة السور القصيرة، حسب سرعتك.',
      en: 'For adults who do not read Arabic yet: from the letters to reading short surahs, at your own pace.',
    },
    outcomes: [
      {
        fr: 'Reconnaître et prononcer les 28 lettres',
        ar: 'التعرف على الحروف الثمانية والعشرين ونطقها',
        en: 'Recognise and pronounce the 28 letters',
      },
      {
        fr: 'Lire les voyelles courtes et longues',
        ar: 'قراءة الحركات والمدود',
        en: 'Read short and long vowels',
      },
      {
        fr: 'Lire une courte sourate dans le mushaf',
        ar: 'قراءة سورة قصيرة من المصحف',
        en: 'Read a short surah from the mushaf',
      },
    ],
  },
  {
    subject: 'quran',
    audience: 'adults',
    level: 'intermediate',
    forWhom: {
      fr: 'Vous lisez déjà l’arabe',
      ar: 'لمن يقرأ العربية',
      en: 'You already read Arabic',
    },
    title: { fr: 'Le tajwid pas à pas', ar: 'التجويد خطوة بخطوة', en: 'Tajweed step by step' },
    summary: {
      fr: `Pour ceux qui lisent déjà le Coran${NB}: les règles du tajwid une par une, appliquées tout de suite à la récitation.`,
      ar: 'لمن يقرأ القرآن بالفعل: أحكام التجويد حكمًا حكمًا، مع تطبيقها مباشرة في التلاوة.',
      en: 'For those who already read the Quran: the rules of tajweed one by one, applied straight away in recitation.',
    },
    outcomes: [
      {
        fr: 'Connaître les points d’articulation des lettres',
        ar: 'معرفة مخارج الحروف',
        en: 'Know where each letter is articulated',
      },
      {
        fr: 'Appliquer les règles du noun et du mim',
        ar: 'تطبيق أحكام النون والميم',
        en: 'Apply the rules of noon and meem',
      },
      {
        fr: 'Allonger les voyelles à la bonne mesure',
        ar: 'مدّ الحروف بمقدارها الصحيح',
        en: 'Lengthen vowels by the right measure',
      },
    ],
  },
  {
    subject: 'quran',
    audience: 'adults',
    level: 'intermediate',
    forWhom: { fr: 'Tous niveaux de lecture', ar: 'لكل من يقرأ', en: 'Any reading level' },
    title: { fr: 'Corriger sa récitation', ar: 'تصحيح التلاوة', en: 'Correct your recitation' },
    summary: {
      fr: `Vous récitez déjà${NB}: l’enseignant écoute, repère les erreurs qui reviennent et vous aide à les corriger, sourate après sourate.`,
      ar: 'تتلو بالفعل: يستمع المعلم ويحدد الأخطاء المتكررة ويساعدك على تصحيحها سورة بعد سورة.',
      en: 'You already recite: the teacher listens, spots the mistakes that come back and helps you correct them, surah after surah.',
    },
    outcomes: [
      {
        fr: 'Repérer ses erreurs fréquentes',
        ar: 'معرفة أخطائك المتكررة',
        en: 'Spot your frequent mistakes',
      },
      {
        fr: 'Corriger la prononciation des lettres proches',
        ar: 'تصحيح نطق الحروف المتقاربة',
        en: 'Correct letters that sound alike',
      },
      {
        fr: 'Réciter avec plus d’assurance',
        ar: 'التلاوة بثقة أكبر',
        en: 'Recite with more confidence',
      },
    ],
  },
  {
    subject: 'quran',
    audience: 'adults',
    level: 'intermediate',
    forWhom: { fr: 'Vous lisez couramment', ar: 'لمن يقرأ بطلاقة', en: 'You read fluently' },
    title: {
      fr: 'Mémoriser et réviser le Coran',
      ar: 'حفظ القرآن ومراجعته',
      en: 'Memorise and revise the Quran',
    },
    summary: {
      fr: 'Un plan de mémorisation adapté à votre temps, avec une récitation à chaque séance et une révision régulière de ce qui est acquis.',
      ar: 'خطة حفظ تناسب وقتك، مع تسميع في كل حصة ومراجعة منتظمة لما حفظته.',
      en: 'A memorisation plan that fits your time, with recitation every session and regular revision of what you know.',
    },
    outcomes: [
      {
        fr: 'Suivre un plan de mémorisation réaliste',
        ar: 'السير على خطة حفظ واقعية',
        en: 'Follow a realistic memorisation plan',
      },
      {
        fr: 'Réciter de mémoire à chaque séance',
        ar: 'التسميع في كل حصة',
        en: 'Recite from memory every session',
      },
      {
        fr: 'Garder ce qui est mémorisé grâce à la révision',
        ar: 'تثبيت المحفوظ بالمراجعة',
        en: 'Keep what you memorised through revision',
      },
    ],
  },
  {
    subject: 'arabic',
    audience: 'adults',
    level: 'beginner',
    forWhom: { fr: 'Tous âges, débutants', ar: 'لكل الأعمار', en: 'All ages, beginners' },
    title: {
      fr: 'Lettres, lecture et écriture',
      ar: 'الحروف والقراءة والكتابة',
      en: 'Letters, reading and writing',
    },
    summary: {
      fr: `Les bases de l’arabe écrit${NB}: les lettres et leurs formes, la lecture de mots simples et l’écriture à la main.`,
      ar: 'أساسيات العربية المكتوبة: الحروف وأشكالها، وقراءة الكلمات البسيطة، والكتابة باليد.',
      en: 'The basics of written Arabic: the letters and their forms, reading simple words and handwriting.',
    },
    outcomes: [
      {
        fr: 'Écrire chaque lettre dans ses différentes formes',
        ar: 'كتابة كل حرف بأشكاله المختلفة',
        en: 'Write each letter in its different forms',
      },
      {
        fr: 'Lire des mots et des phrases simples',
        ar: 'قراءة كلمات وجمل بسيطة',
        en: 'Read simple words and sentences',
      },
      { fr: 'Écrire des mots courants', ar: 'كتابة كلمات شائعة', en: 'Write common words' },
    ],
  },
  {
    subject: 'arabic',
    audience: 'adults',
    level: 'beginner',
    forWhom: { fr: 'Vous savez déjà lire', ar: 'لمن يعرف القراءة', en: 'You can already read' },
    title: {
      fr: 'La conversation arabe au quotidien',
      ar: 'المحادثة اليومية بالعربية',
      en: 'Everyday Arabic conversation',
    },
    summary: {
      fr: `Parler arabe dans les situations de tous les jours${NB}: se présenter, demander, comprendre une réponse simple.`,
      ar: 'التحدث بالعربية في مواقف الحياة اليومية: التعريف بنفسك، والسؤال، وفهم الإجابة البسيطة.',
      en: 'Speaking Arabic in everyday situations: introducing yourself, asking, understanding a simple answer.',
    },
    outcomes: [
      {
        fr: 'Se présenter et présenter sa famille',
        ar: 'التعريف بنفسك وبعائلتك',
        en: 'Introduce yourself and your family',
      },
      { fr: 'Poser des questions simples', ar: 'طرح أسئلة بسيطة', en: 'Ask simple questions' },
      {
        fr: 'Comprendre une réponse courte',
        ar: 'فهم إجابة قصيرة',
        en: 'Understand a short answer',
      },
    ],
  },
  {
    subject: 'arabic',
    audience: 'adults',
    level: 'intermediate',
    forWhom: {
      fr: 'Vous lisez et écrivez déjà',
      ar: 'لمن يقرأ ويكتب',
      en: 'You already read and write',
    },
    title: {
      fr: 'La grammaire arabe en pratique',
      ar: 'قواعد العربية بشكل عملي',
      en: 'Arabic grammar in practice',
    },
    summary: {
      fr: 'Les règles de grammaire utiles pour lire et comprendre, expliquées avec des exemples tirés de textes simples.',
      ar: 'قواعد النحو المفيدة للقراءة والفهم، مشروحة بأمثلة من نصوص بسيطة.',
      en: 'The grammar rules that help you read and understand, explained with examples from simple texts.',
    },
    outcomes: [
      {
        fr: 'Reconnaître le nom, le verbe et la particule',
        ar: 'التمييز بين الاسم والفعل والحرف',
        en: 'Tell nouns, verbs and particles apart',
      },
      {
        fr: 'Comprendre l’accord dans la phrase',
        ar: 'فهم المطابقة في الجملة',
        en: 'Understand agreement in a sentence',
      },
      {
        fr: 'Lire un texte court en comprenant sa structure',
        ar: 'قراءة نص قصير مع فهم تركيبه',
        en: 'Read a short text and see its structure',
      },
    ],
  },
  {
    subject: 'quran',
    audience: 'kids',
    level: 'beginner',
    forWhom: {
      fr: 'Avec un parent à proximité',
      ar: 'بوجود أحد الوالدين',
      en: 'With a parent nearby',
    },
    title: {
      fr: 'Coran et arabe pour les enfants',
      ar: 'قرآن وعربي للأطفال',
      en: 'Quran and Arabic for children',
    },
    summary: {
      fr: 'Des séances adaptées à l’âge de l’enfant pour apprendre les lettres, lire et mémoriser de courtes sourates. Le parent reste le contact.',
      ar: 'حصص تناسب سن الطفل لتعلّم الحروف والقراءة وحفظ السور القصيرة. ولي الأمر هو جهة التواصل.',
      en: 'Sessions suited to the child’s age to learn the letters, read and memorise short surahs. The parent stays the contact.',
    },
    outcomes: [
      {
        fr: 'Reconnaître et lire les lettres',
        ar: 'التعرف على الحروف وقراءتها',
        en: 'Recognise and read the letters',
      },
      { fr: 'Lire des mots simples', ar: 'قراءة كلمات بسيطة', en: 'Read simple words' },
      { fr: 'Mémoriser de courtes sourates', ar: 'حفظ سور قصيرة', en: 'Memorise short surahs' },
    ],
  },
]

export const TEACHER = {
  name: '[Nom de l’enseignant]',
  headline: {
    fr: '[Présentation en une phrase]',
    ar: '[تعريف في جملة واحدة]',
    en: '[One-line introduction]',
  },
}

/**
 * 4, 8 and 12 lessons of 60 minutes, named and described as on the home page design; 8 is the
 * recommended one. Price 0 until the client sets it.
 */
export const PACKAGES = [
  {
    lessons: 4,
    name: { fr: `4${NB}séances`, ar: '4 دروس', en: '4 lessons' },
    tagline: { fr: 'Une par semaine', ar: 'درس كل أسبوع', en: 'One a week' },
  },
  {
    lessons: 8,
    highlighted: true,
    name: { fr: `8${NB}séances`, ar: '8 دروس', en: '8 lessons' },
    tagline: {
      fr: 'Deux par semaine, le rythme conseillé',
      ar: 'درسان كل أسبوع، وهو الإيقاع الذي ننصح به',
      en: 'Two a week, the pace we recommend',
    },
  },
  {
    lessons: 12,
    name: { fr: `12${NB}séances`, ar: '12 درسًا', en: '12 lessons' },
    tagline: { fr: 'Trois par semaine', ar: 'ثلاثة دروس كل أسبوع', en: 'Three a week' },
  },
].map((pack, index) => ({
  highlighted: false,
  ...pack,
  order: index + 1,
  // Placeholder validity, one month per 4 lessons: the client sets the real one.
  validityDays: (pack.lessons / 4) * 30,
}))

type FaqSeed = {
  topic: 'general' | 'booking' | 'payment' | 'lessons' | 'kids'
  question: Localized
  answer: Localized
}

export const FAQS: FaqSeed[] = [
  {
    topic: 'lessons',
    question: {
      fr: `Comment se passe une séance${NB}?`,
      ar: 'كيف تتم الحصة؟',
      en: 'How does a lesson work?',
    },
    answer: {
      fr: 'Par appel WhatsApp avec l’enseignant, à l’heure réservée. Il vous appelle sur le numéro donné à la réservation. Vous n’avez besoin de rien d’autre que WhatsApp.',
      ar: 'بمكالمة واتساب مع المعلم في الموعد المحجوز. يتصل بك على الرقم الذي كتبته عند الحجز، ولا تحتاج إلى شيء غير واتساب.',
      en: 'By WhatsApp call with the teacher, at the time you booked. They call the number you gave when booking. You need nothing but WhatsApp.',
    },
  },
  {
    topic: 'general',
    question: {
      fr: `Faut-il savoir lire l’arabe pour commencer${NB}?`,
      ar: 'هل يجب أن أعرف قراءة العربية لأبدأ؟',
      en: 'Do I need to read Arabic to start?',
    },
    answer: {
      fr: `Non. Le cours «${NB}Apprendre à lire le Coran depuis zéro${NB}» commence par les lettres.`,
      ar: 'لا. كورس «تعلّم قراءة القرآن من الصفر» يبدأ من الحروف.',
      en: 'No. The “Learn to read the Quran from scratch” course starts with the letters.',
    },
  },
  {
    topic: 'booking',
    question: {
      fr: `Comment réserver une séance${NB}?`,
      ar: 'كيف أحجز حصة؟',
      en: 'How do I book a lesson?',
    },
    answer: {
      fr: 'Choisissez un cours, puis un créneau libre. La réservation se confirme ensuite par un message WhatsApp où le numéro de réservation est déjà écrit.',
      ar: 'اختر كورسًا ثم موعدًا متاحًا. بعدها يتأكد الحجز برسالة واتساب مكتوب فيها رقم الحجز.',
      en: 'Pick a course, then a free time. The booking is then confirmed by a WhatsApp message with the booking number already written.',
    },
  },
  {
    topic: 'booking',
    question: {
      fr: `Y a-t-il un cours d’essai${NB}?`,
      ar: 'هل توجد حصة تجريبية؟',
      en: 'Is there a trial lesson?',
    },
    answer: {
      fr: `[À confirmer${NB}: durée et prix du cours d’essai.]`,
      ar: '[يُحدَّد لاحقًا: مدة الحصة التجريبية وسعرها.]',
      en: '[To be confirmed: length and price of the trial lesson.]',
    },
  },
  {
    topic: 'payment',
    question: { fr: `Comment payer${NB}?`, ar: 'كيف أدفع؟', en: 'How do I pay?' },
    answer: {
      fr: 'Par virement bancaire. Après votre commande, vous voyez le montant et les coordonnées du virement. Votre séance est confirmée dès que le paiement est vérifié.',
      ar: 'بالتحويل البنكي. بعد الطلب ترى المبلغ وبيانات التحويل، وتتأكد الحصة عند التحقق من الدفع.',
      en: 'By bank transfer. After ordering you see the amount and the transfer details. Your lesson is confirmed once the payment is checked.',
    },
  },
  {
    topic: 'payment',
    question: {
      fr: `Combien coûtent les cours${NB}?`,
      ar: 'كم سعر الحصص؟',
      en: 'How much do lessons cost?',
    },
    answer: {
      fr: `[À confirmer${NB}: prix des forfaits.]`,
      ar: '[يُحدَّد لاحقًا: أسعار الباقات.]',
      en: '[To be confirmed: package prices.]',
    },
  },
  {
    topic: 'lessons',
    question: {
      fr: `Que se passe-t-il si je dois annuler ou déplacer une séance${NB}?`,
      ar: 'ماذا لو احتجت إلى إلغاء حصة أو تأجيلها؟',
      en: 'What if I need to cancel or move a lesson?',
    },
    answer: {
      fr: `[À confirmer${NB}: délai pour annuler ou déplacer une séance sans la perdre.]`,
      ar: '[يُحدَّد لاحقًا: المدة المسموحة للإلغاء أو التأجيل دون خسارة الحصة.]',
      en: '[To be confirmed: how long before a lesson you can cancel or move it without losing it.]',
    },
  },
  {
    topic: 'kids',
    question: {
      fr: `À partir de quel âge un enfant peut-il commencer${NB}?`,
      ar: 'من أي سن يمكن للطفل أن يبدأ؟',
      en: 'From what age can a child start?',
    },
    answer: {
      fr: '[À confirmer par l’enseignant.]',
      ar: '[يحدده المعلم لاحقًا.]',
      en: '[To be confirmed by the teacher.]',
    },
  },
  {
    topic: 'kids',
    question: {
      fr: `Qui est en contact avec l’enseignant pour un enfant${NB}?`,
      ar: 'من يتواصل مع المعلم في حالة الطفل؟',
      en: 'Who is in touch with the teacher for a child?',
    },
    answer: {
      fr: 'Le parent. La réservation, le numéro WhatsApp et les messages restent au nom du parent, et seul le prénom de l’enfant est demandé.',
      ar: 'ولي الأمر. الحجز ورقم واتساب والرسائل باسم ولي الأمر، ولا نطلب عن الطفل غير اسمه الأول.',
      en: 'The parent. The booking, the WhatsApp number and the messages stay in the parent’s name, and only the child’s first name is asked.',
    },
  },
  {
    topic: 'general',
    question: {
      fr: `Les cours sont-ils en français${NB}?`,
      ar: 'هل الشرح بالفرنسية؟',
      en: 'Are lessons in French?',
    },
    answer: {
      fr: `Oui, les explications se font en français. [À confirmer${NB}: autres langues possibles.]`,
      ar: 'نعم، الشرح بالفرنسية. [يُحدَّد لاحقًا: لغات أخرى ممكنة.]',
      en: 'Yes, explanations are in French. [To be confirmed: other possible languages.]',
    },
  },
]

type PostSeed = {
  category: 'quran' | 'arabic' | 'kids' | 'method'
  title: Localized
  sections: Localized[]
}

export const POST_EXCERPT: Localized = {
  fr: '[Résumé de l’article à écrire.]',
  ar: '[ملخص المقال يُكتب لاحقًا.]',
  en: '[Article summary to write.]',
}

export const POST_SECTION_TEXT: Localized = {
  fr: '[À écrire.]',
  ar: '[يُكتب لاحقًا.]',
  en: '[To write.]',
}

/** Titles and outline only: the articles are written in plan 30. */
export const POSTS: PostSeed[] = [
  {
    category: 'quran',
    title: {
      fr: `Comment apprendre à lire le Coran quand on part de zéro${NB}?`,
      ar: 'كيف تتعلم قراءة القرآن من الصفر؟',
      en: 'How to learn to read the Quran from scratch',
    },
    sections: [
      { fr: 'Par où commencer', ar: 'من أين تبدأ', en: 'Where to start' },
      { fr: 'Les lettres et les voyelles', ar: 'الحروف والحركات', en: 'Letters and vowels' },
      { fr: 'Combien de temps prévoir', ar: 'كم من الوقت تحتاج', en: 'How much time to plan' },
      {
        fr: 'Avancer avec un enseignant',
        ar: 'التقدم مع معلم',
        en: 'Making progress with a teacher',
      },
    ],
  },
  {
    category: 'quran',
    title: {
      fr: 'Les points d’articulation des lettres arabes expliqués simplement',
      ar: 'مخارج الحروف العربية بشرح بسيط',
      en: 'Where Arabic letters are pronounced, explained simply',
    },
    sections: [
      {
        fr: `Qu’est-ce qu’un point d’articulation${NB}?`,
        ar: 'ما مخرج الحرف؟',
        en: 'What is a point of articulation?',
      },
      {
        fr: 'Les grandes zones de la bouche',
        ar: 'المناطق الكبرى في الفم',
        en: 'The main areas of the mouth',
      },
      {
        fr: 'Les lettres qui se ressemblent',
        ar: 'الحروف المتشابهة',
        en: 'Letters that sound alike',
      },
      { fr: 'S’entraîner chaque jour', ar: 'التدرّب كل يوم', en: 'Practising every day' },
    ],
  },
  {
    category: 'kids',
    title: {
      fr: 'Aider son enfant à apprendre l’arabe à la maison',
      ar: 'كيف تساعد طفلك على تعلّم العربية في البيت',
      en: 'Helping your child learn Arabic at home',
    },
    sections: [
      { fr: 'Des séances courtes', ar: 'حصص قصيرة', en: 'Short sessions' },
      {
        fr: 'Un moment fixe dans la semaine',
        ar: 'موعد ثابت في الأسبوع',
        en: 'A fixed time in the week',
      },
      { fr: 'Le rôle du parent', ar: 'دور ولي الأمر', en: 'The parent’s role' },
      { fr: 'Suivre les progrès', ar: 'متابعة التقدم', en: 'Following progress' },
    ],
  },
]

/** A demo week for the teacher, in their time zone. */
export const AVAILABILITY = [
  ...(['mon', 'tue', 'wed', 'thu', 'fri'] as const).map((weekday) => ({
    weekday,
    startTime: '17:00',
    endTime: '20:00',
  })),
  { weekday: 'sat' as const, startTime: '10:00', endTime: '13:00' },
]

/**
 * First drafts of the nine WhatsApp messages (plan 24 refines them). Variables: {prenom},
 * {date}, {heure}, {ville}, {reference}, {minutes}, {cours}. No IBAN, password or child detail.
 */
export const WHATSAPP_TEXTS: Record<WhatsAppTemplate, Localized> = {
  trialBooking: {
    fr: 'Bonjour, je confirme mon cours d’essai du {date} à {heure}. Référence {reference}.',
    ar: 'السلام عليكم، أؤكد درسي التجريبي يوم {date} الساعة {heure}. رقم الحجز {reference}.',
    en: 'Hello, I confirm my trial lesson on {date} at {heure}. Reference {reference}.',
  },
  paymentConfirmed: {
    fr: 'Bonjour {prenom}, votre paiement pour la commande {reference} est bien reçu. Vos {minutes}\u00a0minutes de cours sont disponibles dans votre espace.',
    ar: 'السلام عليكم {prenom}، وصلنا دفعك للطلب {reference}. دقائقك ({minutes} دقيقة) متاحة الآن في حسابك.',
    en: 'Hello {prenom}, we have received your payment for order {reference}. Your {minutes} minutes of lessons are now in your account.',
  },
  reminder: {
    fr: `Bonjour {prenom}, petit rappel${NB}: votre cours est demain, {date} à {heure}, heure de {ville}. L’enseignant vous appellera sur WhatsApp à cette heure-là.`,
    ar: 'السلام عليكم {prenom}، تذكير بحصتك غدًا {date} الساعة {heure} بتوقيت {ville}. سيتصل بك المعلم على واتساب في هذا الموعد.',
    en: 'Hello {prenom}, a reminder: your lesson is tomorrow, {date} at {heure}, {ville} time. The teacher will call you on WhatsApp at that time.',
  },
  callingNow: {
    fr: 'Bonjour {prenom}, j’essaie de vous appeler pour votre cours de {heure}. Je réessaie dans quelques minutes.',
    ar: 'السلام عليكم {prenom}، أحاول الاتصال بك لحصة الساعة {heure}. سأعاود الاتصال بعد دقائق.',
    en: 'Hello {prenom}, I am trying to call you for your {heure} lesson. I will try again in a few minutes.',
  },
  rescheduled: {
    fr: 'Bonjour {prenom}, votre cours est déplacé au {date} à {heure}, heure de {ville}. Référence {reference}.',
    ar: 'السلام عليكم {prenom}، نُقلت حصتك إلى يوم {date} الساعة {heure} بتوقيت {ville}. رقم الحجز {reference}.',
    en: 'Hello {prenom}, your lesson has moved to {date} at {heure}, {ville} time. Reference {reference}.',
  },
  cancelled: {
    fr: 'Bonjour {prenom}, votre cours du {date} à {heure} est annulé. Référence {reference}.',
    ar: 'السلام عليكم {prenom}، أُلغيت حصتك يوم {date} الساعة {heure}. رقم الحجز {reference}.',
    en: 'Hello {prenom}, your lesson on {date} at {heure} is cancelled. Reference {reference}.',
  },
  sessionNotes: {
    fr: `Bonjour {prenom}, le compte rendu du cours du {date} est dans votre espace${NB}: ce qui a été travaillé, les devoirs et le prochain objectif.`,
    ar: 'السلام عليكم {prenom}، ملخص حصة {date} موجود في حسابك: ما تم في الحصة والواجب والهدف القادم.',
    en: 'Hello {prenom}, the notes from your {date} lesson are in your account: what was covered, homework and the next goal.',
  },
  lowCredit: {
    fr: 'Bonjour {prenom}, il vous reste {minutes}\u00a0minutes de cours, valables jusqu’au {date}.',
    ar: 'السلام عليكم {prenom}، باقي لك {minutes} دقيقة من الحصص، صالحة حتى {date}.',
    en: 'Hello {prenom}, you have {minutes} minutes of lessons left, valid until {date}.',
  },
  groupSeat: {
    fr: `Bonjour {prenom}, une place s’est libérée dans le groupe «${NB}{cours}${NB}». Elle vous est réservée pendant 24${NB}heures${NB}: répondez à ce message pour la prendre.`,
    ar: 'السلام عليكم {prenom}، توفّر مكان في مجموعة «{cours}». المكان محجوز لك 24 ساعة: رُدّ على هذه الرسالة لتأخذه.',
    en: 'Hello {prenom}, a seat is free in the “{cours}” group. It is held for you for 24 hours: reply to this message to take it.',
  },
}

/** Demo accounts, made only when SEED_DEMO_PASSWORD is set. */
export const DEMO_ACCOUNTS = [
  { email: 'demo-staff@example.com', name: 'Démo équipe', role: 'staff' },
  { email: 'demo-teacher@example.com', name: 'Démo enseignant', role: 'teacher' },
  { email: 'demo-customer@example.com', name: 'Démo parent', role: 'customer' },
] as const

export const DEMO_STUDENTS = [
  { displayName: 'Démo adulte', isChild: false },
  { displayName: 'Démo enfant', isChild: true, birthYear: 2017 },
] as const
