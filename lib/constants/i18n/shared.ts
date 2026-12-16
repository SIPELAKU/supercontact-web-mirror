// lib/constants/i18n/shared.ts
//
// The few texts that public pages load too: the toasts, the 404 and error
// pages, the fallback error message, the light/dark button. They are apart from the dictionaries
// (en.ts / id.ts) because those are big and belong to the logged-in app only.
//   SHARED_TEXT[useLanguage().appLanguage].alert.close

import type { Language } from "./settings";

const en = {
  // Default titles and the close button of a toast (components/ui/app-alert.tsx).
  alert: {
    success: "Success",
    failed: "Failed",
    warning: "Warning",
    info: "Info",
    close: "Close",
  },
  // An error without a readable message (lib/utils/errorHandler.ts).
  unknownError: "An error occurred",
  // Tooltip of the light/dark button (components/layout/ThemeSwitch.tsx).
  themeSwitch: {
    toLight: "Switch to light mode",
    toDark: "Switch to dark mode",
  },
  // app/error.tsx
  errorPage: {
    title: "Something Went Wrong",
    description: "Sorry, an unexpected error occurred. Please try again or contact support if the problem persists.",
    errorId: "Error ID:",
    tryAgain: "Try Again",
    backToHome: "Back to Home",
  },
  // app/not-found.tsx
  notFoundPage: {
    title: "Page Not Found",
    description: "Sorry, the page you are looking for does not exist or has been moved.",
    backToHome: "Back to Home",
    analyticsDashboard: "Analytics Dashboard",
  },
};

const id: typeof en = {
  alert: {
    success: "Berhasil",
    failed: "Gagal",
    warning: "Peringatan",
    info: "Info",
    close: "Tutup",
  },
  unknownError: "Terjadi kesalahan",
  themeSwitch: {
    toLight: "Ganti ke mode terang",
    toDark: "Ganti ke mode gelap",
  },
  errorPage: {
    title: "Terjadi Kesalahan",
    description: "Maaf, terjadi kesalahan yang tidak terduga. Silakan coba lagi, atau hubungi tim support jika masalah berlanjut.",
    errorId: "ID kesalahan:",
    tryAgain: "Coba Lagi",
    backToHome: "Kembali ke Beranda",
  },
  notFoundPage: {
    title: "Halaman Tidak Ditemukan",
    description: "Maaf, halaman yang Anda cari tidak ada atau sudah dipindahkan.",
    backToHome: "Kembali ke Beranda",
    analyticsDashboard: "Dasbor Analitik",
  },
};

export const SHARED_TEXT: Record<Language, typeof en> = { en, id };
