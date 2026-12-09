import { getSubjectMeta, isIslamicSubject } from '../data/subjects';
import type {
  DifficultyLevel,
  GradeBand,
  GradeLevel,
  QuestionType,
  QuizQuestion,
  SubjectId,
  SummaryContent,
  SummaryVariant,
  VerbatimDalil,
} from '../types/domain';
import { gradeToBand } from './storageService';

/**
 * Extract Arabic lines verbatim so Dalil/Ayat/Hadis/Doa are never paraphrased (F-22).
 */
export function extractArabicDalil(rawText: string): VerbatimDalil[] {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const arabicRegex = /[\u0600-\u06FF]{3,}/;
  const results: VerbatimDalil[] = [];

  lines.forEach((line, idx) => {
    if (arabicRegex.test(line)) {
      const nextLine = lines[idx + 1];
      const hasTranslation = nextLine && !arabicRegex.test(nextLine);
      results.push({
        sourceLabel: 'Kutipan Teks Arab (Disalin Apa Adanya dari Sumber)',
        arabicText: line,
        translation: hasTranslation
          ? nextLine
          : 'Cocokkan terjemahan lengkap dengan buku pelajaran asli.',
      });
    }
  });

  return results;
}

export function suggestTitleFromOcr(ocrText: string, subjectId: SubjectId): string {
  const clean = ocrText.trim();
  if (!clean) {
    return `Ringkasan ${getSubjectMeta(subjectId).name}`;
  }
  const firstSentence = clean.split(/[.\n!?]/)[0]?.trim() || '';
  if (firstSentence.length >= 8 && firstSentence.length <= 68) {
    return firstSentence;
  }
  const words = firstSentence.split(/\s+/).slice(0, 7).join(' ');
  return words ? `${words}...` : `Materi ${getSubjectMeta(subjectId).name}`;
}

