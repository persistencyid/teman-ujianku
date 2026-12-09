import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  Check,
  Edit3,
  FileDown,
  Flag,
  Lightbulb,
  ListChecks,
  Printer,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getSubjectMeta, isIslamicSubject } from '../data/subjects';
import { generateAdaptiveSummary } from '../services/aiEngine';
import { exportSummaryToPdf } from '../services/exportService';
import type {
  AppMode,
  ChildProfile,
  MaterialItem,
  SummaryVariant,
} from '../types/domain';
import { Modal } from './Modal';

interface SummaryReaderViewProps {
  material: MaterialItem;
  child: ChildProfile;
  mode: AppMode;
  groqApiKey?: string;
  isOffline: boolean;
  onBack: () => void;
  onUpdateMaterial: (updated: MaterialItem) => void;
  onCreateQuizFromMaterial: (material: MaterialItem) => void;
  onNotify: (msg: string) => void;
}

const VARIANT_LABELS: Array<{ id: SummaryVariant; label: string }> = [
  { id: 'standar', label: 'Sesuai Kelas' },
  { id: 'lebih_singkat', label: 'Lebih Singkat' },
  { id: 'lebih_sederhana', label: 'Lebih Sederhana' },
  { id: 'tambah_contoh', label: 'Tambah Contoh' },
];

