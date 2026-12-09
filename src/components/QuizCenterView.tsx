import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Edit3,
  FileDown,
  HelpCircle,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  XCircle,
} from 'lucide-react';
import { getSubjectMeta } from '../data/subjects';
import { generateQuizQuestions } from '../services/aiEngine';
import { exportQuizToPdf } from '../services/exportService';
import type {
  AppMode,
  ChildProfile,
  DifficultyLevel,
  MaterialItem,
  QuestionType,
  QuizAttempt,
  QuizQuestion,
  QuizSet,
} from '../types/domain';
import { Modal } from './Modal';

interface QuizCenterViewProps {
  child: ChildProfile;
  mode: AppMode;
  materials: MaterialItem[];
  quizzes: QuizSet[];
  preselectedMaterial: MaterialItem | null;
  onClearPreselectedMaterial: () => void;
  onAddQuiz: (quiz: QuizSet) => void;
  onUpdateQuiz: (quiz: QuizSet) => void;
  onRecordAttempt: (quizId: string, attempt: QuizAttempt) => void;
  onNotify: (msg: string) => void;
}

const TYPE_LABELS: Record<QuestionType, string> = {
  pg: 'Pilihan Ganda',
  isian: 'Isian Singkat',
  benar_salah: 'Benar / Salah',
  jodohkan: 'Menjodohkan',
};

