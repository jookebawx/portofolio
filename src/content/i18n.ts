export type Lang = "en" | "ja";
export type Localized = Readonly<Record<Lang, string>>;
export const same = (text: string): Localized => ({ en: text, ja: text });
