"use client";

import { useEffect, useRef, useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { useTranslation, Language } from "@/components/i18n/LanguageContext";

// Un clic sur un lien de téléchargement démarre le fichier sans rien afficher :
// ce bandeau confirme que le téléchargement est parti et dit quoi faire ensuite.
type Kind = "android" | "desktop";

const MESSAGES: Record<Language, { title: string; android: string; desktop: string; retry: string; close: string }> = {
  fr: {
    title: "Téléchargement lancé",
    android: "Le fichier MikhmoAI (.apk) arrive dans vos téléchargements. Ouvrez-le pour installer l’application et autorisez l’installation si Android le demande.",
    desktop: "Le fichier d’installation arrive dans votre dossier Téléchargements. Ouvrez-le quand il est terminé.",
    retry: "Ça ne démarre pas ? Réessayer",
    close: "Fermer",
  },
  en: {
    title: "Download started",
    android: "The MikhmoAI file (.apk) is arriving in your downloads. Open it to install the app and allow the installation if Android asks.",
    desktop: "The installer is arriving in your Downloads folder. Open it once it has finished.",
    retry: "Nothing happening? Try again",
    close: "Close",
  },
  fil: {
    title: "Nagsimula na ang download",
    android: "Darating ang MikhmoAI file (.apk) sa iyong mga download. Buksan ito para i-install ang app at payagan ang pag-install kung hihingin ng Android.",
    desktop: "Darating ang installer sa iyong Downloads folder. Buksan ito kapag tapos na.",
    retry: "Hindi nagsisimula? Subukan muli",
    close: "Isara",
  },
  id: {
    title: "Unduhan dimulai",
    android: "File MikhmoAI (.apk) sedang masuk ke unduhan Anda. Buka untuk memasang aplikasi dan izinkan pemasangan jika Android meminta.",
    desktop: "File pemasang sedang masuk ke folder Unduhan Anda. Buka setelah selesai.",
    retry: "Tidak mulai? Coba lagi",
    close: "Tutup",
  },
};

const kindOf = (href: string): Kind =>
  /platform=(windows|linux|mac)/.test(href) ? "desktop" : "android";

export default function DownloadStartedToast() {
  const { language } = useTranslation();
  const [state, setState] = useState<{ kind: Kind; href: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      const link = (event.target as Element | null)?.closest?.("a[href*='/api/download/latest']");
      if (!(link instanceof HTMLAnchorElement)) return;
      const href = link.getAttribute("href") || "";
      setState({ kind: kindOf(href), href });
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(() => setState(null), 12000);
    };
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("click", onClick);
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  if (!state) return null;
  const m = MESSAGES[language] || MESSAGES.fr;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 top-3 z-[100] mx-auto max-w-md sm:top-6 rounded-2xl border border-emerald-500/30 bg-white p-4 text-slate-900 shadow-2xl dark:bg-[#0b1410] dark:text-white"
    >
      <div className="flex items-start gap-3">
        <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-500" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-black">{m.title}</p>
          <p className="mt-1 text-sm leading-relaxed text-slate-600 dark:text-white/70">{m[state.kind]}</p>
          <a href={state.href} className="mt-2 inline-block text-sm font-bold text-emerald-600 underline underline-offset-2 dark:text-emerald-400">
            {m.retry}
          </a>
        </div>
        <button type="button" onClick={() => setState(null)} aria-label={m.close} className="rounded-full p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-white/10">
          <X className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
