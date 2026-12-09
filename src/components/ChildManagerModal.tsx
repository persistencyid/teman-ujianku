import { useState } from 'react';
import {
  Check,
  KeyRound,
  LogOut,
  Plus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  UserCheck,
} from 'lucide-react';
import type {
  AvatarId,
  ChildProfile,
  GradeLevel,
  ParentAccount,
  SchoolType,
} from '../types/domain';
import { AVATAR_OPTIONS, AvatarBadge } from './AvatarIcon';
import { Modal } from './Modal';

interface ChildManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  account: ParentAccount;
  childrenList: ChildProfile[];
  activeChildId: string;
  onSelectChild: (childId: string) => void;
  onAddChild: (child: Omit<ChildProfile, 'id' | 'streakDays' | 'lastStudyDate'>) => void;
  onRemoveChild: (childId: string) => void;
  onUpdateAccount: (patch: Partial<ParentAccount>) => void;
  onDeleteAllAccount: () => void;
  onRestoreDemo: () => void;
  onNotify: (msg: string) => void;
}

export function ChildManagerModal({
  isOpen,
  onClose,
  account,
  childrenList,
  activeChildId,
  onSelectChild,
  onAddChild,
  onRemoveChild,
  onUpdateAccount,
  onDeleteAllAccount,
  onRestoreDemo,
  onNotify,
}: ChildManagerModalProps) {
  const [tab, setTab] = useState<'anak' | 'akun'>('anak');
  const [nickname, setNickname] = useState('');
  const [grade, setGrade] = useState<GradeLevel>(3);
  const [schoolType, setSchoolType] = useState<SchoolType>('SD');
  const [avatar, setAvatar] = useState<AvatarId>('owl');
  const [formError, setFormError] = useState('');

  const [pinInput, setPinInput] = useState(account.parentPin);
  const [groqKey, setGroqKey] = useState(account.groqApiKey || '');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = nickname.trim();
    if (!cleanName) {
      setFormError('Masukkan nama panggilan anak terlebih dahulu.');
      return;
    }
    if (childrenList.length >= 5) {
      setFormError('Maksimal 5 profil anak per akun orang tua.');
      return;
    }
    onAddChild({ nickname: cleanName, grade, schoolType, avatar });
    setNickname('');
    setFormError('');
    onNotify(`Profil ${cleanName} (Kelas ${grade} ${schoolType}) berhasil ditambahkan.`);
  };

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      onNotify('PIN Orang Tua harus tepat 4 angka.');
      return;
    }
    onUpdateAccount({
      parentPin: cleanPin,
      groqApiKey: groqKey.trim(),
      lastSyncAt: new Date().toISOString(),
    });
    onNotify('Pengaturan akun & PIN Orang Tua disimpan.');
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Profil Anak & Akun Orang Tua"
      subtitle={`Masuk sebagai ${account.name} (${account.email})`}
      maxWidthClass="max-w-2xl"
    >
      <div className="mb-4 flex gap-2 border-b-2 border-blue-100 pb-3">
        <button
          type="button"
          onClick={() => setTab('anak')}
          className={`min-h-[44px] flex-1 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
            tab === 'anak'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-blue-50 text-slate-700 hover:bg-blue-100'
          }`}
        >
          Profil Anak ({childrenList.length}/5)
        </button>
        <button
          type="button"
          onClick={() => setTab('akun')}
          className={`min-h-[44px] flex-1 rounded-xl px-4 py-2 text-sm font-bold transition-colors ${
            tab === 'akun'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'bg-blue-50 text-slate-700 hover:bg-blue-100'
          }`}
        >
          Akun, PIN & AI
        </button>
      </div>

      {tab === 'anak' ? (
        <div className="space-y-5">
          <div className="space-y-2.5">
            {childrenList.map((child) => {
              const isActive = child.id === activeChildId;
              return (
                <div
                  key={child.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 p-3.5 transition-colors ${
                    isActive
                      ? 'border-blue-500 bg-blue-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <AvatarBadge avatar={child.avatar} size="md" />
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-base font-bold text-slate-900">
                          {child.nickname}
                        </span>
                        {isActive && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-xs font-bold text-white">
                            <Check size={12} /> Aktif
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-slate-600">
                        Kelas {child.grade} {child.schoolType} · Runtun {child.streakDays} hari
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isActive && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectChild(child.id);
                          onClose();
                        }}
                        className="clay-btn-secondary min-h-[44px] px-3.5 text-sm font-bold"
                      >
                        Pilih
                      </button>
                    )}
                    {childrenList.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveChild(child.id)}
                        aria-label={`Hapus profil ${child.nickname}`}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border-2 border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {childrenList.length < 5 ? (
            <form
              onSubmit={handleAddSubmit}
              className="rounded-2xl border-2 border-dashed border-blue-300 bg-blue-50/40 p-4"
            >
              <h3 className="font-heading text-base font-bold text-slate-900">
                Tambah Profil Anak Baru
              </h3>
              <p className="mt-0.5 text-xs text-slate-600">
                Data anak disimpan minimal (nama panggilan & kelas saja, tanpa foto wajah).
              </p>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="child-nickname-input"
                    className="mb-1 block text-sm font-bold text-slate-800"
                  >
                    Nama Panggilan <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="child-nickname-input"
                    type="text"
                    value={nickname}
                    onChange={(e) => {
                      setNickname(e.target.value);
                      if (formError) setFormError('');
                    }}
                    placeholder="Contoh: Aisyah"
                    className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label
                      htmlFor="child-grade-select"
                      className="mb-1 block text-sm font-bold text-slate-800"
                    >
                      Kelas
                    </label>
                    <select
                      id="child-grade-select"
                      value={grade}
                      onChange={(e) => setGrade(Number(e.target.value) as GradeLevel)}
                      className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base text-slate-900"
                    >
                      {[1, 2, 3, 4, 5, 6].map((g) => (
                        <option key={g} value={g}>
                          Kelas {g}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="child-school-select"
                      className="mb-1 block text-sm font-bold text-slate-800"
                    >
                      Sekolah
                    </label>
                    <select
                      id="child-school-select"
                      value={schoolType}
                      onChange={(e) => setSchoolType(e.target.value as SchoolType)}
                      className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base text-slate-900"
                    >
                      <option value="SD">SD</option>
                      <option value="MI">MI</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <span className="mb-1.5 block text-sm font-bold text-slate-800">Pilih Ikon Profil</span>
                <div className="flex flex-wrap gap-2">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatar(opt.id)}
                      className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-sm font-bold transition-colors ${
                        avatar === opt.id
                          ? 'border-blue-600 bg-blue-100 text-blue-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <AvatarBadge avatar={opt.id} size="sm" />
                      <span>{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {formError && (
                <p role="alert" className="mt-2 text-sm font-bold text-red-700">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                className="clay-btn-primary mt-4 inline-flex min-h-[46px] items-center gap-2 px-5 py-2 text-sm font-bold"
              >
                <Plus size={18} />
                Simpan Profil Anak
              </button>
            </form>
          ) : (
            <p className="rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-900">
              Batas maksimal 5 profil anak telah tercapai.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3.5">
            <div className="flex items-center gap-2.5 text-emerald-950">
              <UserCheck size={20} className="text-emerald-700" />
              <div className="text-sm">
                <p className="font-bold">Sinkronisasi Perangkat Aktif</p>
                <p className="text-xs text-emerald-800">
                  Penyimpanan lokal offline + siap sinkron akun ({account.authProvider.toUpperCase()})
                </p>
              </div>
            </div>
          </div>

          <form onSubmit={handleSaveSettings} className="space-y-4">
            <div>
              <label
                htmlFor="parent-pin-input"
                className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-800"
              >
                <KeyRound size={16} className="text-blue-600" />
                PIN Orang Tua (4 Angka untuk keluar Mode Anak)
              </label>
              <input
                id="parent-pin-input"
                type="text"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value.replace(/\D/g, ''))}
                className="min-h-[44px] w-40 rounded-xl border-2 border-slate-300 bg-white px-3.5 text-center font-heading text-lg font-bold tracking-widest text-slate-900"
              />
              <p className="mt-1 text-xs text-slate-600">
                Bawaan awal: <code className="rounded bg-slate-100 px-1.5 py-0.5 font-bold">1234</code>
              </p>
            </div>

            <div>
              <label
                htmlFor="groq-key-input"
                className="mb-1 flex items-center gap-1.5 text-sm font-bold text-slate-800"
              >
                <Sparkles size={16} className="text-amber-600" />
                Kunci API Groq Opsional (Untuk AI Live di Browser)
              </label>
              <input
                id="groq-key-input"
                type="password"
                value={groqKey}
                onChange={(e) => setGroqKey(e.target.value)}
                placeholder="Kosongkan untuk memakai mesin ringkas lokal bawaan"
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-sm text-slate-900"
              />
              <p className="mt-1 text-xs text-slate-600">
                Di produksi, kunci AI dipanggil lewat backend server sesuai PRD §8.1. Jika kosong,
                aplikasi tetap merangkum & membuat soal dengan mesin adaptif lokal secara instan.
              </p>
            </div>

            <button
              type="submit"
              className="clay-btn-primary min-h-[46px] px-5 text-sm font-bold"
            >
              Simpan Pengaturan
            </button>
          </form>

          <div className="border-t-2 border-slate-200 pt-4">
            <h3 className="font-heading text-sm font-bold text-slate-800">
              Pemulihan Data & Privasi (UU PDP)
            </h3>
            <div className="mt-2.5 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => {
                  onRestoreDemo();
                  onNotify('Data contoh Ibu Siti, Raka & Nadia dipulihkan.');
                  onClose();
                }}
                className="clay-btn-secondary inline-flex min-h-[44px] items-center gap-2 px-4 text-sm font-bold"
              >
                <RefreshCw size={16} />
                Pulihkan Data Demo
              </button>

              {!confirmDelete ? (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-red-200 bg-red-50 px-4 text-sm font-bold text-red-700 hover:bg-red-100"
                >
                  <LogOut size={16} />
                  Hapus Akun & Semua Data
                </button>
              ) : (
                <div className="w-full rounded-2xl border-2 border-red-300 bg-red-50 p-3.5">
                  <div className="flex items-start gap-2 text-red-900">
                    <ShieldAlert size={20} className="mt-0.5 shrink-0" />
                    <p className="text-sm font-semibold">
                      Yakin ingin menghapus seluruh profil anak, ringkasan, latihan, dan jadwal
                      secara permanen dari perangkat ini?
                    </p>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteAllAccount();
                        setConfirmDelete(false);
                        onClose();
                      }}
                      className="min-h-[44px] rounded-xl bg-red-600 px-4 text-sm font-bold text-white hover:bg-red-700"
                    >
                      Ya, Hapus Permanen
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
                    >
                      Batal
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </Modal>
  );
}
