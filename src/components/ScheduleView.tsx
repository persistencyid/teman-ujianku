import { useState } from 'react';
import {
  Bell,
  BellOff,
  Calendar,
  CalendarPlus,
  Clock,
  Download,
  Moon,
  Plus,
  Trash2,
} from 'lucide-react';
import { getSubjectMeta, SUBJECTS } from '../data/subjects';
import { exportExamToIcs } from '../services/exportService';
import type {
  AppMode,
  ChildProfile,
  ExamSchedule,
  MaterialItem,
  NotificationSettings,
  QuizSet,
  ReminderOffset,
  SubjectId,
} from '../types/domain';
import { Modal } from './Modal';

interface ScheduleViewProps {
  child: ChildProfile;
  mode: AppMode;
  exams: ExamSchedule[];
  materials: MaterialItem[];
  quizzes: QuizSet[];
  notifications: NotificationSettings;
  onAddExam: (exam: ExamSchedule) => void;
  onDeleteExam: (examId: string) => void;
  onUpdateNotifications: (patch: Partial<NotificationSettings>) => void;
  onOpenMaterial: (materialId: string) => void;
  onNotify: (msg: string) => void;
}

const REMINDER_OFFSETS: ReminderOffset[] = ['H-7', 'H-3', 'H-1', 'Hari-H'];