export function SummaryReaderView({
  material,
  child,
  mode,
  groqApiKey,
  isOffline,
  onBack,
  onUpdateMaterial,
  onCreateQuizFromMaterial,
  onNotify,
}: SummaryReaderViewProps) {
  const subject = getSubjectMeta(material.subjectId);
  const islamic = isIslamicSubject(material.subjectId);
  const isLowerGrade = child.grade <= 2 || mode === 'kid';

  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSwitchingVariant, setIsSwitchingVariant] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editInti, setEditInti] = useState(material.summary.intiMateri);
  const [editPoinText, setEditPoinText] = useState(material.summary.poinPenting.join('\n'));
  const [editContoh, setEditContoh] = useState(material.summary.contohAnalogi);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportNote, setReportNote] = useState('');

  useEffect(() => {
    setEditInti(material.summary.intiMateri);
    setEditPoinText(material.summary.poinPenting.join('\n'));
    setEditContoh(material.summary.contohAnalogi);
    return () => {
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [material]);

  const handleSpeakToggle = () => {
    if (!('speechSynthesis' in window)) {
      onNotify('Perangkat ini tidak mendukung pembacaan suara otomatis.');
      return;
    }
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }

    window.speechSynthesis.cancel();
    const script = [
      material.title,
      'Inti materi: ' + material.summary.intiMateri,
      'Poin yang perlu diingat: ' + material.summary.poinPenting.join('. '),
      material.summary.contohAnalogi ? 'Contoh: ' + material.summary.contohAnalogi : '',
    ].join('. ');

    const utterance = new SpeechSynthesisUtterance(script);
    utterance.lang = 'id-ID';
    utterance.rate = child.grade <= 2 ? 0.9 : 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const handleVariantChange = async (variant: SummaryVariant) => {
    if (variant === material.summary.variant) return;
    if (isOffline) {
      onNotify('Variasi ringkasan baru memerlukan koneksi internet.');
      return;
    }
    setIsSwitchingVariant(true);
    const { summary } = await generateAdaptiveSummary({
      ocrText: material.ocrText,
      subjectId: material.subjectId,
      grade: child.grade,
      variant,
      groqApiKey,
    });
    // Preserve verbatim dalil if existing
    const mergedSummary = {
      ...summary,
      dalilVerbatim: material.summary.dalilVerbatim ?? summary.dalilVerbatim,
    };
    onUpdateMaterial({
      ...material,
      summary: mergedSummary,
      updatedAt: new Date().toISOString(),
    });
    setIsSwitchingVariant(false);
    onNotify(`Gaya ringkasan diubah ke "${VARIANT_LABELS.find((v) => v.id === variant)?.label}".`);
  };

  const handleSaveManualEdit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedPoints = editPoinText
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);

    onUpdateMaterial({
      ...material,
      summary: {
        ...material.summary,
        intiMateri: editInti.trim() || material.summary.intiMateri,
        poinPenting: cleanedPoints.length > 0 ? cleanedPoints : material.summary.poinPenting,
        contohAnalogi: editContoh.trim(),
        isEditedManually: true,
      },
      updatedAt: new Date().toISOString(),
    });
    setIsEditing(false);
    onNotify('Perubahan ringkasan berhasil disimpan.');
  };

  const handleSubmitReport = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportNote.trim()) return;
    onUpdateMaterial({
      ...material,
      summary: {
        ...material.summary,
        reportedIssue: reportNote.trim(),
      },
    });
    setReportOpen(false);
    setReportNote('');
    onNotify('Terima kasih! Laporan kekeliruan dicatat untuk ditinjau orang tua.');
  };

  return (
    <div className="space-y-4">
      {/* Top Action Bar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-bold"
        >
          <ArrowLeft size={18} /> Kembali ke Daftar
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSpeakToggle}
            className={`inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 px-4 text-sm font-bold transition-colors ${
              isSpeaking
                ? 'border-pink-500 bg-pink-600 text-white'
                : 'border-blue-200 bg-white text-slate-800 hover:bg-blue-50'
            }`}
          >
            {isSpeaking ? <VolumeX size={18} /> : <Volume2 size={18} />}
            {isSpeaking ? 'Hentikan Suara' : 'Bacakan'}
          </button>

          <button
            type="button"
            onClick={() => exportSummaryToPdf(material, child)}
            className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-3.5 text-sm font-bold"
          >
            <FileDown size={18} /> PDF
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Cetak ringkasan"
            className="clay-btn-secondary inline-flex min-h-[44px] min-w-[44px] items-center justify-center px-3 text-sm font-bold"
          >
            <Printer size={18} />
          </button>
        </div>
      </div>

      {/* Main Summary Header Card */}
      <article className="clay-card p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
          >
            {subject.name}
          </span>
          <span className="inline-flex items-center rounded-full bg-blue-100 px-3 py-1 text-xs font-bold text-blue-900">
            Kelas {child.grade} {child.schoolType}
          </span>
          {material.summary.isEditedManually && (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-bold text-emerald-900">
              <Check size={12} /> Diedit Orang Tua
            </span>
          )}
        </div>

        <h1
          className={`font-heading mt-3 font-bold text-slate-900 ${
            isLowerGrade ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
          }`}
        >
          {material.title}
        </h1>

        {/* AI Transparency Label (F-25) */}
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-950">
          <span className="flex items-center gap-2 font-semibold">
            <AlertTriangle size={16} className="shrink-0 text-amber-700" />
            Ringkasan ini disusun dengan bantuan AI. Selalu cocokkan dengan buku pelajaran sekolah.
          </span>
          {mode === 'parent' && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="no-print inline-flex items-center gap-1 font-bold text-amber-900 underline underline-offset-2 hover:text-amber-700"
            >
              <Flag size={13} /> Laporkan Kekeliruan
            </button>
          )}
        </div>

        {material.summary.reportedIssue && (
          <p className="mt-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-semibold text-red-800">
            Catatan laporan orang tua: "{material.summary.reportedIssue}"
          </p>
        )}

        {/* Variation Selector (F-23) */}
        {mode === 'parent' && (
          <div className="no-print mt-4 flex flex-wrap items-center justify-between gap-2 border-t-2 border-blue-50 pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-slate-600">Sesuaikan gaya:</span>
              {VARIANT_LABELS.map((v) => {
                const active = material.summary.variant === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    disabled={isSwitchingVariant}
                    onClick={() => handleVariantChange(v.id)}
                    className={`min-h-[38px] rounded-full border-2 px-3.5 text-xs font-bold transition-colors ${
                      active
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-blue-50'
                    }`}
                  >
                    {v.label}
                  </button>
                );
              })}
            </div>
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border-2 border-slate-200 bg-white px-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Edit3 size={14} /> {isEditing ? 'Tutup Edit' : 'Edit Manual'}
            </button>
          </div>
        )}
      </article>

      {/* Inline Manual Editor (F-24) */}
      {isEditing && mode === 'parent' ? (
        <form onSubmit={handleSaveManualEdit} className="clay-card space-y-4 p-5">
          <h2 className="font-heading text-lg font-bold text-slate-900">Edit Ringkasan Manual</h2>
          <div>
            <label htmlFor="edit-inti" className="mb-1 block text-sm font-bold text-slate-800">
              Inti Materi
            </label>
            <textarea
              id="edit-inti"
              rows={3}
              value={editInti}
              onChange={(e) => setEditInti(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-base text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="edit-poin" className="mb-1 block text-sm font-bold text-slate-800">
              Poin yang Perlu Diingat (1 baris = 1 poin)
            </label>
            <textarea
              id="edit-poin"
              rows={6}
              value={editPoinText}
              onChange={(e) => setEditPoinText(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-base text-slate-900"
            />
          </div>
          <div>
            <label htmlFor="edit-contoh" className="mb-1 block text-sm font-bold text-slate-800">
              Contoh / Analogi
            </label>
            <textarea
              id="edit-contoh"
              rows={2}
              value={editContoh}
              onChange={(e) => setEditContoh(e.target.value)}
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-base text-slate-900"
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="clay-btn-primary min-h-[44px] px-5 text-sm font-bold">
              Simpan Perubahan
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
            >
              Batal
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-4">
          {/* 1. Inti Materi */}
          <section className="clay-card border-blue-200 bg-gradient-to-br from-blue-50/70 to-white p-5">
            <div className="flex items-center gap-2 text-blue-700">
              <Sparkles size={20} />
              <h2 className="font-heading text-lg font-bold">Inti Materi</h2>
            </div>
            <p
              className={`mt-2 leading-relaxed text-slate-900 ${
                isLowerGrade ? 'text-lg font-semibold' : 'text-base'
              }`}
            >
              {material.summary.intiMateri}
            </p>
          </section>

          {/* 2. Dalil / Ayat / Hadis / Doa Verbatim (F-22) */}
          {islamic && material.summary.dalilVerbatim && material.summary.dalilVerbatim.length > 0 && (
            <section className="clay-card border-emerald-300 bg-emerald-50/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-lg font-bold text-emerald-950">
                  Dalil, Ayat, Hadis & Doa
                </h2>
                <span className="rounded-full border border-emerald-400 bg-white px-3 py-1 text-xs font-extrabold text-emerald-900">
                  Disalin Apa Adanya dari Sumber (Tidak Diubah AI)
                </span>
              </div>

              <div className="mt-3 space-y-3">
                {material.summary.dalilVerbatim.map((d, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border-2 border-emerald-200 bg-white p-4"
                  >
                    <p className="text-xs font-extrabold text-emerald-800">{d.sourceLabel}</p>
                    <p
                      dir="rtl"
                      lang="ar"
                      className="font-arabic mt-2 text-right text-2xl font-semibold text-slate-950 sm:text-3xl"
                    >
                      {d.arabicText}
                    </p>
                    <p className="mt-2.5 border-t border-emerald-100 pt-2 text-sm italic text-slate-700">
                      "{d.translation}"
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 3. Poin yang Perlu Diingat */}
          <section className="clay-card p-5">
            <div className="flex items-center gap-2 text-slate-900">
              <ListChecks size={20} className="text-blue-600" />
              <h2 className="font-heading text-lg font-bold">Poin yang Perlu Diingat</h2>
            </div>
            <ol className="mt-3 space-y-2.5">
              {material.summary.poinPenting.map((point, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 rounded-2xl border border-blue-100 bg-blue-50/40 p-3.5"
                >
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 font-heading text-sm font-bold text-white tabular-nums">
                    {idx + 1}
                  </span>
                  <span
                    className={`leading-relaxed text-slate-900 ${
                      isLowerGrade ? 'text-base sm:text-lg' : 'text-base'
                    }`}
                  >
                    {point}
                  </span>
                </li>
              ))}
            </ol>
          </section>

          {/* 4. Kata Penting (Kamus Mini) */}
          {material.summary.kataPenting.length > 0 && (
            <section className="clay-card p-5">
              <div className="flex items-center gap-2 text-slate-900">
                <BookMarked size={20} className="text-pink-600" />
                <h2 className="font-heading text-lg font-bold">Kata Penting (Kamus Mini)</h2>
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                {material.summary.kataPenting.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-2xl border-2 border-pink-100 bg-pink-50/40 p-3.5"
                  >
                    <p className="font-heading text-base font-bold text-pink-900">{item.term}</p>
                    <p className="mt-1 text-sm text-slate-700">{item.meaning}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* 5. Contoh atau Analogi */}
          {material.summary.contohAnalogi && (
            <section className="clay-card border-amber-200 bg-amber-50/50 p-5">
              <div className="flex items-center gap-2 text-amber-900">
                <Lightbulb size={20} className="text-amber-600" />
                <h2 className="font-heading text-lg font-bold">Contoh & Analogi Mudah</h2>
              </div>
              <p className="mt-2 text-base leading-relaxed text-slate-800">
                {material.summary.contohAnalogi}
              </p>
            </section>
          )}
        </div>
      )}

      {/* Primary Action CTA */}
      <div className="no-print clay-card flex flex-wrap items-center justify-between gap-3 border-blue-300 bg-blue-600 p-4 text-white">
        <div>
          <p className="font-heading text-lg font-bold">Sudah paham ringkasannya?</p>
          <p className="text-sm text-blue-100">
            Uji pemahaman {child.nickname} dengan soal latihan langsung dari materi ini.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onCreateQuizFromMaterial(material)}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-400 px-5 py-2.5 font-heading text-base font-bold text-slate-950 shadow-sm transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          <Sparkles size={18} /> Buat Soal Latihan
        </button>
      </div>

      {/* Report Issue Modal (F-25) */}
      <Modal
        isOpen={reportOpen}
        onClose={() => setReportOpen(false)}
        title="Laporkan Kekeliruan Ringkasan"
        subtitle="Bantu menjaga akurasi materi belajar anak"
      >
        <form onSubmit={handleSubmitReport} className="space-y-4">
          <div>
            <label htmlFor="report-note" className="mb-1 block text-sm font-bold text-slate-800">
              Bagian mana yang kurang tepat atau perlu diperbaiki?
            </label>
            <textarea
              id="report-note"
              rows={4}
              value={reportNote}
              onChange={(e) => setReportNote(e.target.value)}
              placeholder="Contoh: Poin nomor 3 berbeda dengan halaman 45 di buku cetak."
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-base text-slate-900"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setReportOpen(false)}
              className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
            >
              Batal
            </button>
            <button type="submit" className="clay-btn-primary min-h-[44px] px-5 text-sm font-bold">
              Kirim Laporan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
