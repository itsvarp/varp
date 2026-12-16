/*
  Every word the home page says on its own, in both languages. Post and note
  titles stay as written; job titles stay in English, the way they're used
  in Turkey too.
*/

import type { Line } from "@/lib/home";

export type Lang = "en" | "tr";

export const COPY = {
  en: {
    work: "Work",
    software: "Projects",
    writing: "Writing",
    notes: "Notes",
    elsewhere: "Elsewhere",
    tryIt: "Try it",
    /** Words around the S key, in the order the language puts them. */
    studioKey: { before: "Press", after: "" },
    email: "Email",
    copy: "Copy",
    copied: "Copied",
    copyLabel: (email: string) => `Copy ${email}`,
    rss: "everything new, as it lands",
    now: "Now",
    newSince: "New since your last visit",
    language: "Language",
    downloads: "downloads",
    stars: "stars on GitHub",
    about: (value: string, noun: string) => `About ${value} ${noun}`,
    downloadsTitle: (count: string, date: string) =>
      `${count} counted by ${date}. The figure shown adds an estimate of those since.`,
    starsTitle: (count: string, date: string) => `${count} stars on GitHub, counted ${date}.`,
    firstVisit: "First visit. One notch on the line, the way çetele was kept on a stick.",
    visit: (count: number) => `Visit ${count}. One notch for each, the way çetele was kept on a stick.`,
  },
  tr: {
    work: "İş",
    software: "Projeler",
    writing: "Yazılar",
    notes: "Notlar",
    elsewhere: "Başka yerlerde",
    tryIt: "Dene",
    studioKey: { before: "", after: "ile aç" },
    email: "E-posta",
    copy: "Kopyala",
    copied: "Kopyalandı",
    copyLabel: (email: string) => `${email} adresini kopyala`,
    rss: "yeni ne varsa, geldiği anda",
    now: "Şimdi",
    newSince: "Son ziyaretinden beri yeni",
    language: "Dil",
    downloads: "indirme",
    stars: "GitHub yıldızı",
    about: (value: string, noun: string) => `Yaklaşık ${value} ${noun}`,
    downloadsTitle: (count: string, date: string) =>
      `${count} indirme, ${date} itibarıyla. Gösterilen sayı o günden beri tahmini artışı da içerir.`,
    starsTitle: (count: string, date: string) => `GitHub’da ${count} yıldız, ${date} itibarıyla.`,
    firstVisit: "İlk ziyaret. Çizgiye bir çentik, çetele tutar gibi.",
    visit: (count: number) => `${count}. ziyaret. Her ziyarete bir çentik, çetele tutar gibi.`,
  },
} as const;

export type Copy = (typeof COPY)[Lang];

export const LOCALE: Record<Lang, string> = { en: "en-US", tr: "tr-TR" };

/** A line as it reads in the given language. */
export function localize(line: Line, lang: Lang, copy: Copy): Line {
  const when = line.when?.replace("Now", copy.now);
  if (lang === "en" || !line.tr) return { ...line, when };
  return {
    ...line,
    name: line.tr.name ?? line.name,
    note: line.tr.note ?? line.note,
    href: line.tr.href ?? line.href,
    when,
  };
}