function buildLocalSummary(
  ocrText: string,
  subjectId: SubjectId,
  grade: GradeLevel,
  variant: SummaryVariant
): SummaryContent {
  const band: GradeBand = gradeToBand(grade);
  const subject = getSubjectMeta(subjectId);
  const islamic = isIslamicSubject(subjectId);

  const sentences = ocrText
    .replace(/[\u0600-\u06FF]+/g, ' ')
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const maxPoints =
    variant === 'lebih_singkat'
      ? 3
      : band === '1-2'
        ? 5
        : band === '3-4'
          ? 6
          : 8;

  const basePoints =
    sentences.length > 0
      ? sentences.slice(0, maxPoints).map((s) => {
          if (band === '1-2' || variant === 'lebih_sederhana') {
            const shortWords = s.split(/\s+/).slice(0, 14).join(' ');
            return shortWords.endsWith('.') ? shortWords : `${shortWords}.`;
          }
          return s.endsWith('.') ? s : `${s}.`;
        })
      : [
          `Pahami konsep utama pada materi ${subject.name} ini secara bertahap.`,
          'Catat kata-kata baru yang sering muncul pada bagian inti buku.',
          'Ulangi latihan soal agar semakin siap saat ulangan.',
        ];

  const words = ocrText
    .replace(/[^a-zA-Z0-9\u00C0-\u024F\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 6);

  const uniqueTerms = Array.from(new Set(words.map((w) => w.toLowerCase())))
    .slice(0, variant === 'lebih_singkat' ? 2 : 4)
    .map((w) => ({
      term: w.charAt(0).toUpperCase() + w.slice(1),
      meaning: `Istilah penting pada pelajaran ${subject.name} kelas ${grade} yang perlu diingat.`,
    }));

  const intiMateri =
    band === '1-2' || variant === 'lebih_sederhana'
      ? `Materi ${subject.name} kelas ${grade} ini membahas hal-hal dasar dengan kalimat singkat. ${basePoints[0] || ''}`
      : `Ringkasan ${subject.name} (Kelas ${grade}) ini merangkum konsep pokok dari halaman buku yang diunggah agar mudah diulang sebelum ulangan. ${basePoints[0] || ''}`;

  const contohAnalogi =
    variant === 'tambah_contoh'
      ? `Contoh nyata sehari-hari: Ajak anak menemukan benda atau kejadian di rumah yang berkaitan dengan ${subject.name}, lalu ceritakan kembali dengan bahasa sendiri dalam 2 kalimat.`
      : band === '1-2'
        ? `Bayangkan materi ${subject.name} ini seperti bermain balok susun yang rapi langkah demi langkah.`
        : `Hubungkan poin penting di atas dengan kegiatan sehari-hari di rumah atau sekolah agar lebih mudah diingat.`;

  const dalilVerbatim = islamic ? extractArabicDalil(ocrText) : undefined;

  return {
    intiMateri: intiMateri.trim(),
    kataPenting:
      uniqueTerms.length > 0
        ? uniqueTerms
        : [{ term: subject.shortName, meaning: `Materi pokok pelajaran ${subject.name}.` }],
    poinPenting: basePoints,
    contohAnalogi,
    dalilVerbatim: dalilVerbatim && dalilVerbatim.length > 0 ? dalilVerbatim : undefined,
    variant,
    isEditedManually: false,
  };
}

export async function generateAdaptiveSummary(params: {
  ocrText: string;
  subjectId: SubjectId;
  grade: GradeLevel;
  variant?: SummaryVariant;
  groqApiKey?: string;
}): Promise<{ summary: SummaryContent; engineUsed: 'groq' | 'lokal' }> {
  const { ocrText, subjectId, grade, variant = 'standar', groqApiKey } = params;
  const islamic = isIslamicSubject(subjectId);
  const verbatimDalil = islamic ? extractArabicDalil(ocrText) : [];

  if (groqApiKey && groqApiKey.trim().startsWith('gsk_')) {
    try {
      const band = gradeToBand(grade);
      const systemPrompt = `Kamu adalah asisten pendidikan SD/MI Indonesia untuk aplikasi Teman Ujianku.
Target pembaca: Siswa kelas ${grade} (kelompok kelas ${band}).
Aturan ketat:
1. Jangan menambah fakta di luar teks sumber.
2. Untuk kelas 1-2: kalimat sangat pendek, kosakata sehari-hari, maks 5 poin. Kelas 3-4: 5-6 poin, istilah dijelaskan singkat. Kelas 5-6: 6-8 poin terstruktur.
3. Variasi saat ini: ${variant}.
4. JANGAN mengubah, mengarang, atau memparafrasekan teks Arab/ayat/hadis/doa.
5. Jawab HANYA JSON valid dengan struktur:
{"intiMateri":"...","kataPenting":[{"term":"...","meaning":"..."}],"poinPenting":["..."],"contohAnalogi":"..."}`;

      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${groqApiKey.trim()}`,
        },
        body: JSON.stringify({
          model: 'llama-3.1-8b-instant',
          temperature: 0.3,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Ringkas materi mapel ${getSubjectMeta(subjectId).name}:\n\n${ocrText}` },
          ],
        }),
      });

      if (res.ok) {
        const data = await res.json();
        const rawJson = data?.choices?.[0]?.message?.content;
        if (rawJson) {
          const parsed = JSON.parse(rawJson);
          if (parsed.intiMateri && Array.isArray(parsed.poinPenting)) {
            return {
              engineUsed: 'groq',
              summary: {
                intiMateri: String(parsed.intiMateri),
                kataPenting: Array.isArray(parsed.kataPenting) ? parsed.kataPenting.slice(0, 5) : [],
                poinPenting: parsed.poinPenting.map(String).slice(0, 10),
                contohAnalogi: String(parsed.contohAnalogi || ''),
                dalilVerbatim: verbatimDalil.length > 0 ? verbatimDalil : undefined,
                variant,
                isEditedManually: false,
              },
            };
          }
        }
      }
    } catch {
      // Fallback safely to deterministic local engine
    }
  }

  return {
    engineUsed: 'lokal',
    summary: buildLocalSummary(ocrText, subjectId, grade, variant),
  };
}

