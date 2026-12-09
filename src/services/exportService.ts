import type { jsPDF } from 'jspdf';
import { getSubjectMeta } from '../data/subjects';
import type { ChildProfile, ExamSchedule, MaterialItem, QuizSet } from '../types/domain';

function wrapLines(doc: jsPDF, text: string, maxWidth: number): string[] {
  return doc.splitTextToSize(text, maxWidth) as string[];
}

export async function exportSummaryToPdf(material: MaterialItem, child: ChildProfile): Promise<void> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const subject = getSubjectMeta(material.subjectId);
  let y = 18;
  const left = 16;
  const maxWidth = 178;

  const checkPage = (needed = 12) => {
    if (y + needed > 278) {
      doc.addPage();
      y = 18;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.setTextColor(37, 99, 235);
  doc.text('Teman Ujianku — Ringkasan Materi', left, y);
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${child.nickname} (Kelas ${child.grade} ${child.schoolType}) • ${subject.name}`,
    left,
    y
  );
  y += 8;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  const titleLines = wrapLines(doc, material.title, maxWidth);
  doc.text(titleLines, left, y);
  y += titleLines.length * 6 + 4;

  // Inti Materi
  checkPage(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235);
  doc.text('Inti Materi', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  const intiLines = wrapLines(doc, material.summary.intiMateri, maxWidth);
  doc.text(intiLines, left, y);
  y += intiLines.length * 5.2 + 5;

  // Poin Penting
  checkPage(20);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(37, 99, 235);
  doc.text('Poin yang Perlu Diingat', left, y);
  y += 5;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  material.summary.poinPenting.forEach((pt, idx) => {
    const lines = wrapLines(doc, `${idx + 1}. ${pt}`, maxWidth);
    checkPage(lines.length * 5.2 + 2);
    doc.text(lines, left, y);
    y += lines.length * 5.2 + 2;
  });
  y += 3;

  // Kata Penting
  if (material.summary.kataPenting.length > 0) {
    checkPage(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text('Kata Penting (Kamus Mini)', left, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    material.summary.kataPenting.forEach((k) => {
      const lines = wrapLines(doc, `• ${k.term}: ${k.meaning}`, maxWidth);
      checkPage(lines.length * 5 + 2);
      doc.text(lines, left, y);
      y += lines.length * 5 + 1.5;
    });
    y += 3;
  }

  // Contoh / Analogi
  if (material.summary.contohAnalogi) {
    checkPage(18);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(37, 99, 235);
    doc.text('Contoh / Analogi', left, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(15, 23, 42);
    const lines = wrapLines(doc, material.summary.contohAnalogi, maxWidth);
    doc.text(lines, left, y);
    y += lines.length * 5 + 6;
  }

  // Dalil translation note
  if (material.summary.dalilVerbatim && material.summary.dalilVerbatim.length > 0) {
    checkPage(22);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(4, 120, 87);
    doc.text('Catatan Dalil / Kutipan Sumber (Cocokkan Teks Arab dengan Aplikasi/Buku)', left, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    material.summary.dalilVerbatim.forEach((d) => {
      const lines = wrapLines(doc, `${d.sourceLabel}: "${d.translation}"`, maxWidth);
      checkPage(lines.length * 4.8 + 2);
      doc.text(lines, left, y);
      y += lines.length * 4.8 + 2;
    });
    y += 4;
  }

  // Disclaimer footer
  checkPage(14);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Ringkasan ini dibantu AI untuk belajar anak. Selalu cocokkan kembali dengan buku pelajaran sekolah.',
    left,
    285
  );

  doc.save(`Ringkasan-${subject.shortName}-${child.nickname}.pdf`);
}

/**
 * Export Quiz PDF with Lembar Soal & Lembar Kunci Jawaban terpisah (F-34).
 */
export async function exportQuizToPdf(quiz: QuizSet, child: ChildProfile): Promise<void> {
  const { jsPDF: JsPDF } = await import('jspdf');
  const doc = new JsPDF({ unit: 'mm', format: 'a4' });
  const subject = getSubjectMeta(quiz.subjectId);
  const left = 16;
  const maxWidth = 178;
  let y = 18;

  const checkPage = (needed = 14) => {
    if (y + needed > 276) {
      doc.addPage();
      y = 18;
    }
  };

  // --- LEMBAR SOAL ---
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(37, 99, 235);
  doc.text('LEMBAR SOAL LATIHAN — TEMAN UJIANKU', left, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Nama: ${child.nickname}   |   Kelas: ${child.grade} ${child.schoolType}   |   Mapel: ${subject.name}`,
    left,
    y
  );
  y += 5;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  const quizTitleLines = wrapLines(doc, quiz.title, maxWidth);
  doc.text(quizTitleLines, left, y);
  y += quizTitleLines.length * 5.5 + 5;

  quiz.questions.forEach((q, idx) => {
    const qLines = wrapLines(doc, `${idx + 1}. ${q.prompt}`, maxWidth);
    checkPage(qLines.length * 5.2 + 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(qLines, left, y);
    y += qLines.length * 5.2 + 2;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    if (q.type === 'pg' && q.options) {
      const letters = ['A', 'B', 'C', 'D'];
      q.options.forEach((opt, oIdx) => {
        const optLines = wrapLines(doc, `   ${letters[oIdx] || '-'}. ${opt}`, maxWidth);
        checkPage(optLines.length * 4.8 + 1);
        doc.text(optLines, left, y);
        y += optLines.length * 4.8 + 1;
      });
    } else if (q.type === 'benar_salah') {
      doc.text('   [  ] Benar      [  ] Salah', left, y);
      y += 6;
    } else if (q.type === 'isian') {
      doc.text('   Jawaban: ____________________________________________', left, y);
      y += 7;
    } else if (q.type === 'jodohkan' && q.matchingPairs) {
      q.matchingPairs.forEach((pair, pIdx) => {
        const line = wrapLines(
          doc,
          `   ${pIdx + 1}. ${pair.left}   <--->   [   ] ${pair.right}`,
          maxWidth
        );
        checkPage(line.length * 4.8 + 1);
        doc.text(line, left, y);
        y += line.length * 4.8 + 1;
      });
    }
    y += 4;
  });

  // --- LEMBAR KUNCI JAWABAN (SEPARATE PAGE) ---
  doc.addPage();
  y = 18;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(4, 120, 87);
  doc.text('LEMBAR KUNCI JAWABAN & PEMBAHASAN', left, y);
  y += 6;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(`${quiz.title} — Khusus Orang Tua / Koreksi Mandiri`, left, y);
  y += 8;

  quiz.questions.forEach((q, idx) => {
    const answerLabel =
      q.type === 'jodohkan' && q.matchingPairs
        ? q.matchingPairs.map((p) => `${p.left} = ${p.right}`).join('; ')
        : q.correctAnswer;

    const ansLines = wrapLines(doc, `${idx + 1}. Kunci: ${answerLabel}`, maxWidth);
    const expLines = wrapLines(doc, `   Pembahasan: ${q.explanation}`, maxWidth);
    checkPage((ansLines.length + expLines.length) * 5 + 4);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(15, 23, 42);
    doc.text(ansLines, left, y);
    y += ansLines.length * 5;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(71, 85, 105);
    doc.text(expLines, left, y);
    y += expLines.length * 4.8 + 4;
  });

  doc.save(`Latihan-${subject.shortName}-${child.nickname}.pdf`);
}

/**
 * Export Exam Schedule to .ics Calendar File (F-55).
 */
export function exportExamToIcs(exam: ExamSchedule, child: ChildProfile): void {
  const subject = getSubjectMeta(exam.subjectId);
  const dateCompact = exam.date.replace(/-/g, '');
  const timeParts = (exam.time || '07:30').split(':');
  const hh = (timeParts[0] || '07').padStart(2, '0');
  const mm = (timeParts[1] || '30').padStart(2, '0');
  const dtStart = `${dateCompact}T${hh}${mm}00`;
  const endHour = String((Number(hh) + 1) % 24).padStart(2, '0');
  const dtEnd = `${dateCompact}T${endHour}${mm}00`;

  const description = [
    `Anak: ${child.nickname} (Kelas ${child.grade} ${child.schoolType})`,
    `Mapel: ${subject.name}`,
    exam.notes ? `Catatan: ${exam.notes}` : '',
    `Pengingat aktif: ${exam.reminders.join(', ')}`,
  ]
    .filter(Boolean)
    .join('\\n');

  const alarms = exam.reminders
    .map((offset) => {
      const trigger =
        offset === 'H-7'
          ? '-P7D'
          : offset === 'H-3'
            ? '-P3D'
            : offset === 'H-1'
              ? '-P1D'
              : '-PT2H';
      return [
        'BEGIN:VALARM',
        `TRIGGER:${trigger}`,
        'ACTION:DISPLAY',
        `DESCRIPTION:Pengingat ${offset}: ${exam.title} (${child.nickname})`,
        'END:VALARM',
      ].join('\r\n');
    })
    .join('\r\n');

  const icsContent = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Teman Ujianku//PWA v1.0//ID',
    'CALSCALE:GREGORIAN',
    'BEGIN:VEVENT',
    `UID:${exam.id}@temanujianku.id`,
    `DTSTAMP:${dateCompact}T000000Z`,
    `DTSTART:${dtStart}`,
    `DTEND:${dtEnd}`,
    `SUMMARY:[Ulangan ${child.nickname}] ${subject.shortName}: ${exam.title}`,
    `DESCRIPTION:${description}`,
    alarms,
    'END:VEVENT',
    'END:VCALENDAR',
  ].join('\r\n');

  const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Ulangan-${subject.shortName}-${child.nickname}.ics`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
