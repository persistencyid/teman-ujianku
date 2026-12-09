import { useEffect, useMemo, useState } from 'react';
import {
  Baby,
  BellRing,
  BookOpen,
  Calendar,
  CheckSquare,
  ChevronDown,
  ClipboardCheck,
  Download,
  Flame,
  Home,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Upload,
  WifiOff,
} from 'lucide-react';
import { AvatarBadge, BrandLogoMark } from './components/AvatarIcon';
import { ChecklistProgressView } from './components/ChecklistProgressView';
import { ChildManagerModal } from './components/ChildManagerModal';
import { MaterialUploaderModal } from './components/MaterialUploaderModal';
import { Modal } from './components/Modal';
import { PwaInstallModal } from './components/PwaInstallModal';
import { QuizCenterView } from './components/QuizCenterView';
import { daysUntilDate, ScheduleView } from './components/ScheduleView';
import { SummaryReaderView } from './components/SummaryReaderView';
import { getSubjectMeta } from './data/subjects';
import {
  deleteAllAccountData,
  loadAppState,
  restoreDemoData,
  saveAppState,
} from './services/storageService';
import type {
  AppState,
  ChecklistStatus,
  ChildProfile,
  ExamSchedule,
  MaterialItem,
  NavTab,
  NotificationSettings,
  ParentAccount,
  QuizAttempt,
  QuizSet,
} from './types/domain';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const NAV_ITEMS: Array<{ id: NavTab; label: string; Icon: typeof Home }> = [
  { id: 'beranda', label: 'Beranda', Icon: Home },
  { id: 'materi', label: 'Materi', Icon: BookOpen },
  { id: 'latihan', label: 'Latihan', Icon: ClipboardCheck },
  { id: 'ceklis', label: 'Ceklis', Icon: CheckSquare },
  { id: 'jadwal', label: 'Jadwal', Icon: Calendar },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('beranda');
  const [selectedMaterialId, setSelectedMaterialId] = useState<string | null>(null);
  const [quizPreselectedMaterial, setQuizPreselectedMaterial] = useState<MaterialItem | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [uploaderOpen, setUploaderOpen] = useState(false);
  const [childManagerOpen, setChildManagerOpen] = useState(false);
  const [installModalOpen, setInstallModalOpen] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  // Auth form state when logged out
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authError, setAuthError] = useState('');

  // Network & PWA install prompt
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Persist state changes
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Listen to online/offline & beforeinstallprompt
  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
      window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
    };
  }, []);

  // Support manifest shortcut query params
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tabParam = params.get('tab') as NavTab | null;
    if (tabParam && NAV_ITEMS.some((i) => i.id === tabParam)) {
      setActiveTab(tabParam);
    }
    if (params.get('action') === 'upload') {
      setUploaderOpen(true);
    }
  }, []);

  const notify = (msg: string) => {
    setToastMsg(msg);
    window.clearTimeout((notify as unknown as { _t?: number })._t);
    (notify as unknown as { _t?: number })._t = window.setTimeout(() => {
      setToastMsg(null);
    }, 4200);
  };

  const activeChild: ChildProfile = useMemo(() => {
    return (
      state.children.find((c) => c.id === state.activeChildId) ||
      state.children[0] || {
        id: 'child-default',
        nickname: 'Ananda',
        grade: 4,
        schoolType: 'SD',
        avatar: 'star',
        streakDays: 1,
        lastStudyDate: new Date().toISOString().slice(0, 10),
      }
    );
  }, [state.children, state.activeChildId]);

  const childMaterials = useMemo(
    () => state.materials.filter((m) => m.childId === activeChild.id),
    [state.materials, activeChild.id]
  );

  const childQuizzes = useMemo(
    () => state.quizzes.filter((q) => q.childId === activeChild.id),
    [state.quizzes, activeChild.id]
  );

  const childExams = useMemo(
    () =>
      state.exams
        .filter((e) => e.childId === activeChild.id)
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.exams, activeChild.id]
  );

  const selectedMaterial = useMemo(
    () => childMaterials.find((m) => m.id === selectedMaterialId) || null,
    [childMaterials, selectedMaterialId]
  );

  const urgentExam = useMemo(() => {
    return childExams.find((ex) => {
      const diff = daysUntilDate(ex.date);
      return diff >= 0 && diff <= 3;
    });
  }, [childExams]);

  const filteredMaterials = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return childMaterials;
    return childMaterials.filter((m) => {
      const subject = getSubjectMeta(m.subjectId).name.toLowerCase();
      return (
        m.title.toLowerCase().includes(q) ||
        subject.includes(q) ||
        m.summary.intiMateri.toLowerCase().includes(q)
      );
    });
  }, [childMaterials, searchQuery]);

  const switchTab = (tab: NavTab) => {
    setActiveTab(tab);
    if (tab !== 'materi') setSelectedMaterialId(null);
  };

  const handleModeToggle = () => {
    if (state.mode === 'parent') {
      setState((prev) => ({ ...prev, mode: 'kid' }));
      setSelectedMaterialId(null);
      notify(`Mode Anak aktif untuk ${activeChild.nickname}. Tampilan dibuat sederhana & fokus belajar.`);
    } else {
      setPinInput('');
      setPinError('');
      setPinModalOpen(true);
    }
  };

  const handleUnlockParentMode = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput.trim() === state.account.parentPin) {
      setState((prev) => ({ ...prev, mode: 'parent' }));
      setPinModalOpen(false);
      setPinInput('');
      setPinError('');
      notify('Kembali ke Mode Orang Tua.');
    } else {
      setPinError(`PIN belum sesuai. (PIN demo: ${state.account.parentPin})`);
    }
  };

  const handleTriggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    if (res.outcome === 'accepted') {
      notify('Teman Ujianku dipasang ke layar utama!');
      setInstallModalOpen(false);
    }
    setDeferredPrompt(null);
  };

  const handleEmailSignIn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!authEmail.trim() || !authPassword.trim()) {
      setAuthError('Email dan kata sandi wajib diisi.');
      return;
    }
    const demoBase = restoreDemoData();
    setState({
      ...demoBase,
      isAuthenticated: true,
      account: {
        ...demoBase.account,
        name: authName.trim() || 'Orang Tua Hebat',
        email: authEmail.trim(),
        authProvider: 'email',
      },
    });
    setAuthError('');
    notify('Selamat datang kembali di Teman Ujianku!');
  };

  const handleGoogleSignIn = () => {
    const demoBase = restoreDemoData();
    setState({
      ...demoBase,
      isAuthenticated: true,
      account: {
        ...demoBase.account,
        authProvider: 'google',
      },
    });
    notify('Masuk dengan Google berhasil (Ibu Siti Rahmawati).');
  };

  // Unauthenticated Welcome / Login Screen (F-01)
  if (!state.isAuthenticated) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[var(--color-background)] p-4">
        <div className="clay-card w-full max-w-md p-6 sm:p-8">
          <div className="flex items-center gap-3">
            <BrandLogoMark size={26} />
            <div>
              <h1 className="font-heading text-2xl font-bold text-slate-900">Teman Ujianku</h1>
              <p className="text-xs font-bold text-blue-700">
                Materi rumit jadi mudah dipahami, sesuai usia anak.
              </p>
            </div>
          </div>

          <form onSubmit={handleEmailSignIn} className="mt-6 space-y-3.5">
            <div>
              <label htmlFor="auth-name" className="mb-1 block text-sm font-bold text-slate-800">
                Nama Orang Tua
              </label>
              <input
                id="auth-name"
                type="text"
                value={authName}
                onChange={(e) => setAuthName(e.target.value)}
                placeholder="Contoh: Ibu Siti"
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="auth-email" className="mb-1 block text-sm font-bold text-slate-800">
                Email <span className="text-red-600">*</span>
              </label>
              <input
                id="auth-email"
                type="email"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                placeholder="nama@email.com"
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base"
              />
            </div>
            <div>
              <label htmlFor="auth-pass" className="mb-1 block text-sm font-bold text-slate-800">
                Kata Sandi <span className="text-red-600">*</span>
              </label>
              <input
                id="auth-pass"
                type="password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="min-h-[44px] w-full rounded-xl border-2 border-slate-300 bg-white px-3.5 text-base"
              />
            </div>

            {authError && (
              <p role="alert" className="text-sm font-bold text-red-700">
                {authError}
              </p>
            )}

            <button
              type="submit"
              className="clay-btn-primary min-h-[48px] w-full font-heading text-base font-bold"
            >
              Masuk / Daftar Orang Tua
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-xs font-bold text-slate-400">
            <span className="h-px flex-1 bg-slate-200" /> ATAU <span className="h-px flex-1 bg-slate-200" />
          </div>

          <button
            type="button"
            onClick={handleGoogleSignIn}
            className="clay-btn-secondary min-h-[48px] w-full text-sm font-bold"
          >
            Masuk Cepat dengan Akun Demo (Bu Siti, Raka & Nadia)
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-dvh bg-[var(--color-background)] text-[var(--color-foreground)]">
      {/* Skip Link for Keyboard Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-blue-600 focus:px-4 focus:py-2 focus:font-bold focus:text-white"
      >
        Langsung ke konten utama
      </a>

      {/* Top App Bar */}
      <header className="no-print sticky top-0 z-30 border-b-2 border-blue-100 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <BrandLogoMark />
            <div className="leading-tight">
              <span className="font-heading block text-lg font-bold text-slate-900">
                Teman Ujianku
              </span>
              <span className="hidden text-[11px] font-bold text-slate-500 sm:block">
                Ringkasan Buku SD/MI & Latihan Ulangan
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* Offline Badge (F-62) */}
            {isOffline && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-900">
                <WifiOff size={13} /> Offline
              </span>
            )}

            {/* Child Switcher Pill */}
            <button
              type="button"
              onClick={() => {
                if (state.mode === 'parent') {
                  setChildManagerOpen(true);
                } else {
                  const idx = state.children.findIndex((c) => c.id === activeChild.id);
                  const next = state.children[(idx + 1) % state.children.length];
                  if (next) {
                    setState((prev) => ({ ...prev, activeChildId: next.id }));
                    notify(`Profil belajar diganti ke ${next.nickname}.`);
                  }
                }
              }}
              aria-label={`Profil anak aktif: ${activeChild.nickname}, Kelas ${activeChild.grade} ${activeChild.schoolType}`}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border-2 border-blue-200 bg-blue-50/70 px-2.5 py-1 text-left transition-colors hover:bg-blue-100"
            >
              <AvatarBadge avatar={activeChild.avatar} size="sm" />
              <div className="hidden leading-tight sm:block">
                <span className="block text-xs font-extrabold text-slate-900">
                  {activeChild.nickname}
                </span>
                <span className="block text-[11px] font-bold text-blue-800">
                  Kls {activeChild.grade} {activeChild.schoolType}
                </span>
              </div>
              <ChevronDown size={15} className="text-slate-600" />
            </button>

            {/* Mode Anak / Mode Orang Tua Toggle (F-04) */}
            <button
              type="button"
              onClick={handleModeToggle}
              className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 px-3 text-xs font-extrabold transition-colors ${
                state.mode === 'kid'
                  ? 'border-pink-500 bg-pink-600 text-white'
                  : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {state.mode === 'kid' ? (
                <>
                  <Lock size={15} /> Mode Anak
                </>
              ) : (
                <>
                  <Baby size={16} className="text-pink-600" />
                  <span className="hidden sm:inline">Mode Anak</span>
                  <span className="sm:hidden">Anak</span>
                </>
              )}
            </button>

            {/* PWA Install Button */}
            <button
              type="button"
              onClick={() => setInstallModalOpen(true)}
              aria-label="Pasang aplikasi PWA"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border-2 border-blue-200 bg-white px-3 text-xs font-bold text-blue-800 hover:bg-blue-50"
            >
              <Download size={16} />
              <span className="hidden md:inline">Pasang App</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Responsive Shell: Desktop Sidebar + Content */}
      <div className="mx-auto flex max-w-6xl gap-6 px-3 py-4 sm:px-6 sm:py-6">
        {/* Desktop Sidebar (>= 1024px) */}
        <aside className="no-print hidden w-60 shrink-0 lg:block">
          <div className="sticky top-22 space-y-4">
            <nav aria-label="Navigasi utama" className="clay-card p-3">
              <ul className="space-y-1.5">
                {NAV_ITEMS.map(({ id, label, Icon }) => {
                  const active = activeTab === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        onClick={() => switchTab(id)}
                        aria-current={active ? 'page' : undefined}
                        className={`flex min-h-[46px] w-full items-center gap-3 rounded-2xl px-3.5 text-sm font-extrabold transition-colors ${
                          active
                            ? 'bg-blue-600 text-white shadow-xs'
                            : 'text-slate-700 hover:bg-blue-50'
                        }`}
                      >
                        <Icon size={20} />
                        <span>{label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="clay-card border-amber-200 bg-amber-50/60 p-4">
              <div className="flex items-center gap-2 text-amber-900">
                <Flame size={20} className="text-amber-600" />
                <span className="font-heading text-base font-bold">
                  Runtun {activeChild.streakDays} Hari
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-700">
                Profil: <strong>{activeChild.nickname}</strong> (Kelas {activeChild.grade}{' '}
                {activeChild.schoolType})
              </p>
              {state.mode === 'parent' && (
                <button
                  type="button"
                  onClick={() => setChildManagerOpen(true)}
                  className="mt-3 w-full rounded-xl border-2 border-amber-300 bg-white py-2 text-xs font-extrabold text-amber-950 hover:bg-amber-100"
                >
                  Kelola Profil & Akun
                </button>
              )}
            </div>
          </div>
        </aside>

        {/* Main View Area */}
        <main id="main-content" className="pb-safe-nav min-w-0 flex-1 lg:pb-8">
          {/* BERANDA */}
          {activeTab === 'beranda' && (
            <div className="space-y-5">
              {/* Urgent Exam Reminder In-App Banner (F-55) */}
              {urgentExam && (
                <div
                  role="status"
                  className="clay-card flex flex-wrap items-center justify-between gap-3 border-pink-300 bg-gradient-to-r from-pink-50 to-amber-50 p-4"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-pink-600 text-white">
                      <BellRing size={20} />
                    </div>
                    <div>
                      <p className="text-xs font-extrabold uppercase tracking-wide text-pink-800">
                        Pengingat Ulangan Dekat
                      </p>
                      <p className="font-heading text-base font-bold text-slate-900">
                        {urgentExam.title} ({getSubjectMeta(urgentExam.subjectId).shortName}) ·{' '}
                        {daysUntilDate(urgentExam.date) === 0
                          ? 'Hari Ini!'
                          : daysUntilDate(urgentExam.date) === 1
                            ? 'Besok!'
                            : `H-${daysUntilDate(urgentExam.date)}`}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      if (urgentExam.linkedMaterialId) {
                        setSelectedMaterialId(urgentExam.linkedMaterialId);
                        setActiveTab('materi');
                      } else {
                        setActiveTab('jadwal');
                      }
                    }}
                    className="clay-btn-secondary min-h-[44px] px-4 text-xs font-bold"
                  >
                    Siapkan Sekarang &rarr;
                  </button>
                </div>
              )}

              {/* Hero Card */}
              <section className="clay-card overflow-hidden border-blue-300 bg-gradient-to-br from-blue-600 via-blue-600 to-indigo-700 p-5 text-white sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-xl">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-xs font-extrabold text-white">
                      <ShieldCheck size={14} />
                      {state.mode === 'kid'
                        ? `Mode Anak · ${activeChild.nickname}`
                        : `Mode Orang Tua · ${state.account.name}`}
                    </span>
                    <h1 className="font-heading mt-3 text-2xl font-bold sm:text-3xl">
                      {state.mode === 'kid'
                        ? `Semangat belajar hari ini, ${activeChild.nickname}!`
                        : `Bantu ${activeChild.nickname} pahami buku lebih cepat`}
                    </h1>
                    <p className="mt-1.5 text-sm leading-relaxed text-blue-100 sm:text-base">
                      {state.mode === 'kid'
                        ? 'Baca ringkasan singkat yang mudah dipahami, lalu kumpulkan bintang dari soal latihan.'
                        : 'Foto halaman buku atau unggah PDF. AI menyusun ringkasan sesuai kelas beserta kamus mini & soal latihan.'}
                    </p>
                  </div>

                  {state.mode === 'parent' ? (
                    <button
                      type="button"
                      onClick={() => setUploaderOpen(true)}
                      className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-400 px-5 py-3 font-heading text-base font-bold text-slate-950 shadow-[0_4px_0_0_#B45309] transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
                    >
                      <Upload size={20} /> Foto / Unggah Buku
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => switchTab('latihan')}
                      className="inline-flex min-h-[52px] items-center gap-2 rounded-2xl border-2 border-amber-300 bg-amber-400 px-5 py-3 font-heading text-base font-bold text-slate-950 shadow-[0_4px_0_0_#B45309]"
                    >
                      <Sparkles size={20} /> Mulai Latihan Seru
                    </button>
                  )}
                </div>
              </section>

              {/* Quick Summary Metrics */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => switchTab('materi')}
                  className="clay-card clay-card-interactive p-3.5 text-left sm:p-4"
                >
                  <span className="text-xs font-bold text-slate-600">Ringkasan</span>
                  <p className="font-heading mt-1 text-2xl font-bold text-blue-700 tabular-nums">
                    {childMaterials.length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('ceklis')}
                  className="clay-card clay-card-interactive p-3.5 text-left sm:p-4"
                >
                  <span className="text-xs font-bold text-slate-600">Latihan Tuntas</span>
                  <p className="font-heading mt-1 text-2xl font-bold text-emerald-700 tabular-nums">
                    {childQuizzes.filter((q) => q.status === 'selesai').length}/{childQuizzes.length}
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => switchTab('jadwal')}
                  className="clay-card clay-card-interactive p-3.5 text-left sm:p-4"
                >
                  <span className="text-xs font-bold text-slate-600">Ulangan</span>
                  <p className="font-heading mt-1 text-2xl font-bold text-pink-700 tabular-nums">
                    {childExams.length}
                  </p>
                </button>
              </div>

              {/* Recent Materials + Upcoming Exams Split */}
              <div className="grid gap-5 lg:grid-cols-2">
                <section className="clay-card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-heading text-lg font-bold text-slate-900">
                      Ringkasan Terbaru
                    </h2>
                    <button
                      type="button"
                      onClick={() => switchTab('materi')}
                      className="text-xs font-extrabold text-blue-700 hover:underline"
                    >
                      Lihat Semua &rarr;
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {childMaterials.slice(0, 3).map((mat) => {
                      const sub = getSubjectMeta(mat.subjectId);
                      return (
                        <button
                          key={mat.id}
                          type="button"
                          onClick={() => {
                            setSelectedMaterialId(mat.id);
                            setActiveTab('materi');
                          }}
                          className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-2xl border-2 border-blue-100 bg-blue-50/40 p-3 text-left transition-colors hover:border-blue-300 hover:bg-blue-50"
                        >
                          <div className="min-w-0">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${sub.accentBg} ${sub.accentText} ${sub.accentBorder}`}
                            >
                              {sub.shortName}
                            </span>
                            <p className="mt-1 truncate font-heading text-sm font-bold text-slate-900">
                              {mat.title}
                            </p>
                          </div>
                          <span className="shrink-0 text-xs font-extrabold text-blue-700">
                            Baca &rarr;
                          </span>
                        </button>
                      );
                    })}
                    {childMaterials.length === 0 && (
                      <p className="text-sm text-slate-600">
                        Belum ada materi. Ketuk "Foto / Unggah Buku" untuk memulai.
                      </p>
                    )}
                  </div>
                </section>

                <section className="clay-card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-heading text-lg font-bold text-slate-900">
                      Ulangan Mendatang
                    </h2>
                    <button
                      type="button"
                      onClick={() => switchTab('jadwal')}
                      className="text-xs font-extrabold text-blue-700 hover:underline"
                    >
                      Kelola Jadwal &rarr;
                    </button>
                  </div>
                  <div className="space-y-2.5">
                    {childExams.slice(0, 3).map((ex) => {
                      const sub = getSubjectMeta(ex.subjectId);
                      const d = daysUntilDate(ex.date);
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border-2 border-slate-100 bg-slate-50/60 p-3"
                        >
                          <div className="min-w-0">
                            <span
                              className={`inline-block rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${sub.accentBg} ${sub.accentText} ${sub.accentBorder}`}
                            >
                              {sub.shortName}
                            </span>
                            <p className="mt-1 truncate font-heading text-sm font-bold text-slate-900">
                              {ex.title}
                            </p>
                            <p className="text-xs text-slate-600 tabular-nums">{ex.date}</p>
                          </div>
                          <span className="shrink-0 rounded-xl bg-amber-100 px-2.5 py-1 text-xs font-extrabold text-amber-950 tabular-nums">
                            {d === 0 ? 'Hari Ini' : d === 1 ? 'Besok' : `H-${d}`}
                          </span>
                        </div>
                      );
                    })}
                    {childExams.length === 0 && (
                      <p className="text-sm text-slate-600">Belum ada jadwal ulangan terdekat.</p>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}

          {/* MATERI & RINGKASAN */}
          {activeTab === 'materi' &&
            (selectedMaterial ? (
              <SummaryReaderView
                material={selectedMaterial}
                child={activeChild}
                mode={state.mode}
                groqApiKey={state.account.groqApiKey}
                isOffline={isOffline}
                onBack={() => setSelectedMaterialId(null)}
                onUpdateMaterial={(updated) =>
                  setState((prev) => ({
                    ...prev,
                    materials: prev.materials.map((m) => (m.id === updated.id ? updated : m)),
                  }))
                }
                onCreateQuizFromMaterial={(mat) => {
                  setQuizPreselectedMaterial(mat);
                  setActiveTab('latihan');
                }}
                onNotify={notify}
              />
            ) : (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-heading text-2xl font-bold text-slate-900">
                      Pustaka Materi {activeChild.nickname}
                    </h1>
                    <p className="text-sm text-slate-600">
                      Ringkasan buku disesuaikan untuk Kelas {activeChild.grade}{' '}
                      {activeChild.schoolType}.
                    </p>
                  </div>
                  {state.mode === 'parent' && (
                    <button
                      type="button"
                      onClick={() => setUploaderOpen(true)}
                      className="clay-btn-primary inline-flex min-h-[46px] items-center gap-2 px-5 text-sm font-bold"
                    >
                      <Plus size={18} /> Unggah Materi
                    </button>
                  )}
                </div>

                {/* Search Bar */}
                <div className="relative">
                  <Search
                    size={18}
                    className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-slate-400"
                  />
                  <label htmlFor="search-materi" className="sr-only">
                    Cari judul atau mata pelajaran
                  </label>
                  <input
                    id="search-materi"
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari judul bab atau mata pelajaran..."
                    className="min-h-[48px] w-full rounded-2xl border-2 border-blue-200 bg-white pr-4 pl-11 text-base text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                {filteredMaterials.length === 0 ? (
                  <div className="clay-card p-8 text-center">
                    <BookOpen size={40} className="mx-auto text-blue-500" />
                    <h2 className="font-heading mt-3 text-lg font-bold text-slate-900">
                      Belum ada materi yang cocok
                    </h2>
                    <p className="mt-1 text-sm text-slate-600">
                      Unggah foto halaman buku atau coba kata kunci lain.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-4 md:grid-cols-2">
                    {filteredMaterials.map((mat) => {
                      const subject = getSubjectMeta(mat.subjectId);
                      return (
                        <article
                          key={mat.id}
                          className="clay-card clay-card-interactive flex flex-col justify-between p-5"
                        >
                          <div>
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span
                                className={`rounded-full border px-3 py-0.5 text-xs font-extrabold ${subject.accentBg} ${subject.accentText} ${subject.accentBorder}`}
                              >
                                {subject.name}
                              </span>
                              <span className="text-xs font-bold text-slate-500">
                                {mat.pageCount} halaman · Kls {mat.gradeBand}
                              </span>
                            </div>
                            <h2 className="font-heading mt-3 text-lg font-bold text-slate-900">
                              {mat.title}
                            </h2>
                            <p className="mt-1.5 line-clamp-2 text-sm text-slate-600">
                              {mat.summary.intiMateri}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between border-t border-blue-50 pt-3">
                            <span className="text-xs font-bold text-slate-500">
                              {mat.summary.poinPenting.length} poin inti
                            </span>
                            <button
                              type="button"
                              onClick={() => setSelectedMaterialId(mat.id)}
                              className="clay-btn-primary min-h-[42px] px-4 text-xs font-bold"
                            >
                              Buka Ringkasan
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}

          {/* LATIHAN */}
          {activeTab === 'latihan' && (
            <QuizCenterView
              child={activeChild}
              mode={state.mode}
              materials={childMaterials}
              quizzes={childQuizzes}
              preselectedMaterial={quizPreselectedMaterial}
              onClearPreselectedMaterial={() => setQuizPreselectedMaterial(null)}
              onAddQuiz={(quiz: QuizSet) =>
                setState((prev) => ({ ...prev, quizzes: [quiz, ...prev.quizzes] }))
              }
              onUpdateQuiz={(updated: QuizSet) =>
                setState((prev) => ({
                  ...prev,
                  quizzes: prev.quizzes.map((q) => (q.id === updated.id ? updated : q)),
                }))
              }
              onRecordAttempt={(quizId: string, attempt: QuizAttempt) =>
                setState((prev) => ({
                  ...prev,
                  quizzes: prev.quizzes.map((q) =>
                    q.id === quizId
                      ? { ...q, status: 'selesai', attempts: [...q.attempts, attempt] }
                      : q
                  ),
                }))
              }
              onNotify={notify}
            />
          )}

          {/* CEKLIS */}
          {activeTab === 'ceklis' && (
            <ChecklistProgressView
              child={activeChild}
              quizzes={childQuizzes}
              onToggleStatus={(quizId: string, nextStatus: ChecklistStatus) => {
                setState((prev) => ({
                  ...prev,
                  quizzes: prev.quizzes.map((q) =>
                    q.id === quizId ? { ...q, status: nextStatus } : q
                  ),
                }));
                notify('Status ceklis latihan diperbarui.');
              }}
              onOpenQuizTab={() => switchTab('latihan')}
            />
          )}

          {/* JADWAL */}
          {activeTab === 'jadwal' && (
            <ScheduleView
              child={activeChild}
              mode={state.mode}
              exams={childExams}
              materials={childMaterials}
              quizzes={childQuizzes}
              notifications={state.notifications}
              onAddExam={(exam: ExamSchedule) =>
                setState((prev) => ({ ...prev, exams: [...prev.exams, exam] }))
              }
              onDeleteExam={(examId: string) => {
                setState((prev) => ({
                  ...prev,
                  exams: prev.exams.filter((e) => e.id !== examId),
                }));
                notify('Jadwal ulangan dihapus.');
              }}
              onUpdateNotifications={(patch: Partial<NotificationSettings>) =>
                setState((prev) => ({
                  ...prev,
                  notifications: { ...prev.notifications, ...patch },
                }))
              }
              onOpenMaterial={(matId: string) => {
                setSelectedMaterialId(matId);
                setActiveTab('materi');
              }}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation (< 1024px, max 5 items with icon + text label) */}
      <nav
        aria-label="Navigasi bawah"
        className="no-print bottom-nav-safe fixed inset-x-0 bottom-0 z-30 border-t-2 border-blue-100 bg-white/95 px-2 pt-1.5 backdrop-blur-md lg:hidden"
      >
        <ul className="mx-auto grid max-w-lg grid-cols-5 gap-1">
          {NAV_ITEMS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <li key={id}>
                <button
                  type="button"
                  onClick={() => switchTab(id)}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[11px] font-extrabold transition-colors ${
                    active ? 'bg-blue-600 text-white' : 'text-slate-600 hover:bg-blue-50'
                  }`}
                >
                  <Icon size={20} />
                  <span>{label}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Modals */}
      <MaterialUploaderModal
        isOpen={uploaderOpen}
        onClose={() => setUploaderOpen(false)}
        child={activeChild}
        groqApiKey={state.account.groqApiKey}
        isOffline={isOffline}
        onMaterialCreated={(newMat) => {
          setState((prev) => ({ ...prev, materials: [newMat, ...prev.materials] }));
          setSelectedMaterialId(newMat.id);
          setActiveTab('materi');
        }}
        onNotify={notify}
      />

      <ChildManagerModal
        isOpen={childManagerOpen}
        onClose={() => setChildManagerOpen(false)}
        account={state.account}
        childrenList={state.children}
        activeChildId={activeChild.id}
        onSelectChild={(childId) => {
          setState((prev) => ({ ...prev, activeChildId: childId }));
          setSelectedMaterialId(null);
        }}
        onAddChild={(data) => {
          const newChild: ChildProfile = {
            ...data,
            id: `child-${Date.now()}`,
            streakDays: 1,
            lastStudyDate: new Date().toISOString().slice(0, 10),
          };
          setState((prev) => ({
            ...prev,
            children: [...prev.children, newChild],
            activeChildId: newChild.id,
          }));
        }}
        onRemoveChild={(childId) => {
          setState((prev) => {
            const remaining = prev.children.filter((c) => c.id !== childId);
            return {
              ...prev,
              children: remaining,
              activeChildId:
                prev.activeChildId === childId ? remaining[0]?.id || '' : prev.activeChildId,
            };
          });
          notify('Profil anak dihapus.');
        }}
        onUpdateAccount={(patch: Partial<ParentAccount>) =>
          setState((prev) => ({ ...prev, account: { ...prev.account, ...patch } }))
        }
        onDeleteAllAccount={() => {
          setState(deleteAllAccountData());
          notify('Akun dan seluruh data telah dihapus.');
        }}
        onRestoreDemo={() => setState(restoreDemoData())}
        onNotify={notify}
      />

      <PwaInstallModal
        isOpen={installModalOpen}
        onClose={() => setInstallModalOpen(false)}
        canPromptNative={Boolean(deferredPrompt)}
        onTriggerNativeInstall={handleTriggerNativeInstall}
      />

      {/* Parent PIN Unlock Modal (F-04) */}
      <Modal
        isOpen={pinModalOpen}
        onClose={() => setPinModalOpen(false)}
        title="Keluar dari Mode Anak"
        subtitle="Masukkan 4 angka PIN Orang Tua untuk membuka pengaturan penuh"
      >
        <form onSubmit={handleUnlockParentMode} className="space-y-4">
          <div>
            <label htmlFor="unlock-pin" className="mb-1 block text-sm font-bold text-slate-800">
              PIN Orang Tua
            </label>
            <input
              id="unlock-pin"
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ''));
                if (pinError) setPinError('');
              }}
              placeholder="••••"
              className="min-h-[48px] w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-center font-heading text-2xl font-bold tracking-[0.5em]"
            />
            <p className="mt-1.5 text-xs text-slate-600">
              Petunjuk demo: PIN bawaan adalah <strong>1234</strong>
            </p>
            {pinError && (
              <p role="alert" className="mt-1.5 text-sm font-bold text-red-700">
                {pinError}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              className="clay-btn-secondary min-h-[44px] px-4 text-sm font-bold"
            >
              Tetap di Mode Anak
            </button>
            <button type="submit" className="clay-btn-primary min-h-[44px] px-5 text-sm font-bold">
              Buka Mode Orang Tua
            </button>
          </div>
        </form>
      </Modal>

      {/* Non-blocking Accessible Live Toast */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed right-4 bottom-24 z-50 max-w-sm rounded-2xl border-2 border-blue-400 bg-slate-900 px-4 py-3 text-sm font-bold text-white shadow-lg lg:bottom-6"
        >
          {toastMsg}
        </div>
      )}
    </div>
  );
}
