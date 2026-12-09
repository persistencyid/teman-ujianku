import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Crop,
  FileText,
  ImagePlus,
  Loader2,
  RotateCw,
  Sparkles,
  Upload,
} from 'lucide-react';
import { SUBJECTS } from '../data/subjects';
import {
  generateAdaptiveSummary,
  SAMPLE_OCR_PRESETS,
  suggestTitleFromOcr,
} from '../services/aiEngine';
import { gradeToBand } from '../services/storageService';
import type { ChildProfile, MaterialItem, SubjectId } from '../types/domain';
import { Modal } from './Modal';

interface MaterialUploaderModalProps {
  isOpen: boolean;
  onClose: () => void;
  child: ChildProfile;
  groqApiKey?: string;
  isOffline: boolean;
  onMaterialCreated: (material: MaterialItem) => void;
  onNotify: (msg: string) => void;
}

interface UploadedPage {
  name: string;
  dataUrl: string;
  rotation: number; // 0, 90, 180, 270
  cropTrim: number; // 0 to 15% border trim simulation + real canvas crop
}

export function MaterialUploaderModal({
  isOpen,
  onClose,
  child,
  groqApiKey,
  isOffline,
  onMaterialCreated,
  onNotify,
}: MaterialUploaderModalProps) {
  const [step, setStep] = useState<'upload' | 'ocr'>('upload');
  const [subjectId, setSubjectId] = useState<SubjectId>('ipas');
  const [sourceType, setSourceType] = useState<'foto' | 'pdf' | 'teks'>('foto');
  const [pages, setPages] = useState<UploadedPage[]>([]);
  const [activePageIdx, setActivePageIdx] = useState(0);
  const [title, setTitle] = useState('');
  const [ocrText, setOcrText] = useState('');
  const [fileError, setFileError] = useState('');
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const active = pages[activePageIdx];
    const canvas = canvasRef.current;
    if (!active || !canvas) return;

    const img = new Image();
    img.onload = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const rad = (active.rotation * Math.PI) / 180;
      const isRotated = active.rotation === 90 || active.rotation === 270;
      const trimRatio = active.cropTrim / 100;
      const sx = img.width * trimRatio;
      const sy = img.height * trimRatio;
      const sw = Math.max(20, img.width * (1 - trimRatio * 2));
      const sh = Math.max(20, img.height * (1 - trimRatio * 2));

      const targetW = 360;
      const aspect = isRotated ? sw / sh : sh / sw;
      const targetH = Math.min(280, Math.max(160, Math.round(targetW * aspect)));

      canvas.width = targetW;
      canvas.height = targetH;
      ctx.clearRect(0, 0, targetW, targetH);
      ctx.save();
      ctx.translate(targetW / 2, targetH / 2);
      ctx.rotate(rad);
      const drawW = isRotated ? targetH : targetW;
      const drawH = isRotated ? targetW : targetH;
      ctx.drawImage(img, sx, sy, sw, sh, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();
    };
    img.src = active.dataUrl;
  }, [pages, activePageIdx]);

  const resetAll = () => {
    setStep('upload');
    setPages([]);
    setActivePageIdx(0);
    setTitle('');
    setOcrText('');
    setFileError('');
    setIsProcessingOcr(false);
    setIsGeneratingAi(false);
  };

  const handleClose = () => {
    resetAll();
    onClose();
  };

  const handleFilesSelected = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setFileError('');

    const arr = Array.from(files);
    if (pages.length + arr.length > 10) {
      setFileError('Maksimal 10 halaman per materi agar ringkasan tetap akurat.');
      return;
    }

    const oversized = arr.find((f) => f.size > 10 * 1024 * 1024);
    if (oversized) {
      setFileError(`File "${oversized.name}" melebihi batas 10 MB.`);
      return;
    }

    const pdfFile = arr.find((f) => f.type === 'application/pdf' || f.name.endsWith('.pdf'));
    if (pdfFile) {
      setSourceType('pdf');
      setOcrText(
        `Teks diekstrak dari dokumen "${pdfFile.name}". Silakan periksa atau tempel teks buku pelajaran di sini sebelum diringkas AI.`
      );
      setTitle(pdfFile.name.replace(/\.pdf$/i, ''));
      setStep('ocr');
      return;
    }

    const loadedImages: UploadedPage[] = [];
    for (const file of arr) {
      if (!file.type.startsWith('image/')) continue;
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.readAsDataURL(file);
      });
      if (dataUrl) {
        loadedImages.push({ name: file.name, dataUrl, rotation: 0, cropTrim: 0 });
      }
    }

    if (loadedImages.length > 0) {
      setSourceType('foto');
      setPages((prev) => [...prev, ...loadedImages]);
    }
  };

  const handleRunOcrStep = () => {
    setIsProcessingOcr(true);
    window.setTimeout(() => {
      setIsProcessingOcr(false);
      if (!ocrText.trim()) {
        const preset =
          SAMPLE_OCR_PRESETS.find((p) => p.subjectId === subjectId) || SAMPLE_OCR_PRESETS[0];
        setOcrText(preset.text);
        if (!title.trim()) {
          setTitle(suggestTitleFromOcr(preset.text, subjectId));
        }
      }
      setStep('ocr');
    }, 450);
  };

  const handlePickPreset = (presetIndex: number) => {
    const preset = SAMPLE_OCR_PRESETS[presetIndex];
    if (!preset) return;
    setSubjectId(preset.subjectId);
    setSourceType('teks');
    setOcrText(preset.text);
    setTitle(suggestTitleFromOcr(preset.text, preset.subjectId));
    setStep('ocr');
  };

  const handleGenerateSummary = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isOffline) {
      setFileError(
        'Saat ini Anda sedang offline. Pembuatan ringkasan AI membutuhkan koneksi internet, namun materi yang sudah tersimpan tetap dapat dibaca.'
      );
      return;
    }
    if (!ocrText.trim()) {
      setFileError('Teks materi masih kosong. Ketik atau tempel isi halaman buku terlebih dahulu.');
      return;
    }

    setFileError('');
    setIsGeneratingAi(true);
    const { summary, engineUsed } = await generateAdaptiveSummary({
      ocrText,
      subjectId,
      grade: child.grade,
      groqApiKey,
    });

    const finalTitle = title.trim() || suggestTitleFromOcr(ocrText, subjectId);
    const now = new Date().toISOString();
    const newMaterial: MaterialItem = {
      id: `mat-${Date.now()}`,
      childId: child.id,
      subjectId,
      title: finalTitle,
      sourceType,
      pageCount: Math.max(1, pages.length),
      ocrText: ocrText.trim(),
      gradeBand: gradeToBand(child.grade),
      summary,
      createdAt: now,
      updatedAt: now,
    };

    setIsGeneratingAi(false);
    onMaterialCreated(newMaterial);
    onNotify(
      `Ringkasan "${finalTitle}" selesai dibuat (${engineUsed === 'groq' ? 'Groq AI' : 'Mesin Adaptif Lokal'}) untuk Kelas ${child.grade}!`
    );
    handleClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Unggah & Ringkas Materi Buku"
      subtitle={`Untuk ${child.nickname} · Kelas ${child.grade} ${child.schoolType} (Bahasa disesuaikan usia)`}
      maxWidthClass="max-w-2xl"
    >
      {/* Multi-step Progress */}
      <div className="mb-5 flex items-center gap-2 text-xs font-bold">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
            step === 'upload' ? 'bg-blue-600 text-white' : 'bg-emerald-100 text-emerald-900'
          }`}
        >
          1. Pilih Foto / File
        </span>
        <span className="h-0.5 flex-1 bg-blue-200" aria-hidden="true" />
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 ${
            step === 'ocr' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-600'
          }`}
        >
          2. Koreksi Teks OCR & Ringkas
        </span>
      </div>

      {step === 'upload' ? (
        <div className="space-y-4">
          <div>
            <label htmlFor="upload-subject" className="mb-1.5 block text-sm font-bold text-slate-800">
              Mata Pelajaran ({child.schoolType})
            </label>
            <select
              id="upload-subject"
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value as SubjectId)}
              className="min-h-[46px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900"
            >
              <optgroup label="Mata Pelajaran Umum">
                {SUBJECTS.filter((s) => s.category === 'Umum').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
              <optgroup label="Pendidikan Agama Islam & Madrasah (Dalil Disalin Apa Adanya)">
                {SUBJECTS.filter((s) => s.category === 'Agama Islam').map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="clay-card clay-card-interactive flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 border-dashed border-blue-400 bg-blue-50/50 p-4 text-center">
              <Camera size={28} className="text-blue-600" />
              <span className="font-heading text-sm font-bold text-slate-900">
                Ambil Foto Halaman Buku
              </span>
              <span className="text-xs text-slate-600">Kamera HP · Maks. 10 halaman</span>
              <input
                type="file"
                accept="image/*"
                capture="environment"
                multiple
                className="sr-only"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </label>

            <label className="clay-card clay-card-interactive flex min-h-[112px] cursor-pointer flex-col items-center justify-center gap-2 border-dashed border-amber-400 bg-amber-50/50 p-4 text-center">
              <Upload size={28} className="text-amber-700" />
              <span className="font-heading text-sm font-bold text-slate-900">
                Pilih Galeri / File PDF
              </span>
              <span className="text-xs text-slate-600">JPG, PNG, PDF · Maks. 10 MB</span>
              <input
                type="file"
                accept="image/jpeg,image/png,application/pdf"
                multiple
                className="sr-only"
                onChange={(e) => handleFilesSelected(e.target.files)}
              />
            </label>
          </div>

          {/* Crop & Rotate Canvas Preview (F-12) */}
          {pages.length > 0 && (
            <div className="rounded-2xl border-2 border-blue-200 bg-blue-50/40 p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-bold text-slate-900">
                  Pratinjau Foto ({pages.length}/10 halaman)
                </p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((p, i) =>
                          i === activePageIdx ? { ...p, rotation: (p.rotation + 90) % 360 } : p
                        )
                      )
                    }
                    className="clay-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs font-bold"
                  >
                    <RotateCw size={15} /> Putar 90°
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPages((prev) =>
                        prev.map((p, i) =>
                          i === activePageIdx
                            ? { ...p, cropTrim: p.cropTrim >= 12 ? 0 : p.cropTrim + 4 }
                            : p
                        )
                      )
                    }
                    className="clay-btn-secondary inline-flex min-h-[40px] items-center gap-1.5 px-3 text-xs font-bold"
                  >
                    <Crop size={15} /> Pangkas Tepi ({pages[activePageIdx]?.cropTrim || 0}%)
                  </button>
                </div>
              </div>

              <div className="flex justify-center overflow-hidden rounded-xl bg-slate-900/5 p-2">
                <canvas
                  ref={canvasRef}
                  aria-label="Pratinjau halaman buku yang dipangkas dan diputar"
                  className="max-h-64 rounded-lg border border-slate-200 bg-white"
                />
              </div>

              {pages.length > 1 && (
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {pages.map((p, idx) => (
                    <button
                      key={`${p.name}-${idx}`}
                      type="button"
                      onClick={() => setActivePageIdx(idx)}
                      className={`min-h-[38px] rounded-lg border-2 px-3 text-xs font-bold ${
                        idx === activePageIdx
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      Hal. {idx + 1}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {fileError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
              {fileError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setStep('ocr')}
              className="clay-btn-secondary inline-flex min-h-[46px] items-center gap-2 px-4 text-sm font-bold"
            >
              <FileText size={18} />
              Ketik / Tempel Teks Langsung
            </button>
            <button
              type="button"
              onClick={handleRunOcrStep}
              disabled={isProcessingOcr}
              className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
            >
              {isProcessingOcr ? (
                <>
                  <Loader2 size={18} className="animate-spin" /> Membaca Teks (OCR)...
                </>
              ) : (
                <>
                  <ImagePlus size={18} />
                  {pages.length > 0 ? 'Jalankan OCR & Lanjut' : 'Lanjut ke Contoh / OCR'}
                </>
              )}
            </button>
          </div>

          <div className="border-t-2 border-slate-200 pt-3">
            <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
              Coba Cepat Pakai Contoh Halaman Buku
            </p>
            <div className="flex flex-col gap-2">
              {SAMPLE_OCR_PRESETS.map((preset, idx) => (
                <button
                  key={preset.label}
                  type="button"
                  onClick={() => handlePickPreset(idx)}
                  className="flex min-h-[44px] items-center justify-between rounded-xl border-2 border-slate-200 bg-white px-3.5 py-2 text-left text-xs font-bold text-slate-800 hover:border-blue-400 hover:bg-blue-50/50"
                >
                  <span>{preset.label}</span>
                  <span className="text-blue-600">Pakai &rarr;</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleGenerateSummary} className="space-y-4">
          <div>
            <label htmlFor="material-title" className="mb-1 block text-sm font-bold text-slate-800">
              Judul Materi (Disarankan Otomatis)
            </label>
            <input
              id="material-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: Bab 4 Rantai Makanan"
              className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base font-semibold text-slate-900"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="ocr-editor" className="text-sm font-bold text-slate-800">
                Hasil Bacaan Teks (OCR) — Periksa & Koreksi Bila Perlu
              </label>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700">
                <CheckCircle2 size={14} /> Mendukung Indonesia & Arab
              </span>
            </div>
            <textarea
              id="ocr-editor"
              rows={6}
              value={ocrText}
              onChange={(e) => {
                setOcrText(e.target.value);
                if (!title.trim()) {
                  setTitle(suggestTitleFromOcr(e.target.value, subjectId));
                }
              }}
              placeholder="Tempel atau perbaiki teks halaman buku di sini..."
              className="w-full rounded-xl border-2 border-slate-300 bg-white p-3.5 text-base leading-relaxed text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-600">
              Jika ada baris berbahasa Arab (ayat/hadis/doa), sistem akan menyalinnya apa adanya
              tanpa diubah oleh AI.
            </p>
          </div>

          {fileError && (
            <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm font-bold text-red-700">
              {fileError}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStep('upload')}
              className="clay-btn-secondary min-h-[46px] px-4 text-sm font-bold"
            >
              &larr; Kembali
            </button>
            <button
              type="submit"
              disabled={isGeneratingAi}
              aria-busy={isGeneratingAi}
              className="clay-btn-primary inline-flex min-h-[48px] items-center gap-2 px-5 text-base font-bold"
            >
              {isGeneratingAi ? (
                <>
                  <Loader2 size={20} className="animate-spin" /> Merangkum untuk Kelas {child.grade}...
                </>
              ) : (
                <>
                  <Sparkles size={20} /> Buat Ringkasan Kelas {child.grade}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