export function QuizCenterView({
  child,
  mode,
  materials,
  quizzes,
  preselectedMaterial,
  onClearPreselectedMaterial,
  onAddQuiz,
  onUpdateQuiz,
  onRecordAttempt,
  onNotify,
}: QuizCenterViewProps) {
  const [activeQuizId, setActiveQuizId] = useState<string | null>(null);
  const [runnerMode, setRunnerMode] = useState<'play' | 'result' | 'edit'>('play');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [matchingState, setMatchingState] = useState<Record<string, Record<string, string>>>({});
  const [selectedLeftPair, setSelectedLeftPair] = useState<Record<string, string | null>>({});

  // Create Quiz modal state
  const [createOpen, setCreateOpen] = useState(Boolean(preselectedMaterial));
  const [selectedMatId, setSelectedMatId] = useState<string>(
    preselectedMaterial?.id || materials[0]?.id || ''
  );
  const [questionCount, setQuestionCount] = useState<5 | 10 | 15 | 20>(5);
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('sedang');
  const [enabledTypes, setEnabledTypes] = useState<QuestionType[]>([
    'pg',
    'isian',
    'benar_salah',
    'jodohkan',
  ]);

  // Question editor state
  const [editingQuestion, setEditingQuestion] = useState<QuizQuestion | null>(null);

  const activeQuiz = useMemo(
    () => quizzes.find((q) => q.id === activeQuizId) || null,
    [quizzes, activeQuizId]
  );

  // Open modal automatically when navigated from SummaryReaderView
  if (preselectedMaterial && !createOpen) {
    setSelectedMatId(preselectedMaterial.id);
    setCreateOpen(true);
  }

  const handleCloseCreate = () => {
    setCreateOpen(false);
    onClearPreselectedMaterial();
  };

  const handleToggleType = (t: QuestionType) => {
    setEnabledTypes((prev) =>
      prev.includes(t) ? (prev.length > 1 ? prev.filter((x) => x !== t) : prev) : [...prev, t]
    );
  };

  const handleCreateQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    const mat = materials.find((m) => m.id === selectedMatId) || materials[0];
    if (!mat) {
      onNotify('Unggah minimal 1 materi ringkasan terlebih dahulu.');
      return;
    }

    const questions = generateQuizQuestions({
      summary: mat.summary,
      subjectId: mat.subjectId,
      grade: child.grade,
      count: questionCount,
      difficulty,
      enabledTypes,
    });

    const newQuiz: QuizSet = {
      id: `quiz-${Date.now()}`,
      materialId: mat.id,
      childId: child.id,
      subjectId: mat.subjectId,
      title: `Latihan: ${mat.title.slice(0, 42)}`,
      difficulty,
      questions,
      status: 'belum',
      attempts: [],
      createdAt: new Date().toISOString(),
    };

    onAddQuiz(newQuiz);
    handleCloseCreate();
    setActiveQuizId(newQuiz.id);
    setRunnerMode('play');
    setAnswers({});
    setMatchingState({});
    onNotify(`Set soal "${newQuiz.title}" (${questions.length} soal) siap dikerjakan!`);
  };

  const startQuiz = (quiz: QuizSet, targetMode: 'play' | 'edit' = 'play') => {
    setActiveQuizId(quiz.id);
    setRunnerMode(targetMode);
    setAnswers({});
    setMatchingState({});
    setSelectedLeftPair({});
  };

  const isQuestionCorrect = (q: QuizQuestion): boolean => {
    if (q.type === 'jodohkan' && q.matchingPairs) {
      const userMap = matchingState[q.id] || {};
      return q.matchingPairs.every((p) => userMap[p.left] === p.right);
    }
    const given = (answers[q.id] || '').trim().toLowerCase();
    const expected = q.correctAnswer.trim().toLowerCase();
    return given === expected;
  };

  const handleSubmitQuiz = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuiz) return;

    const totalCount = activeQuiz.questions.length;
    const correctCount = activeQuiz.questions.filter(isQuestionCorrect).length;
    const score = totalCount > 0 ? Math.round((correctCount / totalCount) * 100) : 0;

    const attempt: QuizAttempt = {
      id: `att-${Date.now()}`,
      completedAt: new Date().toISOString(),
      score,
      correctCount,
      totalCount,
      answers,
    };

    onRecordAttempt(activeQuiz.id, attempt);
    setRunnerMode('result');
    onNotify(`Hebat! ${child.nickname} selesai latihan dengan skor ${score}.`);
  };

  const handleRegenerateQuiz = (quiz: QuizSet) => {
    const mat = materials.find((m) => m.id === quiz.materialId);
    if (!mat) return;
    const freshQuestions = generateQuizQuestions({
      summary: mat.summary,
      subjectId: mat.subjectId,
      grade: child.grade,
      count: quiz.questions.length,
      difficulty: quiz.difficulty,
      enabledTypes: ['pg', 'isian', 'benar_salah', 'jodohkan'],
    });
    const updated: QuizSet = {
      ...quiz,
      questions: freshQuestions,
      status: 'sedang',
    };
    onUpdateQuiz(updated);
    setAnswers({});
    setMatchingState({});
    setRunnerMode('play');
    onNotify('Soal baru berhasil dibuat dari materi yang sama!');
  };

  const handleDeleteQuestion = (quiz: QuizSet, qId: string) => {
    if (quiz.questions.length <= 1) {
      onNotify('Minimal harus ada 1 soal di dalam set latihan.');
      return;
    }
    onUpdateQuiz({
      ...quiz,
      questions: quiz.questions.filter((q) => q.id !== qId),
    });
    onNotify('Soal dihapus dari set latihan.');
  };

  const handleSaveQuestionEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQuiz || !editingQuestion) return;
    onUpdateQuiz({
      ...activeQuiz,
      questions: activeQuiz.questions.map((q) =>
        q.id === editingQuestion.id ? editingQuestion : q
      ),
    });
    setEditingQuestion(null);
    onNotify('Perubahan soal disimpan.');
  };

  if (activeQuiz) {
    const subject = getSubjectMeta(activeQuiz.subjectId);
    const latestAttempt = activeQuiz.attempts[activeQuiz.attempts.length - 1];

    return (
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setActiveQuizId(null)}
            className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-bold"
          >
            <ArrowLeft size={18} /> Daftar Latihan
          </button>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => exportQuizToPdf(activeQuiz, child)}
              className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-3.5 text-sm font-bold"
            >
              <FileDown size={18} /> PDF Soal & Kunci
            </button>
            <button
              type="button"
              onClick={() => handleRegenerateQuiz(activeQuiz)}
              className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-3.5 text-sm font-bold"
            >
              <RefreshCw size={17} /> Soal Baru
            </button>
            {mode === 'parent' && (
              <button
                type="button"
                onClick={() => setRunnerMode(runnerMode === 'edit' ? 'play' : 'edit')}
                className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-1.5 px-3.5 text-sm font-bold"
              >
                <Edit3 size={16} /> {runnerMode === 'edit' ? 'Mode Kerjakan' : 'Edit Soal'}
              </button>
            )}
          </div>
        </div>

        {/* Header Banner */}
        <div className="clay-card p-5">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
            >
              {subject.name}
            </span>
            <span className="rounded-full bg-amber-100 px-3 py-0.5 text-xs font-bold capitalize text-amber-900">
              Tingkat: {activeQuiz.difficulty}
            </span>
            <span className="rounded-full bg-blue-100 px-3 py-0.5 text-xs font-bold text-blue-900 tabular-nums">
              {activeQuiz.questions.length} Soal
            </span>
          </div>
          <h1 className="font-heading mt-2 text-xl font-bold text-slate-900 sm:text-2xl">
            {activeQuiz.title}
          </h1>
        </div>

        {/* Result Summary Banner (F-33) */}
        {runnerMode === 'result' && latestAttempt && (
          <div className="clay-card border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl border-2 border-amber-300 bg-amber-100 text-amber-700">
                  <Award size={32} />
                </div>
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
                    Hasil Latihan {child.nickname}
                  </p>
                  <p className="font-heading text-3xl font-bold text-slate-900 tabular-nums">
                    Skor {latestAttempt.score}
                  </p>
                  <p className="text-sm font-semibold text-slate-700">
                    Benar {latestAttempt.correctCount} dari {latestAttempt.totalCount} soal · Status
                    Ceklis otomatis: <strong>Selesai</strong>
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => startQuiz(activeQuiz, 'play')}
                className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
              >
                <RefreshCw size={18} /> Coba Lagi
              </button>
            </div>
          </div>
        )}

        {/* Question Editor Mode (F-35) */}
        {runnerMode === 'edit' && mode === 'parent' ? (
          <div className="space-y-3">
            {activeQuiz.questions.map((q, idx) => (
              <div key={q.id} className="clay-card flex items-start justify-between gap-3 p-4">
                <div>
                  <span className="text-xs font-extrabold uppercase text-blue-700">
                    Soal {idx + 1} · {TYPE_LABELS[q.type]}
                  </span>
                  <p className="mt-1 font-semibold text-slate-900">{q.prompt}</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    <strong>Kunci:</strong> {q.correctAnswer}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingQuestion(q)}
                    aria-label={`Edit soal ${idx + 1}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-blue-200 bg-blue-50 text-blue-700"
                  >
                    <Edit3 size={17} />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(activeQuiz, q.id)}
                    aria-label={`Hapus soal ${idx + 1}`}
                    className="inline-flex h-11 w-11 items-center justify-center rounded-xl border-2 border-red-200 bg-red-50 text-red-700"
                  >
                    <Trash2 size={17} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <form onSubmit={handleSubmitQuiz} className="space-y-4">
            {activeQuiz.questions.map((q, idx) => {
              const isResult = runnerMode === 'result';
              const correct = isResult ? isQuestionCorrect(q) : false;

              return (
                <section
                  key={q.id}
                  className={`clay-card p-5 ${
                    isResult
                      ? correct
                        ? 'border-emerald-300 bg-emerald-50/30'
                        : 'border-rose-300 bg-rose-50/30'
                      : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-100 px-3 py-1 text-xs font-extrabold text-blue-900">
                      Soal {idx + 1} · {TYPE_LABELS[q.type]}
                    </span>
                    {isResult && (
                      <span
                        className={`inline-flex items-center gap-1 text-xs font-extrabold ${
                          correct ? 'text-emerald-800' : 'text-rose-800'
                        }`}
                      >
                        {correct ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                        {correct ? 'Benar' : 'Perlu Diulang'}
                      </span>
                    )}
                  </div>

                  <p className="mt-3 text-base font-bold leading-relaxed text-slate-900 sm:text-lg">
                    {q.prompt}
                  </p>

                  {/* 1. Pilihan Ganda */}
                  {q.type === 'pg' && q.options && (
                    <div className="mt-3 grid gap-2.5">
                      {q.options.map((opt, oIdx) => {
                        const selected = answers[q.id] === opt;
                        const letters = ['A', 'B', 'C', 'D'];
                        return (
                          <button
                            key={opt}
                            type="button"
                            disabled={isResult}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                            className={`flex min-h-[48px] items-center gap-3 rounded-2xl border-2 px-4 py-2.5 text-left text-sm font-semibold transition-all sm:text-base ${
                              selected
                                ? 'border-blue-600 bg-blue-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/50'
                            }`}
                          >
                            <span
                              className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-extrabold ${
                                selected
                                  ? 'bg-white text-blue-700'
                                  : 'bg-blue-100 text-blue-900'
                              }`}
                            >
                              {letters[oIdx]}
                            </span>
                            <span>{opt}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 2. Benar / Salah */}
                  {q.type === 'benar_salah' && (
                    <div className="mt-3 grid grid-cols-2 gap-3">
                      {['Benar', 'Salah'].map((choice) => {
                        const selected = answers[q.id] === choice;
                        return (
                          <button
                            key={choice}
                            type="button"
                            disabled={isResult}
                            onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: choice }))}
                            className={`min-h-[48px] rounded-2xl border-2 px-4 font-heading text-base font-bold transition-all ${
                              selected
                                ? 'border-blue-600 bg-blue-600 text-white'
                                : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                            }`}
                          >
                            {choice}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 3. Isian Singkat */}
                  {q.type === 'isian' && (
                    <div className="mt-3">
                      <label htmlFor={`isian-${q.id}`} className="sr-only">
                        Jawaban isian singkat soal {idx + 1}
                      </label>
                      <input
                        id={`isian-${q.id}`}
                        type="text"
                        disabled={isResult}
                        value={answers[q.id] || ''}
                        onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
                        placeholder="Ketik jawaban singkat di sini..."
                        className="min-h-[48px] w-full rounded-2xl border-2 border-slate-300 bg-white px-4 text-base font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  )}

                  {/* 4. Menjodohkan (Accessible Tap-to-Pair, zero drag required!) */}
                  {q.type === 'jodohkan' && q.matchingPairs && (
                    <div className="mt-3 space-y-2.5">
                      <p className="text-xs font-semibold text-slate-600">
                        Ketuk istilah di kiri, lalu ketuk pasangan artinya di kanan:
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="space-y-2">
                          {q.matchingPairs.map((pair) => {
                            const isPicked = selectedLeftPair[q.id] === pair.left;
                            const pairedRight = matchingState[q.id]?.[pair.left];
                            return (
                              <button
                                key={pair.id}
                                type="button"
                                disabled={isResult}
                                onClick={() =>
                                  setSelectedLeftPair((prev) => ({
                                    ...prev,
                                    [q.id]: isPicked ? null : pair.left,
                                  }))
                                }
                                className={`flex min-h-[46px] w-full items-center justify-between rounded-xl border-2 px-3.5 py-2 text-left text-sm font-bold ${
                                  isPicked
                                    ? 'border-pink-600 bg-pink-50 text-pink-950'
                                    : pairedRight
                                      ? 'border-blue-400 bg-blue-50 text-blue-950'
                                      : 'border-slate-200 bg-white text-slate-800'
                                }`}
                              >
                                <span>{pair.left}</span>
                                {pairedRight && (
                                  <span className="ml-2 rounded-md bg-blue-600 px-2 py-0.5 text-[11px] text-white">
                                    Dipilih
                                  </span>
                                )}
                              </button>
                            );
                          })}
                        </div>
                        <div className="space-y-2">
                          {[...q.matchingPairs]
                            .sort((a, b) => a.right.localeCompare(b.right))
                            .map((pair) => {
                              const matchedLeft = Object.entries(matchingState[q.id] || {}).find(
                                ([, rightVal]) => rightVal === pair.right
                              )?.[0];
                              return (
                                <button
                                  key={`${pair.id}-r`}
                                  type="button"
                                  disabled={isResult || !selectedLeftPair[q.id]}
                                  onClick={() => {
                                    const leftKey = selectedLeftPair[q.id];
                                    if (!leftKey) return;
                                    setMatchingState((prev) => ({
                                      ...prev,
                                      [q.id]: {
                                        ...(prev[q.id] || {}),
                                        [leftKey]: pair.right,
                                      },
                                    }));
                                    setSelectedLeftPair((prev) => ({ ...prev, [q.id]: null }));
                                  }}
                                  className={`flex min-h-[46px] w-full flex-col items-start justify-center rounded-xl border-2 px-3.5 py-2 text-left text-sm ${
                                    matchedLeft
                                      ? 'border-emerald-400 bg-emerald-50 text-emerald-950'
                                      : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300'
                                  }`}
                                >
                                  <span className="font-semibold">{pair.right}</span>
                                  {matchedLeft && (
                                    <span className="mt-0.5 text-xs font-extrabold text-emerald-800">
                                      Pasangan: {matchedLeft}
                                    </span>
                                  )}
                                </button>
                              );
                            })}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Pembahasan & Kunci saat Result */}
                  {isResult && (
                    <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-3.5 text-sm">
                      <p className="font-bold text-slate-900">
                        Kunci Jawaban:{' '}
                        <span className="text-emerald-700">
                          {q.type === 'jodohkan' && q.matchingPairs
                            ? q.matchingPairs.map((p) => `${p.left} = ${p.right}`).join(' | ')
                            : q.correctAnswer}
                        </span>
                      </p>
                      <p className="mt-1 text-slate-700">{q.explanation}</p>
                    </div>
                  )}
                </section>
              );
            })}

            {runnerMode === 'play' && (
              <div className="sticky bottom-20 z-10 flex justify-end lg:bottom-4">
                <button
                  type="submit"
                  className="clay-btn-primary inline-flex min-h-[52px] items-center gap-2 px-7 font-heading text-base font-bold"
                >
                  <CheckCircle2 size={20} /> Kumpulkan & Lihat Skor
                </button>
              </div>
            )}
          </form>
        )}

        {/* Edit Question Modal */}
        <Modal
          isOpen={Boolean(editingQuestion)}
          onClose={() => setEditingQuestion(null)}
          title="Edit Pertanyaan Latihan"
        >
          {editingQuestion && (
            <form onSubmit={handleSaveQuestionEdit} className="space-y-4">
              <div>
                <label htmlFor="edit-q-prompt" className="mb-1 block text-sm font-bold text-slate-800">
                  Teks Pertanyaan
                </label>
                <textarea
                  id="edit-q-prompt"
                  rows={3}
                  value={editingQuestion.prompt}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, prompt: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-slate-300 p-3 text-base"
                />
              </div>
              {editingQuestion.type !== 'jodohkan' && (
                <div>
                  <label htmlFor="edit-q-ans" className="mb-1 block text-sm font-bold text-slate-800">
                    Kunci Jawaban
                  </label>
                  <input
                    id="edit-q-ans"
                    type="text"
                    value={editingQuestion.correctAnswer}
                    onChange={(e) =>
                      setEditingQuestion({ ...editingQuestion, correctAnswer: e.target.value })
                    }
                    className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 px-3"
                  />
                </div>
              )}
              <div>
                <label htmlFor="edit-q-exp" className="mb-1 block text-sm font-bold text-slate-800">
                  Penjelasan Singkat
                </label>
                <textarea
                  id="edit-q-exp"
                  rows={2}
                  value={editingQuestion.explanation}
                  onChange={(e) =>
                    setEditingQuestion({ ...editingQuestion, explanation: e.target.value })
                  }
                  className="w-full rounded-xl border-2 border-slate-300 p-3 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingQuestion(null)}
                  className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
                >
                  Batal
                </button>
                <button type="submit" className="clay-btn-primary min-h-[44px] px-5 text-sm font-bold">
                  Simpan Soal
                </button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            Latihan Soal {child.nickname}
          </h1>
          <p className="text-sm text-slate-600">
            Pilihan ganda, isian singkat, benar/salah, dan menjodohkan sesuai kelas {child.grade}.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
        >
          <Plus size={18} /> Buat Set Soal Baru
        </button>
      </div>

      {quizzes.length === 0 ? (
        <div className="clay-card p-8 text-center">
          <HelpCircle size={40} className="mx-auto text-blue-500" />
          <h2 className="font-heading mt-3 text-lg font-bold text-slate-900">
            Belum ada soal latihan untuk {child.nickname}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Pilih salah satu ringkasan materi untuk membuat set soal latihan otomatis.
          </p>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="clay-btn-primary mt-4 inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
          >
            <Plus size={18} /> Buat Latihan Pertama
          </button>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {quizzes.map((quiz) => {
            const subject = getSubjectMeta(quiz.subjectId);
            const lastAttempt = quiz.attempts[quiz.attempts.length - 1];
            return (
              <article key={quiz.id} className="clay-card clay-card-interactive flex flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
                    >
                      {subject.name}
                    </span>
                    <span
                      className={`rounded-full px-3 py-0.5 text-xs font-extrabold ${
                        quiz.status === 'selesai'
                          ? 'bg-emerald-100 text-emerald-900'
                          : quiz.status === 'sedang'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {quiz.status === 'selesai'
                        ? 'Selesai'
                        : quiz.status === 'sedang'
                          ? 'Sedang Dikerjakan'
                          : 'Belum Dikerjakan'}
                    </span>
                  </div>

                  <h2 className="font-heading mt-3 text-lg font-bold text-slate-900">
                    {quiz.title}
                  </h2>
                  <p className="mt-1 text-sm text-slate-600 tabular-nums">
                    {quiz.questions.length} soal · Tingkat {quiz.difficulty}
                    {lastAttempt ? ` · Skor terakhir: ${lastAttempt.score}` : ''}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap gap-2 border-t border-blue-50 pt-3">
                  <button
                    type="button"
                    onClick={() => startQuiz(quiz, 'play')}
                    className="clay-btn-primary inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 px-4 text-sm font-bold"
                  >
                    <Play size={16} /> {lastAttempt ? 'Kerjakan Lagi' : 'Mulai Latihan'}
                  </button>
                  <button
                    type="button"
                    onClick={() => exportQuizToPdf(quiz, child)}
                    aria-label={`Ekspor PDF ${quiz.title}`}
                    className="clay-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 px-3.5 text-sm font-bold"
                  >
                    <FileDown size={17} /> PDF
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Create Quiz Modal (F-30, F-31) */}
      <Modal
        isOpen={createOpen}
        onClose={handleCloseCreate}
        title="Buat Soal Latihan dari Ringkasan"
        subtitle={`Atur jumlah, tingkat kesulitan, & jenis soal untuk Kelas ${child.grade}`}
      >
        <form onSubmit={handleCreateQuiz} className="space-y-4">
          <div>
            <label htmlFor="quiz-material-select" className="mb-1 block text-sm font-bold text-slate-800">
              Pilih Materi Sumber
            </label>
            <select
              id="quiz-material-select"
              value={selectedMatId}
              onChange={(e) => setSelectedMatId(e.target.value)}
              className="min-h-[46px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-semibold text-slate-900"
            >
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  [{getSubjectMeta(m.subjectId).shortName}] {m.title}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-sm font-bold text-slate-800">Jumlah Soal</span>
              <div className="grid grid-cols-4 gap-2">
                {([5, 10, 15, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => setQuestionCount(cnt)}
                    className={`min-h-[44px] rounded-xl border-2 font-heading text-sm font-bold ${
                      questionCount === cnt
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {cnt}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="mb-1.5 block text-sm font-bold text-slate-800">Kesulitan</span>
              <div className="grid grid-cols-3 gap-2">
                {(['mudah', 'sedang', 'menantang'] as DifficultyLevel[]).map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setDifficulty(lvl)}
                    className={`min-h-[44px] rounded-xl border-2 px-2 text-xs font-bold capitalize ${
                      difficulty === lvl
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-800'
                    }`}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-bold text-slate-800">Jenis Soal</span>
            <div className="grid grid-cols-2 gap-2">
              {(['pg', 'isian', 'benar_salah', 'jodohkan'] as QuestionType[]).map((t) => {
                const active = enabledTypes.includes(t);
                return (
                  <button
                    key={t}
                    type="button"
                    onClick={() => handleToggleType(t)}
                    className={`flex min-h-[44px] items-center justify-between rounded-xl border-2 px-3 text-sm font-bold ${
                      active
                        ? 'border-blue-600 bg-blue-50 text-blue-950'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    <span>{TYPE_LABELS[t]}</span>
                    {active && <CheckCircle2 size={16} className="text-blue-600" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleCloseCreate}
              className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={materials.length === 0}
              className="clay-btn-primary min-h-[46px] px-5 text-sm font-bold"
            >
              Buat & Mulai Latihan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