export function daysUntilDate(dateStr: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${dateStr}T00:00:00`);
  return Math.round((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
}

export function ScheduleView({
  child,
  mode,
  exams,
  materials,
  quizzes,
  notifications,
  onAddExam,
  onDeleteExam,
  onUpdateNotifications,
  onOpenMaterial,
  onNotify,
}: ScheduleViewProps) {
  const [addOpen, setAddOpen] = useState(false);
  const [subjectId, setSubjectId] = useState<SubjectId>('matematika');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 4);
    return d.toISOString().slice(0, 10);
  });
  const [time, setTime] = useState('08:00');
  const [linkedMaterialId, setLinkedMaterialId] = useState('');
  const [notes, setNotes] = useState('');
  const [reminders, setReminders] = useState<ReminderOffset[]>(['H-7', 'H-3', 'H-1', 'Hari-H']);
  const [formError, setFormError] = useState('');

  const isChildMuted = notifications.disabledChildIds.includes(child.id);

  const toggleReminderOffset = (offset: ReminderOffset) => {
    setReminders((prev) =>
      prev.includes(offset) ? prev.filter((r) => r !== offset) : [...prev, offset]
    );
  };

  const handleCreateExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Masukkan nama ulangan atau ujian.');
      return;
    }
    const newExam: ExamSchedule = {
      id: `exam-${Date.now()}`,
      childId: child.id,
      subjectId,
      title: title.trim(),
      date,
      time: time || undefined,
      linkedMaterialId: linkedMaterialId || undefined,
      notes: notes.trim() || undefined,
      reminders: reminders.length > 0 ? reminders : ['H-1', 'Hari-H'],
    };
    onAddExam(newExam);
    setAddOpen(false);
    setTitle('');
    setNotes('');
    setFormError('');
    onNotify(`Jadwal "${newExam.title}" ditambahkan dengan pengingat ${newExam.reminders.join(', ')}.`);
  };

  const handleEnablePush = async () => {
    if (!('Notification' in window)) {
      onNotify('Browser ini belum mendukung Web Push. Gunakan Ekspor .ics sebagai cadangan.');
      return;
    }
    try {
      const perm = await Notification.requestPermission();
      if (perm === 'granted') {
        onUpdateNotifications({ pushEnabled: true });
        new Notification(`Pengingat Teman Ujianku Aktif`, {
          body: `Pengingat jadwal ulangan untuk ${child.nickname} siap dikirim (H-7, H-3, H-1 19:00, & Hari-H).`,
          icon: './icon.svg',
        });
        onNotify('Notifikasi Web Push berhasil diaktifkan!');
      } else {
        onUpdateNotifications({ pushEnabled: false });
        onNotify('Izin notifikasi ditolak. Banner pengingat dalam aplikasi tetap aktif.');
      }
    } catch {
      onNotify('Gagal meminta izin notifikasi. Gunakan banner aplikasi atau ekspor .ics.');
    }
  };

  const toggleChildNotification = () => {
    const nextDisabled = isChildMuted
      ? notifications.disabledChildIds.filter((id) => id !== child.id)
      : [...notifications.disabledChildIds, child.id];
    onUpdateNotifications({ disabledChildIds: nextDisabled });
    onNotify(
      isChildMuted
        ? `Notifikasi untuk ${child.nickname} diaktifkan.`
        : `Notifikasi untuk ${child.nickname} dimatikan sementara.`
    );
  };

  const sortedExams = [...exams].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold text-slate-900">
            Jadwal Ulangan & Pengingat
          </h1>
          <p className="text-sm text-slate-600">
            Pengingat otomatis H-7, H-3, H-1 pukul 19.00, dan pagi Hari-H untuk {child.nickname}.
          </p>
        </div>

        {mode === 'parent' && (
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
          >
            <Plus size={18} /> Tambah Jadwal Ulangan
          </button>
        )}
      </div>

      {/* Notification & Quiet Hours Control Card (F-52, F-54, F-55) */}
      {mode === 'parent' && (
        <section className="clay-card border-blue-200 bg-blue-50/50 p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white">
                <Bell size={20} />
              </div>
              <div>
                <h2 className="font-heading text-base font-bold text-slate-900">
                  Pengaturan Notifikasi & Jam Senyap
                </h2>
                <p className="text-xs text-slate-600">
                  Di iOS, pasang PWA ke layar utama dulu untuk Web Push. Tersedia ekspor kalender .ics
                  di tiap jadwal.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleEnablePush}
                className={`min-h-[42px] rounded-xl border-2 px-3.5 text-xs font-bold ${
                  notifications.pushEnabled
                    ? 'border-emerald-500 bg-emerald-100 text-emerald-900'
                    : 'border-blue-600 bg-blue-600 text-white'
                }`}
              >
                {notifications.pushEnabled ? 'Web Push Aktif (Tes)' : 'Aktifkan Web Push'}
              </button>

              <button
                type="button"
                onClick={toggleChildNotification}
                className="clay-btn-secondary inline-flex min-h-[42px] items-center gap-1.5 px-3 text-xs font-bold"
              >
                {isChildMuted ? <BellOff size={15} /> : <Bell size={15} />}
                {isChildMuted ? `Buka Bisu ${child.nickname}` : `Bisukan ${child.nickname}`}
              </button>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-blue-200/70 pt-3 text-xs font-bold text-slate-700">
            <label className="inline-flex cursor-pointer items-center gap-2">
              <input
                type="checkbox"
                checked={notifications.quietHoursEnabled}
                onChange={(e) => onUpdateNotifications({ quietHoursEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 text-blue-600"
              />
              <Moon size={15} className="text-indigo-700" />
              <span>Jam Senyap (Quiet Hours):</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="time"
                aria-label="Jam mulai senyap"
                value={notifications.quietStart}
                onChange={(e) => onUpdateNotifications({ quietStart: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
              />
              <span>s/d</span>
              <input
                type="time"
                aria-label="Jam selesai senyap"
                value={notifications.quietEnd}
                onChange={(e) => onUpdateNotifications({ quietEnd: e.target.value })}
                className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
              />
            </div>
          </div>
        </section>
      )}

      {/* Exam Cards */}
      {sortedExams.length === 0 ? (
        <div className="clay-card p-8 text-center">
          <Calendar size={40} className="mx-auto text-blue-500" />
          <h2 className="font-heading mt-3 text-lg font-bold text-slate-900">
            Belum ada jadwal ulangan untuk {child.nickname}
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tambahkan tanggal ulangan agar pengingat dan saran latihan otomatis muncul.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedExams.map((exam) => {
            const subject = getSubjectMeta(exam.subjectId);
            const diffDays = daysUntilDate(exam.date);
            const linkedMaterial = materials.find((m) => m.id === exam.linkedMaterialId);
            const pendingQuiz = quizzes.find(
              (q) =>
                (q.materialId === exam.linkedMaterialId || q.subjectId === exam.subjectId) &&
                q.status !== 'selesai'
            );

            const countdownLabel =
              diffDays < 0
                ? 'Sudah lewat'
                : diffDays === 0
                  ? 'Hari Ini!'
                  : diffDays === 1
                    ? 'Besok (H-1)'
                    : `H-${diffDays}`;

            return (
              <article key={exam.id} className="clay-card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
                      >
                        {subject.name}
                      </span>
                      <span
                        className={`rounded-full px-3 py-0.5 text-xs font-extrabold tabular-nums ${
                          diffDays <= 1 && diffDays >= 0
                            ? 'bg-pink-600 text-white'
                            : diffDays <= 3 && diffDays >= 0
                              ? 'bg-amber-200 text-amber-950'
                              : 'bg-blue-100 text-blue-900'
                        }`}
                      >
                        {countdownLabel}
                      </span>
                    </div>

                    <h2 className="font-heading text-lg font-bold text-slate-900">{exam.title}</h2>
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-600 tabular-nums">
                      <Clock size={15} /> {exam.date}
                      {exam.time ? ` pukul ${exam.time}` : ''}
                    </p>
                    {exam.notes && <p className="text-sm text-slate-700">{exam.notes}</p>}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        exportExamToIcs(exam, child);
                        onNotify(`File kalender .ics untuk "${exam.title}" diunduh.`);
                      }}
                      className="clay-btn-secondary inline-flex min-h-[42px] items-center gap-1.5 px-3.5 text-xs font-bold"
                    >
                      <Download size={15} /> Ekspor .ics
                    </button>
                    {mode === 'parent' && (
                      <button
                        type="button"
                        onClick={() => onDeleteExam(exam.id)}
                        aria-label={`Hapus jadwal ${exam.title}`}
                        className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Linked suggestion (F-52) */}
                {(linkedMaterial || pendingQuiz) && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/60 px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-amber-950">
                      {pendingQuiz
                        ? `Saran persiapan: Set latihan "${pendingQuiz.title}" belum selesai.`
                        : `Materi terkait: "${linkedMaterial?.title}"`}
                    </span>
                    {linkedMaterial && (
                      <button
                        type="button"
                        onClick={() => onOpenMaterial(linkedMaterial.id)}
                        className="font-extrabold text-blue-700 underline underline-offset-2"
                      >
                        Buka Ringkasan &rarr;
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] font-bold text-slate-600">
                  <span>Pengingat:</span>
                  {exam.reminders.map((r) => (
                    <span key={r} className="rounded-md bg-blue-50 px-2 py-0.5 text-blue-800">
                      {r === 'H-1' ? 'H-1 (19.00)' : r}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add Exam Modal */}
      <Modal
        isOpen={addOpen}
        onClose={() => setAddOpen(false)}
        title="Tambah Jadwal Ulangan"
        subtitle={`Atur jadwal & pengingat otomatis untuk ${child.nickname}`}
      >
        <form onSubmit={handleCreateExam} className="space-y-4">
          <div>
            <label htmlFor="exam-subject" className="mb-1 block text-sm font-bold text-slate-800">
              Mata Pelajaran
            </label>
            <select
              id="exam-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm font-semibold"
            >
              {SUBJECTS.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="exam-title" className="mb-1 block text-sm font-bold text-slate-800">
              Nama Ulangan / Bab <span className="text-red-600">*</span>
            </label>
            <input
              id="exam-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="Contoh: Ulangan Harian Bab 3 Pecahan"
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="exam-date" className="mb-1 block text-sm font-bold text-slate-800">
                Tanggal
              </label>
              <input
                id="exam-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm"
              />
            </div>
            <div>
              <label htmlFor="exam-time" className="mb-1 block text-sm font-bold text-slate-800">
                Jam (Opsional)
              </label>
              <input
                id="exam-time"
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="exam-material" className="mb-1 block text-sm font-bold text-slate-800">
              Tautkan ke Ringkasan Materi (Opsional)
            </label>
            <select
              id="exam-material"
              value={linkedMaterialId}
              onChange={(e) => setLinkedMaterialId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-sm"
            >
              <option value="">-- Tidak ditautkan --</option>
              {materials.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.title}
                </option>
              ))}
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-bold text-slate-800">Jadwal Pengingat</span>
            <div className="flex flex-wrap gap-2">
              {REMINDER_OFFSETS.map((off) => {
                const active = reminders.includes(off);
                return (
                  <button
                    key={off}
                    type="button"
                    onClick={() => toggleReminderOffset(off)}
                    className={`min-h-[40px] rounded-xl border-2 px-3.5 text-xs font-bold ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    {off === 'H-1' ? 'H-1 (19.00)' : off}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label htmlFor="exam-notes" className="mb-1 block text-sm font-bold text-slate-800">
              Catatan Persiapan
            </label>
            <textarea
              id="exam-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Contoh: Hafalkan perkalian 6-9"
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-sm"
            />
          </div>

          {formError && (
            <p role="alert" className="text-sm font-bold text-red-700">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddOpen(false)}
              className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
            >
              Batal
            </button>
            <button
              type="submit"
              className="clay-btn-primary inline-flex min-h-[44px] items-center gap-2 px-5 text-sm font-bold"
            >
              <CalendarPlus size={17} /> Simpan Jadwal
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
