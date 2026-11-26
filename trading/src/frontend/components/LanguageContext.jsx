/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useLayoutEffect, useState } from "react";
import { GENERATED_KHMER_TRANSLATIONS } from "./generatedTranslations";

const LanguageContext = createContext(null);
const LANGUAGE_STORAGE_KEY = "efs-machine-language";

const translatedTextNodes = new WeakMap();
const translatedAttributes = new WeakMap();
const TRANSLATABLE_ATTRIBUTES = ["aria-label", "title", "placeholder", "alt"];
const KHMER_TEXT_OVERRIDES = {
  "You cannot delete the account you are currently using.": "អ្នកមិនអាចលុបគណនីដែលអ្នកកំពុងប្រើបច្ចុប្បន្នបានទេ។",
};

const translateTextValue = (value, language) => {
  if (language !== "km" || typeof value !== "string") return value;

  const match = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const leading = match?.[1] || "";
  const content = match?.[2] || value;
  const trailing = match?.[3] || "";
  const translated = KHMER_TEXT_OVERRIDES[content.trim()] || GENERATED_KHMER_TRANSLATIONS[content.trim()];

  return translated ? `${leading}${translated}${trailing}` : value;
};

const translateRenderedPage = (language) => {
  const root = document.getElementById("root");
  if (!root) return;

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode = walker.nextNode();

  while (textNode) {
    const parent = textNode.parentElement;
    const isTranslatableText = parent
      && !["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName);

    if (isTranslatableText) {
      const current = textNode.nodeValue || "";
      const previous = translatedTextNodes.get(textNode);
      // React may reuse a text node when a route or record changes. Keep the
      // English source separate from the rendered Khmer value so a later
      // update is translated from the new source instead of the old one.
      const original = previous
        && current !== previous.original
        && current !== previous.translated
        ? current
        : previous?.original ?? current;
      const translated = translateTextValue(original, "km");
      translatedTextNodes.set(textNode, { original, translated });
      const nextValue = language === "km" ? translated : original;
      if (current !== nextValue) textNode.nodeValue = nextValue;
    }

    textNode = walker.nextNode();
  }

  root.querySelectorAll("*").forEach((element) => {
    const records = translatedAttributes.get(element) || {};

    TRANSLATABLE_ATTRIBUTES.forEach((attribute) => {
      const current = element.getAttribute(attribute);
      if (current === null) return;

      const previous = records[attribute];
      const previousOriginal = typeof previous === "string" ? previous : previous?.original;
      const previousTranslated = typeof previous === "string"
        ? translateTextValue(previous, "km")
        : previous?.translated;
      const original = previousOriginal !== undefined
        && current !== previousOriginal
        && current !== previousTranslated
        ? current
        : previousOriginal ?? current;
      const translated = translateTextValue(original, "km");
      records[attribute] = { original, translated };
      const nextValue = language === "km" ? translated : original;
      if (current !== nextValue) element.setAttribute(attribute, nextValue);
    });

    if (Object.keys(records).length) translatedAttributes.set(element, records);
  });
};

const KHMER_TRANSLATIONS = {
  "language.switchToEnglish": "ប្តូរទៅភាសាអង់គ្លេស",
  "language.switchToKhmer": "ប្តូរទៅភាសាខ្មែរ",
  "theme.switchToLight": "ប្តូរទៅរបៀបភ្លឺ",
  "theme.switchToDark": "ប្តូរទៅរបៀបងងឹត",

  "nav.home": "ទំព័រដើម",
  "nav.product": "ផលិតផល",
  "nav.distribution": "ដៃគូចែកចាយ",
  "nav.reference": "ឯកសារយោងគម្រោង",
  "nav.about": "អំពីយើង",
  "nav.contact": "ទំនាក់ទំនង",
  "nav.getStarted": "ចាប់ផ្តើម",
  "nav.schneiTecTrading": "SchneiTec Trading",
  "nav.manufacturing": "រោងចក្រ",
  "nav.factory": "រោងចក្រ",
  "nav.productChint": "ផលិតផល CHINT",
  "nav.productHuawei": "ផលិតផល HUAWEI",
  "nav.productLabel": "ផលិតផល",
  "nav.viewAll": "មើលទាំងអស់",
  "nav.lowVoltage": "វ៉ុលទាប",
  "nav.powerTransmissionDistribution": "ការបញ្ជូន និងចែកចាយថាមពល",
  "nav.instrumentsMeters": "ឧបករណ៍វាស់វែង",
  "nav.residentialSolutions": "ដំណោះស្រាយសម្រាប់លំនៅដ្ឋាន",
  "nav.commercialIndustrialSolutions": "ដំណោះស្រាយពាណិជ្ជកម្ម និងឧស្សាហកម្ម",
  "nav.productsHuawei": "ផលិតផល Huawei",
  "nav.depotLocation": "ឃ្លាំង / ទីតាំង",
  "nav.salesSupportContacts": "ទំនាក់ទំនងផ្នែកលក់ សេវាកម្ម និងជំនួយ",
  "nav.projectReferenceChint": "ឯកសារយោងគម្រោង (CHINT)",
  "nav.projectReferenceHuawei": "ឯកសារយោងគម្រោង (HUAWEI)",
  "nav.companyTradingProfile": "ប្រវត្តិក្រុមហ៊ុន SchneiTec Trading",
  "nav.companyManufacturingProfile": "ប្រវត្តិក្រុមហ៊ុនផលិតកម្ម",
  "nav.contactForm": "ទម្រង់ទំនាក់ទំនង",
  "nav.phoneEmailAddress": "ទូរស័ព្ទ អ៊ីមែល និងអាសយដ្ឋាន",
  "nav.productCollections": "បណ្តុំផលិតផល",
  "nav.primaryNavigation": "ការរុករកចម្បង",
  "nav.closeNavigation": "បិទការរុករក",
  "nav.openNavigation": "បើកការរុករក",
  "nav.collection.chint": "ផលិតផល CHINT",
  "nav.collection.huawei": "ផលិតផល HUAWEI",
  "nav.collection.factory": "រោងចក្រ",
  "nav.solution.low-voltage": "វ៉ុលទាប",
  "nav.solution.power-transmission-distribution": "ការបញ្ជូន និងចែកចាយថាមពល",
  "nav.solution.instruments-meters": "ឧបករណ៍វាស់វែង",
  "nav.solution.residential-solution": "ដំណោះស្រាយសម្រាប់លំនៅដ្ឋាន",
  "nav.solution.commercial-industrial-solutions": "ដំណោះស្រាយពាណិជ្ជកម្ម និងឧស្សាហកម្ម",
  "nav.solution.products-huawei": "ផលិតផល Huawei",
  "nav.product.main-power-distribution": "ការចែកចាយថាមពលមេ",
  "nav.product.sub-power-distribution": "ការចែកចាយថាមពលរង",
  "nav.product.final-power-distribution": "ការចែកចាយថាមពលចុងក្រោយ",
  "nav.product.industrial-control": "ការគ្រប់គ្រងឧស្សាហកម្ម",
  "nav.product.transmission": "ការបញ្ជូន",
  "nav.product.distribution": "ការចែកចាយ",
  "nav.product.power-quality-automation": "គុណភាពថាមពល និងស្វ័យប្រវត្តិកម្ម",
  "nav.product.electricity-meter": "ម៉ែត្រអគ្គិសនី",
  "nav.product.product-huawei-all": "ផលិតផល Huawei",

  "dashboard.dashboard": "ផ្ទាំងគ្រប់គ្រង",
  "dashboard.welcome": "សូមស្វាគមន៍",
  "dashboard.mainMenu": "ម៉ឺនុយចម្បង",
  "dashboard.search": "ស្វែងរក",
  "dashboard.profile": "ប្រវត្តិរូប",
  "dashboard.signOut": "ចាកចេញ",
  "dashboard.inventoryManagement": "ការគ្រប់គ្រងសារពើភ័ណ្ឌ",
  "dashboard.apiAttention": "API ត្រូវការការយកចិត្តទុកដាក់",
  "dashboard.apiConnection": "ការតភ្ជាប់ API",
  "dashboard.closeNavigation": "បិទការរុករក",
  "dashboard.openNavigation": "បើកការរុករក",
  "dashboard.themeSwitchToLight": "ប្តូរទៅរបៀបភ្លឺ",
  "dashboard.themeSwitchToDark": "ប្តូរទៅរបៀបងងឹត",
  "dashboard.authChecking": "កំពុងពិនិត្យគណនីរបស់អ្នក...",
  "dashboard.secureWorkspace": "កន្លែងធ្វើការដែលមានសុវត្ថិភាព",
  "dashboard.inventoryManagementTitle": "ការគ្រប់គ្រងសារពើភ័ណ្ឌ",
  "dashboard.signInCatalog": "ចូលប្រើ ដើម្បីគ្រប់គ្រង CHINT ធនធានបច្ចេកទេស និងកាតាឡុករបស់អ្នក។",
  "dashboard.returnToWebsite": "ត្រឡប់ទៅគេហទំព័រ",
  "dashboard.auth.controlDesk": "តុគ្រប់គ្រង SNTT",
  "dashboard.auth.machineCatalogAdministration": "កាតាឡុក CHINT · រដ្ឋបាល",
  "dashboard.auth.welcomeBack": "សូមស្វាគមន៍មកវិញ",
  "dashboard.auth.createYourAccount": "បង្កើតគណនីរបស់អ្នក",
  "dashboard.auth.signInDashboard": "ចូលគណនី ដើម្បីបន្តទៅកាន់ផ្ទាំងគ្រប់គ្រងរបស់អ្នក។",
  "dashboard.auth.registerWorkspace": "ចុះឈ្មោះ ដើម្បីចូលប្រើកន្លែងធ្វើការគ្រប់គ្រងសារពើភ័ណ្ឌ។",
  "dashboard.auth.name": "ឈ្មោះ",
  "dashboard.auth.email": "អ៊ីមែល",
  "dashboard.auth.nameOrEmail": "ឈ្មោះ ឬអ៊ីមែល",
  "dashboard.auth.enterName": "បញ្ចូលឈ្មោះរបស់អ្នក",
  "dashboard.auth.enterNameOrEmail": "បញ្ចូលឈ្មោះ ឬអ៊ីមែលរបស់អ្នក",
  "dashboard.auth.password": "ពាក្យសម្ងាត់",
  "dashboard.auth.enterPassword": "បញ្ចូលពាក្យសម្ងាត់របស់អ្នក",
  "dashboard.auth.createPassword": "បង្កើតពាក្យសម្ងាត់ (យ៉ាងតិច ៨ តួអក្សរ)",
  "dashboard.auth.hidePassword": "លាក់ពាក្យសម្ងាត់",
  "dashboard.auth.showPassword": "បង្ហាញពាក្យសម្ងាត់",
  "dashboard.auth.profileImage": "រូបភាពកម្រងព័ត៌មាន",
  "dashboard.auth.optional": "ស្រេចចិត្ត",
  "dashboard.auth.maximum": "អតិបរមា",
  "dashboard.auth.orSmaller": "ឬតូចជាងនេះ",
  "dashboard.auth.pleaseWait": "សូមរង់ចាំ...",
  "dashboard.auth.signIn": "ចូលគណនី",
  "dashboard.auth.createAccount": "បង្កើតគណនី",
  "dashboard.auth.newToEfsan": "ថ្មីចំពោះ EFSAN មែនទេ?",
  "dashboard.auth.alreadyHaveAccount": "មានគណនីរួចហើយ?",
  "dashboard.auth.accountCreated": "គណនីត្រូវបានបង្កើតដោយជោគជ័យ។ សូមចូលគណនីដើម្បីបន្ត។",
  "dashboard.auth.signedIn": "បានចូលគណនីដោយជោគជ័យ។",
  "dashboard.auth.unableToSignIn": "មិនអាចចូលគណនីបានទេ។",
  "dashboard.auth.profileImageTooLarge": "រូបភាពកម្រងព័ត៌មានត្រូវមានទំហំ {size} ឬតូចជាងនេះ។",
  "dashboard.nav.overview": "ទិដ្ឋភាពទូទៅ",
  "dashboard.nav.machines": "CHINT",
  "dashboard.nav.categories": "ប្រភេទ",
  "dashboard.nav.gallery": "វិចិត្រសាល",
  "dashboard.nav.specs": "លក្ខណៈបច្ចេកទេស",
  "dashboard.nav.pdfs": "ឯកសារ PDF ម៉ាស៊ីន",
  "dashboard.nav.huawei": "Huawei",
  "dashboard.nav.huaweiCategories": "ប្រភេទ Huawei",
  "dashboard.nav.huaweiImages": "វិចិត្រសាល Huawei",
  "dashboard.nav.huaweiPdfs": "ឯកសារ PDF Huawei",
  "dashboard.nav.users": "អ្នកប្រើប្រាស់",
  "dashboard.nav.permissions": "សិទ្ធិបុគ្គលិក",
  "dashboard.search.overview": "សារពើភ័ណ្ឌ",
  "dashboard.search.machines": "CHINT",
  "dashboard.search.categories": "ប្រភេទ",
  "dashboard.search.gallery": "វិចិត្រសាល",
  "dashboard.search.specs": "លក្ខណៈបច្ចេកទេស",
  "dashboard.search.pdfs": "បណ្ណាល័យ PDF",
  "dashboard.search.huawei": "ផលិតផល Huawei",
  "dashboard.search.huaweiCategories": "ប្រភេទ Huawei",
  "dashboard.search.huaweiImages": "វិចិត្រសាល Huawei",
  "dashboard.search.huaweiPdfs": "បណ្ណាល័យ PDF Huawei",
  "dashboard.search.users": "អ្នកប្រើប្រាស់",
  "dashboard.search.permissions": "សិទ្ធិបុគ្គលិក",
  "dashboard.accountManagement": "ការគ្រប់គ្រងគណនី",
  "dashboard.catalogManagement": "ការគ្រប់គ្រងកាតាឡុក",
  "dashboard.add": "បន្ថែម",
  "dashboard.records": "កំណត់ត្រា",
  "dashboard.refresh": "ផ្ទុកទិន្នន័យឡើងវិញ",
  "dashboard.loadingResource": "កំពុងផ្ទុក {resource}...",
  "dashboard.actions": "សកម្មភាព",
  "dashboard.viewDetails": "មើលព័ត៌មានលម្អិតរបស់ {record}",
  "dashboard.editRecord": "កែសម្រួល {record}",
  "dashboard.managePermissionsFor": "គ្រប់គ្រងសិទ្ធិសម្រាប់ {record}",
  "dashboard.deleteRecord": "លុប {record}",
  "dashboard.goToPage": "ទៅទំព័រ {page} នៃ {resource}",
  "dashboard.pageStatus": "ទំព័រ {current} នៃ {total}",
  "dashboard.noMatchingRecords": "រកមិនឃើញកំណត់ត្រាដែលត្រូវគ្នាទេ",
  "dashboard.noRecordsYet": "មិនទាន់មាន {resource} ទេ",
  "dashboard.tryAnotherSearch": "សាកល្បងពាក្យស្វែងរកផ្សេងទៀត។",
  "dashboard.createFirst": "បង្កើត {record} ដំបូងរបស់អ្នក ដើម្បីចាប់ផ្តើម។",
  "dashboard.confirmDelete": "បញ្ជាក់ការលុប",
  "dashboard.deleteQuestion": "លុប {record} នេះឬ?",
  "dashboard.deleteDescription": "នឹងត្រូវបានលុបជាអចិន្ត្រៃយ៍។ សកម្មភាពនេះមិនអាចត្រឡប់វិញបានទេ។",
  "dashboard.deleting": "កំពុងលុប...",
  "dashboard.deletePermanently": "លុបជាអចិន្ត្រៃយ៍",
};

const readSavedLanguage = () => {
  try {
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "km" ? "km" : "en";
  } catch {
    return "en";
  }
};

export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(readSavedLanguage);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;

    try {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
    } catch {
      // The selected language still applies for this session if storage is unavailable.
    }
  }, [language]);

  useLayoutEffect(() => {
    translateRenderedPage(language);

    const root = document.getElementById("root");
    if (!root || typeof MutationObserver === "undefined") return undefined;

    const observer = new MutationObserver(() => translateRenderedPage(language));
    observer.observe(root, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRIBUTES,
    });

    return () => observer.disconnect();
  }, [language]);

  const toggleLanguage = () => {
    setLanguage((currentLanguage) => (currentLanguage === "en" ? "km" : "en"));
  };

  const translate = (key, fallback = key) => (
    language === "km" ? KHMER_TRANSLATIONS[key] || fallback : fallback
  );

  const translateText = (value, fallback = value) => (
    language === "km" ? translateTextValue(String(value ?? fallback), language) : fallback
  );

  return (
    <LanguageContext.Provider value={{ language, setLanguage, toggleLanguage, translate, translateText }}>
      {children}
    </LanguageContext.Provider>
  );
};

export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }

  return context;
};

