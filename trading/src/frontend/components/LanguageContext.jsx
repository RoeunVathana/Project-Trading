/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useLayoutEffect, useState } from "react";
import { attributeDescriptor, rememberAppliedAttribute, rememberAttributeSource, rememberTextSource, siteValue, textDescriptor } from "../siteContent";
import { SITE_EDITOR_KHMER } from "./siteEditorTranslations";

// Share the active language and translation functions across the site.
const LanguageContext = createContext(null);
const LANGUAGE_STORAGE_KEY = "efs-machine-language";

let generatedKhmerTranslations = null;
let generatedKhmerTranslationsPromise = null;
let generatedKhmerFragments = [];
const decodeHtmlEntities = (value) => value
  .replace(/&amp;/g, "&")
  .replace(/&lt;/g, "<")
  .replace(/&gt;/g, ">")
  .replace(/&quot;/g, '"')
  .replace(/&apos;|&#39;/g, "'")
  .replace(/&nbsp;/g, " ");

// Load both Khmer dictionaries once and prepare phrase-level fallback translations.
const loadGeneratedKhmerTranslations = () => {
  if (generatedKhmerTranslations) return Promise.resolve(generatedKhmerTranslations);
  if (!generatedKhmerTranslationsPromise) {
    generatedKhmerTranslationsPromise = Promise.all([
      import("./generatedTranslations"),
      import("./generatedKhmerSupplement"),
    ]).then(([base, supplement]) => {
      generatedKhmerTranslations = {
        ...base.GENERATED_KHMER_TRANSLATIONS,
        ...supplement.GENERATED_KHMER_SUPPLEMENT,
      };
      Object.entries(generatedKhmerTranslations).forEach(([source, translation]) => {
        const decodedSource = decodeHtmlEntities(source);
        if (decodedSource !== source && !generatedKhmerTranslations[decodedSource]) {
          generatedKhmerTranslations[decodedSource] = translation;
        }
      });
      generatedKhmerFragments = Object.entries(generatedKhmerTranslations)
        .filter(([source]) => source.trim().split(/\s+/).length > 1 && source.trim().length >= 6)
        .sort(([left], [right]) => right.length - left.length);
      return generatedKhmerTranslations;
    });
  }
  return generatedKhmerTranslationsPromise;
};

const translatedTextNodes = new WeakMap();
const translatedAttributes = new WeakMap();
const TRANSLATABLE_ATTRIBUTES = ["aria-label", "title", "placeholder", "alt"];
const KHMER_TEXT_OVERRIDES = {
  "CHINT 1000kV/1000MVA Transformer Passes All Tests on First Attempt": "ប្លែងអគ្គិសនី 1000kV/1000MVA របស់ CHINT ឆ្លងកាត់ការធ្វើតេស្តទាំងអស់នៅលើកដំបូង",
  "Young Innovators Gather at the 2026 CHINT Cup Finals": "អ្នកច្នៃប្រឌិតវ័យក្មេងជួបជុំគ្នានៅវគ្គផ្តាច់ព្រ័ត្រ CHINT Cup ឆ្នាំ 2026",
  "Integrated Solar Solutions Improve Grid Compliance": "ដំណោះស្រាយថាមពលព្រះអាទិត្យរួមបញ្ចូលជួយបង្កើនការអនុលោមតាមស្តង់ដារបណ្តាញអគ្គិសនី",
  "View all updates": "មើលព័ត៌មានថ្មីៗទាំងអស់",
  "At least 15 characters": "យ៉ាងហោចណាស់ ១៥ តួអក្សរ",
  "Use 15 or more characters. A passphrase is welcome.": "ប្រើយ៉ាងតិច ១៥ តួអក្សរ។ អាចប្រើឃ្លាសម្ងាត់បាន។",
  "CHINT Projects": "គម្រោង CHINT",
  "Huawei Projects": "គម្រោង Huawei",
  "CHINT projects": "គម្រោង CHINT",
  "Huawei projects": "គម្រោង Huawei",
  "Manage CHINT project cards without changing Huawei projects.": "គ្រប់គ្រងកាតគម្រោង CHINT ដោយមិនផ្លាស់ប្តូរគម្រោង Huawei។",
  "Manage Huawei project cards without changing CHINT projects.": "គ្រប់គ្រងកាតគម្រោង Huawei ដោយមិនផ្លាស់ប្តូរគម្រោង CHINT។",
  "project": "គម្រោង",
  "Project details": "ព័ត៌មានគម្រោង",
  "Location": "ទីតាំង",
  "Schedule and scale": "កាលវិភាគ និងទំហំ",
  "Project metrics": "សូចនាករគម្រោង",
  "Publishing": "ការផ្សព្វផ្សាយ",
  "Card content": "មាតិកាកាត",
  "Project ID": "លេខសម្គាល់គម្រោង",
  "Project title": "ចំណងជើងគម្រោង",
  "Sector": "វិស័យ",
  "Country": "ប្រទេស",
  "Region": "តំបន់",
  "Project location": "ទីតាំងគម្រោង",
  "State / city": "រដ្ឋ / ទីក្រុង",
  "Month / year": "ខែ / ឆ្នាំ",
  "Project scale": "ទំហំគម្រោង",
  "Delivery year": "ឆ្នាំប្រគល់",
  "Capacity (kW)": "សមត្ថភាព (kW)",
  "Site count": "ចំនួនទីតាំង",
  "Storage (kWh)": "ការផ្ទុក (kWh)",
  "Display order": "លំដាប់បង្ហាញ",
  "Project image": "រូបភាពគម្រោង",
  "Card specifications": "លក្ខណៈបច្ចេកទេសកាត",
  "Source URL": "តំណប្រភព",
  "Solar project": "គម្រោងសូឡា",
  "Residential Development": "ការអភិវឌ្ឍលំនៅដ្ឋាន",
  "Manufacturing": "ផលិតកម្ម",
  "City, country": "ទីក្រុង ប្រទេស",
  "Infrastructure": "ហេដ្ឋារចនាសម្ព័ន្ធ",
  "Operational": "កំពុងដំណើរការ",
  "Short description shown on the project card.": "ការពិពណ៌នាខ្លីដែលបង្ហាញលើកាតគម្រោង។",
  "Enter one specification per line using Label: Value.": "បញ្ចូលលក្ខណៈបច្ចេកទេសមួយក្នុងមួយបន្ទាត់ ដោយប្រើ ទម្រង់ ស្លាក៖ តម្លៃ។",
  "Create": "បង្កើត",
  "Update": "កែប្រែ",
  "Cancel": "បោះបង់",
  "Saving...": "កំពុងរក្សាទុក...",
  "Save profile": "រក្សាទុកប្រវត្តិរូប",
  "Save changes": "រក្សាទុកការកែប្រែ",
  "Select": "ជ្រើសរើស",
  "Search": "ស្វែងរក",
  "No matching names found.": "រកមិនឃើញឈ្មោះដែលត្រូវគ្នាទេ។",
  "Choose a replacement file (optional)": "ជ្រើសរើសឯកសារជំនួស (ជាជម្រើស)",
  "Select files to upload": "ជ្រើសរើសឯកសារដើម្បីផ្ទុកឡើង",
  "Choose a file": "ជ្រើសរើសឯកសារ",
  "files selected": "ឯកសារត្រូវបានជ្រើសរើស",
  "Current file": "ឯកសារបច្ចុប្បន្ន",
  "Open file": "បើកឯកសារ",
  "Maximum": "អតិបរមា",
  "Remove current video": "លុបវីដេអូបច្ចុប្បន្ន",
  "Edit your profile": "កែប្រែប្រវត្តិរូបរបស់អ្នក",
  "PROFILE SETTINGS": "ការកំណត់ប្រវត្តិរូប",
  "EDIT RECORD": "កែប្រែកំណត់ត្រា",
  "NEW RECORD": "កំណត់ត្រាថ្មី",
  "You cannot delete the account you are currently using.": "អ្នកមិនអាចលុបគណនីដែលអ្នកកំពុងប្រើបច្ចុប្បន្នបានទេ។",
  "Telegram Support": "ជំនួយ Telegram",
  "Telegram support": "ជំនួយ Telegram",
  "Telegram username": "ឈ្មោះអ្នកប្រើ Telegram",
  "Button label": "ស្លាកប៊ូតុង",
  "Manage the public Telegram support button and its destination.": "គ្រប់គ្រងប៊ូតុងជំនួយ Telegram សាធារណៈ និងទិសដៅរបស់វា។",
  "Technical inquiries": "សំណួរបច្ចេកទេស",
  "technical inquiry": "សំណួរបច្ចេកទេស",
  "Review and manage technical inquiries submitted from the website.": "ពិនិត្យ និងគ្រប់គ្រងសំណួរបច្ចេកទេសដែលបានផ្ញើពីគេហទំព័រ។",
  "Inquiry type": "ប្រភេទសំណួរ",
  "Type": "ប្រភេទ",
  "Quotation": "ស្នើសុំតម្លៃ",
  "Feasibility": "លទ្ធភាព",
  "Spares": "គ្រឿងបន្លាស់",
  "Machine series": "ស៊េរីម៉ាស៊ីន",
  "Organization": "អង្គការ",
  "Status": "ស្ថានភាព",
  "New": "ថ្មី",
  "In progress": "កំពុងដំណើរការ",
  "Resolved": "បានដោះស្រាយ",
  "Closed": "បានបិទ",
  "Send inquiry": "ផ្ញើសំណួរ",
  "Sending...": "កំពុងផ្ញើ...",
  "Sending your inquiry...": "កំពុងផ្ញើសំណួររបស់អ្នក...",
  "Your inquiry was sent successfully. Our team will contact you soon.": "សំណួររបស់អ្នកត្រូវបានផ្ញើដោយជោគជ័យ។ ក្រុមការងាររបស់យើងនឹងទាក់ទងអ្នកក្នុងពេលឆាប់ៗនេះ។",
  "Inquiry sent successfully": "សំណួរត្រូវបានផ្ញើដោយជោគជ័យ",
  "Thank you. Our team will contact you soon.": "សូមអរគុណ។ ក្រុមការងាររបស់យើងនឹងទាក់ទងអ្នកក្នុងពេលឆាប់ៗនេះ។",
  "Close notification": "បិទការជូនដំណឹង",
  "Unable to send your inquiry. Please try again.": "មិនអាចផ្ញើសំណួររបស់អ្នកបានទេ។ សូមព្យាយាមម្តងទៀត។",
  "Your inquiry will be sent securely to the SchneiTec Trading team.": "សំណួររបស់អ្នកនឹងត្រូវបានផ្ញើដោយសុវត្ថិភាពទៅកាន់ក្រុមការងារ SchneiTec Trading។",
  "Request pricing, lead time, and a formal offer.": "ស្នើសុំព័ត៌មានតម្លៃ រយៈពេលដឹកជញ្ជូន និងសំណើផ្លូវការ។",
  "Discuss the right technical solution for your project.": "ពិភាក្សាអំពីដំណោះស្រាយបច្ចេកទេសដែលសមស្របសម្រាប់គម្រោងរបស់អ្នក។",
  "Find replacement parts and maintenance support.": "ស្វែងរកគ្រឿងបន្លាស់ និងជំនួយថែទាំ។",
  "Get help with installation, operation, or service.": "ទទួលជំនួយអំពីការដំឡើង ប្រតិបត្តិការ ឬសេវាកម្ម។",
  "EFSAN CHINT / INVENTORY": "EFSAN CHINT / សារពើភ័ណ្ឌ",
  "EFSAN HUAWEI / PRODUCT": "EFSAN HUAWEI / ផលិតផល",
  "CHINT Inventory Management": "ការគ្រប់គ្រងសារពើភ័ណ្ឌ CHINT",
  "Huawei Product Management": "ការគ្រប់គ្រងផលិតផល Huawei",
  "Manage CHINT inventory, categories, and technical resources.": "គ្រប់គ្រងសារពើភ័ណ្ឌ CHINT ប្រភេទ និងធនធានបច្ចេកទេស។",
  "Manage Huawei products, categories, gallery images, and technical PDFs.": "គ្រប់គ្រងផលិតផល Huawei ប្រភេទ រូបភាពវិចិត្រសាល និងឯកសារ PDF បច្ចេកទេស។",
  "Product catalog": "កាតាឡុកផលិតផល",
  "CHINT": "CHINT",
  "Add CHINT product": "បន្ថែមផលិតផល CHINT",
  "Add product": "បន្ថែមផលិតផល",
  "Add Category": "បន្ថែមប្រភេទ",
  "Add Gallery image": "បន្ថែមរូបភាពវិចិត្រសាល",
  "Add Specification": "បន្ថែមលក្ខណៈបច្ចេកទេស",
  "Add PDF document": "បន្ថែមឯកសារ PDF",
  "Add Huawei product": "បន្ថែមផលិតផល Huawei",
  "Add Huawei category": "បន្ថែមប្រភេទ Huawei",
  "Add Huawei product image": "បន្ថែមរូបភាពផលិតផល Huawei",
  "Add Huawei PDF": "បន្ថែម PDF Huawei",
  "Create CHINT product": "បង្កើតផលិតផល CHINT",
  "Create category": "បង្កើតប្រភេទ",
  "Create gallery image": "បង្កើតរូបភាពវិចិត្រសាល",
  "Create specification": "បង្កើតលក្ខណៈបច្ចេកទេស",
  "Create PDF document": "បង្កើតឯកសារ PDF",
  "Create Huawei product": "បង្កើតផលិតផល Huawei",
  "Create Huawei category": "បង្កើតប្រភេទ Huawei",
  "Create Huawei product image": "បង្កើតរូបភាពផលិតផល Huawei",
  "Create Huawei PDF": "បង្កើត PDF Huawei",
  "CHINT product": "ផលិតផល CHINT",
  "category": "ប្រភេទ",
  "gallery image": "រូបភាពវិចិត្រសាល",
  "specification": "លក្ខណៈបច្ចេកទេស",
  "PDF document": "ឯកសារ PDF",
  "Huawei Products": "ផលិតផល Huawei",
  "Huawei product": "ផលិតផល Huawei",
  "Huawei Categories": "ប្រភេទ Huawei",
  "Huawei category": "ប្រភេទ Huawei",
  "Huawei Gallery": "វិចិត្រសាល Huawei",
  "Huawei product image": "រូបភាពផលិតផល Huawei",
  "Huawei PDF Library": "បណ្ណាល័យ PDF Huawei",
  "Huawei PDF": "PDF Huawei",
  "Manage CHINT inventory, categories, and technical details.": "គ្រប់គ្រងសារពើភ័ណ្ឌ CHINT ប្រភេទ និងព័ត៌មានលម្អិតបច្ចេកទេស។",
  "Group CHINT products and control which categories are active.": "រៀបចំផលិតផល CHINT ជាក្រុម និងគ្រប់គ្រងប្រភេទដែលសកម្ម។",
  "Upload, order, and manage CHINT gallery images.": "ផ្ទុកឡើង រៀបលំដាប់ និងគ្រប់គ្រងរូបភាពវិចិត្រសាល CHINT។",
  "Build the specification sections and bullet points shown with each CHINT product. Add one row per bullet, or enter multiple values on separate lines.": "បង្កើតផ្នែកលក្ខណៈបច្ចេកទេស និងចំណុចរាយដែលបង្ហាញជាមួយផលិតផល CHINT នីមួយៗ។ បន្ថែមមួយជួរសម្រាប់ចំណុចនីមួយៗ ឬបញ្ចូលតម្លៃជាច្រើនតាមបន្ទាត់។",
  "Attach product manuals, catalogs, and technical documents.": "ភ្ជាប់សៀវភៅណែនាំផលិតផល កាតាឡុក និងឯកសារបច្ចេកទេស។",
  "Manage Huawei products and their catalog relationships.": "គ្រប់គ្រងផលិតផល Huawei និងទំនាក់ទំនងកាតាឡុករបស់ពួកគេ។",
  "Manage the Huawei product categories used by products and site pages.": "គ្រប់គ្រងប្រភេទផលិតផល Huawei ដែលប្រើដោយផលិតផល និងទំព័រគេហទំព័រ។",
  "Attach and order product images for the Huawei catalog.": "ភ្ជាប់ និងរៀបលំដាប់រូបភាពផលិតផលសម្រាប់កាតាឡុក Huawei។",
  "Store product PDF metadata for datasheets and technical documents.": "រក្សាទុកទិន្នន័យ PDF ផលិតផលសម្រាប់សន្លឹកទិន្នន័យ និងឯកសារបច្ចេកទេស។",
  "Create, update, and remove dashboard users and their access credentials.": "បង្កើត កែប្រែ និងលុបអ្នកប្រើប្រាស់ផ្ទាំងគ្រប់គ្រង និងព័ត៌មានចូលប្រើរបស់ពួកគេ។",
  "CHINT name": "ឈ្មោះ CHINT",
  "CHINT type": "ប្រភេទ CHINT",
  "CHINT image": "រូបភាព CHINT",
  "CHINT video": "វីដេអូ CHINT",
  "Model": "ម៉ូដែល",
  "Power": "ថាមពល",
  "Precision": "ភាពជាក់លាក់",
  "Availability": "ភាពអាចរកបាន",
  "Badge": "ស្លាក",
  "Description": "ការពិពណ៌នា",
  "Sort order": "លំដាប់តម្រៀប",
  "Specifications": "លក្ខណៈបច្ចេកទេស",
  "PDF library": "បណ្ណាល័យ PDF",
  "Document name": "ឈ្មោះឯកសារ",
  "PDF files": "ឯកសារ PDF",
  "Brand": "ម៉ាក",
  "Model code": "លេខកូដម៉ូដែល",
  "Product name": "ឈ្មោះផលិតផល",
  "Base image": "រូបភាពមូលដ្ឋាន",
  "Product images": "រូបភាពផលិតផល",
  "Alt text": "អត្ថបទជំនួស",
  "Primary image": "រូបភាពចម្បង",
  "Title": "ចំណងជើង",
  "Published": "បានផ្សព្វផ្សាយ",
  "Email": "អ៊ីមែល",
  "Name": "ឈ្មោះ",
  "Select category": "ជ្រើសរើសប្រភេទ",
  "Select chint": "ជ្រើសរើស CHINT",
  "Select product": "ជ្រើសរើសផលិតផល",
  "Search category...": "ស្វែងរកប្រភេទ...",
  "Search chint...": "ស្វែងរក CHINT...",
  "Search product...": "ស្វែងរកផលិតផល...",
  "Total CHINT products": "ផលិតផល CHINT សរុប",
  "Total products": "ផលិតផលសរុប",
  "Categories": "ប្រភេទ",
  "Gallery images": "រូបភាពវិចិត្រសាល",
  "PDF documents": "ឯកសារ PDF",
  "CHINT inventory": "សារពើភ័ណ្ឌ CHINT",
  "CHINT product groups": "ក្រុមផលិតផល CHINT",
  "Product groups": "ក្រុមផលិតផល",
  "Visual resources": "ធនធានរូបភាព",
  "Product media": "មេឌៀផលិតផល",
  "Huawei catalog": "កាតាឡុក Huawei",
  "Technical library": "បណ្ណាល័យបច្ចេកទេស",
  "CHINT CATALOG MIX": "ចម្រុះកាតាឡុក CHINT",
  "HUAWEI CATALOG MIX": "ចម្រុះកាតាឡុក HUAWEI",
  "CHINT products by category": "ផលិតផល CHINT តាមប្រភេទ",
  "Products by category": "ផលិតផលតាមប្រភេទ",
  "All inventory": "សារពើភ័ណ្ឌទាំងអស់",
  "Published catalog": "កាតាឡុកដែលបានផ្សព្វផ្សាយ",
  "CHINT CATALOG": "កាតាឡុក CHINT",
  "HUAWEI CATALOG": "កាតាឡុក HUAWEI",
  "Recently added CHINT products": "ផលិតផល CHINT ដែលបានបន្ថែមថ្មីៗ",
  "Recently added products": "ផលិតផលដែលបានបន្ថែមថ្មីៗ",
  "CHINT SHORTCUTS": "ផ្លូវកាត់ CHINT",
  "HUAWEI SHORTCUTS": "ផ្លូវកាត់ HUAWEI",
  "NO CHINT RECORDS YET": "មិនទាន់មានកំណត់ត្រា CHINT ទេ",
  "NO HUAWEI RECORDS YET": "មិនទាន់មានកំណត់ត្រា HUAWEI ទេ",
  "Add your first CHINT product to populate the catalog.": "បន្ថែមផលិតផល CHINT ដំបូងរបស់អ្នក ដើម្បីបំពេញកាតាឡុក។",
  "Add your first Huawei product to populate the catalog.": "បន្ថែមផលិតផល Huawei ដំបូងរបស់អ្នក ដើម្បីបំពេញកាតាឡុក។",
  "Add CHINT products and categories to see the catalog mix.": "បន្ថែមផលិតផល និងប្រភេទ CHINT ដើម្បីមើលចម្រុះកាតាឡុក។",
  "Add Huawei products and categories to see the catalog mix.": "បន្ថែមផលិតផល និងប្រភេទ Huawei ដើម្បីមើលចម្រុះកាតាឡុក។",
  "No CHINT category data yet.": "មិនទាន់មានទិន្នន័យប្រភេទ CHINT ទេ។",
  "No HUAWEI category data yet.": "មិនទាន់មានទិន្នន័យប្រភេទ HUAWEI ទេ។",
  "Uncategorized": "មិនទាន់ចាត់ជាប្រភេទ",
  "Turning Centers": "មជ្ឈមណ្ឌលក្រឡឹង",
  "Milling Centers": "មជ្ឈមណ្ឌលកិន",
  "views": "ដងមើល",
  "products": "ផលិតផល",
  "Admin": "អ្នកគ្រប់គ្រង",
  "Staff": "បុគ្គលិក",
  "Products": "ផលិតផល",
  "Solutions": "ដំណោះស្រាយ",
  "About Us": "អំពីយើង",
  "Services": "សេវាកម្ម",
  "Low-voltage": "វ៉ុលទាប",
  "Power Transmission and Distribution": "ការបញ្ជូន និងចែកចាយថាមពល",
  "Low-voltage Switchgear and Software": "ឧបករណ៍បិទបើកវ៉ុលទាប និងកម្មវិធី",
  "Instruments and Meters": "ឧបករណ៍ និងម៉ែត្រ",
  "EV Charging": "ការសាករថយន្តអគ្គិសនី",
  "Transmission Grid": "បណ្តាញបញ្ជូន",
  "Distribution Grid": "បណ្តាញចែកចាយ",
  "Generator Equipment": "ឧបករណ៍ម៉ាស៊ីនភ្លើង",
  "Modern Logistics Equipment": "ឧបករណ៍ភស្តុភារទំនើប",
  "Pumps and Vacuum Equipment": "ឧបករណ៍បូម និងសុញ្ញកាស",
  "Food and Beverage": "អាហារ និងភេសជ្ជៈ",
  "Mining Machinery": "គ្រឿងចក្រជីកយករ៉ែ",
  "HVAC": "ប្រព័ន្ធ HVAC",
  "Elevator": "ជណ្តើរយន្ត",
  "Data Center": "មជ្ឈមណ្ឌលទិន្នន័យ",
  "Residential PV & ESS": "ប្រព័ន្ធ PV និង ESS សម្រាប់លំនៅដ្ឋាន",
  "Utility PV & ESS": "ប្រព័ន្ធ PV និង ESS សម្រាប់បណ្តាញអគ្គិសនី",
  "Commercial and Industry PV": "PV សម្រាប់ពាណិជ្ជកម្ម និងឧស្សាហកម្ម",
  "Oil & Gas": "ប្រេង និងឧស្ម័ន",
  "Metallurgical": "លោហធាតុ",
  "Rail Transportation": "ការដឹកជញ្ជូនតាមផ្លូវដែក",
  "Buildings": "អគារ",
  "CHINT Global": "CHINT សកល",
  "Blog": "ប្លុក",
  "News": "ព័ត៌មាន",
  "Careers": "ឱកាសការងារ",
  "Locate Us": "ទីតាំងរបស់យើង",
  "Contact Us": "ទាក់ទងមកយើងខ្ញុំ",
  "Privacy Policy": "គោលការណ៍ឯកជនភាព",
  "Project Reference": "ឯកសារយោងគម្រោង",
  "Corporate Reports": "របាយការណ៍សាជីវកម្ម",
  "Phone": "ទូរស័ព្ទ",
  "Mailbox": "ប្រអប់សំបុត្រ",
  "Website": "គេហទំព័រ",
  "Follow us": "តាមដានយើង",
  "© 2026 SCHNEITEC TRADING. ALL RIGHTS RESERVED.": "© 2026 SCHNEITEC TRADING. រក្សាសិទ្ធិគ្រប់យ៉ាង។",
  "SchneiTec Trading / Power Systems": "SchneiTec Trading / ប្រព័ន្ធថាមពល",
  "ACCESS CONTROL": "ការគ្រប់គ្រងសិទ្ធិចូលប្រើ",
  "Staff permissions": "សិទ្ធិចូលប្រើរបស់បុគ្គលិក",
  "Choose which parts of the inventory workspace each staff member can manage.": "ជ្រើសរើសផ្នែកនៃប្រព័ន្ធសារពើភ័ណ្ឌដែលបុគ្គលិកម្នាក់ៗអាចគ្រប់គ្រងបាន។",
  "Back to users": "ត្រឡប់ទៅអ្នកប្រើប្រាស់",
  "No staff accounts yet": "មិនទាន់មានគណនីបុគ្គលិកទេ",
  "Create a staff account first, then return here to assign access.": "សូមបង្កើតគណនីបុគ្គលិកជាមុន រួចត្រឡប់មកទីនេះដើម្បីកំណត់សិទ្ធិចូលប្រើ។",
  "Go to users": "ទៅកាន់អ្នកប្រើប្រាស់",
  "Staff member": "បុគ្គលិក",
  "EDITING ACCESS FOR": "កំពុងកែសម្រួលសិទ្ធិរបស់",
  "PERMISSION MATRIX": "តារាងសិទ្ធិចូលប្រើ",
  "Select the actions this staff member may perform.": "ជ្រើសរើសសកម្មភាពដែលបុគ្គលិកនេះអាចធ្វើបាន។",
  "permissions selected": "សិទ្ធិត្រូវបានជ្រើសរើស",
  "Administrators automatically have full access.": "អ្នកគ្រប់គ្រងមានសិទ្ធិចូលប្រើពេញលេញដោយស្វ័យប្រវត្តិ។",
  "Staff permissions updated.": "បានធ្វើបច្ចុប្បន្នភាពសិទ្ធិបុគ្គលិក។",
  "CHINT gallery": "វិចិត្រសាល CHINT",
  "CHINT PDFs": "ឯកសារ PDF CHINT",
  "Huawei products": "ផលិតផល Huawei",
  "Huawei categories": "ប្រភេទ Huawei",
  "Huawei gallery": "រូបភាពវិចិត្រសាល Huawei",
  "Huawei PDFs": "ឯកសារ PDF Huawei",
  "Province projects": "គម្រោងដៃគូតាមខេត្ត",
  "View": "មើល",
  "Edit": "កែប្រែ",
  "Delete": "លុប",
};

// Add translations for the province-project dashboard and public province pages.
// These labels are kept here so React-rendered text changes immediately with the language toggle.
const PROVINCE_PROJECT_KHMER_OVERRIDES = {
  "Province Projects": "គម្រោងតាមខេត្ត",
  "province project": "គម្រោងតាមខេត្ត",
  "Province name": "ឈ្មោះខេត្ត",
  "Select province name": "ជ្រើសរើសឈ្មោះខេត្ត",
  "Partner ID": "លេខសម្គាល់ដៃគូ",
  "Partner name": "ឈ្មោះដៃគូ",
  "Project type": "ប្រភេទគម្រោង",
  "Project focus": "ការផ្តោតសំខាន់របស់គម្រោង",
  "Commercial and service-area projects": "គម្រោងពាណិជ្ជកម្ម និងតំបន់សេវាកម្ម",
  "Status": "ស្ថានភាព",
  "Still have": "នៅមាន",
  "Closed shop": "បិទអាជីវកម្ម",
  "Moved, stopped selling": "បានផ្លាស់ទី ឈប់លក់",
  "Not checked": "មិនទាន់បានពិនិត្យ",
  "PARTNER DETAILS": "ព័ត៌មានលម្អិតដៃគូ",
  "Sales representative": "តំណាងផ្នែកលក់",
  "Representative code": "លេខកូដតំណាង",
  "Address": "អាសយដ្ឋាន",
  "Date installed": "កាលបរិច្ឆេទដំឡើង",
  "Latitude": "រយៈទទឹង",
  "Longitude": "រយៈបណ្តោយ",
  "Map URL": "តំណ URL ផែនទី",
  "Media": "ឯកសារមេឌៀ",
  "Main project image": "រូបភាពសំខាន់របស់គម្រោង",
  "Gallery image files": "ឯកសាររូបភាពវិចិត្រសាល",
  "Gallery image URLs": "តំណ URL រូបភាពវិចិត្រសាល",
  "Description": "ការពិពណ៌នា",
  "Content": "ខ្លឹមសារ",
  "Display order": "លំដាប់បង្ហាញ",
  "Published": "បានផ្សព្វផ្សាយ",
  "Choose one or more image files. You can also paste image URLs below.": "ជ្រើសរើសឯកសាររូបភាពមួយ ឬច្រើន។ អ្នកក៏អាចបិទភ្ជាប់ URL រូបភាពខាងក្រោមបាន។",
  "Paste one image URL per line, or choose image files above.": "បញ្ចូល URL រូបភាពមួយក្នុងមួយបន្ទាត់ ឬជ្រើសរើសឯកសាររូបភាពខាងលើ។",
  "Sign board confirmation / 2026": "ការបញ្ជាក់ផ្ទាំងស្លាក / ២០២៦",
  "Distribution Partner": "ដៃគូចែកចាយ",
  "Sign Board List": "បញ្ជីផ្ទាំងស្លាក",
  "Review sign board status, location, responsible sales representative, and map link for this province.": "ពិនិត្យស្ថានភាពផ្ទាំងស្លាក ទីតាំង តំណាងផ្នែកលក់ និងតំណភ្ជាប់ផែនទីរបស់ខេត្តនេះ។",
  "Sales representatives": "តំណាងផ្នែកលក់",
  "Who covers which partners": "អ្នកណាទទួលខុសត្រូវលើដៃគូណាខ្លះ",
  "sign board partners · 10 depots": "ដៃគូផ្ទាំងស្លាក · ឃ្លាំង ១០",
  "Partner list / sign board status": "បញ្ជីដៃគូ / ស្ថានភាពផ្ទាំងស្លាក",
  "All": "ទាំងអស់",
  "Distribution Partners": "ដៃគូចែកចាយ",
  "Review sign-board status and contact coverage for this province.": "ពិនិត្យស្ថានភាពផ្ទាំងស្លាក និងការទទួលខុសត្រូវទំនាក់ទំនងសម្រាប់ខេត្តនេះ។",
  "All locations": "ទីតាំងទាំងអស់",
  "Filter distribution partners": "ត្រងដៃគូចែកចាយ",
  "View on detail": "មើលព័ត៌មានលម្អិត",
  "Previous": "មុន",
  "Next": "បន្ទាប់",
  "Page": "ទំព័រ",
  "of": "នៃ",
  "Needs action": "ត្រូវការសកម្មភាព",
  "Main sign board photo": "រូបភាពផ្ទាំងស្លាកសំខាន់",
  "Sign board photos": "រូបភាពផ្ទាំងស្លាក",
  "Partner details": "ព័ត៌មានលម្អិតដៃគូ",
  "Partner No.": "លេខដៃគូ",
  "Sales rep": "តំណាងផ្នែកលក់",
  "Sign board status": "ស្ថានភាពផ្ទាំងស្លាក",
  "Not recorded": "មិនទាន់បានកត់ត្រា",
  "Responsible sales representative · 17 partners": "តំណាងផ្នែកលក់ដែលទទួលខុសត្រូវ · ដៃគូ ១៧",
  "Sign board photo": "រូបភាពផ្ទាំងស្លាក",
  "Region": "តំបន់",
  "Map link": "តំណភ្ជាប់ផែនទី",
  "Province map available": "មានផែនទីខេត្ត",
  "Location": "ទីតាំង",
  "Open in Google Maps": "បើកក្នុង Google Maps",
  "More from": "បន្ថែមពី",
  "Other partners of this sales rep": "ដៃគូផ្សេងទៀតរបស់តំណាងផ្នែកលក់នេះ",
  "View on map": "មើលលើផែនទី",
  "Back to list": "ត្រឡប់ទៅបញ្ជី",
  "Phnom Penh": "ភ្នំពេញ",
  "Banteay Meanchey": "បន្ទាយមានជ័យ",
  "Battambang": "បាត់ដំបង",
  "Kampong Cham": "កំពង់ចាម",
  "Kampong Chhnang": "កំពង់ឆ្នាំង",
  "Kampong Speu": "កំពង់ស្ពឺ",
  "Kampong Thom": "កំពង់ធំ",
  "Kampot": "កំពត",
  "Kandal": "កណ្តាល",
  "Kep": "កែប",
  "Koh Kong": "កោះកុង",
  "Kratie": "ក្រចេះ",
  "Mondulkiri": "មណ្ឌលគិរី",
  "Oddar Meanchey": "ឧត្តរមានជ័យ",
  "Pailin": "ប៉ៃលិន",
  "Preah Vihear": "ព្រះវិហារ",
  "Prey Veng": "ព្រៃវែង",
  "Pursat": "ពោធិ៍សាត់",
  "Ratanakiri": "រតនគិរី",
  "Siem Reap": "សៀមរាប",
  "Preah Sihanouk": "ព្រះសីហនុ",
  "Stung Treng": "ស្ទឹងត្រែង",
  "Svay Rieng": "ស្វាយរៀង",
  "Takeo": "តាកែវ",
  "Tbong Khmum": "ត្បូងឃ្មុំ",
  "Urban power distribution": "ការចែកចាយថាមពលទីក្រុង",
  "Border and commercial distribution": "ការចែកចាយសម្រាប់តំបន់ព្រំដែន និងពាណិជ្ជកម្ម",
  "Agricultural and commercial distribution": "ការចែកចាយសម្រាប់កសិកម្ម និងពាណិជ្ជកម្ម",
  "Industrial and commercial distribution": "ការចែកចាយសម្រាប់ឧស្សាហកម្ម និងពាណិជ្ជកម្ម",
  "Rural utility distribution": "ការចែកចាយបណ្តាញជនបទ",
  "Industrial development distribution": "ការចែកចាយសម្រាប់ការអភិវឌ្ឍឧស្សាហកម្ម",
  "Rural infrastructure distribution": "ការចែកចាយហេដ្ឋារចនាសម្ព័ន្ធជនបទ",
  "Coastal and tourism distribution": "ការចែកចាយតំបន់ឆ្នេរ និងទេសចរណ៍",
  "Industrial and logistics distribution": "ការចែកចាយឧស្សាហកម្ម និងដឹកជញ្ជូន",
  "Coastal infrastructure distribution": "ការចែកចាយហេដ្ឋារចនាសម្ព័ន្ធតំបន់ឆ្នេរ",
  "Coastal and industrial distribution": "ការចែកចាយតំបន់ឆ្នេរ និងឧស្សាហកម្ម",
  "Rural utility network": "បណ្តាញអគ្គិសនីជនបទ",
  "Renewable and rural energy": "ថាមពលកកើតឡើងវិញ និងថាមពលជនបទ",
  "Rural network expansion": "ការពង្រីកបណ្តាញជនបទ",
  "Commercial and rural distribution": "ការចែកចាយពាណិជ្ជកម្ម និងជនបទ",
  "Tourism and commercial distribution": "ការចែកចាយទេសចរណ៍ និងពាណិជ្ជកម្ម",
  "Border and industrial distribution": "ការចែកចាយតំបន់ព្រំដែន និងឧស្សាហកម្ម",
  "Agricultural and rural distribution": "ការចែកចាយកសិកម្ម និងជនបទ",
  "Agricultural and industrial distribution": "ការចែកចាយកសិកម្ម និងឧស្សាហកម្ម",
};

// Translate a full phrase when possible, then try composing it from known phrases.
const translateTextValue = (value, language) => {
  if (language !== "km" || typeof value !== "string") return value;

  const match = value.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const leading = match?.[1] || "";
  const content = match?.[2] || value;
  const trailing = match?.[3] || "";
  const itemCount = /^(\d+) items$/.exec(content.trim());
  let translated = PROVINCE_PROJECT_KHMER_OVERRIDES[content.trim()]
    || KHMER_TEXT_OVERRIDES[content.trim()]
    || SITE_EDITOR_KHMER[content.trim()]
    || (itemCount ? `${itemCount[1]} ធាតុ` : null)
    || generatedKhmerTranslations?.[content.trim()];

  if (!translated && generatedKhmerFragments.length) {
    let composed = content;
    for (const [source, target] of generatedKhmerFragments) {
      if (composed.includes(source)) composed = composed.replaceAll(source, target);
    }
    if (composed !== content) translated = composed;
  }

  return translated ? `${leading}${translated}${trailing}` : value;
};

const localizedSiteOverride = (descriptor, language) => {
  const override = siteValue(descriptor, language);
  if (override !== undefined || language !== "km") return override;
  const englishOverride = siteValue(descriptor, "en");
  return englishOverride === undefined ? undefined : translateTextValue(englishOverride, "km");
};

// Translate one text node while keeping its original text for future language changes.
const translateTextNode = (textNode, language) => {
  const parent = textNode.parentElement;
  const isTranslatableText = parent
    && !["SCRIPT", "STYLE", "TEXTAREA"].includes(parent.tagName);
  if (!isTranslatableText) return;

  const current = textNode.nodeValue || "";
  const previous = translatedTextNodes.get(textNode);
  // React can reuse a text node after a route or record changes. Keep its
  // source text so a later update is translated from English, not Khmer.
  const original = previous
    && current !== previous.original
    && current !== previous.translated
    && current !== previous.applied
    ? current
    : previous?.original ?? current;
  const translated = translateTextValue(original, "km");
  rememberTextSource(textNode, original);
  const override = localizedSiteOverride(textDescriptor(textNode), language);
  const nextValue = override === undefined ? language === "km" ? translated : original : override;
  translatedTextNodes.set(textNode, { original, translated, applied: nextValue });
  if (current !== nextValue) textNode.nodeValue = nextValue;
};

const translateElementAttributes = (
  element,
  language,
  attributes = TRANSLATABLE_ATTRIBUTES,
) => {
  const records = translatedAttributes.get(element) || {};

  attributes.forEach((attribute) => {
    if (!attribute) return;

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
      && current !== previous?.applied
      ? current
      : previousOriginal ?? current;
    const translated = translateTextValue(original, "km");
    rememberAttributeSource(element, attribute, original);
    const override = localizedSiteOverride(attributeDescriptor(element, attribute), language);
    const nextValue = override === undefined ? language === "km" ? translated : original : override;
    records[attribute] = { original, translated, applied: nextValue };
    rememberAppliedAttribute(element, attribute, nextValue);
    if (current !== nextValue) element.setAttribute(attribute, nextValue);
  });

  if (Object.keys(records).length) translatedAttributes.set(element, records);
};

// Translate text and supported attributes inside a newly rendered DOM subtree.
const translateSubtree = (root, language) => {
  if (root.nodeType === Node.TEXT_NODE) {
    translateTextNode(root, language);
    return;
  }
  if (root.nodeType !== Node.ELEMENT_NODE) return;

  translateElementAttributes(root, language);

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  let textNode = walker.nextNode();
  while (textNode) {
    translateTextNode(textNode, language);
    textNode = walker.nextNode();
  }

  root.querySelectorAll("*").forEach((element) => {
    translateElementAttributes(element, language);
  });
};

// Apply the selected language to all content currently rendered in the app.
const translateRenderedPage = (language) => {
  const root = document.getElementById("root");
  if (root) translateSubtree(root, language);
};

const KHMER_TRANSLATIONS = {
  "language.switchToEnglish": "ប្តូរទៅភាសាអង់គ្លេស",
  "language.switchToKhmer": "ប្តូរទៅភាសាខ្មែរ",
  "theme.switchToLight": "ប្តូរទៅរបៀបភ្លឺ",
  "theme.switchToDark": "ប្តូរទៅរបៀបងងឹត",
  "support.button": "ជំនួយ",
  "support.ariaLabel": "ទាក់ទងផ្នែកជំនួយ",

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
  "nav.solution.power-transmission-distribution": "វ៉ុលមធ្យម (LV និង HV)",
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

  // Factory profile content is rendered by React, so it needs explicit keys
  // in addition to the DOM translation fallback used by older pages.
  "factory.title": "រោងចក្រ SchneiTec CHINT",
  "factory.breadcrumb": "ផ្លូវបង្ហាញទីតាំង",
  "factory.breadcrumbFactory": "រោងចក្រ",
  "factory.breadcrumbPanels": "រោងចក្របន្ទះ MV និង LV",
  "factory.overview": "ព័ត៌មានទូទៅអំពីរោងចក្រ",
  "factory.intro": "SchneiTec CHINT Co., LTD ត្រូវបានបង្កើតឡើងនៅខែមីនា ឆ្នាំ ២០២១ ជាក្រុមហ៊ុន Joint Venture របស់ SchneiTec Group និង CHINT Group។ រោងចក្រនេះផ្តោតលើផលិតផល MV អភិវឌ្ឍសមត្ថភាពរចនា សមត្ថភាពផលិតក្នុងស្រុក សមត្ថភាពដំឡើង និងសេវាកម្មក្រោយការលក់ ព្រមទាំងបណ្តុះបណ្តាលក្រុមការងារផ្នែកលក់ ការគ្រប់គ្រង និងបច្ចេកទេសក្នុងស្រុក។",
  "factory.visionLabel": "ចក្ខុវិស័យ៖",
  "factory.vision": "ផ្តល់ថាមពលសម្រាប់កម្ពុជាដែលមានសុវត្ថិភាព បៃតង ងាយស្រួល និងមានប្រសិទ្ធភាពជាងមុន។",
  "factory.missionLabel": "បេសកកម្ម៖",
  "factory.mission": "ក្លាយជាដៃគូយុទ្ធសាស្ត្រជាមួយ EDC (អគ្គិសនីកម្ពុជា) និងក្លាយជាអ្នកដឹកនាំទីផ្សារក្នុងឧស្សាហកម្មថាមពលកម្ពុជា។",
  "factory.openOverviewImage": "បើកមើលរូបភាពទូទៅរបស់រោងចក្រ",
  "factory.factsTitle": "ស្វែងយល់អំពីរោងចក្ររបស់យើង",
  "factory.fact.location.label": "ទីតាំង",
  "factory.fact.location.value": "ពោធិ៍សាត់ ប្រទេសកម្ពុជា",
  "factory.fact.area.label": "ផ្ទៃដី",
  "factory.fact.area.value": "២០០,០០០ ម៉ែត្រការ៉េ",
  "factory.fact.products.label": "ផលិតផល",
  "factory.fact.products.value": "ឧបករណ៍បិទបើក MV, RMU, ត្រង់ស្វ័រម័រចែកចាយ MV និងធនាគារកាប៉ាស៊ីទ័រ",
  "factory.fact.keywords.label": "ពាក្យគន្លឹះ",
  "factory.fact.keywords.value": "ខ្សែសង្វាក់ឧស្សាហកម្មពេញលេញ, ជំនួយបច្ចេកទេស",
  "factory.galleryTitle": "រូបភាពរោងចក្រ",
  "factory.productsTitle": "ផលិតផល MV",
  "factory.videosTitle": "វីដេអូរោងចក្រ",
  "factory.video.electricalPanel": "ការផលិតបន្ទះអគ្គិសនី",
  "factory.video.facilities": "ការផលិត និងបរិក្ខាររោងចក្រ",
  "factory.videoUnsupported": "វីដេអូនេះមិនអាចចាក់បានក្នុងកម្មវិធីរុករកបច្ចុប្បន្នទេ។",
  "factory.openVideo": "បើកវីដេអូដោយផ្ទាល់",
  "factory.videoTagUnsupported": "កម្មវិធីរុករករបស់អ្នកមិនគាំទ្រស្លាកវីដេអូទេ។",
  "factory.imageViewer": "កម្មវិធីមើលរូបភាពរោងចក្រ",
  "factory.closeImageViewer": "បិទកម្មវិធីមើលរូបភាព",
  "factory.previousImage": "រូបភាពមុន",
  "factory.nextImage": "រូបភាពបន្ទាប់",
  "factory.openImage": "បើកមើលរូបភាពរោងចក្រ",
  "factory.imageAlt.entrance": "ច្រកចូលរោងចក្រ SchneiTec CHINT",
  "factory.imageAlt.aerial": "ទិដ្ឋភាពពីលើអាកាសនៃរោងចក្រ SchneiTec CHINT",
  "factory.imageAlt.front": "ទិដ្ឋភាពខាងមុខនៃរោងចក្រ SchneiTec CHINT",
  "factory.imageAlt.site": "រោងចក្រ SchneiTec CHINT និងតំបន់ជុំវិញ",
  "factory.productAlt.range": "ជួរផលិតផលតង់ស្យុងមធ្យម",
  "factory.productAlt.equipment": "ឧបករណ៍បិទបើក និងបរិក្ខារតង់ស្យុងមធ្យម",

  "dashboard.dashboard": "ផ្ទាំងគ្រប់គ្រង",
  "dashboard.welcome": "សូមស្វាគមន៍",
  "dashboard.mainMenu": "ម៉ឺនុយចម្បង",
  "dashboard.search": "ស្វែងរក",
  "dashboard.profile": "ប្រវត្តិរូប",
  "dashboard.accountMenu": "ម៉ឺនុយគណនី",
  "dashboard.signOut": "ចាកចេញ",
  "dashboard.inventoryManagement": "ការគ្រប់គ្រងសារពើភ័ណ្ឌ",
  "dashboard.apiAttention": "API ត្រូវការការយកចិត្តទុកដាក់",
  "dashboard.apiConnection": "ការតភ្ជាប់ API",
  "dashboard.closeNavigation": "បិទការរុករក",
  "dashboard.openNavigation": "បើកការរុករក",
  "dashboard.themeSwitchToLight": "ប្តូរទៅរបៀបភ្លឺ",
  "dashboard.themeSwitchToDark": "ប្តូរទៅរបៀបងងឹត",
  "dashboard.admin": "អ្នកគ្រប់គ្រង",
  "dashboard.staff": "បុគ្គលិក",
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
  "dashboard.auth.createPassword": "បង្កើតពាក្យសម្ងាត់ (យ៉ាងតិច ១៥ តួអក្សរ)",
  "dashboard.auth.passwordHelp": "ប្រើយ៉ាងតិច ១៥ តួអក្សរ។ អាចប្រើឃ្លាសម្ងាត់បាន។",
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
  "newHome.quickAccess.title": "ការចូលប្រើរហ័ស",
  "newHome.quickAccess.blog.title": "ប្លុក",
  "newHome.quickAccess.blog.description": "ស្វែងយល់ពីទស្សនៈអ្នកជំនាញអំពីនិន្នាការ និងបច្ចេកវិទ្យាដែលជំរុញអាជីវកម្មរបស់អ្នក។",
  "newHome.quickAccess.blog.link": "មើលឥឡូវនេះ",
  "newHome.quickAccess.download.title": "មជ្ឈមណ្ឌលទាញយក",
  "newHome.quickAccess.download.description": "ទាញយកឯកសារថ្មី និងឯកសារដែលបានចេញផ្សាយពីមុន រួមមានឯកសារផលិតផល ដំណោះស្រាយ ករណីសិក្សា និងរបាយការណ៍សាជីវកម្ម។",
  "newHome.quickAccess.download.link": "មើលឥឡូវនេះ",
  "newHome.quickAccess.contact.title": "ទាក់ទងមកយើងខ្ញុំ",
  "newHome.quickAccess.contact.description": "ទាក់ទងមកយើងខ្ញុំ ដើម្បីទទួលបានព័ត៌មានបន្ថែម ជំនួយបច្ចេកទេស ជំនួយទាក់ទងនឹងបណ្តឹង និងច្រើនទៀត។",
  "newHome.quickAccess.contact.link": "ទទួលជំនួយ",
  "footer.columns.products": "ផលិតផល",
  "footer.columns.solutions": "ដំណោះស្រាយ",
  "footer.columns.about": "អំពីយើង",
  "footer.columns.services": "សេវាកម្ម",
  "footer.products.lowVoltage": "វ៉ុលទាប",
  "footer.products.powerTransmissionDistribution": "ការបញ្ជូន និងចែកចាយថាមពល",
  "footer.products.lowVoltageSwitchgear": "ឧបករណ៍បិទបើកវ៉ុលទាប និងកម្មវិធី",
  "footer.products.instrumentsMeters": "ឧបករណ៍ និងម៉ែត្រ",
  "footer.products.evCharging": "ការសាករថយន្តអគ្គិសនី",
  "footer.solutions.transmissionGrid": "បណ្តាញបញ្ជូន",
  "footer.solutions.distributionGrid": "បណ្តាញចែកចាយ",
  "footer.solutions.generatorEquipment": "ឧបករណ៍ម៉ាស៊ីនភ្លើង",
  "footer.solutions.modernLogistics": "ឧបករណ៍ភស្តុភារទំនើប",
  "footer.solutions.pumpsVacuum": "ឧបករណ៍បូម និងសុញ្ញកាស",
  "footer.solutions.foodBeverage": "អាហារ និងភេសជ្ជៈ",
  "footer.solutions.miningMachinery": "គ្រឿងចក្រជីកយករ៉ែ",
  "footer.solutions.hvac": "HVAC",
  "footer.solutions.elevator": "ជណ្តើរយន្ត",
  "footer.solutions.dataCenter": "មជ្ឈមណ្ឌលទិន្នន័យ",
  "footer.solutions.residentialPvEss": "ប្រព័ន្ធ PV និង ESS សម្រាប់លំនៅដ្ឋាន",
  "footer.solutions.utilityPvEss": "ប្រព័ន្ធ PV និង ESS សម្រាប់បណ្តាញអគ្គិសនី",
  "footer.solutions.commercialIndustryPv": "PV សម្រាប់ពាណិជ្ជកម្ម និងឧស្សាហកម្ម",
  "footer.solutions.oilGas": "ប្រេង និងឧស្ម័ន",
  "footer.solutions.metallurgical": "លោហធាតុ",
  "footer.solutions.railTransportation": "ការដឹកជញ្ជូនតាមផ្លូវដែក",
  "footer.solutions.buildings": "អគារ",
  "footer.about.chintGlobal": "CHINT សកល",
  "footer.about.blog": "ប្លុក",
  "footer.about.news": "ព័ត៌មាន",
  "footer.about.careers": "ឱកាសការងារ",
  "footer.about.locateUs": "ទីតាំងរបស់យើង",
  "footer.about.contactUs": "ទាក់ទងមកយើងខ្ញុំ",
  "footer.about.privacyPolicy": "គោលការណ៍ឯកជនភាព",
  "footer.services.products": "ផលិតផល",
  "footer.services.solutions": "ដំណោះស្រាយ",
  "footer.services.projectReference": "គម្រោង",
  "footer.services.corporateReports": "របាយការណ៍សាជីវកម្ម",
  "footer.contact.ariaLabel": "ព័ត៌មានទំនាក់ទំនងរបស់ SchneiTec Trading",
  "footer.contact.phone": "ទូរស័ព្ទ",
  "footer.contact.mailbox": "ប្រអប់សំបុត្រ",
  "footer.contact.website": "គេហទំព័រ",
  "footer.contact.followUs": "តាមដានយើង",
  "footer.bottom.rights": "© 2026 SCHNEITEC TRADING. រក្សាសិទ្ធិគ្រប់យ៉ាង។",
  "footer.bottom.powerSystems": "SchneiTec Trading / ប្រព័ន្ធថាមពល",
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
  "dashboard.nav.chintReferences": "គម្រោង CHINT",
  "dashboard.nav.huaweiReferences": "គម្រោង Huawei",
  "dashboard.nav.users": "អ្នកប្រើប្រាស់",
  "dashboard.nav.permissions": "សិទ្ធិបុគ្គលិក",
  "dashboard.nav.telegram": "ជំនួយ Telegram",
  "dashboard.nav.inquiries": "សំណួរបច្ចេកទេស",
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
  "dashboard.search.telegram": "ជំនួយ Telegram",
  "dashboard.search.inquiries": "សំណួរបច្ចេកទេស",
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

// Use the preview language in CMS previews; otherwise restore the user's saved choice.
const readSavedLanguage = () => {
  try {
    if (new URLSearchParams(window.location.search).has("cmsPreview")) {
      return new URLSearchParams(window.location.search).get("cmsLanguage") === "km" ? "km" : "en";
    }
    return window.localStorage.getItem(LANGUAGE_STORAGE_KEY) === "km" ? "km" : "en";
  } catch {
    return "en";
  }
};

// Share language state and keep rendered text in sync with language and CMS changes.
export const LanguageProvider = ({ children }) => {
  const [language, setLanguage] = useState(readSavedLanguage);

  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dataset.language = language;

    try {
      if (!new URLSearchParams(window.location.search).has("cmsPreview")) {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
      }
    } catch {
      // The selected language still applies for this session if storage is unavailable.
    }
  }, [language]);

  useLayoutEffect(() => {
    const applyContent = () => translateRenderedPage(language);
    window.addEventListener("site-content-changed", applyContent);
    return () => window.removeEventListener("site-content-changed", applyContent);
  }, [language]);

  useLayoutEffect(() => {
    let active = true;
    let scheduledFrame = 0;
    const pendingAddedNodes = new Set();
    const pendingTextNodes = new Set();
    const pendingAttributeTargets = new Map();
    const root = document.getElementById("root");

    const scheduleTranslation = (mutations) => {
      mutations.forEach((mutation) => {
        if (mutation.type === "characterData") {
          pendingTextNodes.add(mutation.target);
        } else if (mutation.type === "attributes") {
          const attributes = pendingAttributeTargets.get(mutation.target) || new Set();
          attributes.add(mutation.attributeName);
          pendingAttributeTargets.set(mutation.target, attributes);
        } else {
          mutation.addedNodes.forEach((node) => pendingAddedNodes.add(node));
        }
      });
      if (scheduledFrame) return;
      scheduledFrame = window.requestAnimationFrame(() => {
        scheduledFrame = 0;
        if (!active) return;

        const addedCandidates = new Set(pendingAddedNodes);
        pendingAddedNodes.clear();
        const addedRoots = new Set();
        addedCandidates.forEach((node) => {
          if (!root?.contains(node)) return;
          // React can report nested additions in one commit; one ancestor walk translates them all.
          for (let parent = node.parentNode; parent && parent !== root; parent = parent.parentNode) {
            if (addedCandidates.has(parent)) return;
          }
          addedRoots.add(node);
        });

        const isInsideAddedRoot = (node) => {
          for (let current = node; current; current = current.parentNode) {
            if (addedRoots.has(current)) return true;
            if (current === root) break;
          }
          return false;
        };

        addedRoots.forEach((node) => translateSubtree(node, language));
        pendingTextNodes.forEach((node) => {
          if (root?.contains(node) && !isInsideAddedRoot(node)) translateTextNode(node, language);
        });
        pendingTextNodes.clear();

        pendingAttributeTargets.forEach((attributes, element) => {
          if (root?.contains(element) && !isInsideAddedRoot(element)) {
            translateElementAttributes(element, language, [...attributes]);
          }
        });
        pendingAttributeTargets.clear();
      });
    };

    translateRenderedPage(language);

    if (language === "km") {
      void loadGeneratedKhmerTranslations()
        .then(() => {
          if (active) translateRenderedPage(language);
        })
        .catch(() => {
          // The manual Khmer translations remain available if the optional dictionary fails to load.
        });
    }

    if (!root || typeof MutationObserver === "undefined") {
      return () => {
        active = false;
        if (scheduledFrame) window.cancelAnimationFrame(scheduledFrame);
      };
    }

    const observer = new MutationObserver(scheduleTranslation);
    observer.observe(root, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: TRANSLATABLE_ATTRIBUTES,
    });

    return () => {
      active = false;
      observer.disconnect();
      if (scheduledFrame) window.cancelAnimationFrame(scheduledFrame);
    };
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

// Expose the active language and translation helpers to child components.
export const useLanguage = () => {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }

  return context;
};

