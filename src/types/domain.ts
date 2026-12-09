export type SchoolType = 'SD' | 'MI';
export type GradeLevel = 1 | 2 | 3 | 4 | 5 | 6;
export type GradeBand = '1-2' | '3-4' | '5-6';
export type AppMode = 'parent' | 'kid';
export type NavTab = 'beranda' | 'materi' | 'latihan' | 'ceklis' | 'jadwal';

export type SubjectCategory = 'Umum' | 'Agama Islam';

export type SubjectId =
  | 'matematika'
  | 'ipas'
  | 'bindo'
  | 'ppkn'
  | 'binggris'
  | 'pai'
  | 'akidah'
  | 'fikih'
  | 'quran_hadis'
  | 'ski'
  | 'arab';

export interface SubjectMeta {
  id: SubjectId;
  name: string;
  shortName: string;
  category: SubjectCategory;
  accentBg: string;
  accentText: string;
  accentBorder: string;
}

export type AvatarId = 'rocket' | 'owl' | 'star' | 'compass' | 'book';

export interface ChildProfile {
  id: string;
  nickname: string;
  grade: GradeLevel;
  schoolType: SchoolType;
  avatar: AvatarId;
  streakDays: number;
  lastStudyDate: string; // YYYY-MM-DD
}

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  authProvider: 'email' | 'google';
  parentPin: string; // 4-digit PIN to exit Mode Anak
  groqApiKey?: string;
  syncStatus: 'tersinkron' | 'offline';
  lastSyncAt: string;
}

export interface VocabularyItem {
  term: string;
  meaning: string;
}

export interface VerbatimDalil {
  sourceLabel: string; // e.g. "QS. Al-Maidah: 6" or "Hadis Riwayat Bukhari"
  arabicText: string; // Disalin apa adanya (never paraphrased)
  translation: string;
}

export type SummaryVariant = 'standar' | 'lebih_singkat' | 'lebih_sederhana' | 'tambah_contoh';

export interface SummaryContent {
  intiMateri: string;
  kataPenting: VocabularyItem[];
  poinPenting: string[];
  contohAnalogi: string;
  dalilVerbatim?: VerbatimDalil[];
  variant: SummaryVariant;
  isEditedManually: boolean;
  reportedIssue?: string;
}

export interface MaterialItem {
  id: string;
  childId: string;
  subjectId: SubjectId;
  title: string;
  sourceType: 'foto' | 'pdf' | 'teks';
  pageCount: number;
  ocrText: string;
  gradeBand: GradeBand;
  summary: SummaryContent;
  createdAt: string;
  updatedAt: string;
}

export type QuestionType = 'pg' | 'isian' | 'benar_salah' | 'jodohkan';
export type DifficultyLevel = 'mudah' | 'sedang' | 'menantang';
export type ChecklistStatus = 'belum' | 'sedang' | 'selesai';

export interface MatchingPair {
  id: string;
  left: string;
  right: string;
}

export interface QuizQuestion {
  id: string;
  type: QuestionType;
  prompt: string;
  options?: string[]; // For PG
  correctAnswer: string; // For PG (index or string), Isian, Benar/Salah ("Benar" | "Salah")
  matchingPairs?: MatchingPair[]; // For Menjodohkan
  explanation: string;
}

export interface QuizAttempt {
  id: string;
  completedAt: string;
  score: number; // 0-100
  correctCount: number;
  totalCount: number;
  answers: Record<string, string>;
}

export interface QuizSet {
  id: string;
  materialId: string;
  childId: string;
  subjectId: SubjectId;
  title: string;
  difficulty: DifficultyLevel;
  questions: QuizQuestion[];
  status: ChecklistStatus;
  attempts: QuizAttempt[];
  createdAt: string;
}

export type ReminderOffset = 'H-7' | 'H-3' | 'H-1' | 'Hari-H';

export interface ExamSchedule {
  id: string;
  childId: string;
  subjectId: SubjectId;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string; // HH:mm
  linkedMaterialId?: string;
  notes?: string;
  reminders: ReminderOffset[];
}

export interface NotificationSettings {
  pushEnabled: boolean;
  quietHoursEnabled: boolean;
  quietStart: string; // "21:00"
  quietEnd: string; // "06:00"
  disabledChildIds: string[];
}

export interface AppState {
  isAuthenticated: boolean;
  mode: AppMode;
  account: ParentAccount;
  children: ChildProfile[];
  activeChildId: string;
  materials: MaterialItem[];
  quizzes: QuizSet[];
  exams: ExamSchedule[];
  notifications: NotificationSettings;
}