export function generateQuizQuestions(params: {
  summary: SummaryContent;
  subjectId: SubjectId;
  grade: GradeLevel;
  count: number;
  difficulty: DifficultyLevel;
  enabledTypes: QuestionType[];
}): QuizQuestion[] {
  const { summary, subjectId, count, difficulty, enabledTypes } = params;
  const subject = getSubjectMeta(subjectId);
  const types: QuestionType[] =
    enabledTypes.length > 0 ? enabledTypes : ['pg', 'isian', 'benar_salah', 'jodohkan'];

  const pool: QuizQuestion[] = [];
  const points = summary.poinPenting.length > 0 ? summary.poinPenting : [summary.intiMateri];
  const terms = summary.kataPenting;

  for (let i = 0; i < count; i++) {
    const qType = types[i % types.length];
    const point = points[i % points.length];
    const termItem = terms[i % Math.max(terms.length, 1)];
    const id = `gen-q-${Date.now()}-${i}`;

    if (qType === 'pg') {
      if (termItem) {
        const distractors = terms
          .filter((t) => t.term !== termItem.term)
          .map((t) => t.meaning)
          .slice(0, 2);
        while (distractors.length < 3) {
          distractors.push(
            distractors.length === 0
              ? `Penjelasan singkat tentang materi lain di luar ${termItem.term}`
              : distractors.length === 1
                ? 'Istilah khusus yang bukan merupakan inti bagian ini'
                : 'Contoh kegiatan yang tidak berhubungan dengan bacaan'
          );
        }
        const options = [termItem.meaning, ...distractors].sort((a, b) => a.localeCompare(b));
        pool.push({
          id,
          type: 'pg',
          prompt: `Dalam materi ${subject.name}, apakah arti dari istilah "${termItem.term}"?`,
          options,
          correctAnswer: termItem.meaning,
          explanation: `Sesuai Kamus Mini ringkasan: ${termItem.term} berarti ${termItem.meaning}`,
        });
      } else {
        pool.push({
          id,
          type: 'pg',
          prompt: `Pernyataan manakah yang paling sesuai dengan materi "${subject.name}"?`,
          options: [
            point,
            'Materi ini tidak berkaitan dengan kehidupan sehari-hari.',
            'Semua bagian boleh dibaca tanpa memperhatikan urutan.',
            'Hanya berlaku untuk tingkat SMP/SMA.',
          ],
          correctAnswer: point,
          explanation: `Poin ringkasan menyebutkan: ${point}`,
        });
      }
    } else if (qType === 'isian') {
      const targetTerm = termItem?.term || subject.shortName;
      const clue = termItem?.meaning || point;
      pool.push({
        id,
        type: 'isian',
        prompt: `(${difficulty.toUpperCase()}) Istilah penting dalam ${subject.name} yang berarti "${clue.replace(/\.$/, '')}" adalah ____.`,
        correctAnswer: targetTerm.toLowerCase(),
        explanation: `Jawaban yang tepat adalah "${targetTerm}".`,
      });
    } else if (qType === 'benar_salah') {
      const isTrueCase = i % 2 === 0;
      pool.push({
        id,
        type: 'benar_salah',
        prompt: isTrueCase
          ? `Benar atau Salah: ${point}`
          : `Benar atau Salah: Materi ${subject.name} ini menyatakan bahwa kita tidak perlu mencocokkan ringkasan dengan buku pelajaran.`,
        correctAnswer: isTrueCase ? 'Benar' : 'Salah',
        explanation: isTrueCase
          ? `Benar. Hal ini tercantum jelas pada poin ringkasan materi.`
          : `Salah. Ringkasan selalu perlu dicocokkan dengan buku pelajaran asli.`,
      });
    } else {
      const pairs =
        terms.length >= 2
          ? terms.slice(0, 3).map((t, idx) => ({
              id: `pair-${i}-${idx}`,
              left: t.term,
              right: t.meaning,
            }))
          : [
              { id: `pair-${i}-0`, left: 'Inti Materi', right: summary.intiMateri.slice(0, 56) + '...' },
              { id: `pair-${i}-1`, left: 'Mapel', right: subject.name },
            ];
      pool.push({
        id,
        type: 'jodohkan',
        prompt: `Pasangkan istilah ${subject.name} di sebelah kiri dengan arti yang sesuai di sebelah kanan!`,
        correctAnswer: 'matched',
        matchingPairs: pairs,
        explanation: `Setiap istilah pada kamus mini memiliki pasangan arti yang tepat sesuai ringkasan.`,
      });
    }
  }

  return pool;
}

export const SAMPLE_OCR_PRESETS: Array<{
  label: string;
  subjectId: SubjectId;
  text: string;
}> = [
  {
    label: 'Contoh Foto Buku IPAS (Kelas 4–5): Rantai Makanan',
    subjectId: 'ipas',
    text: 'Rantai makanan adalah peristiwa makan dan dimakan antarmakhluk hidup dengan urutan tertentu. Tumbuhan hijau berperan sebagai produsen karena dapat membuat makanan sendiri melalui fotosintesis. Hewan pemakan tumbuhan disebut konsumen tingkat I (herbivora), seperti belalang dan kelinci. Hewan pemakan konsumen I disebut konsumen tingkat II, seperti katak atau ular. Jamur dan bakteri berperan sebagai pengurai (dekomposer) yang mengembalikan zat hara ke tanah.',
  },
  {
    label: 'Contoh Halaman Fikih / PAI (Ada Teks Arab): Doa Sebelum Belajar',
    subjectId: 'pai',
    text: 'Sebelum memulai pelajaran di sekolah maupun di rumah, seorang muslim dianjurkan membaca doa agar diberi ilmu yang bermanfaat dan kemudahan memahami pelajaran.\nرَبِّ زِدْنِي عِلْمًا وَارْزُقْنِي فَهْمًا\nYa Allah, tambahkanlah kepadaku ilmu dan berilah aku karunia untuk dapat memahaminya.\nAdab menuntut ilmu antara lain berniat ikhlas karena Allah, mendengarkan guru atau orang tua dengan tenang, dan menjaga kebersihan buku.',
  },
  {
    label: 'Contoh Buku Matematika (Kelas 2–3): Pecahan Sederhana',
    subjectId: 'matematika',
    text: 'Pecahan adalah bagian dari satu benda utuh yang dibagi sama besar. Jika satu kue dipotong menjadi 2 bagian sama besar, setiap bagian bernilai setengah atau 1/2. Angka di atas garis disebut pembilang, dan angka di bawah garis disebut penyebut. Jika satu apel dibagi 4 bagian sama besar, satu bagiannya bernilai 1/4.',
  },
];
