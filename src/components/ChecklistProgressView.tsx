import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Circle,
  Clock,
  Flame,
  Play,
  TrendingUp,
} from 'lucide-react';
import { getSubjectMeta, SUBJECTS } from '../data/subjects';
import type {
  ChecklistStatus,
  ChildProfile,
  QuizSet,
  SubjectId,
} from '../types/domain';

interface ChecklistProgressViewProps {
  child: ChildProfile;
  quizzes: QuizSet[];
  onToggleStatus: (quizId: string, nextStatus: ChecklistStatus) => void;
  onOpenQuizTab: () => void;
}

export function ChecklistProgressView({
  child,
  quizzes,
  onToggleStatus,
  onOpenQuizTab,
}: ChecklistProgressViewProps) {
  const [statusFilter, setStatusFilter] = useState<'semua' | ChecklistStatus>('semua');
  const [subjectFilter, setSubjectFilter] = useState<'semua' | SubjectId>('semua');

  const stats = useMemo(() => {
    const total = quizzes.length;
    const completed = quizzes.filter((q) => q.status === 'selesai').length;
    const inProgress = quizzes.filter((q) => q.status === 'sedang').length;
    const scores = quizzes.flatMap((q) => q.attempts.map((a) => a.score));
    const avgScore =
      scores.length > 0 ? Math.round(scores.reduce((acc, s) => acc + s, 0) / scores.length) : 0;
    const pct = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, inProgress, avgScore, pct };
  }, [quizzes]);

  const filteredQuizzes = useMemo(() => {
    return quizzes.filter((q) => {
      if (statusFilter !== 'semua' && q.status !== statusFilter) return false;
      if (subjectFilter !== 'semua' && q.subjectId !== subjectFilter) return false;
      return true;
    });
  }, [quizzes, statusFilter, subjectFilter]);

  const cycleStatus = (current: ChecklistStatus): ChecklistStatus => {
    if (current === 'belum') return 'sedang';
    if (current === 'sedang') return 'selesai';
    return 'belum';
  };

  // 20-cell accessible waffle grid (5% per cell) per UI/UX Pro Max Charts guideline
  const filledCells = Math.round((stats.pct / 100) * 20);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="font-heading text-2xl font-bold text-slate-900">
          Ceklis & Progres Belajar {child.nickname}
        </h1>
        <p className="text-sm text-slate-600">
          Pantau set latihan yang sudah tuntas, rata-rata nilai, dan runtun hari belajar.
        </p>
      </div>

      {/* KPI Cards (F-43) */}
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="clay-card flex items-center gap-3.5 p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600">Latihan Selesai</p>
            <p className="font-heading text-2xl font-bold text-slate-900 tabular-nums">
              {stats.completed} / {stats.total}
            </p>
          </div>
        </div>

        <div className="clay-card flex items-center gap-3.5 p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-blue-100 text-blue-700">
            <TrendingUp size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-slate-600">Rata-rata Skor</p>
            <p className="font-heading text-2xl font-bold text-slate-900 tabular-nums">
              {stats.avgScore > 0 ? `${stats.avgScore}%` : 'Belum ada'}
            </p>
          </div>
        </div>

        <div className="clay-card flex items-center gap-3.5 border-amber-200 bg-amber-50/40 p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-200 text-amber-800">
            <Flame size={24} />
          </div>
          <div>
            <p className="text-xs font-bold text-amber-900">Runtun Belajar</p>
            <p className="font-heading text-2xl font-bold text-slate-900 tabular-nums">
              {child.streakDays} Hari
            </p>
          </div>
        </div>
      </div>

      {/* Accessible Waffle Progress Overview */}
      <section
        className="clay-card p-5"
        aria-label={`Ringkasan ketuntasan latihan: ${stats.pct}% selesai (${stats.completed} dari ${stats.total} set soal)`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award size={20} className="text-blue-600" />
            <h2 className="font-heading text-lg font-bold text-slate-900">
              Ketuntasan Latihan ({stats.pct}%)
            </h2>
          </div>
          <div className="flex flex-wrap gap-3 text-xs font-bold text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-emerald-600" aria-hidden="true" /> Selesai (
              {stats.completed})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-amber-400" aria-hidden="true" /> Sedang (
              {stats.inProgress})
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-sm bg-slate-200" aria-hidden="true" /> Belum (
              {Math.max(0, stats.total - stats.completed - stats.inProgress)})
            </span>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-10 gap-1.5 sm:grid-cols-20" aria-hidden="true">
          {Array.from({ length: 20 }).map((_, idx) => (
            <div
              key={idx}
              className={`h-5 rounded-md border transition-colors ${
                idx < filledCells
                  ? 'border-emerald-700 bg-emerald-500'
                  : 'border-slate-200 bg-slate-100'
              }`}
            />
          ))}
        </div>
      </section>

      {/* Filters (F-42) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'semua', label: 'Semua' },
              { id: 'belum', label: 'Belum' },
              { id: 'sedang', label: 'Sedang' },
              { id: 'selesai', label: 'Selesai' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[42px] rounded-full border-2 px-4 text-xs font-bold transition-colors ${
                statusFilter === f.id
                  ? 'border-blue-600 bg-blue-600 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div>
          <label htmlFor="checklist-subject-filter" className="sr-only">
            Filter Mata Pelajaran
          </label>
          <select
            id="checklist-subject-filter"
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value as 'semua' | SubjectId)}
            className="min-h-[42px] rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-bold text-slate-800"
          >
            <option value="semua">Semua Mapel</option>
            {SUBJECTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Checklist Rows (F-40, F-41) */}
      {filteredQuizzes.length === 0 ? (
        <div className="clay-card p-6 text-center text-sm text-slate-600">
          Tidak ada daftar latihan pada filter ini.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuizzes.map((quiz) => {
            const subject = getSubjectMeta(quiz.subjectId);
            const lastAttempt = quiz.attempts[quiz.attempts.length - 1];
            return (
              <div
                key={quiz.id}
                className="clay-card flex flex-wrap items-center justify-between gap-3 p-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onToggleStatus(quiz.id, cycleStatus(quiz.status))}
                    aria-label={`Ubah status ${quiz.title}, saat ini ${quiz.status}`}
                    className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border-2 border-slate-200 bg-white transition-colors hover:border-blue-400"
                  >
                    {quiz.status === 'selesai' ? (
                      <CheckCircle2 size={24} className="text-emerald-600" />
                    ) : quiz.status === 'sedang' ? (
                      <Clock size={24} className="text-amber-600" />
                    ) : (
                      <Circle size={24} className="text-slate-400" />
                    )}
                  </button>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
                      >
                        {subject.shortName}
                      </span>
                      <span className="text-xs font-bold capitalize text-slate-600">
                        Status:{' '}
                        {quiz.status === 'selesai'
                          ? 'Selesai'
                          : quiz.status === 'sedang'
                            ? 'Sedang dikerjakan'
                            : 'Belum dikerjakan'}
                      </span>
                    </div>
                    <p
                      className={`mt-1 font-heading text-base font-bold ${
                        quiz.status === 'selesai'
                          ? 'text-slate-600 line-through decoration-emerald-500 decoration-2'
                          : 'text-slate-900'
                      }`}
                    >
                      {quiz.title}
                    </p>
                    {lastAttempt && (
                      <p className="text-xs font-semibold text-emerald-800">
                        Nilai terakhir: {lastAttempt.score}/100 ({lastAttempt.correctCount}/
                        {lastAttempt.totalCount} benar)
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onToggleStatus(quiz.id, cycleStatus(quiz.status))}
                    className="clay-btn-secondary min-h-[42px] px-3 text-xs font-bold"
                  >
                    Ubah Ceklis
                  </button>
                  <button
                    type="button"
                    onClick={onOpenQuizTab}
                    className="clay-btn-primary inline-flex min-h-[42px] items-center gap-1.5 px-3.5 text-xs font-bold"
                  >
                    <Play size={14} /> Buka
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
