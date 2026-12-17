export type TeacherId = 'gini' | 'gina';

export type CefrLevel = 'A1' | 'A2' | 'B1' | 'B2' | 'C1' | 'C2';

export type TeachingMethodId =
  | 'auto'
  | 'roleplay'
  | 'shadowing'
  | 'chunking'
  | 'i_plus_1';

export type CurriculumBookId =
  | 'auto'
  | 'english_file'
  | 'speakout'
  | 'cutting_edge'
  | 'vocab_in_use';

export interface TeacherProfile {
  id: TeacherId;
  nameKa: string;
  nameEn: string;
  genderLabelKa: string;
  genderLabelEn: string;
  styleKa: string;
  greetingPreviewKa: string;
  portraitUrl: string;
  accentHex: string;
  secondaryHex: string;
}

export interface TranscriptEntry {
  id: string;
  speaker: 'teacher' | 'student';
  text: string;
  isFinal: boolean;
  timestamp: number;
}

export interface KeyPhrase {
  english: string;
  georgian: string;
}

export interface LessonSummary {
  teacherId: TeacherId;
  level: string;
  summaryKa: string;
  keyPhrases: KeyPhrase[];
  encouragementKa: string;
  completedAt: string;
  durationSeconds: number;
}
