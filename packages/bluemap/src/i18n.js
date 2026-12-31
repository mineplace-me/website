import { createI18n } from "vue-i18n";
import { nextTick } from "vue";
import { fetchHocon } from "./js/Utils";

export const i18nModule = createI18n({
  locale: "none",
  fallbackLocale: "en",
  silentFallbackWarn: true,
  warnHtmlMessage: false,
  legacy: false,
  messages: {},
});

export const i18n = i18nModule.global;

export async function setLanguage(lang, signal) {
  loadLanguage(lang, signal);

  i18n.locale.value = lang;

  document.querySelector("html").setAttribute("lang", lang);

  return nextTick();
}

async function loadLanguage(lang, signal) {
  if (signal?.aborted) return;
  try {
    if (!i18n.availableLocales.includes(lang)) {
      let messages = await fetchHocon(`./lang/${lang}.conf`, signal);
      if (!signal?.aborted) i18n.setLocaleMessage(lang, messages);
    }
  } catch (e) {
    if (!signal?.aborted) console.error(`Failed to load language '${lang}'!`, e);
  }
}

export async function loadLanguageSettings(signal) {
  let settings = await fetchHocon(`./lang/settings.conf`, signal);
  if (signal?.aborted) return;
  let selectedLanguage = null;

  if (settings.useBrowserLanguage) {
    const availableLanguages = settings.languages.map((lang) => lang.locale);

    for (let browserLanguage of navigator.languages) {
      selectedLanguage = availableLanguages.find((lang) => lang === browserLanguage);
      if (selectedLanguage) break;

      let baseBrowserLanguage = browserLanguage.split("-")[0];
      selectedLanguage = availableLanguages.find((lang) => lang.startsWith(baseBrowserLanguage));
      if (selectedLanguage) break;
    }
  }

  if (!selectedLanguage) {
    selectedLanguage = settings.default;
  }

  await loadLanguage("en", signal);
  await loadLanguage(settings.default, signal);
  if (signal?.aborted) return;
  i18nModule.global.fallbackLocale = [settings.default, "en"];

  i18n.languages = settings.languages;
  await setLanguage(selectedLanguage, signal);
}
