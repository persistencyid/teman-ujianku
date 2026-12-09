import { Download, Share, Smartphone, WifiOff } from 'lucide-react';
import { Modal } from './Modal';

interface PwaInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  canPromptNative: boolean;
  onTriggerNativeInstall: () => void;
}

export function PwaInstallModal({
  isOpen,
  onClose,
  canPromptNative,
  onTriggerNativeInstall,
}: PwaInstallModalProps) {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Pasang Aplikasi Teman Ujianku"
      subtitle="Buka cepat dari layar utama & baca ringkasan saat offline"
    >
      <div className="space-y-4">
        {canPromptNative && (
          <div className="rounded-2xl border-2 border-blue-300 bg-blue-50 p-4">
            <p className="text-sm font-semibold text-blue-950">
              Perangkat Anda mendukung pemasangan langsung 1-ketuk!
            </p>
            <button
              type="button"
              onClick={onTriggerNativeInstall}
              className="clay-btn-primary mt-3 inline-flex min-h-[48px] w-full items-center justify-center gap-2 px-4 py-2.5 text-base font-bold"
            >
              <Download size={20} />
              Pasang Sekarang ke Layar Utama
            </button>
          </div>
        )}

        <div className="rounded-2xl border-2 border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Smartphone size={20} className="text-blue-600" />
            <h3 className="font-heading text-base font-bold">Android (Google Chrome)</h3>
          </div>
          <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Ketuk ikon menu titik tiga di pojok kanan atas Chrome.</li>
            <li>
              Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.
            </li>
            <li>Ketuk <strong>Instal</strong> untuk ikon aplikasi & dukungan pengingat push.</li>
          </ol>
        </div>

        <div className="rounded-2xl border-2 border-slate-200 bg-white p-4">
          <div className="flex items-center gap-2.5 text-slate-900">
            <Share size={20} className="text-pink-600" />
            <h3 className="font-heading text-base font-bold">iPhone / iPad (Safari iOS 16.4+)</h3>
          </div>
          <ol className="mt-2.5 list-decimal space-y-1.5 pl-5 text-sm text-slate-700">
            <li>Pastikan halaman dibuka lewat browser <strong>Safari</strong>.</li>
            <li>Ketuk tombol <strong>Bagikan (Share)</strong> di bagian bawah layar.</li>
            <li>
              Pilih <strong>Tambah ke Layar Utama (Add to Home Screen)</strong> lalu ketuk{' '}
              <strong>Tambah</strong>.
            </li>
            <li>
              Buka aplikasi dari ikon layar utama agar <strong>notifikasi Web Push iOS</strong> dapat aktif.
            </li>
          </ol>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border-2 border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-950">
          <WifiOff size={20} className="mt-0.5 shrink-0 text-emerald-700" />
          <p>
            <strong>Siap Offline:</strong> Ringkasan dan latihan yang sudah tersimpan tetap bisa
            dibaca tanpa kuota internet. Fitur unggah & ringkasan AI baru memerlukan koneksi internet.
          </p>
        </div>
      </div>
    </Modal>
  );
}
