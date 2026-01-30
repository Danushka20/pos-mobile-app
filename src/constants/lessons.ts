// Lessons organized by subject
export const LESSONS_BY_SUBJECT: Record<string, string[]> = {
  Mathematics: [
    'Calculus - Derivatives',
    'Calculus - Integrals',
    'Linear Algebra - Matrices',
    'Trigonometry - Identities',
    'Complex Numbers',
    'Algebra - Quadratic Equations',
    'Geometry - Circles',
    'Statistics & Probability',
  ],
  Physics: [
    'Quantum Mechanics',
    'Classical Mechanics',
    'Electromagnetism',
    'Thermodynamics',
    'Waves & Oscillations',
    'Relativity',
    'Nuclear Physics',
    'Optics',
  ],
  Chemistry: [
    'Organic Chemistry - Alkanes',
    'Organic Chemistry - Alkenes',
    'Inorganic Chemistry',
    'Physical Chemistry - Equilibrium',
    'Electrochemistry',
    'Organic Synthesis',
    'Spectroscopy',
    'Acid-Base Chemistry',
  ],
  English: [
    'Grammar - Tenses',
    'Vocabulary Building',
    'Reading Comprehension',
    'Writing Skills',
    'Literature Analysis',
    'Essay Writing',
    'Spoken English',
    'Punctuation & Syntax',
  ],
};

export const SUBJECTS = ['Mathematics', 'Physics', 'Chemistry', 'English'];
export const TYPES = ['Class', 'Self Study', 'Past Paper'];
export const YEARS = Array.from({ length: 26 }, (_, i) => String(2000 + i));
