import i18n from "i18next";
import { initReactI18next } from "react-i18next";

i18n.use(initReactI18next).init({
  lng: "en", // default language
  fallbackLng: "en",
  debug: false,
  interpolation: {
    escapeValue: false,
  },
  resources: {
    en: { translation: require("../public/locales/en/translation.json") },
    lv: { translation: require("../public/locales/lv/translation.json") },
    et: { translation: require("../public/locales/et/translation.json") },
    lt: { translation: require("../public/locales/lt/translation.json") },
    pl: { translation: require("../public/locales/pl/translation.json") },
    sv: { translation: require("../public/locales/sv/translation.json") },
    no: { translation: require("../public/locales/no/translation.json") },
    da: { translation: require("../public/locales/da/translation.json") },
    fi: { translation: require("../public/locales/fi/translation.json") },
  },
});

export default i18n;
