import type { SubjectId, SubjectMeta } from '../types/domain';

export const SUBJECTS: SubjectMeta[] = [
  {
    id: 'matematika',
    name: 'Matematika',
    shortName: 'MTK',
    category: 'Umum',
    accentBg: 'bg-blue-100',
    accentText: 'text-blue-800',
    accentBorder: 'border-blue-300',
  },
  {
    id: 'ipas',
    name: 'IPAS / IPA',
    shortName: 'IPAS',
    category: 'Umum',
    accentBg: 'bg-emerald-100',
    accentText: 'text-emerald-800',
    accentBorder: 'border-emerald-300',
  },
  {
    id: 'bindo',
    name: 'Bahasa Indonesia',
    shortName: 'B. Indo',
    category: 'Umum',
    accentBg: 'bg-rose-100',
    accentText: 'text-rose-800',
    accentBorder: 'border-rose-300',
  },
  {
    id: 'ppkn',
    name: 'Pendidikan Pancasila',
    shortName: 'PPKn',
    category: 'Umum',
    accentBg: 'bg-amber-100',
    accentText: 'text-amber-900',
    accentBorder: 'border-amber-300',
  },
  {
    id: 'binggris',
    name: 'Bahasa Inggris',
    shortName: 'B. Ing',
    category: 'Umum',
    accentBg: 'bg-indigo-100',
    accentText: 'text-indigo-800',
    accentBorder: 'border-indigo-300',
  },
  {
    id: 'pai',
    name: 'PAI & Budi Pekerti',
    shortName: 'PAI',
    category: 'Agama Islam',
    accentBg: 'bg-teal-100',
    accentText: 'text-teal-900',
    accentBorder: 'border-teal-300',
  },
  {
    id: 'akidah',
    name: 'Akidah Akhlak',
    shortName: 'Akidah',
    category: 'Agama Islam',
    accentBg: 'bg-cyan-100',
    accentText: 'text-cyan-900',
    accentBorder: 'border-cyan-300',
  },
  {
    id: 'fikih',
    name: 'Fikih',
    shortName: 'Fikih',
    category: 'Agama Islam',
    accentBg: 'bg-lime-100',
    accentText: 'text-lime-900',
    accentBorder: 'border-lime-300',
  },
  {
    id: 'quran_hadis',
    name: "Al-Qur'an Hadis",
    shortName: 'Qurdis',
    category: 'Agama Islam',
    accentBg: 'bg-emerald-100',
    accentText: 'text-emerald-900',
    accentBorder: 'border-emerald-300',
  },
  {
    id: 'ski',
    name: 'SKI / Siroh Nabawiyah',
    shortName: 'SKI',
    category: 'Agama Islam',
    accentBg: 'bg-purple-100',
    accentText: 'text-purple-900',
    accentBorder: 'border-purple-300',
  },
  {
    id: 'arab',
    name: 'Bahasa Arab',
    shortName: 'B. Arab',
    category: 'Agama Islam',
    accentBg: 'bg-orange-100',
    accentText: 'text-orange-900',
    accentBorder: 'border-orange-300',
  },
];

export function getSubjectMeta(id: SubjectId): SubjectMeta {
  return SUBJECTS.find((s) => s.id === id) ?? SUBJECTS[0];
}

export function isIslamicSubject(id: SubjectId): boolean {
  return getSubjectMeta(id).category === 'Agama Islam';
}
