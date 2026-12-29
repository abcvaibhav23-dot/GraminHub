let supplierCache = {};
let currentUserRole = "guest";
let isProfilePanelOpen = false;
let categoryNameById = {};
let categoryList = [];
let categoriesLoaded = false;
let homeCategoryItems = [];
let lastRenderedSearchSuppliers = [];
let activeSupplierProfileId = null;
let selfRegSelectedCategoryKey = "";
let selfRegSelectedCategoryId = null;
let selfRegUploadedPhotoUrl = "";
let selfRegPendingPhotoFile = null;
const SUPPLIER_WHATSAPP_REGISTER_MESSAGE =
  "नमस्ते GraminHub टीम,\n\nमुझे अपनी दुकान GraminHub पर जोड़नी है।\n\nदुकान का नाम:\nगांव:\nक्या सामान/सेवाएं उपलब्ध हैं:\n\nकृपया मेरी दुकान जोड़ने में मदद करें।";
const SELF_REG_TILE_CONFIG = [
  { key: "building_material", emoji: "🧱", hi: "निर्माण सामग्री", en: "Building Materials", items: { hi: ["सीमेंट", "बालू", "गिट्टी", "सरिया", "ईंट"], en: ["Cement", "Sand", "Aggregate", "Steel", "Bricks"] } },
  { key: "vehicle_booking", emoji: "🚜", hi: "वाहन / ट्रैक्टर", en: "Vehicles & Tractor", items: { hi: ["ट्रैक्टर ट्रॉली", "ट्रक", "पिकअप", "ऑटो"], en: ["Tractor Trolley", "Truck", "Pickup", "Auto"] } },
  { key: "agriculture_supplies", emoji: "🌾", hi: "खेती / बीज / खाद", en: "Agriculture", items: { hi: ["बीज", "खाद", "कीटनाशक", "पंप"], en: ["Seeds", "Fertilizer", "Pesticide", "Pump"] } },
  { key: "equipment_rental", emoji: "🏗️", hi: "मशीन / उपकरण किराया", en: "Equipment Rental", items: { hi: ["JCB", "मिक्सर मशीन", "जनरेटर", "थ्रेशर"], en: ["JCB", "Mixer Machine", "Generator", "Thresher"] } },
  { key: "local_services", emoji: "🔧", hi: "स्थानीय सेवाएं", en: "Local Services", items: { hi: ["राजमिस्त्री", "इलेक्ट्रीशियन", "प्लंबर", "वेल्डिंग"], en: ["Mason", "Electrician", "Plumber", "Welding"] } },
];
let lastRenderedBuyerRequirements = null;
let lastRenderedAdminRequirements = null;
let lastRenderedSupplierLeads = null;
let lastRenderedAdminUsers = null;
let lastRenderedAdminSuppliers = null;
let lastRenderedAdminPendingSuppliers = null;
let lastRenderedAdminBookings = null;
let lastRenderedSupplierBookings = null;
let currentOtpStep = 1;
let otpCodeIssued = false;
const localizedOutputMessages = new Map();
let siteSettings = {
  show_supplier_phone: true,
  enable_supplier_call: true,
  enable_supplier_whatsapp: true,
};

const CATEGORY_MARKETING_CONFIG = {
  building_material: {
    icon: "fa-solid fa-trowel-bricks",
    description: "सीमेंट, बालू, गिट्टी, स्टील और अन्य निर्माण सामग्री",
    items: ["Cement", "Sand", "Gitti", "Steel"],
  },
  vehicle_booking: {
    icon: "fa-solid fa-truck-fast",
    description: "Local transport और ट्रैक्टर, ट्रक और यात्रा वाहन",
    items: ["Truck", "Tractor", "Auto", "Travel"],
  },
  agriculture_supplies: {
    icon: "fa-solid fa-seedling",
    description: "बीज, खाद, कीटनाशक और खेती से जुड़ी सेवाएं",
    items: ["Seeds", "Fertilizer", "Pesticides", "Equipment"],
  },
  equipment_rental: {
    icon: "fa-solid fa-screwdriver-wrench",
    description: "JCB, excavator और construction equipment rental",
    items: ["JCB", "Excavator", "Crane", "Generator"],
  },
};

const UI_LANG_STORAGE_KEY = "ui_lang_mode";
let activeLanguageMode = null;

const CATEGORY_UI_CONFIG = {
  building_material: { icon: "fa-solid fa-trowel-bricks" },
  vehicle_booking: { icon: "fa-solid fa-truck-fast" },
  agriculture_supplies: { icon: "fa-solid fa-seedling" },
  equipment_rental: { icon: "fa-solid fa-screwdriver-wrench" },
  local_services: { icon: "fa-solid fa-handshake-angle" },
};

const CATEGORY_LOCALIZED_NAMES = {
  building_material: { hindi: "निर्माण सामग्री", english: "Building Materials" },
  vehicle_booking: { hindi: "वाहन बुकिंग", english: "Vehicle Booking" },
  agriculture_supplies: { hindi: "कृषि सामग्री", english: "Agriculture Supplies" },
  equipment_rental: { hindi: "उपकरण किराया", english: "Equipment Rental" },
  local_services: { hindi: "स्थानीय सेवाएं", english: "Local Services" },
};

const PRICE_UNIT_OPTIONS = [
  "per_item",
  "per_piece",
  "per_packet",
  "per_bag",
  "per_kg",
  "per_ton",
  "per_trip",
  "per_day",
  "per_hour",
  "fixed",
];

const uiText = {
  hindi: {
    nav_home: "होम",
    nav_login: "लॉगिन",
    nav_register: "रजिस्टर करें",
    nav_profile: "प्रोफाइल",
    nav_logout: "लॉगआउट",
    nav_role_prefix: "भूमिका: ",
    nav_dashboard_admin: "Admin डैशबोर्ड",
    nav_dashboard_supplier: "Supplier डैशबोर्ड",
    global_search_placeholder: "Keyword, sentence, या material नाम लिखें",
    global_search_btn: "Search",
    global_voice_btn: "आवाज़ से खोजें",
    global_tags_label: "Quick tags:",
    global_search_empty: "कृपया keyword या sentence लिखें।",
    global_search_running: "Searching: {query}",
    global_search_failed: "खोज असफल रही। कृपया फिर से कोशिश करें।",
    global_search_redirect: "Search खुल रहा है...",
    global_voice_listening: "Listening... बोलिए",
    global_voice_detected: "Detected: {query}",
    global_voice_error: "Voice input समझ नहीं आया। फिर से कोशिश करें।",
    footer_tagline: "तेज सप्लायर खोज, बुकिंग और WhatsApp कन्वर्जन के लिए बनाया गया प्लेटफॉर्म।",
    footer_privacy_note: "प्राइवेसी नोट",
    brand_network_tagline: "गांव-कस्बा सप्लायर नेटवर्क",
    top_strip_message: "भारत का गांव-केंद्रित सप्लायर और सेवा नेटवर्क",
    top_strip_email: "सपोर्ट:",
    top_strip_phone: "कॉल:",

    role_guest: "मेहमान",
    role_user: "खरीदार",
    role_supplier: "सप्लायर",
    role_admin: "एडमिन",
    auth_session_expired: "सेशन समाप्त/अमान्य है। कृपया दोबारा लॉगिन करें।",
    auth_account_blocked: "आपका अकाउंट एडमिन द्वारा ब्लॉक किया गया है।",
    buyer_action_only: "यह क्रिया केवल खरीदार या Admin के लिए उपलब्ध है।",
    admin_phone_not_allowed: "Admin लॉगिन के लिए allowlisted नंबर उपयोग करें।",
    admin_auth_required: "यह क्रिया केवल Admin लॉगिन से उपलब्ध है।",
    supplier_auth_required: "यह क्रिया Supplier/Admin लॉगिन से उपलब्ध है।",
    error_supplier_id_required: "कृपया Supplier ID दर्ज करें।",
    error_service_id_required: "कृपया Service ID दर्ज करें।",
    error_user_id_required: "कृपया खाते की ID दर्ज करें।",
    error_category_name_required: "कृपया Category नाम दर्ज करें।",
    error_invalid_category_id: "कृपया सही Category ID दर्ज करें।",
    error_invalid_price: "कृपया सही कीमत दर्ज करें।",
    error_profile_fields_required: "प्रोफाइल अपडेट के लिए कम से कम एक वैल्यू दें।",
    error_supplier_profile_fields_required: "Supplier प्रोफाइल अपडेट के लिए सभी फ़ील्ड भरें।",
    error_supplier_service_update_fields_required:
      "सेवा अपडेट के लिए कम से कम एक फ़ील्ड दें (item/category/price/availability/photo)।",
    error_item_name_or_details_required: "कृपया item name भरें।",
    error_managed_user_required: "खाते का नाम और ईमेल या फोन नंबर दर्ज करें।",
    error_managed_supplier_required: "सप्लायर बनाने के लिए सभी जानकारी भरें।",
    supplier_item_saved: "आइटम सेव हो गया। नया आइटम ID: {serviceId}",
    supplier_item_deleted: "आइटम ID {serviceId} हटा दिया गया।",
    result_request_failed: "अनुरोध पूरा नहीं हुआ।",
    result_done: "पूरा हुआ।",
    result_login_success: "लॉगिन सफल। आगे बढ़ रहे हैं…",
    result_record_saved: "सेव हुआ। ID: {id}",
    result_booking_created: "बुकिंग बनाई गई: #{bookingId}",
    result_count: "परिणाम: {count}",
    api_supplier_approved: "सप्लायर को मंज़ूरी दी गई।",
    api_supplier_blocked: "सप्लायर ब्लॉक किया गया।",
    api_supplier_unblocked: "सप्लायर अनब्लॉक किया गया।",
    api_supplier_deleted: "सप्लायर हटाया गया।",
    api_requirement_deleted: "खरीदार अनुरोध हटाया गया।",
    api_user_deleted: "खाता हटाया गया।",
    api_user_blocked: "खाता ब्लॉक किया गया।",
    api_user_unblocked: "खाता अनब्लॉक किया गया।",
    api_supplier_item_deleted: "सप्लायर की लिस्टिंग हटाई गई।",
    api_supplier_service_deleted: "सप्लायर की सेवा हटाई गई।",
    api_category_created: "श्रेणी बनाई गई।",
    api_category_updated: "श्रेणी अपडेट की गई।",
    api_category_exists: "यह श्रेणी पहले से मौजूद है।",
    api_category_not_found: "श्रेणी नहीं मिली।",
    api_supplier_not_found: "सप्लायर नहीं मिला।",
    api_supplier_unavailable: "सप्लायर नहीं मिला, मंज़ूर नहीं है या ब्लॉक है।",
    api_supplier_call_disabled: "सप्लायर ने कॉल सुविधा बंद की है।",
    api_supplier_profile_not_found: "सप्लायर प्रोफाइल नहीं मिली।",
    api_supplier_service_not_found: "सप्लायर सेवा नहीं मिली।",
    api_invalid_category: "श्रेणी सही नहीं है।",
    api_category_coming_soon: "यह श्रेणी अभी उपलब्ध नहीं है।",
    api_admin_self_delete: "एडमिन अपना खाता नहीं हटा सकता।",
    api_admin_self_block: "एडमिन अपना खाता ब्लॉक नहीं कर सकता।",
    api_role_invalid: "भूमिका केवल खरीदार या सप्लायर हो सकती है।",
    api_invalid_email: "कृपया सही ईमेल पता दर्ज करें।",
    api_invalid_otp: "OTP गलत है। कृपया फिर से जांचें।",
    api_otp_expired: "OTP की समय-सीमा समाप्त हो गई है। नया OTP मंगाएं।",
    api_otp_not_requested: "पहले ईमेल पर OTP मंगाएं।",
    api_otp_too_many_attempts: "बहुत अधिक गलत प्रयास। कृपया नया OTP मंगाएं।",
    api_otp_retry_after: "OTP अभी भेजा गया है। कृपया {seconds} सेकंड बाद पुनः प्रयास करें।",
    api_admin_email_blocked: "इस ईमेल को एडमिन लॉगिन की अनुमति नहीं है।",
    api_email_otp_not_configured: "ईमेल OTP सेवा अभी कॉन्फ़िगर नहीं है।",
    api_email_otp_failed: "ईमेल OTP भेजने में समस्या आई। कृपया पुनः प्रयास करें।",
    api_email_otp_console_blocked: "प्रोडक्शन में कंसोल ईमेल OTP की अनुमति नहीं है।",
    api_account_blocked: "यह खाता एडमिन द्वारा ब्लॉक किया गया है।",
    api_email_role_conflict: "यह ईमेल पहले से {role} के रूप में पंजीकृत है। कृपया उसी भूमिका से लॉगिन करें।",
    api_requirement_phone_required: "संपर्क की अनुमति देने पर फोन नंबर जरूरी है।",
    api_requirement_too_many_requests: "बहुत जल्दी दोबारा अनुरोध भेजा गया। कृपया थोड़ा इंतजार करें।",
    api_requirement_not_found: "अनुरोध नहीं मिला।",
    api_supplier_not_approved: "आपका सप्लायर प्रोफाइल अभी एडमिन द्वारा स्वीकृत नहीं है।",

    home_badge: "भरोसेमंद ग्रामीण मार्केटप्लेस",
    home_title: "अब गांव से ही सप्लायर, वाहन और रेंटल सेवा तुरंत बुक करें",
    home_desc:
      "GraminHub पर Book Vehicle, Building Materials और Agriculture सेवाएं एक ही जगह मिलती हैं।",
    v2_home_title: "आपके गांव की हर जरूरत, अब एक जगह!",
    v2_home_subtitle: "निर्माण सामग्री, वाहन, कृषि उत्पाद और किराये की सेवाएं अपने आसपास खोजें।",
    buyer_requirement_title: "अपनी जरूरत बताएं",
    buyer_requirement_desc: "अनुरोध स्वीकृत होने पर सप्लायर आपसे संपर्क कर सकते हैं।",
    buyer_requirement_text_placeholder: "आपको क्या चाहिए? कम से कम 3 अक्षरों में बताएं।",
    buyer_requirement_location_placeholder: "गांव या जिला (वैकल्पिक)",
    buyer_requirement_name_placeholder: "आपका नाम (मेहमान के लिए जरूरी)",
    buyer_requirement_phone_placeholder: "फोन नंबर (वैकल्पिक)",
    buyer_requirement_opt_in: "मैं सप्लायर को दिए गए फोन नंबर पर संपर्क करने की अनुमति देता/देती हूं।",
    buyer_requirement_call: "कॉल की अनुमति",
    buyer_requirement_whatsapp: "WhatsApp की अनुमति",
    buyer_requirement_submit: "अनुरोध भेजें",
    buyer_requirement_submitted: "आपका अनुरोध भेजा गया। संदर्भ ID: {leadId}",
    buyer_requirement_text_required: "कृपया अपनी जरूरत कम से कम 3 अक्षरों में लिखें।",
    buyer_requirement_name_required: "मेहमान अनुरोध के लिए अपना नाम दर्ज करें।",
    buyer_requirement_phone_required: "संपर्क की अनुमति देने पर फोन नंबर जरूरी है।",
    buyer_my_requests_title: "मेरे अनुरोध",
    buyer_my_requests_load: "मेरे अनुरोध लोड करें",
    buyer_requirements_empty: "आपने अभी कोई अनुरोध नहीं भेजा है।",
    buyer_requirement_login_required: "अपने अनुरोध देखने के लिए खरीदार के रूप में लॉगिन करें।",
    buyer_requirement_delete: "अनुरोध रद्द करें",
    buyer_requirement_delete_confirm: "क्या आप इस अनुरोध को स्थायी रूप से हटाना चाहते हैं?",
    buyer_requirement_deleted: "अनुरोध रद्द कर दिया गया।",
    buyer_requirement_status: "स्थिति",
    buyer_requirement_contacts_unavailable: "संपर्क जानकारी अभी उपलब्ध नहीं है।",
    lead_status_pending: "समीक्षा में",
    lead_status_open: "पुराना / खुला",
    lead_status_approved: "स्वीकृत",
    lead_status_rejected: "अस्वीकृत",
    nav_categories: "श्रेणियां",
    nav_how_it_works: "यह कैसे काम करता है",
    nav_contact: "संपर्क",
    footer_explore: "एक्सप्लोर",
    footer_account: "अकाउंट",
    footer_description: "गांव और कस्बों के लिए भरोसेमंद सप्लायर, वाहन और रेंटल सेवा खोज का प्लेटफॉर्म।",
    footer_privacy: "प्राइवेसी पॉलिसी",
    footer_terms: "नियम और डिस्क्लेमर",
    footer_register_supplier: "सप्लायर के रूप में रजिस्टर करें",
    footer_dashboard: "डैशबोर्ड",
    home_marketplace_badge: "भारत का ग्रामीण मार्केटप्लेस",
    home_categories_heading: "मुख्य श्रेणियां",
    home_local_suppliers: "स्थानीय सप्लायर",
    home_popular_suppliers: "लोकप्रिय सप्लायर / सेवाएं",
    home_how_heading: "आसान 3 स्टेप में बुकिंग",
    home_step_1_title: "अपनी जरूरत खोजें",
    home_step_1_desc: "जरूरत, श्रेणी या जगह लिखकर खोजें।",
    home_step_2_title: "स्थानीय सप्लायर देखें",
    home_step_2_desc: "सामान, कीमत और सप्लायर की जानकारी तुलना करें।",
    home_step_3_title: "Call या WhatsApp करें",
    home_step_3_desc: "सीधे सप्लायर से उपलब्धता और बुकिंग confirm करें।",
    home_supplier_network: "सप्लायर नेटवर्क",
    home_supplier_cta_title: "अपनी दुकान GraminHub पर जोड़ें",
    home_supplier_cta_desc: "दोनों तरीके बराबर आसान हैं — खुद ऑनलाइन जोड़ें या WhatsApp पर जानकारी भेजें।",
    home_login_supplier: "सप्लायर लॉगिन",
    wa_reg_kicker: "फॉर्म भरना नहीं आता? कोई बात नहीं!",
    wa_reg_badge: "विकल्प 2 · आसान तरीका",
    wa_reg_title: "WhatsApp पर अपनी दुकान जोड़ें",
    wa_reg_desc: "बस अपनी दुकान का नाम, गांव और सामान की जानकारी WhatsApp पर भेजें। हमारी टीम आपकी दुकान GraminHub पर जोड़ने में मदद करेगी।",
    wa_reg_steps_title: "क्या भेजना है?",
    wa_reg_step_shop: "दुकान का नाम",
    wa_reg_step_village: "गांव / कस्बा",
    wa_reg_step_items: "क्या सामान / सेवाएं उपलब्ध हैं",
    wa_reg_btn: "WhatsApp पर दुकान जोड़ें",
    wa_reg_unavailable_notice: "अभी आधिकारिक WhatsApp नंबर उपलब्ध नहीं है। कृपया नीचे दिए गए माध्यम से संपर्क करें या ऊपर ऑनलाइन रजिस्ट्रेशन करें।",
    wa_reg_fallback_title: "WhatsApp उपलब्ध नहीं है?",
    wa_reg_fallback_call: "कॉल करें",
    wa_reg_fallback_email: "ईमेल करें",
    wa_reg_copy_msg_btn: "मैसेज कॉपी करें",
    wa_reg_copy_success: "मैसेज कॉपी हो गया! अब इसे SMS या किसी भी ऐप में पेस्ट करके भेजें।",
    wa_reg_copy_failed: "मैसेज कॉपी नहीं हो सका। कृपया सीधे कॉल या ईमेल करें।",
    wa_reg_verification_note: "आवश्यक जानकारी और वेरिफिकेशन पूरा होने के बाद ही आपकी दुकान GraminHub पर प्रकाशित की जाएगी।",
    wa_mkt_badge: "दुकानदारों के लिए बड़ा फायदा",
    wa_mkt_title: "सिर्फ लिस्टिंग नहीं — WhatsApp से ग्राहक भी पाएं",
    wa_mkt_desc: "ग्राम-वार WhatsApp प्रचार अभियान के जरिए अपने गांव और आसपास के खरीदारों तक सीधी पहुंच।",
    wa_mkt_phase_pill: "चरण 1: मैन्युअल अनुमोदित अभियान",
    wa_mkt_benefit_1_title: "गांव-वार प्रचार",
    wa_mkt_benefit_1_desc: "आसपास के गांवों के खरीदारों तक टीम द्वारा स्वीकृत WhatsApp अभियान।",
    wa_mkt_benefit_2_title: "ऑफर और स्टॉक अपडेट",
    wa_mkt_benefit_2_desc: "नए सामान, सीज़न ऑफर और उपलब्धता की जानकारी आसानी से साझा करें।",
    wa_mkt_benefit_3_title: "आगे ऑटोमेटेड सुविधा",
    wa_mkt_benefit_3_desc: "ग्राहक opt-in सिस्टम तैयार होने पर स्वतः चलने वाले अभियान शुरू होंगे।",
    reg_page_heading: "GraminHub पर अपनी दुकान जोड़ें",
    reg_page_subheading: "नीचे दिए गए दो आसान तरीकों में से कोई भी चुनें — खुद ऑनलाइन फॉर्म भरें या सीधे WhatsApp पर जानकारी भेजें।",
    self_reg_option_badge: "विकल्प 1 · खुद रजिस्टर करें",
    self_reg_home_title: "मोबाइल OTP से दुकान जोड़ें",
    self_reg_home_desc: "तस्वीर वाले विकल्प चुनें, अपनी दुकान का नाम और गांव भरें — कुछ ही मिनटों में पूरा करें।",
    self_reg_feat_1: "मोबाइल नंबर + OTP लॉगिन",
    self_reg_feat_2: "दुकान का नाम और गांव",
    self_reg_feat_3: "चित्र टाइल्स से सामान / सेवाएं चुनें",
    self_reg_feat_4: "फोटो और कीमत जोड़ें (ऐच्छिक)",
    self_reg_title: "मोबाइल OTP से दुकान रजिस्टर करें",
    self_reg_tab_supplier: "दुकान (OTP)",
    self_reg_tab_account: "ईमेल / खरीदार",
    self_reg_step1_title: "1. मोबाइल नंबर + OTP सत्यापन",
    self_reg_otp_verified: "✓ OTP सत्यापित",
    self_reg_owner_name_label: "आपका नाम (ऐच्छिक)",
    self_reg_send_otp_btn: "OTP भेजें",
    self_reg_otp_placeholder: "OTP दर्ज करें",
    self_reg_verify_otp_btn: "OTP सत्यापित करें",
    self_reg_step2_title: "2. दुकान का नाम और गांव",
    self_reg_shop_label: "दुकान का नाम",
    self_reg_shop_placeholder: "जैसे: शर्मा बिल्डिंग मटेरियल",
    self_reg_village_label: "गांव / पता",
    self_reg_village_placeholder: "जैसे: रामपुर, तहसील...",
    self_reg_step3_title: "3. तस्वीर वाले विकल्पों से सामान / सेवाएं चुनें",
    self_reg_item_label: "मुख्य सामान / सेवा का नाम",
    self_reg_item_placeholder: "जैसे: सीमेंट, बालू, ट्रैक्टर, JCB",
    self_reg_photo_label: "दुकान / सामान की फोटो",
    self_reg_price_label: "कीमत (₹)",
    self_reg_price_placeholder: "जैसे: 380",
    self_reg_optional_badge: "ऐच्छिक",
    self_reg_submit_btn: "दुकान सबमिट करें",
    self_reg_otp_sent: "OTP भेज दिया गया है। कृपया OTP दर्ज करके सत्यापित करें।",
    self_reg_otp_sent_demo: "OTP भेज दिया गया है (टेस्ट कोड: {otp})। कृपया दर्ज करें।",
    self_reg_otp_fail_wa_hint: "OTP नहीं भेजा जा सका। आप नीचे WhatsApp पर भी अपनी दुकान जोड़ सकते हैं।",
    self_reg_otp_invalid: "कृपया सही OTP दर्ज करें।",
    self_reg_otp_required: "कृपया पहले मोबाइल नंबर + OTP सत्यापित करें (या नीचे WhatsApp विकल्प चुनें)।",
    self_reg_shop_required: "कृपया दुकान का नाम और गांव/पता लिखें (पता कम से कम 5 अक्षर)।",
    self_reg_photo_disabled: "अभी फोटो अपलोड सुविधा बंद है — आप बिना फोटो के दुकान सबमिट कर सकते हैं या WhatsApp पर भेज सकते हैं।",
    self_reg_photo_selected: "फोटो चुनी गई है — सबमिट करते समय अपलोड होगी।",
    self_reg_photo_uploaded: "फोटो सफलतापूर्वक अपलोड हो गई।",
    self_reg_photo_failed: "फोटो अपलोड नहीं हो सकी। आप बिना फोटो के भी जारी रख सकते हैं।",
    self_reg_success: "धन्यवाद! आपकी दुकान सबमिट हो गई है। आवश्यक जानकारी और वेरिफिकेशन पूरा होने के बाद ही यह GraminHub पर प्रकाशित की जाएगी।",
    self_reg_price_invalid: "कृपया सही कीमत दर्ज करें (0 से अधिक) या खाली छोड़ें।",
    home_trust_label: "विश्वास और सुरक्षा",
    home_trust_heading: "सुरक्षित और पारदर्शी बातचीत",
    home_trust_1_title: "स्पष्ट जानकारी",
    home_trust_1_desc: "फोन नंबर, कीमत और उपलब्धता उपलब्ध होने पर ही दिखाएं।",
    home_trust_2_title: "सीधा संपर्क",
    home_trust_2_desc: "कॉल या WhatsApp से जानकारी और डिलीवरी confirm करें।",
    home_trust_3_title: "भुगतान में सावधानी",
    home_trust_3_desc: "भुगतान या OTP केवल भरोसेमंद प्रक्रिया में दें।",
    home_trust_4_title: "सहायता",
    home_trust_4_desc: "समस्या होने पर सपोर्ट ईमेल या फोन से संपर्क करें।",
    home_clear: "साफ करें",
    home_search_suppliers_label: "सप्लायर खोजें",
    v2_results_title: "खोज परिणाम",
    v2_results_desc: "Keyword, सप्लायर, श्रेणी या जगह से मिले परिणाम।",
    v2_home_category_label: "श्रेणी",
    v2_home_cat_materials_title: "निर्माण सामग्री",
    v2_home_cat_materials_desc: "सीमेंट • बालू • गिट्टी • स्टील",
    v2_home_cat_vehicle_title: "वाहन बुकिंग",
    v2_home_cat_vehicle_desc: "ट्रक • ट्रैक्टर • ट्रॉली",
    v2_home_need_label: "अपनी जरूरत लिखें",
    v2_home_need_placeholder: "उदाहरण: सीमेंट, ट्रक, JCB या गांव का नाम",
    v2_home_search_btn: "खोजें",
    v2_home_ai_btn: "AI मदद",
    ai_search_title: "AI उत्तर",
    ai_search_close_btn: "बंद करें",
    ai_search_apply_btn: "इसी से खोजें",
    ai_search_note: "प्राइवेसी: आपका सवाल AI provider को भेजा जाएगा ताकि जवाब बन सके।",
    ai_search_empty: "AI के लिए अपना सवाल/जरूरत लिखें।",
    ai_search_running: "AI सोच रहा है...",
    ai_search_disabled: "AI search अभी OFF है। Owner को enable करना होगा।",
    ai_search_error: "AI search अभी उपलब्ध नहीं है।",
    ai_search_applied_toast: "AI सुझाव से search चल रहा है: {query}",
    v2_home_category_hint: "फिर नीचे सप्लायर कार्ड दिखेंगे।",
    v2_home_help_call: "मदद: कॉल",
    v2_home_help_whatsapp: "मदद: WhatsApp",
    v2_home_available_title: "अभी उपलब्ध",
    v2_home_available_desc: "यहां हर श्रेणी के 2–3 top items दिखते हैं। Search करने पर सभी results दिखेंगे।",
    v2_home_show_all_btn: "सभी देखें",
    v2_home_show_less_btn: "कम दिखाएं",
    v2_home_more_items_hint: "+{count} और आइटम — 'सभी देखें' दबाएं",
    v2_home_categories_title: "श्रेणियां",
    v2_home_categories_desc: "श्रेणी चुनकर नीचे 2–3 top items देखें।",
    v2_about_title: "GraminHub क्या है?",
    v2_about_desc:
      "GraminHub गांव-कस्बों के लिए सप्लायर और वाहन सेवाओं का आसान प्लेटफॉर्म है। आप जरूरत लिखें, सप्लायर देखें, और Call/WhatsApp से तुरंत संपर्क करें।",
    v2_about_point_1: "बड़े बटन, आसान स्क्रीन",
    v2_about_point_2: "सीधा Call/WhatsApp",
    v2_about_point_3: "बुकिंग स्टेटस ट्रैकिंग",
    v2_buyer_title: "खरीदार GraminHub का उपयोग कैसे करें?",
    v2_buyer_step_1: "1) Search box में अपनी जरूरत लिखें (जैसे: सीमेंट, ट्रक, ट्रैक्टर)।",
    v2_buyer_step_2: "2) नीचे category-wise items में से सप्लायर चुनें।",
    v2_buyer_step_3: "3) “Call” या “WhatsApp” दबाकर सीधे बात करें।",
    v2_buyer_step_4: "4) बुकिंग ट्रैक करने के लिए OTP से लॉगिन करें।",
    v2_buyer_tip: "Tip: अपनी जगह (गांव/शहर) और मात्रा जरूर लिखें।",
    v2_supplier_title: "Supplier कैसे इस्तेमाल करे?",
    v2_supplier_step_1: "1) OTP से Supplier के रूप में लॉगिन करें।",
    v2_supplier_step_2: "2) प्रोफाइल बनाएं (नाम, फोन, पता)।",
    v2_supplier_step_3: "3) अपनी items/services और price जोड़ें।",
    v2_supplier_step_4: "4) Owner/Admin verification के बाद आपकी लिस्टिंग live होगी।",
    v2_supplier_tip: "Tip: सही फोन नंबर + साफ पता भरोसा बढ़ाता है।",
    v2_before_login_title: "लॉगिन से पहले क्या कर सकते हैं?",
    v2_before_login_1: "Items और suppliers category-wise देखें।",
    v2_before_login_2: "Search (type/voice) से supplier ढूंढें।",
    v2_before_login_3: "Call/WhatsApp करके तुरंत बात शुरू करें।",
    v2_after_login_title: "लॉगिन के बाद क्या extra मिलेगा?",
    v2_after_login_1: "अपनी बुकिंग status ट्रैक करें।",
    v2_after_login_2: "Supplier के लिए: प्रोफाइल + items/services manage करें।",
    v2_after_login_3: "Supplier verification और booking requests dashboard में देखें।",
    v2_steps_title: "Step-by-step Use Case",
    v2_steps_desc: "OTP login में अलग से register जरूरी नहीं है — पहली बार OTP लेने पर account अपने-आप बन जाता है।",
    v2_steps_buyer_title: "खरीदार",
    v2_steps_buyer_1: "1) Home पर search box में जरूरत लिखें या voice से बोलें।",
    v2_steps_buyer_2: "2) नीचे category-wise items में supplier card देखें।",
    v2_steps_buyer_3: "3) Call/WhatsApp से बात करके price + delivery confirm करें।",
    v2_steps_buyer_4: "4) Booking status track करने के लिए OTP से login करें (no register needed)।",
    v2_steps_supplier_title: "Supplier",
    v2_steps_supplier_1: "1) OTP से Supplier के रूप में login करें।",
    v2_steps_supplier_2: "2) Supplier Dashboard में प्रोफाइल भरें (business name, phone, address)।",
    v2_steps_supplier_3: "3) Items/services जोड़ें: item name + unit type (per trip/per day/per bag) + price.",
    v2_steps_supplier_4: "4) Owner/Admin verification के बाद आपकी listing खरीदारों को दिखेगी।",
    v2_steps_admin_title: "Owner/Admin",
    v2_steps_admin_1: "1) Allowlisted phone से OTP login करें (Owner/Admin)।",
    v2_steps_admin_2: "2) Admin Dashboard में pending suppliers approve/reject करें।",
    v2_steps_admin_3: "3) Fraud control: block/unblock, reviews/complaints देखें।",
    v2_steps_admin_4: "4) Owner settings (Call/WhatsApp enable/disable) manage करें।",
    v2_tips_title: "सुरक्षा/टिप्स",
    v2_tips_1: "फोन पर कीमत, डिलीवरी समय, और कुल मात्रा पहले confirm करें।",
    v2_tips_2: "Unknown लिंक/OTP किसी को न दें।",
    v2_tips_3: "समस्या हो तो ऊपर “Help: Call/WhatsApp” से संपर्क करें।",
    v2_admin_prod_title: "Owner/Admin (Production)",
    v2_admin_prod_desc:
      "Production में Admin role सिर्फ allowlisted नंबरों के लिए है। Admin का काम ऑपरेशन और सुरक्षा है (रोज़मर्रा buyer/supplier use नहीं)।",
    v2_admin_prod_1: "Supplier verification/review: documents देखकर verify/reject करें।",
    v2_admin_prod_2: "संदिग्ध सप्लायरों/खरीदारों को ब्लॉक/निलंबित करें।",
    v2_admin_prod_3: "WhatsApp/Call enable/disable जैसी owner settings नियंत्रित करें।",
    v2_admin_prod_note:
      "Note: Production में `OTP_EXPOSE_IN_RESPONSE=0` रखें और OTP delivery provider (SMS/WhatsApp) configure करें।",
    v2_home_showcase_title: "कैसे इस्तेमाल करें",
    v2_home_step_1: "श्रेणी चुनें",
    v2_home_step_2: "सप्लायर कार्ड देखें",
    v2_home_step_3: "Call/WhatsApp करें",
    home_logged_in_as: "लॉगिन:",
    home_booking_mode: "बुकिंग: Call + WhatsApp",
    home_verified_chip: "Verified local network",
    home_search_title: "तुरंत खोजें और बुक करें",
    home_search_desc:
      "Category चुनें, अपनी जरूरत लिखें, सप्लायर खोजें और WhatsApp से बुकिंग शुरू करें।",
    home_category_label: "श्रेणी चुनें",
    home_query_label: "सप्लायर खोजें (नाम/स्थान/मोबाइल)",
    home_query_placeholder: "उदाहरण: Sonbhadra, JCB, 98765...",
    home_keyword_label: "Simple keyword search",
    home_keyword_placeholder: "जैसे: cement, heavy, request",
    home_keyword_btn: "Keyword Search",
    home_keyword_required: "Keyword search के लिए कम से कम एक keyword लिखें।",
    home_voice_btn: "Voice",
    home_voice_hint: "Voice button से keyword बोलकर भी खोज सकते हैं (browser support पर निर्भर)।",
    home_voice_not_supported: "आपके browser में voice search support नहीं है।",
    home_voice_start: "Voice सुनना शुरू... keyword बोलें।",
    home_voice_no_result: "Voice से कोई शब्द नहीं मिला। फिर से प्रयास करें।",
    home_guest_name_placeholder: "Guest नाम (optional)",
    home_guest_phone_placeholder: "Guest मोबाइल (optional)",
    home_requirement_label: "आपको क्या चाहिए",
    home_requirement_placeholder: "उदाहरण: सोनभद्र में 2 दिन के लिए ट्रैक्टर ट्रॉली चाहिए",
    home_search_btn: "सप्लायर खोजें",
    home_search_result_count: "खोज परिणाम: {count} सप्लायर मिले।",
    home_booking_note_prefix:
      "आप बिना लॉगिन भी बुकिंग कर सकते हैं (नाम + मोबाइल देकर)। लॉगिन करने पर",
    home_booking_note_suffix: "भूमिका से और बेहतर ट्रैकिंग मिलेगी।",
    home_available_title: "उपलब्ध सप्लायर",
    home_available_desc: "सीधा फोन करने के लिए Call दबाएं या WhatsApp से बुकिंग शुरू करें।",
    home_results_title: "Searched Suppliers / Items",
    home_results_desc: "Keyword या Voice search के बाद relevant suppliers यहां ऊपर दिखेंगे।",
    home_search_prompt: "ऊपर खोज बॉक्स में शब्द या आवाज़ से खोजें, तब परिणाम यहां दिखेंगे।",
    home_three_col_title: "Top Categories",
    home_three_col_desc: "हर category के top 2-3 items यहां default दिखते हैं।",
    home_col_vehicle_title: "Book Vehicle",
    home_col_vehicle_desc: "Car, Truck, Auto, Tractor जैसे options.",
    home_col_material_title: "Buy Building Materials",
    home_col_material_desc: "Cement, Sand, Balu, Steel जैसे items.",
    home_col_agri_title: "Agriculture",
    home_col_agri_desc: "Seeds, Fertilizer, Pesticide, Farm tools.",
    home_col_sort_label: "Subcategory filter",
    home_col_empty: "इस फिल्टर में अभी item उपलब्ध नहीं है।",
    home_col_error: "Category items अभी लोड नहीं हो पाए।",
    home_filter_all: "All",
    home_filter_car: "Car",
    home_filter_truck: "Truck",
    home_filter_auto: "Auto",
    home_filter_tractor: "Tractor",
    home_filter_jcb: "JCB/Crane",
    home_filter_cement: "Cement",
    home_filter_sand: "Sand/Balu",
    home_filter_steel: "Steel",
    home_filter_brick: "Bricks",
    home_filter_seed: "Seeds",
    home_filter_fertilizer: "Fertilizer",
    home_filter_pesticide: "Pesticide",
    home_filter_tool: "Farm Tools",
    home_disclaimer_title: "Important Disclaimer",
    home_disclaimer_desc: "खरीदार, सप्लायर और एडमिन सभी के लिए सुरक्षा और धोखाधड़ी-नियंत्रण नियम लागू हैं।",
    home_disclaimer_btn: "View Full Disclaimer",
    home_console_title: "लाइव एक्टिविटी कंसोल",
    home_console_desc: "खोज, कॉल और बुकिंग के दौरान API रिस्पॉन्स ऊपर results card में दिखेगा।",
    home_owner_title: "ओनर/सपोर्ट संपर्क",
    home_owner_desc: "कोई समस्या हो तो सीधे संपर्क करें:",
    home_owner_email: "ईमेल:",
    home_owner_whatsapp: "WhatsApp:",

    home_feature_category_label: "श्रेणी",
    home_feature_materials_desc: "सीमेंट, गिट्टी, बालू, स्टील और साइट का पूरा सामान।",
    home_feature_vehicle_desc: "Truck, Car, Auto, Tractor जैसी वाहन बुकिंग।",
    home_feature_agri_desc: "बीज, खाद, कीटनाशक और खेती से जुड़े सामान व सेवाएं।",
    home_feature_heavy_desc: "JCB, Excavator, Loader जैसी भारी मशीनरी बुकिंग।",
    home_feature_transport_desc: "Truck, mini-truck और स्थानीय लॉजिस्टिक्स सपोर्ट।",
    home_feature_rental_desc: "छोटे और लंबे समय के लिए उपकरण किराये पर।",
    home_tags_title: "लोकप्रिय खोज टैग",
    home_tags_desc: "एक टैग पर क्लिक करें और तुरंत सप्लायर सूची देखें।",
    home_tab_discover: "खोज और बुकिंग",
    home_tab_workflow: "वर्कफ्लो",
    home_tab_support: "सपोर्ट",
    home_flow_title: "कैसे काम करता है",
    home_flow_desc: "3 आसान स्टेप में खोज से बुकिंग तक पूरा workflow।",
    home_flow_step_1_title: "श्रेणी चुनें",
    home_flow_step_1_desc: "सामग्री, वाहन या उपकरण जैसी category चुनें।",
    home_flow_step_2_title: "Verified सप्लायर देखें",
    home_flow_step_2_desc: "रेटिंग और संपर्क नंबर के साथ लिस्टिंग देखें।",
    home_flow_step_3_title: "Call या WhatsApp से बुक करें",
    home_flow_step_3_desc: "रिक्वेस्ट भेजें और तुरंत सप्लायर से बात करें।",
    home_support_title: "ओनर/सपोर्ट संपर्क",
    home_support_desc: "कोई समस्या हो तो सीधे संपर्क करें:",
    home_support_note: "लोकल टेस्ट के लिए पहले demo data seed करें, फिर demo phone numbers से OTP लॉगिन करें।",

    category_all: "सभी श्रेणियां",
    category_other: "अन्य",
    category_browse_desc: "इस श्रेणी में उपलब्ध सप्लायर और सेवाएं देखें।",
    category_enabled: "सक्रिय",
    category_disabled: "बंद",
    category_enable: "श्रेणी चालू करें",
    category_disable: "श्रेणी बंद करें",
    category_load_failed: "श्रेणियां लोड नहीं हो सकीं। कृपया फिर से कोशिश करें।",
    select_category: "श्रेणी चुनें",
    home_contact_hidden: "छुपा हुआ",
    coming_soon_suffix: " (Coming Soon)",
    coming_soon_badge: "Coming Soon",
    coming_soon_empty: "कोई upcoming category नहीं है।",
    coming_soon_desc: "यह category जल्द available होगी। GraminHub से जुड़े रहें।",
    home_no_suppliers: "इस श्रेणी में अभी कोई approved सप्लायर नहीं मिला।",
    home_supplier_verified: "Verified सप्लायर",
    home_supplier_id_prefix: "आईडी",
    home_item_label: "आइटम:",
    home_supplier_details_label: "सप्लायर विवरण",
    home_item_variant_label: "वैरायटी:",
    home_item_details_label: "विवरण:",
    home_item_price_label: "कीमत:",
    home_item_availability_label: "उपलब्धता:",
    home_item_photos_label: "फोटो:",
    home_item_not_listed: "इस सप्लायर ने अभी item list नहीं जोड़ी है।",
    home_contact_number: "संपर्क नंबर:",
    home_rating_label: "रेटिंग:",
    home_reviews_suffix: "रिव्यू",
    home_call_btn: "कॉल करें",
    home_book_whatsapp_btn: "WhatsApp से बुक करें",
    home_rate_btn: "रेटिंग दें",

    action_ready: "तैयार",
    action_guest_direct_call: "बिना लॉगिन आप सीधे कॉल कर सकते हैं: {phone}",
    action_supplier_phone_unavailable: "सप्लायर फोन उपलब्ध नहीं है।",
    action_call_logged: "Supplier #{supplierId} के लिए कॉल लॉग हो गई। फोन: {phone}",
    action_supplier_missing_refresh: "सप्लायर की जानकारी उपलब्ध नहीं है। रिफ्रेश करके फिर प्रयास करें।",
    prompt_guest_name: "बुकिंग के लिए अपना नाम लिखें:",
    error_guest_name: "नाम कम से कम 2 अक्षरों का होना चाहिए।",
    prompt_guest_phone: "अपना मोबाइल नंबर लिखें:",
    error_guest_phone: "सही मोबाइल नंबर लिखें।",
    action_booking_created_whatsapp: "बुकिंग #{bookingId} बन गई। सप्लायर फोन {phone} के लिए WhatsApp खुल रहा है।",
    error_login_for_rating: "रेटिंग देने के लिए पहले लॉगिन करें।",
    prompt_rating: "रेटिंग दें (1 से 5):",
    error_rating_range: "रेटिंग 1 से 5 के बीच पूरी संख्या होनी चाहिए।",
    prompt_comment: "छोटी टिप्पणी लिखें:",
    error_comment_min: "टिप्पणी कम से कम 2 अक्षरों की होनी चाहिए।",
    action_rating_saved: "Supplier #{supplierId} के लिए आपकी रेटिंग सेव हो गई।",
    default_booking_desc: "{businessName} से सेवा बुक करनी है",

    brand_subtitle: "भरोसेमंद ग्रामीण सेवा मंच",
    secure_badge: "Secure Login",
    hero_title: "लॉगिन करें और अपनी बुकिंग प्रक्रिया आसानी से जारी रखें",
    hero_desc: "यहां से आप सप्लायर खोज, कॉल, WhatsApp बुकिंग और डैशबोर्ड एक्सेस एक ही जगह से कंट्रोल कर सकते हैं।",
    stat_1: "मुख्य श्रेणियां",
    stat_2: "बुकिंग रिक्वेस्ट",
    stat_3: "WhatsApp संपर्क",
    point_1: "नेवबार में आपकी भूमिका (Role) तुरंत दिखाई देगी",
    point_2: "सप्लायर से सीधा Call या WhatsApp बुकिंग संभव",
    point_3: "खरीदार, सप्लायर और एडमिन के सभी कार्यों के लिए free stack समर्थित",
    form_title: "लॉगिन",
    form_desc: "खरीदार, सप्लायर और Owner/Admin के लिए सिर्फ मोबाइल नंबर और OTP लॉगिन उपयोग करें।",
    otp_title: "मोबाइल OTP लॉगिन (खरीदार/सप्लायर/Admin)",
    otp_desc: "Email की जरूरत नहीं। फोन नंबर डालें, OTP लें और लॉगिन करें।",
    otp_admin_note: "Owner/Admin लॉगिन सिर्फ allowlisted नंबरों पर सक्षम है।",
    v2_login_title: "लॉगिन (OTP)",
    v2_login_subtitle: "पहले अपनी भूमिका चुनें। फिर ईमेल पर OTP भेजेंगे।",
    v2_login_role_question: "आप कौन हैं?",
    v2_login_role_buyer: "खरीदार",
    v2_login_role_supplier: "सप्लायर",
    v2_login_role_admin: "एडमिन",
    v2_login_email_label: "ईमेल पता",
    v2_login_otp_label: "OTP",
    otp_email_placeholder: "you@example.com",
    otp_role_user: "खरीदार",
    otp_role_supplier: "सप्लायर",
    otp_role_admin: "एडमिन",
    otp_phone_placeholder: "फोन नंबर",
    otp_step_role: "भूमिका",
    otp_step_email: "ईमेल",
    otp_step_verify: "OTP",
    otp_role_helper: "आगे बढ़ने के लिए अपनी एक भूमिका चुनें।",
    otp_email_admin_note: "एडमिन लॉगिन केवल allowlisted ईमेल पतों पर सक्षम है।",
    otp_selected_role_badge: "चुनी गई भूमिका: {role}",
    otp_sent_email_badge: "OTP भेजा गया: {email}",
    otp_continue_btn: "आगे बढ़ें",
    otp_change_role_btn: "भूमिका बदलें",
    otp_change_email_btn: "ईमेल बदलें",
    otp_send_email_btn: "ईमेल पर OTP भेजें",
    otp_sending_btn: "भेजा जा रहा है...",
    otp_verifying_btn: "सत्यापित हो रहा है...",
    otp_resend_btn: "OTP फिर से भेजें",
    otp_request_btn: "Get OTP",
    otp_code_placeholder: "4 अंकों का OTP दर्ज करें",
    otp_verify_btn: "OTP सत्यापित करें और लॉगिन करें",
    otp_hint: "Demo OTP स्क्रीन पर दिखेगा।",
    otp_email_hint: "OTP आपके ईमेल पर भेजा जाएगा।",
    otp_role_required: "आगे बढ़ने से पहले अपनी भूमिका चुनें।",
    otp_email_required: "कृपया सही ईमेल पता दर्ज करें।",
    otp_email_sent: "OTP ईमेल भेजा गया। अपना इनबॉक्स (या Spam फ़ोल्डर) देखें।",
    admin_email_not_allowed: "Admin लॉगिन के लिए allowlisted ईमेल का उपयोग करें।",
    otp_phone_required: "कृपया सही फोन नंबर दर्ज करें।",
    otp_code_required: "कृपया OTP दर्ज करें।",
    otp_requested: "OTP भेजा गया। Demo OTP: {otp}",
    token_note: "इस MVP डेमो में टोकन localStorage में सेव होता है।",
    login_demo_title: "लोकल डेमो लॉगिन",
    login_demo_desc: "make demo-ready के बाद इन मोबाइल नंबरों से OTP टेस्ट करें:",
    login_demo_admin: "Admin: 9000000001",
    login_demo_user: "खरीदार: 9000000002",
    login_demo_supplier_1: "Supplier 1: 9000000003",
    login_demo_supplier_2: "Supplier 2: 9000000004",
    login_demo_password_hint: "OTP request response में demo OTP दिखता है।",
    result_waiting: "प्रतीक्षा...",
    no_account: "अकाउंट नहीं है?",
    register_now: "रजिस्टर करें",

    register_title: "रजिस्टर करें",
    register_desc: "रजिस्टर करके सप्लायर खोजें और बुकिंग करें।",
    register_name_label: "पूरा नाम",
    register_name_placeholder: "अपना पूरा नाम लिखें",
    register_email_label: "ईमेल",
    register_email_placeholder: "name@example.com",
    register_phone_label: "मोबाइल नंबर",
    register_phone_placeholder: "10-digit mobile number",
    register_password_label: "पासवर्ड",
    register_password_placeholder: "नया पासवर्ड बनाएं",
    register_role_label: "भूमिका (Role)",
    register_role_user: "खरीदार",
    register_role_supplier: "Supplier (विक्रेता)",
    register_role_admin: "Admin (प्रशासन)",
    register_phone_required: "रजिस्ट्रेशन के लिए मोबाइल नंबर जरूरी है।",
    register_button: "रजिस्टर करें",
    register_has_account: "पहले से अकाउंट है?",
    register_login_now: "लॉगिन करें",
    register_panel_title: "अपने काम के हिसाब से सही भूमिका चुनें",
    register_panel_user_title: "खरीदार",
    register_panel_user_desc: "सप्लायर खोजें, बुकिंग बनाएं और तुरंत WhatsApp चैट शुरू करें।",
    register_panel_supplier_title: "Supplier (विक्रेता)",
    register_panel_supplier_desc: "प्रोफाइल बनाएं, रेट सहित सेवाएं जोड़ें और बुकिंग संभालें।",
    register_panel_admin_title: "Admin (प्रशासन)",
    register_panel_admin_desc: "सप्लायर अप्रूवल, नई कैटेगरी और पूरी गतिविधि मॉनिटर करें।",
    register_panel_note_title: "Note",
    register_panel_note_desc: "सार्वजनिक रजिस्ट्रेशन में केवल खरीदार और सप्लायर भूमिकाएं दिखती हैं।",

    profile_title: "प्रोफाइल सेटिंग्स",
    profile_desc: "नाम, ईमेल और पासवर्ड अपडेट करें। यह सुविधा खरीदार, सप्लायर और एडमिन सभी के लिए है।",
    profile_page_hint: "अपने खाते की जानकारी बदलने के लिए ऊपर प्रोफाइल बटन खोलें।",
    profile_name_label: "नाम",
    profile_name_placeholder: "अपना नाम",
    profile_email_label: "ईमेल",
    profile_email_placeholder: "name@example.com",
    profile_phone_label: "मोबाइल नंबर",
    profile_phone_placeholder: "10-digit mobile number",
    profile_password_label: "नया पासवर्ड (optional)",
    profile_password_placeholder: "पासवर्ड नहीं बदलना हो तो खाली छोड़ें",
    profile_save_btn: "प्रोफाइल सेव करें",
    profile_close_btn: "बंद करें",

    supplier_dash_title: "सप्लायर डैशबोर्ड",
    supplier_dash_subtitle:
      "WhatsApp नंबर सहित प्रोफाइल पूरी करें, सेवाओं की कीमत जोड़ें और नई बुकिंग रिक्वेस्ट देखें।",
    supplier_profile_title: "सप्लायर प्रोफाइल",
    supplier_profile_desc: "एडमिन की मंज़ूरी के बाद यह प्रोफाइल खरीदारों को दिखेगी।",
    supplier_profile_business_placeholder: "व्यवसाय का नाम",
    supplier_profile_phone_placeholder: "फोन नंबर (WhatsApp चालू)",
    supplier_profile_address_placeholder: "व्यवसाय का पता",
    supplier_profile_save_btn: "प्रोफाइल सेव करें",
    supplier_profile_saved_with_id: "प्रोफाइल सेव हो गई। Admin approval के लिए Supplier ID: {supplierId}",
    supplier_service_title: "सेवा और कीमत जोड़ें",
    supplier_service_desc: "आइटम का नाम, विवरण, प्रकार और ज़्यादा से ज़्यादा 3 फोटो जोड़ें ताकि खरीदारों को साफ जानकारी मिले।",
    supplier_service_category_placeholder: "श्रेणी चुनें",
    supplier_service_item_name_placeholder: "आइटम नाम (जैसे PPC Cement)",
    supplier_service_item_variant_placeholder: "वैरायटी / यूनिट (जैसे: 50kg bag, प्रति ट्रिप, प्रति दिन)",
    supplier_service_item_details_placeholder: "आइटम का विवरण (वैकल्पिक)",
    supplier_service_price_placeholder: "कीमत",
    supplier_service_price_unit_placeholder: "कीमत किसके हिसाब से?",
    unit_keep_current: "यूनिट (जैसा है वैसा रखें)",
    unit_per_item: "प्रति आइटम",
    unit_per_piece: "प्रति पीस",
    unit_per_packet: "प्रति पैकेट",
    unit_per_bag: "प्रति बैग",
    unit_per_kg: "प्रति किलो",
    unit_per_ton: "प्रति टन",
    unit_per_trip: "प्रति ट्रिप",
    unit_per_day: "प्रति दिन",
    unit_per_hour: "प्रति घंटा",
    unit_fixed: "फिक्स्ड",
    supplier_service_availability_placeholder: "उपलब्धता (तुरंत उपलब्ध / अनुरोध पर)",
    supplier_service_photo_1_placeholder: "फोटो URL 1",
    supplier_service_photo_2_placeholder: "फोटो URL 2 (वैकल्पिक)",
    supplier_service_photo_3_placeholder: "फोटो URL 3 (वैकल्पिक)",
    supplier_service_add_btn: "सेवा जोड़ें",
    supplier_manage_title: "अपने रिकॉर्ड प्रबंधित करें",
    supplier_manage_desc: "अपने पुराने सप्लायर प्रोफाइल और सेवाओं को ID से अपडेट करें।",
    supplier_manage_load_profiles_btn: "मेरे प्रोफाइल लोड करें",
    supplier_manage_supplier_id_placeholder: "सप्लायर ID",
    supplier_manage_update_profile_btn: "सप्लायर प्रोफाइल अपडेट करें",
    supplier_manage_load_services_btn: "मेरी सेवाएं लोड करें",
    supplier_manage_service_id_placeholder: "सेवा ID",
    supplier_manage_update_service_btn: "सेवा अपडेट करें",
    supplier_manage_delete_service_btn: "सेवा हटाएं",
    supplier_activity_title: "सप्लायर गतिविधि",
    supplier_activity_desc: "प्रोफाइल और सेवाओं के अपडेट का जवाब यहां देखें।",
    supplier_activity_waiting: "रिस्पॉन्स यहां दिखेगा...",
    supplier_no_profiles: "अभी कोई सप्लायर प्रोफाइल नहीं है।",
    supplier_no_services: "अभी कोई सेवा लिस्टिंग नहीं है।",
    supplier_no_bookings: "अभी कोई बुकिंग रिक्वेस्ट नहीं है।",
    supplier_buyer_leads_tab: "खरीदार अनुरोध",
    supplier_buyer_leads_title: "खरीदारों की जरूरतें",
    supplier_buyer_leads_desc: "स्वीकृत अनुरोध देखें और अनुमति मिलने पर खरीदार से संपर्क करें।",
    supplier_buyer_leads_empty: "अभी कोई स्वीकृत खरीदार अनुरोध नहीं है।",
    supplier_buyer_leads_load_error: "खरीदार अनुरोध लोड नहीं हो सके।",
    supplier_incoming_title: "आने वाली बुकिंग रिक्वेस्ट",
    supplier_incoming_desc: "खरीदारों की नई बुकिंग रिक्वेस्ट यहां देखें।",
    supplier_refresh_btn: "रिफ्रेश",
    supplier_tab_setup: "सेटअप",
    supplier_tab_manage: "रिकॉर्ड प्रबंधन",
    supplier_tab_bookings: "बुकिंग",
    supplier_manage_tab_profiles: "सप्लायर प्रोफाइल",
    supplier_manage_tab_services: "सप्लायर सेवाएं",

    admin_dash_title: "Admin कंट्रोल टॉवर",
    admin_dash_desc: "सप्लायर अप्रूवल, नई कैटेगरी और सभी बुकिंग गतिविधियां एक ही स्क्रीन से मैनेज करें।",
    admin_approval_title: "सप्लायर की मंज़ूरी",
    admin_approval_desc: "जांच के बाद सप्लायर ID दर्ज करके मंज़ूरी दें।",
    admin_supplier_id_placeholder: "सप्लायर ID",
    admin_approve_btn: "मंज़ूरी दें",
    admin_category_title: "नई श्रेणी जोड़ें",
    admin_category_desc: "मार्केटप्लेस विस्तार के लिए नई श्रेणी बनाएं।",
    admin_category_placeholder: "श्रेणी का नाम",
    admin_category_btn: "श्रेणी बनाएं",
    admin_category_manage_title: "श्रेणियां चालू या बंद करें",
    admin_category_enabled: "श्रेणी '{category}' चालू की गई।",
    admin_category_disabled: "श्रेणी '{category}' बंद की गई।",
    admin_block_title: "सप्लायर ब्लॉक / अनब्लॉक",
    admin_block_desc: "खराब सेवा पर सप्लायर को ब्लॉक करें और सुधार के बाद अनब्लॉक करें।",
    admin_block_btn: "ब्लॉक करें",
    admin_unblock_btn: "अनब्लॉक करें",
    admin_delete_title: "सप्लायर / अकाउंट हटाएं",
    admin_delete_desc: "ज़रूरत होने पर सप्लायर प्रोफाइल या अकाउंट ID हटाएं। यह कार्रवाई स्थायी है।",
    admin_user_id_placeholder: "अकाउंट ID",
    admin_delete_supplier_btn: "सप्लायर हटाएं",
    admin_delete_user_btn: "अकाउंट हटाएं",
    admin_delete_supplier_confirm: "क्या आप इस सप्लायर को स्थायी रूप से हटाना चाहते हैं?",
    admin_delete_user_confirm: "क्या आप इस अकाउंट को स्थायी रूप से हटाना चाहते हैं?",
    admin_pending_btn: "Pending Suppliers",
    admin_all_bookings_btn: "सभी बुकिंग",
    admin_pending_empty: "कोई pending supplier नहीं है।",
    admin_no_bookings: "अभी कोई बुकिंग नहीं है।",
    admin_no_users: "अभी कोई अकाउंट नहीं है।",
    admin_pending_hint: "Approve/Block के लिए नीचे दिखा Supplier ID ही उपयोग करें:",
    admin_pending_item: "Supplier ID: {supplierId} | नाम: {businessName} | फोन: {phone}",
    admin_tab_operations: "सप्लायर प्रबंधन",
    admin_tab_configuration: "सेटिंग और श्रेणियां",
    admin_tab_data: "डेटा और नियंत्रण",
    admin_contact_controls_title: "संपर्क नियंत्रण",
    admin_contact_controls_desc: "कॉल, WhatsApp, फोन नंबर की दृश्यता और सहायता संपर्क नियंत्रित करें।",
    admin_setting_show_phone: "सप्लायर का फोन दिखाएं",
    admin_setting_enable_call: "कॉल बटन चालू करें",
    admin_setting_enable_whatsapp: "WhatsApp बटन चालू करें",
    admin_support_contacts_title: "सार्वजनिक सहायता संपर्क",
    admin_support_contacts_desc: "ये संपर्क होम और ऊपर की पट्टी में दिखते हैं। प्रोडक्शन में सही नंबर रखें।",
    admin_support_email_placeholder: "सहायता ईमेल (जैसे support@example.com)",
    admin_support_phone_placeholder: "सहायता फोन (जैसे +91-9000000000)",
    admin_support_whatsapp_placeholder: "सहायता WhatsApp (जैसे +91-9000000000)",
    admin_settings_load_btn: "सेटिंग लोड करें",
    admin_settings_save_btn: "सेटिंग सेव करें",
    admin_settings_loaded: "सेटिंग लोड हो गई।",
    admin_settings_saved: "सेटिंग सेव हो गई।",
    admin_data_tab_accounts: "खाते (खरीदार/सप्लायर)",
    admin_data_tab_suppliers: "सभी सप्लायर",
    admin_data_tab_pending: "लंबित सप्लायर",
    admin_data_tab_bookings: "सभी बुकिंग",
    admin_data_tab_requirements: "खरीदार अनुरोध",
    admin_data_tab_delete: "रिकॉर्ड हटाएं",
    admin_requirements_title: "खरीदारों के अनुरोध",
    admin_requirements_desc: "स्वीकृत अनुरोध सप्लायरों को दिखेंगे; संपर्क केवल खरीदार की अनुमति पर साझा होगा।",
    admin_requirements_load_btn: "अनुरोध लोड करें",
    admin_requirements_empty: "कोई खरीदार अनुरोध नहीं है।",
    admin_requirement_approve: "स्वीकृत करें",
    admin_requirement_reject: "अस्वीकार करें",
    admin_requirement_delete: "हटाएं",
    admin_requirement_status_saved: "अनुरोध {leadId} की स्थिति {status} कर दी गई।",
    admin_requirement_delete_confirm: "क्या आप इस खरीदार अनुरोध को स्थायी रूप से हटाना चाहते हैं?",
    admin_manage_users_title: "अकाउंट प्रबंधन",
    admin_manage_users_desc: "सभी खरीदार और सप्लायर खाते देखें, जोड़ें, एडिट करें, ब्लॉक करें या हटाएं।",
    admin_add_user_form_title: "नया खाता जोड़ें",
    admin_edit_user_form_title: "खाता #{id} एडिट करें",
    admin_managed_user_name_placeholder: "नाम",
    admin_managed_user_email_placeholder: "ईमेल (वैकल्पिक)",
    admin_managed_user_phone_placeholder: "फोन नंबर (वैकल्पिक)",
    admin_managed_role_user: "खरीदार",
    admin_managed_role_supplier: "सप्लायर",
    admin_create_update_user_btn: "खाता सेव करें",
    admin_load_users_btn: "सभी अकाउंट लोड करें",
    admin_user_filter_placeholder: "नाम, ईमेल, फोन या भूमिका से खोजें",
    admin_cancel_edit_btn: "रद्द करें",
    admin_edit_btn: "एडिट",
    admin_delete_btn: "हटाएं",
    admin_status_active: "सक्रिय",
    admin_status_blocked: "ब्लॉक",
    admin_status_approved: "स्वीकृत",
    admin_status_pending: "लंबित",
    admin_user_saved: "खाता #{id} सेव किया गया।",
    admin_supplier_saved: "सप्लायर #{id} सेव किया गया।",
    admin_load_suppliers_btn: "सभी सप्लायर लोड करें",
    admin_no_suppliers_found: "कोई सप्लायर नहीं मिला।",
    admin_add_supplier_form_title: "नया सप्लायर जोड़ें",
    admin_edit_supplier_form_title: "सप्लायर #{id} एडिट करें",
    admin_supplier_owner_email_placeholder: "ओनर का ईमेल (वैकल्पिक)",
    admin_block_user_id_placeholder: "अकाउंट ID",
    admin_block_user_btn: "अकाउंट ब्लॉक करें",
    admin_unblock_user_btn: "अकाउंट अनब्लॉक करें",
    admin_add_supplier_title: "सप्लायर",
    admin_add_supplier_desc: "सभी सप्लायर देखें, जोड़ें, एडिट करें, स्वीकृत करें या ब्लॉक/हटाएं।",
    admin_supplier_owner_name_placeholder: "ओनर का नाम",
    admin_supplier_owner_phone_placeholder: "ओनर का फोन (वैकल्पिक)",
    admin_supplier_business_placeholder: "व्यवसाय का नाम",
    admin_supplier_phone_placeholder: "सप्लायर का संपर्क फोन",
    admin_supplier_address_placeholder: "सप्लायर का पता",
    admin_create_approved_supplier_btn: "सप्लायर सेव करें",
    admin_delete_item_title: "सप्लायर की लिस्टिंग हटाएं",
    admin_delete_item_desc: "किसी सप्लायर की लिस्टिंग हटाने के लिए सेवा ID दर्ज करें।",
    admin_item_id_placeholder: "आइटम / सेवा ID",
    admin_delete_item_btn: "आइटम हटाएं",
    profile_page_hint: "Open the Profile button above to edit your account details.",
  },
  english: {
    nav_home: "Home",
    nav_login: "Login",
    nav_register: "Register",
    nav_profile: "Profile",
    nav_logout: "Logout",
    nav_role_prefix: "Role: ",
    nav_dashboard_admin: "Admin Dashboard",
    nav_dashboard_supplier: "Supplier Dashboard",
    global_search_placeholder: "Type keyword, sentence, or material name",
    global_search_btn: "Search",
    global_voice_btn: "Voice",
    global_tags_label: "Quick tags:",
    global_search_empty: "Please enter a keyword or sentence.",
    global_search_running: "Searching: {query}",
    global_search_failed: "Search failed. Please try again.",
    global_search_redirect: "Opening search...",
    global_voice_listening: "Listening... speak now",
    global_voice_detected: "Detected: {query}",
    global_voice_error: "Could not understand voice input. Try again.",
    footer_tagline:
      "Built for fast supplier discovery, booking, and WhatsApp conversion.",
    footer_privacy_note: "Privacy Note",
    brand_network_tagline: "Village-Town Supplier Network",
    top_strip_message: "India's village-first supplier and services network",
    top_strip_email: "Support:",
    top_strip_phone: "Call:",

    role_guest: "Guest",
    role_user: "Buyer",
    role_supplier: "Supplier",
    role_admin: "Admin",
    auth_session_expired: "Session expired or invalid. Please log in again.",
    auth_account_blocked: "Your account is blocked by admin.",
    buyer_action_only: "This action is available only for Buyer or Admin.",
    admin_phone_not_allowed: "Use an allowlisted phone number for Admin login.",
    admin_auth_required: "This action is available only for Admin login.",
    supplier_auth_required: "This action is available for Supplier/Admin login only.",
    error_supplier_id_required: "Please enter a Supplier ID.",
    error_service_id_required: "Please enter a Service ID.",
    error_user_id_required: "Please enter an account ID.",
    error_category_name_required: "Please enter a category name.",
    error_invalid_category_id: "Please enter a valid category ID.",
    error_invalid_price: "Please enter a valid price.",
    error_profile_fields_required: "Enter at least one value to update your profile.",
    error_supplier_profile_fields_required: "Fill all fields to update supplier profile.",
    error_supplier_service_update_fields_required:
      "Provide at least one field (item/category/price/availability/photo).",
    error_item_name_or_details_required: "Item name is required.",
    error_managed_user_required: "Enter the account name and either an email or phone number.",
    error_managed_supplier_required: "Fill in all supplier details.",
    supplier_item_saved: "Item saved. New item ID: {serviceId}",
    supplier_item_deleted: "Item ID {serviceId} was deleted.",
    result_request_failed: "Request failed.",
    result_done: "Done.",
    result_login_success: "Login successful. Redirecting…",
    result_record_saved: "Saved. ID: {id}",
    result_booking_created: "Booking created: #{bookingId}",
    result_count: "Results: {count}",
    api_supplier_approved: "Supplier approved.",
    api_supplier_blocked: "Supplier blocked.",
    api_supplier_unblocked: "Supplier unblocked.",
    api_supplier_deleted: "Supplier deleted.",
    api_requirement_deleted: "Buyer request deleted.",
    api_user_deleted: "Account deleted.",
    api_user_blocked: "Account blocked.",
    api_user_unblocked: "Account unblocked.",
    api_supplier_item_deleted: "Supplier item deleted.",
    api_supplier_service_deleted: "Supplier service deleted.",
    api_category_created: "Category created.",
    api_category_updated: "Category updated.",
    api_category_exists: "Category already exists.",
    api_category_not_found: "Category not found.",
    api_supplier_not_found: "Supplier not found.",
    api_supplier_unavailable: "Supplier not found, not approved, or blocked.",
    api_supplier_call_disabled: "Supplier call is disabled by owner.",
    api_supplier_profile_not_found: "Supplier profile not found.",
    api_supplier_service_not_found: "Supplier service not found.",
    api_invalid_category: "Invalid category.",
    api_category_coming_soon: "Category is coming soon.",
    api_admin_self_delete: "Admin cannot delete own account.",
    api_admin_self_block: "Admin cannot block own account.",
    api_role_invalid: "Role must be Buyer or Supplier.",
    api_invalid_email: "Please enter a valid email address.",
    api_invalid_otp: "Invalid OTP. Please check and try again.",
    api_otp_expired: "OTP has expired. Please request a new OTP.",
    api_otp_not_requested: "Please request an OTP first.",
    api_otp_too_many_attempts: "Too many invalid OTP attempts. Request a new OTP.",
    api_otp_retry_after: "OTP was recently requested. Please retry after {seconds} seconds.",
    api_admin_email_blocked: "Admin access is not allowed for this email.",
    api_email_otp_not_configured: "Email OTP delivery is not configured yet.",
    api_email_otp_failed: "Failed to send email OTP. Please try again.",
    api_email_otp_console_blocked: "Console email OTP delivery is not allowed in production.",
    api_account_blocked: "Account is blocked by admin.",
    api_email_role_conflict: "This email is already registered as {role}. Please log in with the same role.",
    api_requirement_phone_required: "A phone number is required when you opt in to contact.",
    api_requirement_too_many_requests: "Too many requests. Please wait before submitting again.",
    api_requirement_not_found: "Requirement not found.",
    api_supplier_not_approved: "Your supplier profile is not approved yet.",

    home_badge: "Verified Rural Marketplace",
    home_title: "Find trusted local suppliers and book vehicles nearby",
    home_desc:
      "GraminHub helps you discover building materials and vehicle services from verified local suppliers. More categories are coming soon.",
    v2_home_title: "Every need of your village, now in one place!",
    v2_home_subtitle: "Find building materials, vehicles, agriculture products and rental services near you.",
    buyer_requirement_title: "Tell us what you need",
    buyer_requirement_desc: "Suppliers can contact you after your request is approved.",
    buyer_requirement_text_placeholder: "Describe what you need in at least 3 characters.",
    buyer_requirement_location_placeholder: "Village or district (optional)",
    buyer_requirement_name_placeholder: "Your name (required for guests)",
    buyer_requirement_phone_placeholder: "Phone number (optional)",
    buyer_requirement_opt_in: "I consent to suppliers contacting me at the phone number provided.",
    buyer_requirement_call: "Allow calls",
    buyer_requirement_whatsapp: "Allow WhatsApp",
    buyer_requirement_submit: "Send request",
    buyer_requirement_submitted: "Your request was sent. Reference ID: {leadId}",
    buyer_requirement_text_required: "Describe your requirement in at least 3 characters.",
    buyer_requirement_name_required: "Enter your name to send a guest request.",
    buyer_requirement_phone_required: "A phone number is required when you opt in to contact.",
    buyer_my_requests_title: "My Requests",
    buyer_my_requests_load: "Load My Requests",
    buyer_requirements_empty: "You have not submitted any requests yet.",
    buyer_requirement_login_required: "Log in as a buyer to view your requests.",
    buyer_requirement_delete: "Cancel request",
    buyer_requirement_delete_confirm: "Permanently delete this request?",
    buyer_requirement_deleted: "Request cancelled.",
    buyer_requirement_status: "Status",
    buyer_requirement_contacts_unavailable: "Contact details are currently unavailable.",
    lead_status_pending: "Pending review",
    lead_status_open: "Legacy / open",
    lead_status_approved: "Approved",
    lead_status_rejected: "Rejected",
    nav_categories: "Categories",
    nav_how_it_works: "How It Works",
    nav_contact: "Contact",
    footer_explore: "Explore",
    footer_account: "Account",
    footer_description: "A trusted marketplace for discovering local suppliers, vehicles and rental services.",
    footer_privacy: "Privacy Policy",
    footer_terms: "Terms & Disclaimer",
    footer_register_supplier: "Register as Supplier",
    footer_dashboard: "Dashboard",
    home_marketplace_badge: "India's rural marketplace",
    home_categories_heading: "Main Categories",
    home_local_suppliers: "Local suppliers",
    home_popular_suppliers: "Popular Suppliers / Services",
    home_how_heading: "Booking in 3 easy steps",
    home_step_1_title: "Search your need",
    home_step_1_desc: "Search by keyword, category or location.",
    home_step_2_title: "View local suppliers",
    home_step_2_desc: "Compare items, prices and supplier details.",
    home_step_3_title: "Call or WhatsApp",
    home_step_3_desc: "Confirm availability and booking directly with the supplier.",
    home_supplier_network: "Supplier Network",
    home_supplier_cta_title: "Add your shop on GraminHub",
    home_supplier_cta_desc: "Both options are equally easy — register online yourself or send details on WhatsApp.",
    home_login_supplier: "Supplier Login",
    wa_reg_kicker: "Not comfortable filling forms? No problem!",
    wa_reg_badge: "Option 2 · Easy Assisted",
    wa_reg_title: "Add your shop on WhatsApp",
    wa_reg_desc: "Just send your shop name, village, and product/service details on WhatsApp. Our team will help add your shop on GraminHub.",
    wa_reg_steps_title: "What to send?",
    wa_reg_step_shop: "Shop name",
    wa_reg_step_village: "Village / Town",
    wa_reg_step_items: "Products / services available",
    wa_reg_btn: "Add Shop on WhatsApp",
    wa_reg_unavailable_notice: "The official WhatsApp number is not configured right now. Please use the fallback contact options below or register online.",
    wa_reg_fallback_title: "WhatsApp unavailable?",
    wa_reg_fallback_call: "Call us",
    wa_reg_fallback_email: "Email us",
    wa_reg_copy_msg_btn: "Copy message",
    wa_reg_copy_success: "Message copied! You can paste and send it via SMS or another app.",
    wa_reg_copy_failed: "Could not copy message. Please call or email us instead.",
    wa_reg_verification_note: "Your shop will be published on GraminHub only after the required details and verification are completed.",
    wa_mkt_badge: "Major supplier benefit",
    wa_mkt_title: "Not just a listing — reach buyers via WhatsApp",
    wa_mkt_desc: "Direct reach to buyers in your village and nearby areas through village-wise WhatsApp promotional campaigns.",
    wa_mkt_phase_pill: "Phase 1: Manually approved campaigns",
    wa_mkt_benefit_1_title: "Village-wise promotions",
    wa_mkt_benefit_1_desc: "Team-approved WhatsApp campaigns reaching buyers across nearby villages.",
    wa_mkt_benefit_2_title: "Offers & stock updates",
    wa_mkt_benefit_2_desc: "Easily share new items, seasonal offers, and stock availability.",
    wa_mkt_benefit_3_title: "Automated later",
    wa_mkt_benefit_3_desc: "Automated campaigns will roll out once the customer opt-in system is ready.",
    reg_page_heading: "Add your shop on GraminHub",
    reg_page_subheading: "Choose either easy option below — fill the online form yourself or send details on WhatsApp.",
    self_reg_option_badge: "Option 1 · Self Registration",
    self_reg_home_title: "Register with Mobile OTP",
    self_reg_home_desc: "Pick picture tiles, enter your shop name and village — finish in a few minutes.",
    self_reg_feat_1: "Mobile number + OTP login",
    self_reg_feat_2: "Shop name and village",
    self_reg_feat_3: "Select products/services with picture tiles",
    self_reg_feat_4: "Add photo and price (optional)",
    self_reg_title: "Register shop with Mobile OTP",
    self_reg_tab_supplier: "Shop (OTP)",
    self_reg_tab_account: "Email / Buyer",
    self_reg_step1_title: "1. Mobile number + OTP verification",
    self_reg_otp_verified: "✓ OTP verified",
    self_reg_owner_name_label: "Your name (optional)",
    self_reg_send_otp_btn: "Send OTP",
    self_reg_otp_placeholder: "Enter OTP",
    self_reg_verify_otp_btn: "Verify OTP",
    self_reg_step2_title: "2. Shop name and village",
    self_reg_shop_label: "Shop name",
    self_reg_shop_placeholder: "e.g. Sharma Building Materials",
    self_reg_village_label: "Village / Address",
    self_reg_village_placeholder: "e.g. Rampur, Tehsil...",
    self_reg_step3_title: "3. Select products / services using picture tiles",
    self_reg_item_label: "Main product / service name",
    self_reg_item_placeholder: "e.g. Cement, Sand, Tractor, JCB",
    self_reg_photo_label: "Shop / product photo",
    self_reg_price_label: "Price (₹)",
    self_reg_price_placeholder: "e.g. 380",
    self_reg_optional_badge: "Optional",
    self_reg_submit_btn: "Submit shop",
    self_reg_otp_sent: "OTP sent. Enter the code to verify.",
    self_reg_otp_sent_demo: "OTP sent (dev code: {otp}). Please enter it.",
    self_reg_otp_fail_wa_hint: "Could not send OTP. You can also add your shop via WhatsApp below.",
    self_reg_otp_invalid: "Please enter a valid OTP.",
    self_reg_otp_required: "Please verify your mobile number + OTP first (or use WhatsApp below).",
    self_reg_shop_required: "Please enter shop name and village/address (at least 5 characters).",
    self_reg_photo_disabled: "Photo upload is currently disabled — you can submit without a photo or send it on WhatsApp.",
    self_reg_photo_selected: "Photo selected — it will upload when you submit.",
    self_reg_photo_uploaded: "Photo uploaded successfully.",
    self_reg_photo_failed: "Photo could not be uploaded. You can still submit without it.",
    self_reg_success: "Thank you! Your shop has been submitted. It will be published on GraminHub only after required details and verification are completed.",
    self_reg_price_invalid: "Please enter a valid price greater than 0, or leave blank.",
    home_trust_label: "Trust & Safety",
    home_trust_heading: "Safe and transparent communication",
    home_trust_1_title: "Clear information",
    home_trust_1_desc: "Show phone, price and availability only when available.",
    home_trust_2_title: "Direct contact",
    home_trust_2_desc: "Use Call or WhatsApp to confirm details and delivery.",
    home_trust_3_title: "Payment caution",
    home_trust_3_desc: "Share payment or OTP only through a trusted workflow.",
    home_trust_4_title: "Support",
    home_trust_4_desc: "Contact support by email or phone if you face an issue.",
    home_clear: "Clear",
    home_search_suppliers_label: "Search suppliers",
    v2_results_title: "Search Results",
    v2_results_desc: "Results matched by keyword, supplier, category or location.",
    v2_home_category_label: "Category",
    v2_home_cat_materials_title: "Building materials",
    v2_home_cat_materials_desc: "Cement • Sand • Stone chips • Steel",
    v2_home_cat_vehicle_title: "Vehicle booking",
    v2_home_cat_vehicle_desc: "Truck • Tractor • Trolley",
    v2_home_need_label: "Type your need",
    v2_home_need_placeholder: "Example: 50 cement bags, Sonbhadra",
    v2_home_search_btn: "Search",
    v2_home_ai_btn: "Ask AI",
    ai_search_title: "AI Answer",
    ai_search_close_btn: "Close",
    ai_search_apply_btn: "Use suggested search",
    ai_search_note: "Privacy: your query is sent to our AI provider to generate an answer.",
    ai_search_empty: "Type your question/need for AI.",
    ai_search_running: "AI is thinking...",
    ai_search_disabled: "AI search is OFF. Owner needs to enable it.",
    ai_search_error: "AI search is not available right now.",
    ai_search_applied_toast: "Running search using AI suggestion: {query}",
    v2_home_category_hint: "Supplier cards will appear below.",
    v2_home_help_call: "Help: Call",
    v2_home_help_whatsapp: "Help: WhatsApp",
    v2_home_available_title: "Available now",
    v2_home_available_desc: "We show 2–3 top items per category here. Searching shows all matching results.",
    v2_home_show_all_btn: "See all",
    v2_home_show_less_btn: "Show less",
    v2_home_more_items_hint: "+{count} more items — tap 'See all'",
    v2_home_categories_title: "Categories",
    v2_home_categories_desc: "Pick a category to view 2–3 top items below.",
    v2_about_title: "What is GraminHub?",
    v2_about_desc:
      "GraminHub is a simple platform for village-town suppliers and vehicle services. Type your need, view suppliers, and contact instantly via call or WhatsApp.",
    v2_about_point_1: "Big buttons, simple screens",
    v2_about_point_2: "Direct Call/WhatsApp",
    v2_about_point_3: "Booking status tracking",
    v2_buyer_title: "How a Buyer uses GraminHub",
    v2_buyer_step_1: "1) Type your need in the search box (cement, truck, tractor).",
    v2_buyer_step_2: "2) Pick a supplier from the category-wise items below.",
    v2_buyer_step_3: "3) Tap “Call” or “WhatsApp” to talk directly.",
    v2_buyer_step_4: "4) Log in with OTP to track your bookings.",
    v2_buyer_tip: "Tip: Always include your location and quantity.",
    v2_supplier_title: "How a Supplier uses it",
    v2_supplier_step_1: "1) Log in as Supplier using OTP.",
    v2_supplier_step_2: "2) Create your profile (name, phone, address).",
    v2_supplier_step_3: "3) Add your items/services and pricing.",
    v2_supplier_step_4: "4) After Owner/Admin verification, your listing becomes live.",
    v2_supplier_tip: "Tip: A correct phone number and clear address builds trust.",
    v2_before_login_title: "What you can do before login",
    v2_before_login_1: "Browse items and suppliers category-wise.",
    v2_before_login_2: "Search suppliers using type/voice.",
    v2_before_login_3: "Call/WhatsApp to talk instantly.",
    v2_after_login_title: "What you get after login",
    v2_after_login_1: "Track your booking status.",
    v2_after_login_2: "For suppliers: manage profile + items/services.",
    v2_after_login_3: "View verification status and booking requests in dashboard.",
    v2_steps_title: "Step-by-step use case",
    v2_steps_desc:
      "With OTP login, separate registration is not required — your account is created automatically on first OTP request.",
    v2_steps_buyer_title: "Buyer",
    v2_steps_buyer_1: "1) Type your need (or use voice) in the search box on Home.",
    v2_steps_buyer_2: "2) Review supplier cards in the category-wise list.",
    v2_steps_buyer_3: "3) Call/WhatsApp to confirm price and delivery.",
    v2_steps_buyer_4: "4) Log in with OTP (no register needed) to track bookings.",
    v2_steps_supplier_title: "Supplier",
    v2_steps_supplier_1: "1) Log in as Supplier using OTP.",
    v2_steps_supplier_2: "2) Fill Supplier Dashboard profile (business, phone, address).",
    v2_steps_supplier_3: "3) Add items/services: item name + unit type (per trip/per day/per bag) + price.",
    v2_steps_supplier_4: "4) After Owner/Admin verification, your listing becomes visible to buyers.",
    v2_steps_admin_title: "Owner/Admin",
    v2_steps_admin_1: "1) OTP login using an allowlisted phone number.",
    v2_steps_admin_2: "2) Approve/reject pending suppliers in Admin Dashboard.",
    v2_steps_admin_3: "3) Fraud control: block/unblock, review issues.",
    v2_steps_admin_4: "4) Manage owner settings (Call/WhatsApp on/off).",
    v2_tips_title: "Safety tips",
    v2_tips_1: "Confirm price, delivery time, and total quantity on call.",
    v2_tips_2: "Never share OTP with anyone.",
    v2_tips_3: "If there is an issue, use Help: Call/WhatsApp.",
    v2_admin_prod_title: "Owner/Admin (Production)",
    v2_admin_prod_desc:
      "In production, Admin role is only for allowlisted phone numbers. Admin work is operations and safety (not day-to-day buyer/supplier usage).",
    v2_admin_prod_1: "Supplier verification/review: verify or reject after checking documents.",
    v2_admin_prod_2: "Block or suspend suspicious suppliers and buyers.",
    v2_admin_prod_3: "Control owner settings like enabling/disabling WhatsApp/Call.",
    v2_admin_prod_note:
      "Note: In production, keep `OTP_EXPOSE_IN_RESPONSE=0` and configure an OTP delivery provider (SMS/WhatsApp).",
    v2_home_showcase_title: "How to use",
    v2_home_step_1: "Choose category",
    v2_home_step_2: "See supplier cards",
    v2_home_step_3: "Call/WhatsApp",
    home_logged_in_as: "Logged in as:",
    home_booking_mode: "Booking: Call + WhatsApp",
    home_verified_chip: "Verified local network",
    home_search_title: "Search and Book Instantly",
    home_search_desc:
      "Select category, write your requirement, find suppliers, and start booking on WhatsApp.",
    home_category_label: "Category",
    home_query_label: "Search supplier (name/location/mobile)",
    home_query_placeholder: "Example: Sonbhadra, JCB, 98765...",
    home_keyword_label: "Simple keyword search",
    home_keyword_placeholder: "Example: cement, heavy, request",
    home_keyword_btn: "Keyword Search",
    home_keyword_required: "Enter at least one keyword for keyword search.",
    home_voice_btn: "Voice",
    home_voice_hint: "Use voice button to speak keyword (browser support required).",
    home_voice_not_supported: "Voice search is not supported in this browser.",
    home_voice_start: "Listening... please speak keyword.",
    home_voice_no_result: "No voice keyword detected. Please try again.",
    home_guest_name_placeholder: "Guest name (optional)",
    home_guest_phone_placeholder: "Guest mobile (optional)",
    home_requirement_label: "Your Requirement",
    home_requirement_placeholder: "Example: Need tractor with trolley for 2 days in Sonbhadra",
    home_search_btn: "Search Suppliers",
    home_search_result_count: "Search result: {count} suppliers found.",
    home_booking_note_prefix:
      "You can also book without login (with name + mobile). With login as",
    home_booking_note_suffix: "role, tracking is better.",
    home_available_title: "Available Suppliers",
    home_available_desc: "Tap Call for direct contact or WhatsApp to start booking.",
    home_results_title: "Searched Suppliers / Items",
    home_results_desc: "After keyword or voice search, relevant suppliers appear here at the top.",
    home_search_prompt: "Use the top search box (keyword/voice) to show matching results here.",
    home_three_col_title: "Top Categories",
    home_three_col_desc: "By default, top 2-3 items are shown for each category.",
    home_col_vehicle_title: "Book Vehicle",
    home_col_vehicle_desc: "Car, Truck, Auto, Tractor options.",
    home_col_material_title: "Buy Building Materials",
    home_col_material_desc: "Cement, Sand, Balu, Steel items.",
    home_col_agri_title: "Agriculture",
    home_col_agri_desc: "Seeds, Fertilizer, Pesticide, Farm tools.",
    home_col_sort_label: "Subcategory filter",
    home_col_empty: "No items found for this filter yet.",
    home_col_error: "Could not load category items right now.",
    home_filter_all: "All",
    home_filter_car: "Car",
    home_filter_truck: "Truck",
    home_filter_auto: "Auto",
    home_filter_tractor: "Tractor",
    home_filter_jcb: "JCB/Crane",
    home_filter_cement: "Cement",
    home_filter_sand: "Sand/Balu",
    home_filter_steel: "Steel",
    home_filter_brick: "Bricks",
    home_filter_seed: "Seeds",
    home_filter_fertilizer: "Fertilizer",
    home_filter_pesticide: "Pesticide",
    home_filter_tool: "Farm Tools",
    home_disclaimer_title: "Important Disclaimer",
    home_disclaimer_desc: "Safety and fraud-control rules apply to Buyer, Supplier, and Admin workflows.",
    home_disclaimer_btn: "View Full Disclaimer",
    home_console_title: "Live Activity Console",
    home_console_desc: "API responses appear in the top results card while searching, calling, and booking.",
    home_owner_title: "Owner/Support Contact",
    home_owner_desc: "For any issue, contact directly:",
    home_owner_email: "Email:",
    home_owner_whatsapp: "WhatsApp:",

    home_feature_category_label: "Category",
    home_feature_materials_desc: "Cement, aggregate, sand, steel, and complete site materials.",
    home_feature_vehicle_desc: "Vehicle booking for truck, car, auto, and tractor.",
    home_feature_agri_desc: "Seeds, fertilizer, pesticide, and farm-related goods/services.",
    home_feature_heavy_desc: "Book heavy machinery like JCB, Excavator, and Loader.",
    home_feature_transport_desc: "Truck, mini-truck, and local logistics support.",
    home_feature_rental_desc: "Equipment rentals for short and long durations.",
    home_tags_title: "Popular Search Tags",
    home_tags_desc: "Click a tag and instantly load matching suppliers.",
    home_tab_discover: "Discover & Book",
    home_tab_workflow: "Workflow",
    home_tab_support: "Support",
    home_flow_title: "How It Works",
    home_flow_desc: "From discovery to booking in 3 clear steps.",
    home_flow_step_1_title: "Pick a Category",
    home_flow_step_1_desc: "Choose materials, vehicles, or equipment rentals.",
    home_flow_step_2_title: "Review Verified Suppliers",
    home_flow_step_2_desc: "Compare listings with ratings and contact details.",
    home_flow_step_3_title: "Book via Call or WhatsApp",
    home_flow_step_3_desc: "Send your requirement and connect instantly.",
    home_support_title: "Owner/Support Contact",
    home_support_desc: "For any issue, contact directly:",
    home_support_note: "For local testing, seed demo data first and then use demo phone numbers with OTP login.",

    category_all: "All Categories",
    category_other: "Other",
    category_browse_desc: "Browse available suppliers and services in this category.",
    category_enabled: "Enabled",
    category_disabled: "Disabled",
    category_enable: "Enable category",
    category_disable: "Disable category",
    category_load_failed: "Categories could not be loaded. Please try again.",
    select_category: "Select category",
    home_contact_hidden: "Hidden",
    coming_soon_suffix: " (Coming Soon)",
    coming_soon_badge: "Coming Soon",
    coming_soon_empty: "No upcoming categories.",
    coming_soon_desc: "This category will be available soon. Stay connected with GraminHub.",
    home_no_suppliers: "No approved suppliers found in this category yet.",
    home_supplier_verified: "Verified Supplier",
    home_supplier_id_prefix: "ID",
    home_item_label: "Item:",
    home_supplier_details_label: "Supplier Details",
    home_item_variant_label: "Variant:",
    home_item_details_label: "Details:",
    home_item_price_label: "Price:",
    home_item_availability_label: "Availability:",
    home_item_photos_label: "Photos:",
    home_item_not_listed: "No item list added by this supplier yet.",
    home_contact_number: "Contact Number:",
    home_rating_label: "Rating:",
    home_reviews_suffix: "reviews",
    home_call_btn: "Call",
    home_book_whatsapp_btn: "Book on WhatsApp",
    home_rate_btn: "Rate Supplier",

    action_ready: "Ready",
    action_guest_direct_call: "You can directly call without login: {phone}",
    action_supplier_phone_unavailable: "Supplier phone is not available.",
    action_call_logged: "Call has been logged for supplier #{supplierId}. Phone: {phone}",
    action_supplier_missing_refresh: "Supplier details are unavailable. Refresh and try again.",
    prompt_guest_name: "Enter your name for booking:",
    error_guest_name: "Name should be at least 2 characters.",
    prompt_guest_phone: "Enter your mobile number:",
    error_guest_phone: "Enter a valid mobile number.",
    action_booking_created_whatsapp: "Booking #{bookingId} created. Opening WhatsApp for supplier phone {phone}.",
    error_login_for_rating: "Please log in before rating.",
    prompt_rating: "Give rating (1 to 5):",
    error_rating_range: "Rating must be an integer between 1 and 5.",
    prompt_comment: "Write a short comment:",
    error_comment_min: "Comment should be at least 2 characters.",
    action_rating_saved: "Your rating is saved for supplier #{supplierId}.",
    default_booking_desc: "Need service from {businessName}",

    brand_subtitle: "Trusted Rural Service Platform",
    secure_badge: "Secure Login",
    hero_title: "Log in and continue your booking workflow smoothly",
    hero_desc: "From here you can search suppliers, place calls, start WhatsApp booking, and access dashboards in one place.",
    stat_1: "Core Categories",
    stat_2: "Booking Requests",
    stat_3: "WhatsApp Connect",
    point_1: "Your role is shown live in the navbar",
    point_2: "Direct Call and WhatsApp booking with suppliers",
    point_3: "Supports Buyer, Supplier, and Admin workflows on a free stack",
    form_title: "Login",
    form_desc: "Use phone number + OTP for Buyer, Supplier, and Owner/Admin login.",
    otp_title: "Phone OTP Login (Buyer/Supplier/Admin)",
    otp_desc: "No email needed. Enter phone, get an OTP, and log in.",
    otp_admin_note: "Owner/Admin login works only for allowlisted phone numbers.",
    v2_login_title: "Login (OTP)",
    v2_login_subtitle: "Choose your role first. Then we will send an OTP to your email.",
    v2_login_role_question: "Who are you?",
    v2_login_role_buyer: "Buyer",
    v2_login_role_supplier: "Supplier",
    v2_login_role_admin: "Admin",
    v2_login_email_label: "Email address",
    v2_login_otp_label: "OTP",
    otp_email_placeholder: "you@example.com",
    otp_role_user: "Buyer",
    otp_role_supplier: "Supplier",
    otp_role_admin: "Owner/Admin",
    otp_phone_placeholder: "Phone number",
    otp_step_role: "Role",
    otp_step_email: "Email",
    otp_step_verify: "OTP",
    otp_role_helper: "Select one role to continue.",
    otp_email_admin_note: "Admin login works only for allowlisted email addresses.",
    otp_selected_role_badge: "Selected role: {role}",
    otp_sent_email_badge: "OTP sent to: {email}",
    otp_continue_btn: "Continue",
    otp_change_role_btn: "Change role",
    otp_change_email_btn: "Change email",
    otp_send_email_btn: "Send email OTP",
    otp_sending_btn: "Sending...",
    otp_verifying_btn: "Verifying...",
    otp_resend_btn: "Resend OTP",
    otp_request_btn: "Get OTP",
    otp_code_placeholder: "Enter 4-digit OTP",
    otp_verify_btn: "Verify OTP & Login",
    otp_hint: "Demo OTP appears on screen.",
    otp_email_hint: "An OTP will be sent to your email.",
    otp_role_required: "Choose your role before continuing.",
    otp_email_required: "Enter a valid email address.",
    otp_email_sent: "Email OTP sent. Check your inbox (or spam folder).",
    admin_email_not_allowed: "Use an allowlisted email address for Admin login.",
    otp_phone_required: "Please enter a valid phone number.",
    otp_code_required: "Please enter OTP.",
    otp_requested: "OTP issued. Demo OTP: {otp}",
    token_note: "For this MVP demo, the token is stored in localStorage.",
    login_demo_title: "Local Demo Login",
    login_demo_desc: "Test OTP with these phone numbers after running make demo-ready:",
    login_demo_admin: "Admin: 9000000001",
    login_demo_user: "Buyer: 9000000002",
    login_demo_supplier_1: "Supplier 1: 9000000003",
    login_demo_supplier_2: "Supplier 2: 9000000004",
    login_demo_password_hint: "Demo OTP is shown in the OTP request response.",
    result_waiting: "Waiting...",
    no_account: "No account?",
    register_now: "Register now",

    register_title: "Create a New Account",
    register_desc: "Register once and start supplier search and booking.",
    register_name_label: "Full Name",
    register_name_placeholder: "Enter your full name",
    register_email_label: "Email",
    register_email_placeholder: "name@example.com",
    register_phone_label: "Mobile Number",
    register_phone_placeholder: "10-digit mobile number",
    register_password_label: "Password",
    register_password_placeholder: "Create a new password",
    register_role_label: "Role",
    register_role_user: "Buyer",
    register_role_supplier: "Supplier (Seller)",
    register_role_admin: "Admin",
    register_phone_required: "Mobile number is required for registration.",
    register_button: "Register",
    register_has_account: "Already have an account?",
    register_login_now: "Login",
    register_panel_title: "Choose the right role for your work",
    register_panel_user_title: "Buyer",
    register_panel_user_desc: "Find suppliers, create bookings, and start WhatsApp chat instantly.",
    register_panel_supplier_title: "Supplier (Seller)",
    register_panel_supplier_desc: "Create profile, add priced services, and manage bookings.",
    register_panel_admin_title: "Admin",
    register_panel_admin_desc: "Manage supplier approvals, categories, and full platform activity.",
    register_panel_note_title: "Note",
    register_panel_note_desc: "Public registration shows only Buyer and Supplier roles.",

    profile_title: "Profile Settings",
    profile_desc: "Update your name, email, and password. Available for Buyers, Suppliers, and Admins.",
    profile_name_label: "Name",
    profile_name_placeholder: "Enter your name",
    profile_email_label: "Email",
    profile_email_placeholder: "name@example.com",
    profile_phone_label: "Mobile Number",
    profile_phone_placeholder: "10-digit mobile number",
    profile_password_label: "New Password (optional)",
    profile_password_placeholder: "Leave blank if you do not want to change password",
    profile_save_btn: "Save Profile",
    profile_close_btn: "Close",

    supplier_dash_title: "Supplier Dashboard",
    supplier_dash_subtitle:
      "Complete your profile with WhatsApp number, add service pricing, and monitor incoming booking requests.",
    supplier_profile_title: "Supplier Profile",
    supplier_profile_desc: "After admin approval, this profile is shown to buyers.",
    supplier_profile_business_placeholder: "Business name",
    supplier_profile_phone_placeholder: "Phone number (WhatsApp active)",
    supplier_profile_address_placeholder: "Business address",
    supplier_profile_save_btn: "Save Profile",
    supplier_profile_saved_with_id: "Profile saved. Use this Supplier ID for admin approval: {supplierId}",
    supplier_service_title: "Add Service and Price",
    supplier_service_desc: "Add item name/details/variant with up to 3 photos so buyers have clear information.",
    supplier_service_category_placeholder: "Category ID (e.g. 2)",
    supplier_service_item_name_placeholder: "Item name (e.g. PPC Cement)",
    supplier_service_item_variant_placeholder: "Variant/unit (e.g. 50kg bag, per trip, per day)",
    supplier_service_item_details_placeholder: "Item details (optional)",
    supplier_service_price_placeholder: "Price",
    supplier_service_price_unit_placeholder: "Price unit/type",
    unit_keep_current: "Unit (keep current)",
    unit_per_item: "Per item",
    unit_per_piece: "Per piece",
    unit_per_packet: "Per packet",
    unit_per_bag: "Per bag",
    unit_per_kg: "Per kg",
    unit_per_ton: "Per ton",
    unit_per_trip: "Per trip",
    unit_per_day: "Per day",
    unit_per_hour: "Per hour",
    unit_fixed: "Fixed",
    supplier_service_availability_placeholder: "Availability (available/on request)",
    supplier_service_photo_1_placeholder: "Photo URL 1",
    supplier_service_photo_2_placeholder: "Photo URL 2 (optional)",
    supplier_service_photo_3_placeholder: "Photo URL 3 (optional)",
    supplier_service_add_btn: "Add Service",
    supplier_manage_title: "Edit Existing Records",
    supplier_manage_desc: "Update your existing supplier profiles and added services by ID.",
    supplier_manage_load_profiles_btn: "Load My Profiles",
    supplier_manage_supplier_id_placeholder: "Supplier ID",
    supplier_manage_update_profile_btn: "Update Supplier Profile",
    supplier_manage_load_services_btn: "Load My Services",
    supplier_manage_service_id_placeholder: "Service ID",
    supplier_manage_update_service_btn: "Update Service",
    supplier_manage_delete_service_btn: "Delete Service",
    supplier_activity_title: "Supplier Activity",
    supplier_activity_desc: "View API responses for profile/service updates here.",
    supplier_activity_waiting: "Response will appear here...",
    supplier_no_profiles: "No supplier profiles yet.",
    supplier_no_services: "No service listings yet.",
    supplier_no_bookings: "No booking requests yet.",
    supplier_buyer_leads_tab: "Buyer Requests",
    supplier_buyer_leads_title: "Buyer Requirements",
    supplier_buyer_leads_desc: "View approved requests and contact buyers only when they have opted in.",
    supplier_buyer_leads_empty: "No approved buyer requests yet.",
    supplier_buyer_leads_load_error: "Buyer requests could not be loaded.",
    supplier_incoming_title: "Incoming Booking Requests",
    supplier_incoming_desc: "View new buyer booking requests here.",
    supplier_refresh_btn: "Refresh",
    supplier_tab_setup: "Setup",
    supplier_tab_manage: "Manage Records",
    supplier_tab_bookings: "Bookings",
    supplier_manage_tab_profiles: "Supplier Profiles",
    supplier_manage_tab_services: "Supplier Services",

    admin_dash_title: "Admin Control Tower",
    admin_dash_desc: "Manage supplier approvals, new categories, and all booking activity from one screen.",
    admin_approval_title: "Supplier Approval",
    admin_approval_desc: "After verification, enter Supplier ID and approve.",
    admin_supplier_id_placeholder: "Supplier ID",
    admin_approve_btn: "Approve",
    admin_category_title: "Add New Category",
    admin_category_desc: "Create new categories for marketplace expansion.",
    admin_category_placeholder: "Category name",
    admin_category_btn: "Create Category",
    admin_category_manage_title: "Enable or disable categories",
    admin_category_enabled: "Category '{category}' enabled.",
    admin_category_disabled: "Category '{category}' disabled.",
    admin_block_title: "Supplier Block/Unblock",
    admin_block_desc: "Block suppliers for poor service and unblock after correction.",
    admin_block_btn: "Block",
    admin_unblock_btn: "Unblock",
    admin_delete_title: "Delete Supplier or Account",
    admin_delete_desc: "Delete a supplier profile or account by ID when required. This action is permanent.",
    admin_user_id_placeholder: "Account ID",
    admin_delete_supplier_btn: "Delete Supplier",
    admin_delete_user_btn: "Delete Account",
    admin_delete_supplier_confirm: "Do you want to permanently delete this supplier?",
    admin_delete_user_confirm: "Do you want to permanently delete this account?",
    admin_pending_btn: "Pending Suppliers",
    admin_all_bookings_btn: "All Bookings",
    admin_pending_empty: "No pending suppliers found.",
    admin_no_bookings: "No bookings yet.",
    admin_no_users: "No accounts found.",
    admin_pending_hint: "Use only the Supplier ID shown below for Approve/Block actions:",
    admin_pending_item: "Supplier ID: {supplierId} | Name: {businessName} | Phone: {phone}",
    admin_tab_operations: "Supplier Ops",
    admin_tab_configuration: "Configuration",
    admin_tab_data: "Data & Moderation",
    admin_contact_controls_title: "Contact controls",
    admin_contact_controls_desc: "Owner can control Call/WhatsApp buttons, phone visibility, and support contacts here.",
    admin_setting_show_phone: "Show supplier phone",
    admin_setting_enable_call: "Enable call button",
    admin_setting_enable_whatsapp: "Enable WhatsApp button",
    admin_support_contacts_title: "Public support contacts",
    admin_support_contacts_desc: "These contacts show on Home/top strip. Set real numbers in production.",
    admin_support_email_placeholder: "Support email (e.g. support@example.com)",
    admin_support_phone_placeholder: "Support phone (e.g. +91-9000000000)",
    admin_support_whatsapp_placeholder: "Support WhatsApp (e.g. +91-9000000000)",
    admin_settings_load_btn: "Load settings",
    admin_settings_save_btn: "Save settings",
    admin_settings_loaded: "Settings loaded.",
    admin_settings_saved: "Settings saved.",
    admin_data_tab_accounts: "Accounts (Buyers/Suppliers)",
    admin_data_tab_suppliers: "All Suppliers",
    admin_data_tab_pending: "Pending Suppliers",
    admin_data_tab_bookings: "All Bookings",
    admin_data_tab_requirements: "Buyer Requests",
    admin_data_tab_delete: "Delete IDs",
    admin_requirements_title: "Buyer Requests",
    admin_requirements_desc: "Approved requests are visible to suppliers; contact details are shared only with buyer consent.",
    admin_requirements_load_btn: "Load Requests",
    admin_requirements_empty: "No buyer requests found.",
    admin_requirement_approve: "Approve",
    admin_requirement_reject: "Reject",
    admin_requirement_delete: "Delete",
    admin_requirement_status_saved: "Request {leadId} status changed to {status}.",
    admin_requirement_delete_confirm: "Permanently delete this buyer request?",
    admin_manage_users_title: "Manage Accounts",
    admin_manage_users_desc: "View, add, edit, block, or delete all Buyer and Supplier accounts.",
    admin_add_user_form_title: "Add New Account",
    admin_edit_user_form_title: "Edit Account #{id}",
    admin_managed_user_name_placeholder: "Name",
    admin_managed_user_email_placeholder: "Email (optional)",
    admin_managed_user_phone_placeholder: "Phone (optional)",
    admin_managed_role_user: "Buyer",
    admin_managed_role_supplier: "Supplier owner",
    admin_create_update_user_btn: "Save Account",
    admin_load_users_btn: "Load All Accounts",
    admin_user_filter_placeholder: "Filter by name, email, phone, or role",
    admin_cancel_edit_btn: "Cancel",
    admin_edit_btn: "Edit",
    admin_delete_btn: "Delete",
    admin_status_active: "Active",
    admin_status_blocked: "Blocked",
    admin_status_approved: "Approved",
    admin_status_pending: "Pending",
    admin_user_saved: "Account #{id} saved.",
    admin_supplier_saved: "Supplier #{id} saved.",
    admin_load_suppliers_btn: "Load All Suppliers",
    admin_no_suppliers_found: "No suppliers found.",
    admin_add_supplier_form_title: "Add New Supplier",
    admin_edit_supplier_form_title: "Edit Supplier #{id}",
    admin_supplier_owner_email_placeholder: "Owner email (optional)",
    admin_block_user_id_placeholder: "Account ID",
    admin_block_user_btn: "Block Account",
    admin_unblock_user_btn: "Unblock Account",
    admin_add_supplier_title: "Suppliers",
    admin_add_supplier_desc: "View, add, edit, approve, block, or delete all suppliers.",
    admin_supplier_owner_name_placeholder: "Owner name",
    admin_supplier_owner_phone_placeholder: "Owner phone (optional)",
    admin_supplier_business_placeholder: "Business name",
    admin_supplier_phone_placeholder: "Supplier contact phone",
    admin_supplier_address_placeholder: "Supplier address",
    admin_create_approved_supplier_btn: "Save Supplier",
    admin_delete_item_title: "Delete Supplier Listing",
    admin_delete_item_desc: "Enter a service ID to delete a supplier listing.",
    admin_item_id_placeholder: "Item / Service ID",
    admin_delete_item_btn: "Delete Item",
  },
};

// Backward compatibility: treat the old "hinglish" mode as Hindi.
uiText.hinglish = uiText.hindi;

const HOME_CATEGORY_COLUMNS = {
  book_vehicle: {
    containerId: "homeItemsBookVehicle",
    filterId: "homeFilterBookVehicle",
    filterOptions: [
      { value: "all", labelKey: "home_filter_all", keywords: [] },
      { value: "car", labelKey: "home_filter_car", keywords: ["car", "cab", "taxi", "suv"] },
      { value: "truck", labelKey: "home_filter_truck", keywords: ["truck", "lorry", "tipper", "mini truck"] },
      { value: "auto", labelKey: "home_filter_auto", keywords: ["auto", "rickshaw", "tempo"] },
      { value: "tractor", labelKey: "home_filter_tractor", keywords: ["tractor", "trolley"] },
      { value: "jcb", labelKey: "home_filter_jcb", keywords: ["jcb", "crane", "loader", "excavator", "hydra"] },
    ],
  },
  buy_materials: {
    containerId: "homeItemsMaterials",
    filterId: "homeFilterMaterials",
    filterOptions: [
      { value: "all", labelKey: "home_filter_all", keywords: [] },
      { value: "cement", labelKey: "home_filter_cement", keywords: ["cement"] },
      { value: "sand", labelKey: "home_filter_sand", keywords: ["sand", "balu", "balu", "aggregate", "gitti"] },
      { value: "steel", labelKey: "home_filter_steel", keywords: ["steel", "rod", "tmt"] },
      { value: "brick", labelKey: "home_filter_brick", keywords: ["brick", "bricks", "tile", "tiles"] },
    ],
  },
};

const HOME_BUCKET_KEYWORDS = {
  book_vehicle: [
    "vehicle",
    "vehicles",
    "transport",
    "truck",
    "car",
    "auto",
    "tractor",
    "jcb",
    "crane",
    "loader",
    "excavator",
    "rental",
  ],
  buy_materials: [
    "construction",
    "material",
    "materials",
    "cement",
    "sand",
    "balu",
    "steel",
    "brick",
    "aggregate",
    "gitti",
  ],
};

function formatMessage(template, values = {}) {
  return Object.entries(values).reduce(
    (message, [key, value]) => message.replaceAll(`{${key}}`, String(value)),
    template,
  );
}

function formatPendingSuppliers(suppliers) {
  return [
    t("admin_pending_hint"),
    "",
    ...suppliers.map((supplier) =>
      formatMessage(t("admin_pending_item"), {
        supplierId: supplier.id,
        businessName: supplier.business_name,
        phone: supplier.phone,
      }),
    ),
  ].join("\n");
}

function normalizeText(value) {
  return String(value || "").trim().toLowerCase();
}

function textContainsAny(haystack, needles) {
  if (!haystack || !needles.length) return false;
  return needles.some((needle) => haystack.includes(needle));
}

function serviceSearchText(supplier, service) {
  const categoryName = categoryNameById[service?.category_id] || "";
  return normalizeText(
    [
      supplier?.business_name,
      supplier?.address,
      supplier?.phone,
      service?.item_name,
      service?.item_variant,
      service?.item_details,
      service?.availability,
      categoryName,
    ].join(" "),
  );
}

function inferHomeBucket(supplier, service) {
  const text = serviceSearchText(supplier, service);
  if (textContainsAny(text, HOME_BUCKET_KEYWORDS.buy_materials)) {
    return "buy_materials";
  }
  if (textContainsAny(text, HOME_BUCKET_KEYWORDS.book_vehicle)) {
    return "book_vehicle";
  }
  return "buy_materials";
}

function getLangMode() {
  if (activeLanguageMode) return activeLanguageMode;
  const stored = (localStorage.getItem(UI_LANG_STORAGE_KEY) || "").toLowerCase();
  if (stored === "english") return "english";
  // Backward compatibility: treat old "hinglish" as Hindi.
  if (stored === "hinglish") return "hindi";
  return "hindi";
}

function t(key) {
  const mode = getLangMode();
  const primary = uiText[mode] || {};
  if (primary[key] !== undefined) return primary[key];
  const hindi = uiText.hindi || {};
  if (hindi[key] !== undefined) return hindi[key];
  const english = uiText.english || {};
  if (english[key] !== undefined) return english[key];
  return key;
}

function roleLabel(role) {
  const normalized = role || "guest";
  if (normalized === "user") return t("role_user");
  if (normalized === "supplier") return t("role_supplier");
  if (normalized === "admin") return t("role_admin");
  return t("role_guest");
}

function setLanguageButtonState(mode) {
  const defaultBtn = document.getElementById("langHindi");
  const englishBtn = document.getElementById("langEnglish");
  if (!defaultBtn || !englishBtn) return;
  const isEn = mode === "english";
  defaultBtn.classList.toggle("border-brand-200", !isEn);
  defaultBtn.classList.toggle("bg-brand-50", !isEn);
  defaultBtn.classList.toggle("text-brand-700", !isEn);
  defaultBtn.classList.toggle("border-slate-300", isEn);
  defaultBtn.classList.toggle("bg-white", isEn);
  defaultBtn.classList.toggle("text-slate-700", isEn);

  englishBtn.classList.toggle("border-brand-200", isEn);
  englishBtn.classList.toggle("bg-brand-50", isEn);
  englishBtn.classList.toggle("text-brand-700", isEn);
  englishBtn.classList.toggle("border-slate-300", !isEn);
  englishBtn.classList.toggle("bg-white", !isEn);
  englishBtn.classList.toggle("text-slate-700", !isEn);
}

function applyLanguage(mode) {
  const normalized = mode === "english" ? "english" : "hindi";
  const alreadyReady = document.documentElement.getAttribute("data-i18n-ready") === "1";
  if (alreadyReady && activeLanguageMode === normalized) {
    return;
  }
  const texts = uiText[normalized];
  if (!texts) return;
  activeLanguageMode = normalized;

  document.querySelectorAll("[data-login-i18n], [data-ui-i18n]").forEach((el) => {
    const key = el.getAttribute("data-login-i18n");
    const uiKey = el.getAttribute("data-ui-i18n");
    const lookup = key || uiKey;
    if (lookup && texts[lookup] !== undefined) {
      const dynamicStatusKeys = ["result_waiting", "action_ready", "supplier_activity_waiting"];
      if (dynamicStatusKeys.includes(lookup)) {
        const currentValue = (el.textContent || "").trim();
        if (currentValue) {
          const localizedDefaults = Object.values(uiText)
            .map((langText) => (langText[lookup] || "").trim())
            .filter(Boolean);
          if (!localizedDefaults.includes(currentValue)) {
            return;
          }
        }
      }
      el.textContent = texts[lookup];
    }
  });

  document.querySelectorAll("[data-login-placeholder], [data-ui-placeholder]").forEach((el) => {
    const key = el.getAttribute("data-login-placeholder");
    const uiKey = el.getAttribute("data-ui-placeholder");
    const lookup = key || uiKey;
    if (lookup && texts[lookup] !== undefined) {
      el.setAttribute("placeholder", texts[lookup]);
    }
  });

  document.querySelectorAll("[data-ui-option], [data-login-option]").forEach((el) => {
    const key = el.getAttribute("data-login-option");
    const uiKey = el.getAttribute("data-ui-option");
    const lookup = key || uiKey;
    if (lookup && texts[lookup] !== undefined) {
      el.textContent = texts[lookup];
    }
  });

  document.documentElement.setAttribute("data-ui-lang", normalized);
  document.documentElement.setAttribute("lang", normalized === "english" ? "en" : "hi");
  const body = document.body;
  if (body) {
    body.classList.toggle("gh-font-en", normalized === "english");
    body.classList.toggle("gh-font-hi", normalized !== "english");
  }
  localStorage.setItem(UI_LANG_STORAGE_KEY, normalized);
  setLanguageButtonState(normalized);

  updateRoleUI({ role: currentUserRole });

  if (document.getElementById("supplierCards")) {
    const emptyMessage =
      lastRenderedSearchSuppliers.length > 0 ? t("home_no_suppliers") : t("home_search_prompt");
    renderSuppliers(lastRenderedSearchSuppliers, { emptyMessage });
  }

  if (document.getElementById("homeCategoryColumns")) {
    renderHomeCategoryColumns();
  }
  if (document.getElementById("homeItemsPopular")) {
    renderPopularSuppliers();
  }
  renderLocalizedCategoryControls();
  renderSelfRegCategoryTiles();
  renderBuyerRequirementList();
  renderAdminUsersList();
  renderAdminSuppliersList();
  renderAdminPendingSuppliersList();
  renderAdminBookingsList();
  renderSupplierBookingsList();
  refreshOtpLoginBadges();
  renderAdminRequirementQueue();
  renderSupplierRequirementLeads();
  refreshLocalizedOutputMessages();
  document.documentElement.setAttribute("data-i18n-ready", "1");
  document.documentElement.classList.remove("gh-i18n-pending");
}

function initLanguageToggle() {
  const defaultBtn = document.getElementById("langHindi");
  const englishBtn = document.getElementById("langEnglish");
  if (!defaultBtn || !englishBtn) return;

  const savedMode = getLangMode();
  applyLanguage(savedMode);

  defaultBtn.addEventListener("click", () => applyLanguage("hindi"));
  englishBtn.addEventListener("click", () => applyLanguage("english"));
}

function clearElementOutput(id) {
  const el = document.getElementById(id);
  if (!el) return;
  localizedOutputMessages.delete(id);
  el.textContent = "";
  el.classList.add("hidden");
}

function initTabs() {
  document.querySelectorAll("[data-tab-group]").forEach((groupEl) => {
    const groupName = groupEl.getAttribute("data-tab-group");
    if (!groupName) return;

    const tabList = groupEl.querySelector(".gh-tab-list");
    if (tabList) tabList.setAttribute("role", "tablist");

    const buttons = Array.from(groupEl.querySelectorAll(`[data-tab-button="${groupName}"]`));
    const panels = Array.from(groupEl.querySelectorAll(`[data-tab-panel="${groupName}"]`));
    if (!buttons.length || !panels.length) return;

    const activateTab = (targetId, { userInitiated = false } = {}) => {
      buttons.forEach((button) => {
        const isActive = button.getAttribute("data-tab-target") === targetId;
        button.setAttribute("role", "tab");
        button.classList.toggle("gh-tab-btn-active", isActive);
        button.setAttribute("aria-selected", isActive ? "true" : "false");
        button.setAttribute("tabindex", isActive ? "0" : "-1");
      });

      panels.forEach((panel) => {
        const isActive = panel.id === targetId;
        panel.setAttribute("role", "tabpanel");
        panel.classList.toggle("hidden", !isActive);
      });

      if (userInitiated) {
        if (groupName === "admin-main" || groupName === "admin-data") {
          clearElementOutput("adminOutput");
        }
        if (groupName === "supplier-main") {
          clearElementOutput("supplierResult");
          clearElementOutput("supplierManageOutput");
        }
        if (currentUserRole === "admin") {
          if (targetId === "admin-panel-config") loadSiteSettingsForAdmin();
          if (targetId === "admin-data-accounts") loadUsersForAdmin();
          if (targetId === "admin-data-suppliers") loadAllSuppliersForAdmin();
          if (targetId === "admin-data-pending") loadPendingSuppliers();
          if (targetId === "admin-data-bookings") loadAllBookings();
          if (targetId === "admin-data-requirements") loadAdminRequirementLeads();
          if (targetId === "admin-panel-data" && lastRenderedAdminUsers === null) loadUsersForAdmin();
        }
        if (currentUserRole === "supplier" || currentUserRole === "admin") {
          if (targetId === "supplier-panel-manage") loadMySupplierProfiles();
          if (targetId === "supplier-manage-profiles") loadMySupplierProfiles();
          if (targetId === "supplier-manage-services") loadMySupplierServices();
          if (targetId === "supplier-panel-bookings") loadSupplierBookings();
          if (targetId === "supplier-panel-buyer-leads") loadSupplierRequirementLeads();
        }
      }
    };

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const targetId = button.getAttribute("data-tab-target");
        if (targetId) activateTab(targetId, { userInitiated: true });
      });
    });

    const defaultButton = buttons.find((button) => button.hasAttribute("data-tab-default")) || buttons[0];
    const defaultTargetId = defaultButton && defaultButton.getAttribute("data-tab-target");
    if (defaultTargetId) activateTab(defaultTargetId, { userInitiated: false });
  });
}

function initSearchInputHandlers() {
  const globalInput = document.getElementById("globalSearchInput");

  if (globalInput) {
    globalInput.addEventListener("keydown", (event) => {
      if (event.key === "Enter") {
        event.preventDefault();
        runGlobalSearch();
      }
    });
  }
}

function toggleMobileNav() {
  const nav = document.getElementById("primaryNavLinks");
  const button = document.getElementById("mobileNavToggle");
  if (!nav || !button) return;
  const isOpen = nav.classList.toggle("is-open");
  button.setAttribute("aria-expanded", isOpen ? "true" : "false");
}

function closeMobileNav() {
  const nav = document.getElementById("primaryNavLinks");
  const button = document.getElementById("mobileNavToggle");
  nav?.classList.remove("is-open");
  button?.setAttribute("aria-expanded", "false");
}

function setGlobalSearchStatus(message = "", key = "", params = {}) {
  const statusEl = document.getElementById("globalSearchStatus");
  if (!statusEl) return;
  if (key) {
    setLocalizedText("globalSearchStatus", key, params);
  } else {
    statusEl.textContent = message;
    localizedOutputMessages.delete("globalSearchStatus");
  }
  statusEl.classList.toggle("hidden", !message);
}

let lastAiSuggestedQuery = "";

function closeAiPanel() {
  const panel = document.getElementById("aiSearchPanel");
  if (panel) panel.classList.add("hidden");
}

function applyAiSuggestion() {
  const query = (lastAiSuggestedQuery || "").trim();
  if (!query) return;
  const globalInput = document.getElementById("globalSearchInput");
  if (globalInput) globalInput.value = query;
  const applyBtn = document.getElementById("aiApplySuggestedBtn");
  if (applyBtn) applyBtn.classList.add("hidden");
  showToast({
    title: "GraminHub",
    message: formatMessage(t("ai_search_applied_toast"), { query }),
    variant: "info",
  });
  runGlobalSearch();
}

async function runAiSearch() {
  const globalInput = document.getElementById("globalSearchInput");
  const query = globalInput?.value?.trim() || "";
  if (!query) {
    setGlobalSearchStatus(t("ai_search_empty"), "ai_search_empty");
    return;
  }

  const panel = document.getElementById("aiSearchPanel");
  const answerEl = document.getElementById("aiSearchAnswer");
  const applyBtn = document.getElementById("aiApplySuggestedBtn");
  if (panel) panel.classList.remove("hidden");
  if (answerEl) answerEl.textContent = t("ai_search_running");
  if (applyBtn) applyBtn.classList.add("hidden");
  lastAiSuggestedQuery = "";

  try {
    const res = await fetch("/api/v2/ai/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-UI-Lang": getLangMode(),
      },
      body: JSON.stringify({ query, language: getLangMode() }),
    });

    if (res.status === 404) {
      if (answerEl) answerEl.textContent = t("ai_search_disabled");
      return;
    }

    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (answerEl) answerEl.textContent = data?.detail || t("ai_search_error");
      return;
    }

    const answer = (data?.answer || "").trim();
    const suggested = (data?.suggested_query || "").trim();
    if (answerEl) answerEl.textContent = answer || t("ai_search_error");
    if (suggested && suggested.toLowerCase() !== query.toLowerCase()) {
      lastAiSuggestedQuery = suggested;
      if (applyBtn) applyBtn.classList.remove("hidden");
    }
  } catch {
    if (answerEl) answerEl.textContent = t("ai_search_error");
  }
}

function runGlobalSearch() {
  const globalInput = document.getElementById("globalSearchInput");
  const query = globalInput?.value?.trim() || "";
  if (!query) {
    if (globalInput) {
      globalInput.focus();
      globalInput.setAttribute("placeholder", t("global_search_empty"));
    }
    setGlobalSearchStatus(t("global_search_empty"), "global_search_empty");
    return;
  }
  setGlobalSearchStatus(
    formatMessage(t("global_search_running"), { query }),
    "global_search_running",
    { query },
  );
  const searchSection = document.getElementById("searchResults");
  const supplierCards = document.getElementById("supplierCards");
  if (searchSection) searchSection.classList.remove("hidden");
  if (supplierCards) supplierCards.innerHTML = '<div class="gh-skeleton"></div><div class="gh-skeleton hidden md:block"></div><div class="gh-skeleton hidden xl:block"></div>';

  const onHomePage = window.location.pathname === "/";
  if (onHomePage) {
    searchSuppliers("keyword");
    const resultsWrap = document.getElementById("supplierCards");
    if (resultsWrap) {
      resultsWrap.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    return;
  }

  setGlobalSearchStatus(t("global_search_redirect"), "global_search_redirect");
  window.location.href = `/?keyword=${encodeURIComponent(query)}`;
}

function startGlobalVoiceSearch() {
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    setGlobalSearchStatus(t("home_voice_not_supported"), "home_voice_not_supported");
    return;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = getLangMode() === "english" ? "en-IN" : "hi-IN";
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;
  setGlobalSearchStatus(t("global_voice_listening"), "global_voice_listening");

  recognition.onresult = (event) => {
    const transcript = event.results?.[0]?.[0]?.transcript?.trim() || "";
    if (!transcript) {
      setGlobalSearchStatus(t("global_voice_error"), "global_voice_error");
      return;
    }
    const globalInput = document.getElementById("globalSearchInput");
    if (globalInput) globalInput.value = transcript;
    setGlobalSearchStatus(
      formatMessage(t("global_voice_detected"), { query: transcript }),
      "global_voice_detected",
      { query: transcript },
    );
    runGlobalSearch();
  };

  recognition.onerror = () => {
    setGlobalSearchStatus(t("global_voice_error"), "global_voice_error");
  };
  recognition.start();
}

function authHeader() {
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function showToast({ title = "GraminHub", message, variant = "info", timeoutMs = 3500 } = {}) {
  const wrap = document.getElementById("toastWrap");
  if (!wrap || !message) return;
  const toast = document.createElement("div");
  const safeVariant = ["success", "error", "info"].includes(variant) ? variant : "info";
  toast.className = `gh-toast gh-toast-${safeVariant}`;
  toast.innerHTML = `
    <div class="gh-toast-title">${escapeHtml(title)}</div>
    <div class="gh-toast-body">${escapeHtml(message)}</div>
  `;
  wrap.appendChild(toast);
  window.setTimeout(() => toast.remove(), timeoutMs);
}

function ratingStars(value) {
  const safe = Math.max(0, Math.min(5, Number(value || 0)));
  const rounded = Math.round(safe);
  return `${"★".repeat(rounded)}${"☆".repeat(5 - rounded)}`;
}

function setText(id, value) {
  const el = document.getElementById(id);
  if (el) {
    localizedOutputMessages.delete(id);
    el.classList.remove("hidden");
    el.textContent = value;
  }
}

function setLocalizedText(id, key, params = {}) {
  setText(id, formatMessage(t(key), params));
  if (document.getElementById(id)) {
    localizedOutputMessages.set(id, { type: "translation", key, params });
  }
}

function refreshLocalizedOutputMessages() {
  for (const [id, message] of localizedOutputMessages) {
    const el = document.getElementById(id);
    if (!el) {
      localizedOutputMessages.delete(id);
      continue;
    }
    el.textContent = message.type === "translation"
      ? formatMessage(t(message.key), message.params)
      : message.type === "pendingSuppliers"
        ? formatPendingSuppliers(message.payload)
        : summarizePayload(message.payload, message.status);
  }
}

function setJSON(id, value) {
  const wrapped =
    value && typeof value === "object" && value.status !== undefined && value.data !== undefined;
  const status = wrapped ? Number(value.status) : 200;
  const payload = wrapped ? value.data : value;
  const debugRaw = localStorage.getItem("gh_debug") === "1";

  if (debugRaw) {
    setText(id, JSON.stringify(payload, null, 2));
    return;
  }

  const message = summarizePayload(payload, status);
  setText(id, message);
  if (document.getElementById(id)) {
    localizedOutputMessages.set(id, { type: "json", payload, status });
  }

  if (["loginResult", "profileResult", "actionResult", "supplierResult", "supplierManageOutput", "adminOutput"].includes(id)) {
    showToast({
      title: "GraminHub",
      message: message.split("\n")[0].slice(0, 160),
      variant: status >= 400 ? "error" : "success",
    });
  }
}

function summarizePayload(payload, status = 200) {
  if (payload === null || payload === undefined) {
    return t(status >= 400 ? "result_request_failed" : "result_done");
  }

  if (typeof payload === "string") {
    return payload;
  }

  if (Array.isArray(payload)) {
    if (payload.length === 0) return t("home_no_suppliers");
    return formatMessage(t("result_count"), { count: payload.length });
  }

  if (typeof payload === "object") {
    if (payload.detail) return localizeApiMessage(String(payload.detail));
    if (payload.message) return localizeApiMessage(String(payload.message));
    if (payload.access_token) return t("result_login_success");

    const looksLikeUser =
      payload.id !== undefined &&
      payload.name !== undefined &&
      payload.role !== undefined &&
      (payload.email !== undefined || payload.phone !== undefined);
    if (looksLikeUser) {
      const lines = [];
      lines.push(`${t("profile_name_label")}: ${payload.name}`);
      if (payload.email) lines.push(`${t("profile_email_label")}: ${payload.email}`);
      if (payload.phone) lines.push(`${t("profile_phone_label")}: ${payload.phone}`);
      lines.push(`${t("nav_role_prefix")} ${roleLabel(payload.role)}`);
      return lines.join("\n");
    }

    if (payload.booking_id) return formatMessage(t("result_booking_created"), { bookingId: payload.booking_id });
    if (payload.id !== undefined) return formatMessage(t("result_record_saved"), { id: payload.id });
  }

  return t(status >= 400 ? "result_request_failed" : "result_done");
}

function localizeApiMessage(message) {
  const keys = {
    "Supplier approved": "api_supplier_approved",
    "Supplier blocked": "api_supplier_blocked",
    "Supplier unblocked": "api_supplier_unblocked",
    "Supplier deleted": "api_supplier_deleted",
    "Requirement deleted": "api_requirement_deleted",
    "User deleted": "api_user_deleted",
    "User blocked": "api_user_blocked",
    "User unblocked": "api_user_unblocked",
    "Supplier item deleted": "api_supplier_item_deleted",
    "Supplier service deleted": "api_supplier_service_deleted",
    "Category created": "api_category_created",
    "Category already exists": "api_category_exists",
    "Category not found": "api_category_not_found",
    "Supplier not found": "api_supplier_not_found",
    "Supplier not found, not approved, or blocked": "api_supplier_unavailable",
    "Supplier call is disabled by owner": "api_supplier_call_disabled",
    "Supplier profile not found": "api_supplier_profile_not_found",
    "Supplier service not found": "api_supplier_service_not_found",
    "Invalid category": "api_invalid_category",
    "Category is coming soon": "api_category_coming_soon",
    "Admin cannot delete own account": "api_admin_self_delete",
    "Admin cannot block own account": "api_admin_self_block",
    "Role must be user or supplier": "api_role_invalid",
    "Invalid email address": "api_invalid_email",
    "Invalid OTP": "api_invalid_otp",
    "OTP expired": "api_otp_expired",
    "OTP not requested": "api_otp_not_requested",
    "Too many invalid OTP attempts. Request a new OTP.": "api_otp_too_many_attempts",
    "Admin access is not allowed for this email": "api_admin_email_blocked",
    "Email OTP delivery is not configured": "api_email_otp_not_configured",
    "Email OTP delivery failed": "api_email_otp_failed",
    "Console email OTP delivery is not allowed in production": "api_email_otp_console_blocked",
    "Account is blocked by admin": "api_account_blocked",
    "Phone is required when contact_opt_in is enabled": "api_requirement_phone_required",
    "Too many requests. Please wait.": "api_requirement_too_many_requests",
    "Requirement not found": "api_requirement_not_found",
    "Requirement description must be at least 3 characters": "buyer_requirement_text_required",
    "Supplier is not approved": "api_supplier_not_approved",
  };
  const key = keys[message];
  if (key) return t(key);
  const retryMatch = /^OTP recently requested\. Retry after (\d+) seconds$/.exec(message);
  if (retryMatch) {
    return formatMessage(t("api_otp_retry_after"), { seconds: retryMatch[1] });
  }
  const conflictMatch = /^Email is already registered as (user|supplier|admin)\. Please log in with the same role\.$/.exec(message);
  if (conflictMatch) {
    return formatMessage(t("api_email_role_conflict"), { role: roleLabel(conflictMatch[1]) });
  }
  return message;
}

async function requestJSON(path, options = {}) {
  try {
    const res = await fetch(path, {
      headers: {
        "Content-Type": "application/json",
        ...authHeader(),
        ...(options.headers || {}),
      },
      ...options,
    });
    const data = await res.json().catch(() => ({ detail: "No JSON response" }));
    return { status: res.status, data };
  } catch (error) {
    return {
      status: 0,
      data: {
        detail: "Server connect issue. Ensure backend is running on http://localhost:8000",
      },
    };
  }
}

function dashboardPathForRole(role) {
  if (role === "admin") return "/admin-dashboard";
  if (role === "supplier") return "/supplier-dashboard";
  return "/";
}

function canAccessCurrentPage(role) {
  const path = window.location.pathname;
  if (path === "/admin-dashboard") return role === "admin";
  if (path === "/supplier-dashboard") return role === "supplier" || role === "admin";
  return true;
}

function enforcePageAccess(user) {
  const role = user && user.role ? user.role : "guest";
  const path = window.location.pathname;

  // Supplier/Admin use role dashboards as their primary landing view.
  if (path === "/" && (role === "supplier" || role === "admin")) {
    window.location.href = dashboardPathForRole(role);
    return;
  }

  // Only buyers should use the generic profile panel/page.
  if (["/profile", "/profile/", "/account", "/account/"].includes(path)) {
    if (role === "guest") {
      window.location.href = "/login";
      return;
    }
    if (role === "supplier" || role === "admin") {
      window.location.href = dashboardPathForRole(role);
      return;
    }
  }

  if (!canAccessCurrentPage(role)) {
    window.location.href = "/login";
  }
}

function setNavItemActive(navItem, isActive) {
  if (!navItem || navItem.classList.contains("hidden")) return;

  navItem.classList.toggle("gh-nav-link-active", Boolean(isActive));
  navItem.setAttribute("aria-current", isActive ? "page" : "false");
}

function updateNavActiveState() {
  const path = window.location.pathname;

  const navHome = document.getElementById("navHome");
  const navLogin = document.getElementById("navLogin");
  const navRegister = document.getElementById("navRegister");
  const navProfile = document.getElementById("navProfile");
  const navDashboard = document.getElementById("navDashboard");

  setNavItemActive(navHome, path === "/");
  setNavItemActive(navLogin, path === "/login");
  setNavItemActive(navRegister, path === "/register");
  setNavItemActive(navProfile, isProfilePanelOpen);

  const onDashboard = path === "/supplier-dashboard" || path === "/admin-dashboard";
  setNavItemActive(navDashboard, onDashboard);
}

function updateRoleUI(user) {
  const role = user && user.role ? user.role : "guest";
  currentUserRole = role;

  const navRole = document.getElementById("navRole");
  if (navRole) {
    navRole.textContent = `${t("nav_role_prefix")} ${roleLabel(role)}`;
  }

  const navDashboard = document.getElementById("navDashboard");
  if (navDashboard) {
    if (role === "admin" || role === "supplier") {
      navDashboard.href = dashboardPathForRole(role);
      navDashboard.textContent =
        role === "admin" ? t("nav_dashboard_admin") : t("nav_dashboard_supplier");
      navDashboard.classList.remove("hidden");
    } else {
      navDashboard.classList.add("hidden");
    }
  }

  const navLogin = document.getElementById("navLogin");
  const navRegister = document.getElementById("navRegister");
  const navProfile = document.getElementById("navProfile");
  const navLogout = document.getElementById("navLogout");
  const navHome = document.getElementById("navHome");
  const isAuthenticated = role !== "guest";
  const isRoleDashboardOnly = role === "supplier" || role === "admin";

  if (navLogin) {
    navLogin.classList.toggle("hidden", isAuthenticated);
  }
  if (navRegister) {
    navRegister.classList.toggle("hidden", isAuthenticated);
  }
  if (navHome) {
    navHome.classList.toggle("hidden", isRoleDashboardOnly);
  }
  if (navProfile) {
    navProfile.classList.toggle("hidden", !isAuthenticated || isRoleDashboardOnly);
  }
  if (navLogout) {
    navLogout.classList.toggle("hidden", !isAuthenticated);
  }

  updateNavActiveState();
}

function setCurrentUserDisplayName(name) {
  const userName = document.getElementById("currentUserName");
  if (userName) {
    userName.textContent = name;
  }
}

function resetAuthState() {
  localStorage.removeItem("access_token");
  updateRoleUI(null);
  setCurrentUserDisplayName(roleLabel("guest"));
}

function handleUnauthorizedResult(out, outputId) {
  const detail = String(out?.data?.detail || "").toLowerCase();
  const isBlockedAccount = out.status === 403 && detail.includes("blocked");

  if (out.status !== 401 && !isBlockedAccount) {
    return false;
  }
  resetAuthState();
  const messageKey = isBlockedAccount ? "auth_account_blocked" : "auth_session_expired";
  setLocalizedText(outputId, messageKey);
  window.location.href = "/login";
  return true;
}

function requireRole(requiredRole, outputId, messageKey) {
  if (currentUserRole !== requiredRole) {
    setLocalizedText(outputId, messageKey);
    return false;
  }
  return true;
}

function requireAnyRole(allowedRoles, outputId, messageKey) {
  if (!allowedRoles.includes(currentUserRole)) {
    setLocalizedText(outputId, messageKey);
    return false;
  }
  return true;
}

function logoutUser() {
  closeProfilePanel();
  isProfilePanelOpen = false;
  resetAuthState();
  if (window.location.pathname === "/admin-dashboard" || window.location.pathname === "/supplier-dashboard") {
    window.location.href = "/login";
    return;
  }
  window.location.href = "/";
}

async function refreshCurrentUser() {
  const token = localStorage.getItem("access_token");

  if (!token) {
    updateRoleUI(null);
    setCurrentUserDisplayName(roleLabel("guest"));
    return null;
  }

  const out = await requestJSON("/api/users/me");
  if (out.status !== 200) {
    if (out.status === 403) {
      setLocalizedText("actionResult", "auth_account_blocked");
    }
    resetAuthState();
    return null;
  }

  updateRoleUI(out.data);
  setCurrentUserDisplayName(out.data.name);
  return out.data;
}

async function loadMyProfile() {
  const out = await requestJSON("/api/users/me");
  if (handleUnauthorizedResult(out, "profileResult")) return;
  if (out.status !== 200) {
    setJSON("profileResult", out);
    return;
  }

  const nameInput = document.getElementById("profileName");
  const emailInput = document.getElementById("profileEmail");
  const phoneInput = document.getElementById("profilePhone");
  const passwordInput = document.getElementById("profilePassword");

  if (nameInput) nameInput.value = out.data.name || "";
  if (emailInput) emailInput.value = out.data.email || "";
  if (phoneInput) phoneInput.value = out.data.phone || "";
  if (passwordInput) passwordInput.value = "";
}

function openProfilePanel() {
  if (currentUserRole === "guest" || !localStorage.getItem("access_token")) {
    window.location.href = "/login";
    return;
  }
  if (currentUserRole === "supplier" || currentUserRole === "admin") {
    window.location.href = dashboardPathForRole(currentUserRole);
    return;
  }
  const panel = document.getElementById("profilePanel");
  if (!panel) return;
  isProfilePanelOpen = true;
  panel.classList.remove("hidden");
  updateNavActiveState();
  loadMyProfile();
}

function closeProfilePanel() {
  const panel = document.getElementById("profilePanel");
  if (!panel) return;
  isProfilePanelOpen = false;
  panel.classList.add("hidden");
  updateNavActiveState();
}

async function saveMyProfile() {
  const nameInput = document.getElementById("profileName");
  const emailInput = document.getElementById("profileEmail");
  const phoneInput = document.getElementById("profilePhone");
  const passwordInput = document.getElementById("profilePassword");
  if (!nameInput || !emailInput || !passwordInput) return;

  const payload = {};
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const phone = phoneInput?.value?.trim() || "";
  const password = passwordInput.value;

  if (name) payload.name = name;
  if (email) payload.email = email;
  if (phoneInput) payload.phone = phone;
  if (password.trim()) payload.password = password;

  if (Object.keys(payload).length === 0) {
    setLocalizedText("profileResult", "error_profile_fields_required");
    return;
  }

  let out = await requestJSON("/api/users/me", {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (out.status === 404) {
    out = await requestJSON("/api/users/me/update", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  if (handleUnauthorizedResult(out, "profileResult")) return;
  setJSON("profileResult", out);

  if (out.status === 200) {
    await refreshCurrentUser();
    passwordInput.value = "";
  }
}

async function registerUser() {
  const phone = document.getElementById("regPhone")?.value?.trim() || "";
  if (!phone) {
    setLocalizedText("registerResult", "register_phone_required");
    return;
  }
  const payload = {
    name: document.getElementById("regName").value,
    email: document.getElementById("regEmail").value,
    phone,
    password: document.getElementById("regPassword").value,
    role: document.getElementById("regRole").value,
  };
  const out = await requestJSON("/api/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  setJSON("registerResult", out);
}

function getOtpAuthPayload(includeOtp) {
  const phone = document.getElementById("otpPhone")?.value?.trim() || "";
  const role = document.getElementById("otpRole")?.value || "user";
  const payload = { phone, role };
  if (includeOtp) {
    payload.otp = document.getElementById("otpCode")?.value?.trim() || "";
  }
  return payload;
}

function clearLoginStatus() {
  const resultEl = document.getElementById("loginResult");
  if (resultEl) {
    localizedOutputMessages.delete("loginResult");
    resultEl.textContent = "";
    resultEl.classList.add("hidden");
  }
}

function updateOtpStepIndicator(activeStep) {
  const pills = [
    document.getElementById("otpStepPill1"),
    document.getElementById("otpStepPill2"),
    document.getElementById("otpStepPill3"),
  ];
  pills.forEach((pill, index) => {
    if (!pill) return;
    const stepNum = index + 1;
    const isActive = stepNum === activeStep;
    const isDone = stepNum < activeStep;
    pill.classList.toggle("border-brand-700", isActive);
    pill.classList.toggle("bg-brand-50", isActive);
    pill.classList.toggle("text-brand-800", isActive);
    pill.classList.toggle("border-emerald-300", isDone);
    pill.classList.toggle("bg-emerald-50", isDone);
    pill.classList.toggle("text-emerald-800", isDone);
    pill.classList.toggle("border-slate-200", !isActive && !isDone);
    pill.classList.toggle("bg-slate-50", !isActive && !isDone);
    pill.classList.toggle("text-slate-600", !isActive && !isDone);
  });
}

function refreshOtpLoginBadges() {
  const role = document.getElementById("otpRole")?.value || "";
  const roleBadge = document.getElementById("otpSelectedRoleBadge");
  if (roleBadge && role) {
    roleBadge.textContent = formatMessage(t("otp_selected_role_badge"), { role: roleLabel(role) });
  }
  const email = document.getElementById("otpEmail")?.value?.trim() || "";
  const emailBadge = document.getElementById("otpSentEmailBadge");
  if (emailBadge && email) {
    emailBadge.textContent = formatMessage(t("otp_sent_email_badge"), { email });
  }
}

function setOtpRole(role) {
  const allowedRoles = ["user", "supplier", "admin"];
  if (!allowedRoles.includes(role)) return;
  const select = document.getElementById("otpRole");
  if (select && select.value !== role) {
    otpCodeIssued = false;
  }
  if (select) select.value = role;

  const roleButtons = {
    user: document.getElementById("otpRoleUser"),
    supplier: document.getElementById("otpRoleSupplier"),
    admin: document.getElementById("otpRoleAdmin"),
  };
  Object.entries(roleButtons).forEach(([buttonRole, button]) => {
    if (!button) return;
    const selected = buttonRole === role;
    button.setAttribute("aria-pressed", String(selected));
    button.classList.toggle("border-brand-700", selected);
    button.classList.toggle("bg-brand-50", selected);
    button.classList.toggle("text-brand-800", selected);
    button.classList.toggle("border-slate-200", !selected);
  });

  const adminNote = document.getElementById("otpAdminNote");
  if (adminNote) adminNote.classList.toggle("hidden", role !== "admin");
  refreshOtpLoginBadges();
  clearLoginStatus();
}

function syncOtpHistory(step) {
  const hashMap = { 1: "#role", 2: "#email", 3: "#otp" };
  const targetHash = hashMap[step] || "#role";
  try {
    if (window.history && window.location.hash !== targetHash) {
      window.history.pushState({ otpStep: step }, "", targetHash);
    }
  } catch (_) {
    // Ignore history API restrictions in embedded contexts.
  }
}

function goToOtpStep(step, { pushHistory = true } = {}) {
  const target = Number(step);
  if (target === 1) {
    editOtpRole({ pushHistory });
    return;
  }
  if (target === 2) {
    if (!document.getElementById("otpRole")?.value) {
      editOtpRole({ pushHistory: false });
      setLocalizedText("loginResult", "otp_role_required");
      return;
    }
    editOtpEmail({ pushHistory });
    return;
  }
  if (target === 3) {
    if (!document.getElementById("otpRole")?.value) {
      editOtpRole({ pushHistory: false });
      setLocalizedText("loginResult", "otp_role_required");
      return;
    }
    const email = document.getElementById("otpEmail")?.value?.trim() || "";
    if (!email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      editOtpEmail({ pushHistory: false });
      setLocalizedText("loginResult", "otp_email_required");
      return;
    }
    if (!otpCodeIssued) {
      editOtpEmail({ pushHistory: false });
      return;
    }
    currentOtpStep = 3;
    clearLoginStatus();
    refreshOtpLoginBadges();
    updateOtpStepIndicator(3);
    document.getElementById("otpRoleStep")?.classList.add("hidden");
    document.getElementById("otpContactStep")?.classList.add("hidden");
    document.getElementById("otpCodeStep")?.classList.remove("hidden");
    document.getElementById("otpCode")?.focus();
    if (pushHistory) syncOtpHistory(3);
  }
}

function continueWithOtpRole({ pushHistory = true } = {}) {
  if (!document.getElementById("otpRole")?.value) {
    setLocalizedText("loginResult", "otp_role_required");
    return;
  }
  currentOtpStep = 2;
  clearLoginStatus();
  refreshOtpLoginBadges();
  updateOtpStepIndicator(2);
  document.getElementById("otpRoleStep")?.classList.add("hidden");
  document.getElementById("otpCodeStep")?.classList.add("hidden");
  document.getElementById("otpContactStep")?.classList.remove("hidden");
  setLocalizedText("otpHint", "otp_email_hint");
  if (pushHistory) syncOtpHistory(2);
  document.getElementById("otpEmail")?.focus();
}

function editOtpRole({ pushHistory = true } = {}) {
  currentOtpStep = 1;
  clearLoginStatus();
  updateOtpStepIndicator(1);
  document.getElementById("otpCodeStep")?.classList.add("hidden");
  document.getElementById("otpContactStep")?.classList.add("hidden");
  document.getElementById("otpRoleStep")?.classList.remove("hidden");
  setLocalizedText("otpHint", "otp_email_hint");
  if (pushHistory) syncOtpHistory(1);
}

function editOtpEmail({ pushHistory = true } = {}) {
  currentOtpStep = 2;
  clearLoginStatus();
  updateOtpStepIndicator(2);
  document.getElementById("otpRoleStep")?.classList.add("hidden");
  document.getElementById("otpCodeStep")?.classList.add("hidden");
  document.getElementById("otpContactStep")?.classList.remove("hidden");
  setLocalizedText("otpHint", "otp_email_hint");
  if (pushHistory) syncOtpHistory(2);
  document.getElementById("otpEmail")?.focus();
}

function getEmailOtpAuthPayload(includeOtp) {
  const email = document.getElementById("otpEmail")?.value?.trim() || "";
  const role = document.getElementById("otpRole")?.value || "";
  const payload = { email, role };
  if (includeOtp) {
    payload.otp = document.getElementById("otpCode")?.value?.trim() || "";
  }
  return payload;
}

function setOtpButtonLoading(buttonId, loading, loadingKey, idleKey) {
  const btn = document.getElementById(buttonId);
  if (!btn) return;
  btn.disabled = loading;
  const label = btn.querySelector("[data-login-i18n]");
  if (label) {
    label.textContent = t(loading ? loadingKey : idleKey);
  }
}

async function requestEmailOtp() {
  const payload = getEmailOtpAuthPayload(false);
  if (!payload.role) {
    editOtpRole();
    setLocalizedText("loginResult", "otp_role_required");
    return;
  }
  if (!payload.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) {
    setLocalizedText("loginResult", "otp_email_required");
    return;
  }

  setOtpButtonLoading("otpSendBtn", true, "otp_sending_btn", "otp_send_email_btn");
  setOtpButtonLoading("otpResendBtn", true, "otp_sending_btn", "otp_resend_btn");
  try {
    const out = await requestJSON("/api/auth/otp/email/request", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (out.status === 200) {
      currentOtpStep = 3;
      otpCodeIssued = true;
      clearLoginStatus();
      refreshOtpLoginBadges();
      updateOtpStepIndicator(3);
      document.getElementById("otpRoleStep")?.classList.add("hidden");
      document.getElementById("otpContactStep")?.classList.add("hidden");
      document.getElementById("otpCodeStep")?.classList.remove("hidden");
      syncOtpHistory(3);
      document.getElementById("otpCode")?.focus();
      if (out.data.otp) {
        setLocalizedText("otpHint", "otp_requested", { otp: out.data.otp });
      } else {
        setLocalizedText("otpHint", "otp_email_sent");
      }
      return;
    }
    setJSON("loginResult", out);
  } finally {
    setOtpButtonLoading("otpSendBtn", false, "otp_sending_btn", "otp_send_email_btn");
    setOtpButtonLoading("otpResendBtn", false, "otp_sending_btn", "otp_resend_btn");
  }
}

async function verifyEmailOtpLogin() {
  const payload = getEmailOtpAuthPayload(true);
  const expectedRole = payload.role;
  if (!expectedRole) {
    editOtpRole();
    setLocalizedText("loginResult", "otp_role_required");
    return;
  }
  if (!payload.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(payload.email)) {
    editOtpEmail();
    setLocalizedText("loginResult", "otp_email_required");
    return;
  }
  if (!payload.otp) {
    setLocalizedText("loginResult", "otp_code_required");
    return;
  }

  setOtpButtonLoading("otpVerifyBtn", true, "otp_verifying_btn", "otp_verify_btn");
  try {
    const out = await requestJSON("/api/auth/otp/email/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
    if (out.data.access_token) {
      localStorage.setItem("access_token", out.data.access_token);
      const currentUser = await refreshCurrentUser();
      if (expectedRole === "admin" && currentUser?.role !== "admin") {
        localStorage.removeItem("access_token");
        await refreshCurrentUser();
        setLocalizedText("loginResult", "admin_email_not_allowed");
        return;
      }
      setJSON("loginResult", out);
      window.location.href = dashboardPathForRole(currentUser?.role || expectedRole);
      return;
    }
    setJSON("loginResult", out);
  } finally {
    setOtpButtonLoading("otpVerifyBtn", false, "otp_verifying_btn", "otp_verify_btn");
  }
}

async function requestPhoneOtp() {
  const payload = getOtpAuthPayload(false);
  if (!payload.phone) {
    setLocalizedText("loginResult", "otp_phone_required");
    return;
  }

  const out = await requestJSON("/api/auth/otp/request", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (out.status === 200) {
    setLocalizedText("otpHint", "otp_requested", { otp: out.data.otp || "--" });
  }
  setJSON("loginResult", out);
}

async function verifyPhoneOtpLogin() {
  const payload = getOtpAuthPayload(true);
  const expectedRole = payload.role;
  if (!payload.phone) {
    setLocalizedText("loginResult", "otp_phone_required");
    return;
  }
  if (!payload.otp) {
    setLocalizedText("loginResult", "otp_code_required");
    return;
  }

  const out = await requestJSON("/api/auth/otp/verify", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (out.data.access_token) {
    localStorage.setItem("access_token", out.data.access_token);
    const currentUser = await refreshCurrentUser();
    if (expectedRole === "admin" && currentUser?.role !== "admin") {
      localStorage.removeItem("access_token");
      await refreshCurrentUser();
      setLocalizedText("loginResult", "admin_phone_not_allowed");
      return;
    }
    setJSON("loginResult", out);
    window.location.href = dashboardPathForRole(currentUser?.role || expectedRole);
    return;
  }
  setJSON("loginResult", out);
}

async function loadCategories() {
  const out = await requestJSON("/api/suppliers/categories");
  if (out.status !== 200 || !Array.isArray(out.data)) {
    const message = t("category_load_failed");
    const grid = document.getElementById("categoryGrid");
    const adminList = document.getElementById("adminCategoryList");
    if (grid) grid.innerHTML = `<p class="text-sm text-rose-700" role="status">${escapeHtml(message)}</p>`;
    if (adminList) adminList.textContent = message;
    return false;
  }

  categoryNameById = {};
  categoryList = [];
  out.data.forEach((category) => {
    categoryList.push(category);
  });
  categoriesLoaded = true;
  window.categoryList = categoryList;

  renderLocalizedCategoryControls();
  return true;
}

function localizedCategoryName(category) {
  const translations = CATEGORY_LOCALIZED_NAMES[category?.key];
  return translations?.[getLangMode()] || category?.name || "";
}

function renderLocalizedCategoryControls() {
  if (!categoriesLoaded) return;
  categoryNameById = Object.fromEntries(categoryList.map((category) => [category.id, localizedCategoryName(category)]));
  populateCategorySelect("categorySelect", { includeAllOption: true, includeDisabled: true });
  populateCategorySelect("buyerRequirementCategory", { placeholder: t("home_category_label") });
  populateCategorySelect("svcCategoryId", { enabledOnly: true, placeholder: t("select_category") });
  populateCategorySelect("editSvcCategoryId", { enabledOnly: true, placeholder: t("select_category") });
  populatePriceUnitSelect("svcPriceUnitType", {
    placeholderKey: "supplier_service_price_unit_placeholder",
    defaultValue: "per_item",
  });
  populatePriceUnitSelect("editSvcPriceUnitType", { placeholderKey: "unit_keep_current" });
  populatePriceUnitSelect("selfRegPriceUnit", {
    placeholderKey: "supplier_service_price_unit_placeholder",
    defaultValue: "per_item",
  });
  renderSelfRegCategoryTiles();
  renderComingSoonCategories();
  renderMarketingCategoryCards();
  renderAdminCategoryList();
}

function renderAdminCategoryList() {
  const list = document.getElementById("adminCategoryList");
  if (!list || currentUserRole !== "admin") return;
  if (!categoryList.length) {
    list.innerHTML = `<p class="text-sm text-slate-600">${escapeHtml(t("coming_soon_empty"))}</p>`;
    return;
  }

  list.innerHTML = categoryList
    .map((category) => {
      const enabled = Boolean(category.is_enabled);
      const action = enabled ? "category_disable" : "category_enable";
      return `
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
          <div>
            <p class="font-semibold text-slate-900">${escapeHtml(localizedCategoryName(category))}</p>
            <p class="text-xs text-slate-600">${escapeHtml(t(enabled ? "category_enabled" : "category_disabled"))}</p>
          </div>
          <button type="button" onclick="setCategoryEnabled(${Number(category.id)}, ${!enabled})"
            class="rounded-lg ${enabled ? "border border-slate-300 bg-white text-slate-700 hover:bg-slate-100" : "bg-brand-700 text-white hover:bg-brand-900"} px-3 py-2 text-xs font-bold">
            ${escapeHtml(t(action))}
          </button>
        </div>`;
    })
    .join("");
}

function requirementStatusLabel(status) {
  const key = `lead_status_${status}`;
  return uiText[getLangMode()]?.[key] || status || "";
}

function requirementCategoryLabel(categoryId) {
  const category = categoryList.find((item) => Number(item.id) === Number(categoryId));
  return category ? localizedCategoryName(category) : "";
}

function requirementCardMeta(lead) {
  const parts = [];
  const category = requirementCategoryLabel(lead.category_id);
  if (category) parts.push(category);
  if (lead.location) parts.push(lead.location);
  if (lead.created_at) {
    const date = new Date(lead.created_at);
    if (!Number.isNaN(date.getTime())) parts.push(date.toLocaleString());
  }
  return parts.map(escapeHtml).join(" · ");
}

function renderBuyerRequirementList() {
  const list = document.getElementById("buyerRequirementList");
  if (!list || lastRenderedBuyerRequirements === null) return;
  if (!lastRenderedBuyerRequirements.length) {
    list.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("buyer_requirements_empty"))}</p>`;
    return;
  }

  list.innerHTML = lastRenderedBuyerRequirements.map((lead) => `
    <article class="rounded-xl border border-slate-200 p-4">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">${escapeHtml(requirementStatusLabel(lead.status))}</span>
        <button type="button" onclick="deleteBuyerRequirement(${Number(lead.id)})" class="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">${escapeHtml(t("buyer_requirement_delete"))}</button>
      </div>
      <p class="mt-3 whitespace-pre-wrap text-sm font-semibold text-slate-900">${escapeHtml(lead.requirement_text)}</p>
      <p class="mt-2 text-xs text-slate-500">${requirementCardMeta(lead)}</p>
    </article>`).join("");
}

function renderAdminRequirementQueue() {
  const list = document.getElementById("adminRequirementList");
  if (!list || lastRenderedAdminRequirements === null) return;
  if (!lastRenderedAdminRequirements.length) {
    list.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("admin_requirements_empty"))}</p>`;
    return;
  }

  list.innerHTML = lastRenderedAdminRequirements.map((lead) => {
    const contact = lead.contact_opt_in && lead.contact_phone
      ? `${escapeHtml(lead.contact_name || "")} · ${escapeHtml(lead.contact_phone)}`
      : escapeHtml(t("buyer_requirement_contacts_unavailable"));
    return `
      <article class="rounded-xl border border-slate-200 p-4">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">#${Number(lead.id)} · ${escapeHtml(requirementStatusLabel(lead.status))}</span>
          <div class="flex flex-wrap gap-2">
            <button type="button" onclick="updateAdminRequirementStatus(${Number(lead.id)}, 'approved')" class="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800">${escapeHtml(t("admin_requirement_approve"))}</button>
            <button type="button" onclick="updateAdminRequirementStatus(${Number(lead.id)}, 'rejected')" class="rounded-lg border border-amber-300 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-50">${escapeHtml(t("admin_requirement_reject"))}</button>
            <button type="button" onclick="deleteAdminRequirement(${Number(lead.id)})" class="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">${escapeHtml(t("admin_requirement_delete"))}</button>
          </div>
        </div>
        <p class="mt-3 whitespace-pre-wrap text-sm font-semibold text-slate-900">${escapeHtml(lead.requirement_text)}</p>
        <p class="mt-2 text-xs text-slate-500">${requirementCardMeta(lead)}</p>
        <p class="mt-2 text-sm text-slate-700">${contact}</p>
      </article>`;
  }).join("");
}

function renderSupplierRequirementLeads() {
  const list = document.getElementById("supplierRequirementList");
  if (!list || lastRenderedSupplierLeads === null) return;
  if (!lastRenderedSupplierLeads.length) {
    list.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("supplier_buyer_leads_empty"))}</p>`;
    return;
  }

  list.innerHTML = lastRenderedSupplierLeads.map((lead) => {
    const contact = lead.contact_opt_in && lead.contact_phone
      ? `${escapeHtml(lead.contact_name || "")} · ${escapeHtml(lead.contact_phone)}`
      : escapeHtml(t("buyer_requirement_contacts_unavailable"));
    const channels = lead.contact_opt_in && lead.contact_phone
      ? [
          lead.allow_call ? t("buyer_requirement_call") : "",
          lead.allow_whatsapp ? t("buyer_requirement_whatsapp") : "",
        ].filter(Boolean).join(" · ")
      : "";
    return `
      <article class="rounded-xl border border-slate-200 p-4">
        <p class="text-xs font-bold text-emerald-800">${requirementCardMeta(lead)}</p>
        <p class="mt-2 whitespace-pre-wrap text-sm font-semibold text-slate-900">${escapeHtml(lead.requirement_text)}</p>
        <p class="mt-2 text-sm text-slate-700">${contact}</p>
        ${channels ? `<p class="mt-1 text-xs text-slate-500">${escapeHtml(channels)}</p>` : ""}
      </article>`;
  }).join("");
}

function populateCategorySelect(
  selectId,
  { includeAllOption = false, includeDisabled = false, enabledOnly = false, placeholder = "" } = {},
) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const previousSelection = select.value;

  const options = [];
  if (placeholder) {
    options.push(`<option value="">${escapeHtml(placeholder)}</option>`);
  } else if (includeAllOption) {
    options.push(`<option value="">${escapeHtml(t("category_all"))}</option>`);
  } else {
    options.push(`<option value="">${escapeHtml(t("home_category_label"))}</option>`);
  }

  const enabled = categoryList.filter((category) => Boolean(category?.is_enabled));
  const disabled = categoryList.filter((category) => category?.is_enabled === false);

  enabled.forEach((category) => {
    options.push(`<option value="${category.id}">${escapeHtml(localizedCategoryName(category))}</option>`);
  });

  if (!enabledOnly && includeDisabled) {
    disabled.forEach((category) => {
      options.push(
        `<option value="${category.id}" disabled>${escapeHtml(localizedCategoryName(category))}${escapeHtml(t("coming_soon_suffix"))}</option>`,
      );
    });
  }

  select.innerHTML = options.join("");
  if (previousSelection && categoryList.some((category) => String(category.id) === previousSelection)) {
    select.value = previousSelection;
  }
}

function populatePriceUnitSelect(selectId, { placeholderKey = "", defaultValue = "" } = {}) {
  const select = document.getElementById(selectId);
  if (!select) return;
  const previousSelection = select.value;

  const options = [];
  if (placeholderKey) {
    options.push(`<option value="">${escapeHtml(t(placeholderKey))}</option>`);
  }

  PRICE_UNIT_OPTIONS.forEach((value) => {
    const labelKey = value === "fixed" ? "unit_fixed" : `unit_${value}`;
    options.push(`<option value="${escapeHtml(value)}">${escapeHtml(t(labelKey))}</option>`);
  });

  select.innerHTML = options.join("");
  if (previousSelection) {
    select.value = previousSelection;
    return;
  }
  if (defaultValue) {
    select.value = defaultValue;
  }
}

function renderComingSoonCategories() {
  const wrap = document.getElementById("comingSoonCategories");
  if (!wrap) return;
  const disabled = categoryList.filter((category) => category?.is_enabled === false);
  if (!disabled.length) {
    wrap.innerHTML = `<div class="rounded-xl border border-dashed border-slate-300 bg-white/80 p-3 text-sm text-slate-600">${escapeHtml(
      t("coming_soon_empty"),
    )}</div>`;
    return;
  }

  wrap.innerHTML = disabled
    .map((category) => {
      const icon = CATEGORY_UI_CONFIG[category.key]?.icon || "fa-regular fa-clock";
      return `
        <article class="gh-coming-soon-card">
          <p class="gh-badge-soon"><i class="fa-regular fa-clock"></i> ${escapeHtml(t("coming_soon_badge"))}</p>
          <h3 class="mt-2 font-display text-lg font-bold text-slate-900">
            <i class="${escapeHtml(icon)} mr-2 text-brand-700"></i>${escapeHtml(localizedCategoryName(category))}
          </h3>
          <p class="mt-1 text-sm text-slate-600">${escapeHtml(t("coming_soon_desc"))}</p>
        </article>
      `;
    })
    .join("");
}

function itemPhotoUrls(service) {
  return [service?.photo_url_1, service?.photo_url_2, service?.photo_url_3]
    .map((value) => String(value || "").trim())
    .filter(Boolean);
}

function scrollPhotoStrip(stripId, direction) {
  const strip = document.getElementById(stripId);
  if (!strip) return;
  const delta = Math.max(strip.clientWidth * 0.9, 180);
  strip.scrollBy({ left: direction * delta, behavior: "smooth" });
}

function normalizedItemName(service) {
  return String(service?.item_name || "").trim();
}

function priceUnitLabel(unitType) {
  const normalized = String(unitType || "per_item")
    .trim()
    .toLowerCase()
    .replace(/-/g, "_");
  const key = normalized === "fixed" ? "unit_fixed" : `unit_${normalized}`;
  const label = t(key);
  return label && label !== key ? label : "";
}

function supplierItemCardMarkup(supplier, service) {
  const photoUrls = itemPhotoUrls(service);
  const stripId = `itemPhotos-${supplier.id}-${service.id}`;
  const photoSlider = photoUrls.length
    ? `<div class="rounded-lg border border-slate-200 bg-white p-2">
        <div class="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-500">${escapeHtml(
          t("home_item_photos_label"),
        )}</div>
        <div class="flex items-center gap-2">
          <button type="button" class="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100" onclick="scrollPhotoStrip('${stripId}', -1)">&#8249;</button>
          <div id="${stripId}" class="gh-photo-strip flex flex-1 gap-2 overflow-x-auto">
            ${photoUrls
              .map(
                (url) => `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">
                <img src="${escapeHtml(url)}" alt="Item photo" class="h-24 w-32 min-w-[8rem] rounded-md border border-slate-200 object-cover" loading="lazy" />
              </a>`,
              )
              .join("")}
          </div>
          <button type="button" class="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100" onclick="scrollPhotoStrip('${stripId}', 1)">&#8250;</button>
        </div>
      </div>`
    : "";

  return `<article class="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg">
      ${photoSlider}
      <h3 class="mt-3 font-display text-lg font-bold text-slate-900">${escapeHtml(normalizedItemName(service))}</h3>
      ${
        service.item_variant
          ? `<p class="mt-1 text-xs text-slate-700">${escapeHtml(t("home_item_variant_label"))} ${escapeHtml(
              service.item_variant,
            )}</p>`
          : ""
      }
      ${
        service.item_details
          ? `<p class="mt-1 text-xs text-slate-700">${escapeHtml(t("home_item_details_label"))} ${escapeHtml(
              service.item_details,
            )}</p>`
          : ""
      }
      ${
        service.price
          ? `<p class="mt-1 text-xs font-semibold text-emerald-700">${escapeHtml(
              t("home_item_price_label"),
            )} ₹${escapeHtml(String(service.price))}${priceUnitLabel(service.price_unit_type) ? ` / ${escapeHtml(priceUnitLabel(service.price_unit_type))}` : ""}</p>`
          : ""
      }
      <p class="mt-1 text-xs text-slate-600">${escapeHtml(t("home_item_availability_label"))} ${escapeHtml(
        service.availability || "-",
      )}</p>

      <div class="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
        <p class="text-xs font-semibold uppercase tracking-[0.12em] text-slate-600">${escapeHtml(
          t("home_supplier_details_label"),
        )}</p>
        <div class="mt-1 flex items-start justify-between gap-2">
          <h4 class="font-semibold text-slate-900">${escapeHtml(supplier.business_name)}</h4>
          <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-700">${escapeHtml(
            t("home_supplier_id_prefix"),
          )} ${supplier.id}</span>
        </div>
        <p class="mt-1 text-sm text-slate-600">${escapeHtml(supplier.address)}</p>
        ${
          siteSettings.show_supplier_phone && supplier.phone
            ? `<p class="mt-1 text-sm font-semibold text-slate-800">${escapeHtml(
                t("home_contact_number"),
              )} <span class="text-slate-900">${escapeHtml(supplier.phone)}</span></p>`
            : `<p class="mt-1 text-sm font-semibold text-slate-500">${escapeHtml(
                t("home_contact_number"),
              )} ${escapeHtml(t("home_contact_hidden"))}</p>`
        }
        ${
          Number(supplier.total_reviews || 0) > 0
            ? `<p class="mt-1 text-sm text-amber-700">
                ${escapeHtml(t("home_rating_label"))} ${ratingStars(supplier.average_rating)} (${Number(
                  supplier.average_rating || 0,
                ).toFixed(1)}/5, ${supplier.total_reviews} ${escapeHtml(t("home_reviews_suffix"))})
              </p>`
            : ""
        }
      </div>

      <div class="mt-4 flex flex-wrap gap-2">
        ${
          siteSettings.enable_supplier_call
            ? `<button onclick="callSupplier(${supplier.id})" class="rounded-xl bg-blue-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-blue-700">${escapeHtml(
                t("home_call_btn"),
              )}</button>`
            : ""
        }
        ${
          siteSettings.enable_supplier_whatsapp
            ? `<button onclick="bookViaWhatsApp(${supplier.id})" class="rounded-xl bg-green-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-green-700">${escapeHtml(
                t("home_book_whatsapp_btn"),
              )}</button>`
            : ""
        }
        <button onclick="rateSupplier(${supplier.id})" class="rounded-xl bg-amber-500 px-3 py-2 text-sm font-semibold text-white transition hover:bg-amber-600">${escapeHtml(
          t("home_rate_btn"),
        )}</button>
      </div>
    </article>`;
}

function upsertSupplierCache(suppliers) {
  suppliers.forEach((supplier) => {
    if (supplier && supplier.id !== undefined) {
      supplierCache[supplier.id] = supplier;
    }
  });
}

function renderSuppliers(suppliers, options = {}) {
  const wrap = document.getElementById("supplierCards");
  if (!wrap) return;
  const emptyMessage = options.emptyMessage || t("home_no_suppliers");

  const uiMode = document.body?.dataset?.uiMode || "v1";
  if (uiMode === "v2") {
    const urlParams = new URLSearchParams(window.location.search);
    const showAll = urlParams.get("all") === "1";
    const hasQuery = Boolean((urlParams.get("keyword") || urlParams.get("q") || "").trim());
    const limitPerCategory = Object.hasOwn(options, "limitPerCategory")
      ? options.limitPerCategory
      : showAll || hasQuery
        ? null
        : 3;
    renderSuppliersCategoryWise(wrap, suppliers, { emptyMessage, limitPerCategory });
    return;
  }

  const itemCards = [];
  suppliers.forEach((supplier) => {
    const services = (Array.isArray(supplier.services) ? supplier.services : []).filter((service) =>
      Boolean(normalizedItemName(service)),
    );
    services.forEach((service) => {
      itemCards.push(supplierItemCardMarkup(supplier, service));
    });
  });

  if (!itemCards.length) {
    wrap.innerHTML = `<div class="rounded-2xl border border-slate-200 bg-white p-5 text-slate-600 shadow-sm">${escapeHtml(emptyMessage)}</div>`;
    return;
  }

  wrap.innerHTML = itemCards.join("");
}

function renderSuppliersCategoryWise(wrap, suppliers, { emptyMessage, limitPerCategory = null }) {
  const items = [];
  suppliers.forEach((supplier) => {
    const services = (Array.isArray(supplier.services) ? supplier.services : []).filter((service) =>
      Boolean(normalizedItemName(service)),
    );
    services.forEach((service) => {
      items.push({ supplier, service, categoryId: service?.category_id ?? null });
    });
  });

  if (!items.length) {
    wrap.innerHTML = `<div class="rounded-2xl border border-slate-200 bg-white p-5 text-slate-600 shadow-sm">${escapeHtml(
      emptyMessage,
    )}</div>`;
    return;
  }

  const groups = new Map();
  items.forEach((item) => {
    const key = item.categoryId === null || item.categoryId === undefined ? "other" : String(item.categoryId);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  const orderedKeys = [];
  const enabledCategories = categoryList.filter((c) => Boolean(c?.is_enabled));
  enabledCategories.forEach((c) => {
    const key = String(c.id);
    if (groups.has(key)) orderedKeys.push(key);
  });
  if (groups.has("other")) orderedKeys.push("other");

  // Any remaining keys (disabled categories that still have items).
  Array.from(groups.keys())
    .filter((key) => !orderedKeys.includes(key))
    .forEach((key) => orderedKeys.push(key));

  const sections = orderedKeys.map((key) => {
    const list = groups.get(key) || [];
    if (!list.length) return "";

    const categoryName = key === "other" ? t("category_other") : (categoryNameById[Number(key)] || t("home_category_label"));

    const ordered = list
      .sort((a, b) => Number(b.service?.id || 0) - Number(a.service?.id || 0))
    const limited = typeof limitPerCategory === "number" ? ordered.slice(0, limitPerCategory) : ordered;

    const cards = limited
      .map((item) => supplierItemCardMarkup(item.supplier, item.service))
      .join("");

    const suffix =
      typeof limitPerCategory === "number" && ordered.length > limited.length
        ? `<p class="mt-2 text-xs font-semibold text-slate-600">${escapeHtml(
            formatMessage(t("v2_home_more_items_hint"), { count: ordered.length - limited.length }),
          )}</p>`
        : "";

    return `
      <section class="mb-5">
        <div class="mb-2 flex items-end justify-between gap-2">
          <h3 class="font-display text-lg font-extrabold text-slate-900">${escapeHtml(categoryName)}</h3>
          <p class="text-xs font-semibold text-slate-600">${escapeHtml(String(list.length))}</p>
        </div>
        <div class="grid gap-4">${cards}</div>
        ${suffix}
      </section>
    `;
  });

  wrap.innerHTML = sections.join("");
}

function homeCategoryItemCardMarkup(supplier, service) {
  const firstPhoto = itemPhotoUrls(service)[0];
  const photoBlock = firstPhoto
    ? `<a href="${escapeHtml(firstPhoto)}" target="_blank" rel="noopener noreferrer">
        <img src="${escapeHtml(firstPhoto)}" alt="Item photo" class="h-full w-full object-cover" loading="lazy" />
      </a>`
    : `<div class="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 text-xs font-semibold text-slate-500">
        <i class="fa-regular fa-image mr-2"></i>${escapeHtml(t("home_item_photos_label"))}
      </div>`;

  return `<article class="flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div class="h-28 w-full overflow-hidden rounded-xl border border-slate-200 bg-white">${photoBlock}</div>
      <h4 class="mt-2 font-display text-base font-bold text-slate-900">${escapeHtml(normalizedItemName(service))}</h4>
      ${
        service.item_variant
          ? `<p class="mt-1 text-xs text-slate-700">${escapeHtml(t("home_item_variant_label"))} ${escapeHtml(
              service.item_variant,
            )}</p>`
          : ""
      }
      ${
        service.item_details
          ? `<p class="mt-1 text-xs text-slate-600">${escapeHtml(service.item_details)}</p>`
          : ""
      }
      ${
        service.price
          ? `<p class="mt-1 text-xs font-semibold text-emerald-700">₹${escapeHtml(
              String(service.price),
            )}${priceUnitLabel(service.price_unit_type) ? ` / ${escapeHtml(priceUnitLabel(service.price_unit_type))}` : ""}</p>`
          : ""
      }
      <p class="mt-1 text-xs font-semibold text-slate-800">${escapeHtml(supplier.business_name)}${
        siteSettings.show_supplier_phone && supplier.phone ? ` | ${escapeHtml(supplier.phone)}` : ""
      }</p>

      <div class="mt-auto pt-3">
        <div class="flex flex-wrap gap-2">
        ${
          siteSettings.enable_supplier_call
            ? `<button onclick="callSupplier(${supplier.id})" class="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700">${escapeHtml(
                t("home_call_btn"),
              )}</button>`
            : ""
        }
        ${
          siteSettings.enable_supplier_whatsapp
            ? `<button onclick="bookViaWhatsApp(${supplier.id})" class="rounded-lg bg-green-600 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-green-700">${escapeHtml(
                t("home_book_whatsapp_btn"),
              )}</button>`
            : ""
        }
        <button onclick="rateSupplier(${supplier.id})" class="rounded-lg bg-amber-500 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-600">${escapeHtml(
          t("home_rate_btn"),
        )}</button>
        </div>
      </div>
    </article>`;
}

async function loadSiteSettingsPublic() {
  const out = await requestJSON("/api/public/site-settings");
  if (out.status !== 200 || !out.data) return;
  siteSettings = { ...siteSettings, ...out.data };
  applyPublicSupportContacts(out.data);
}

function normalizeWhatsappBusinessDigits(rawPhone) {
  const digits = String(rawPhone || "").replace(/[^\d]/g, "");
  if (digits.length === 10) return `91${digits}`;
  return digits;
}

function buildSupplierWhatsappRegisterUrl(rawPhone) {
  const digits = normalizeWhatsappBusinessDigits(rawPhone);
  if (digits.length < 10 || digits.length > 15) return "";
  return `https://wa.me/${digits}?text=${encodeURIComponent(SUPPLIER_WHATSAPP_REGISTER_MESSAGE)}`;
}

async function copySupplierWhatsappMessage(buttonEl) {
  const card = buttonEl?.closest("[data-gh-wa-register-card]") || document;
  const statusEl = card.querySelector("[data-gh-wa-copy-status]");
  let copied = false;
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(SUPPLIER_WHATSAPP_REGISTER_MESSAGE);
      copied = true;
    }
  } catch (_) {
    copied = false;
  }
  if (!copied) {
    try {
      const textarea = document.createElement("textarea");
      textarea.value = SUPPLIER_WHATSAPP_REGISTER_MESSAGE;
      textarea.setAttribute("readonly", "readonly");
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      copied = document.execCommand("copy");
      document.body.removeChild(textarea);
    } catch (_) {
      copied = false;
    }
  }
  if (statusEl) {
    statusEl.textContent = t(copied ? "wa_reg_copy_success" : "wa_reg_copy_failed");
    statusEl.classList.remove("hidden");
  }
}

function applyPublicSupportContacts(data) {
  const email = String(data?.public_support_email || "").trim();
  const phone = String(data?.public_support_phone || "").trim();
  const whatsapp = String(data?.public_support_whatsapp || "").trim();

  const emailValue = document.getElementById("publicSupportEmailValue");
  const phoneValue = document.getElementById("publicSupportPhoneValue");
  const emailLink = document.getElementById("publicSupportEmailLink");
  const phoneLink = document.getElementById("publicSupportPhoneLink");
  if (emailValue && email) emailValue.textContent = email;
  if (phoneValue && phone) phoneValue.textContent = phone;
  if (emailLink && email) emailLink.setAttribute("href", `mailto:${email}`);
  if (phoneLink && phone) phoneLink.setAttribute("href", `tel:${phone}`);

  const helpCallLink = document.getElementById("helpCallLink");
  if (helpCallLink && phone) helpCallLink.setAttribute("href", `tel:${phone}`);

  const helpWhatsappLink = document.getElementById("helpWhatsappLink");
  if (helpWhatsappLink && whatsapp) {
    const digits = normalizeWhatsappBusinessDigits(whatsapp);
    if (digits.length >= 10 && digits.length <= 15) {
      helpWhatsappLink.setAttribute("href", `https://wa.me/${digits}`);
    }
  }

  const waRegisterUrl = buildSupplierWhatsappRegisterUrl(whatsapp);
  const waAvailable = Boolean(waRegisterUrl);
  document.querySelectorAll("[data-gh-wa-register-btn]").forEach((btn) => {
    btn.setAttribute("href", waAvailable ? waRegisterUrl : "#wa-fallback");
    btn.setAttribute("aria-disabled", waAvailable ? "false" : "true");
    if (waAvailable) {
      btn.setAttribute("target", "_blank");
      btn.setAttribute("rel", "noopener noreferrer");
    } else {
      btn.removeAttribute("target");
      btn.removeAttribute("rel");
    }
    btn.classList.toggle("hidden", !waAvailable);
  });
  document.querySelectorAll("[data-gh-wa-register-unavailable]").forEach((el) => {
    el.classList.toggle("hidden", waAvailable);
  });
  document.querySelectorAll("[data-gh-wa-fallback-call]").forEach((link) => {
    link.classList.toggle("hidden", !phone);
    if (phone) link.setAttribute("href", `tel:${phone}`);
    const phoneText = link.querySelector("[data-gh-wa-fallback-phone-text]");
    if (phoneText) phoneText.textContent = phone;
  });
  document.querySelectorAll("[data-gh-wa-fallback-email]").forEach((link) => {
    link.classList.toggle("hidden", !email);
    if (email) link.setAttribute("href", `mailto:${email}`);
  });
}

function switchRegisterMode(mode) {
  const isSupplier = mode !== "account";
  const supplierPanel = document.getElementById("selfSupplierRegPanel");
  const accountPanel = document.getElementById("accountRegPanel");
  const supplierBtn = document.getElementById("regModeSupplierBtn");
  const accountBtn = document.getElementById("regModeAccountBtn");
  if (supplierPanel) supplierPanel.classList.toggle("hidden", !isSupplier);
  if (accountPanel) accountPanel.classList.toggle("hidden", isSupplier);
  if (supplierBtn) {
    supplierBtn.classList.toggle("is-active", isSupplier);
    supplierBtn.setAttribute("aria-selected", isSupplier ? "true" : "false");
  }
  if (accountBtn) {
    accountBtn.classList.toggle("is-active", !isSupplier);
    accountBtn.setAttribute("aria-selected", !isSupplier ? "true" : "false");
  }
}

function renderSelfRegCategoryTiles() {
  const container = document.getElementById("selfRegCategoryTiles");
  if (!container) return;
  const lang = getLangMode() === "english" ? "en" : "hi";
  const categoryByKey = new Map(categoryList.map((cat) => [cat.key, cat]));

  container.innerHTML = SELF_REG_TILE_CONFIG.map((tile) => {
    const matched = categoryByKey.get(tile.key);
    const catId = matched ? Number(matched.id) : "";
    const isSelected = selfRegSelectedCategoryKey === tile.key;
    const label = tile[lang];
    return `<button type="button" data-tile-key="${escapeHtml(tile.key)}" data-cat-id="${catId || ""}" aria-pressed="${isSelected ? "true" : "false"}" onclick="selectSelfRegCategory(this.dataset.tileKey, Number(this.dataset.catId) || null)" class="gh-picture-tile ${isSelected ? "is-selected" : ""}">
      <span class="text-2xl leading-none" aria-hidden="true">${tile.emoji}</span>
      <span class="text-xs font-bold text-slate-900 sm:text-sm">${escapeHtml(label)}</span>
    </button>`;
  }).join("");

  renderSelfRegQuickItems();
}

function renderSelfRegQuickItems() {
  const chipsWrap = document.getElementById("selfRegQuickItemChips");
  if (!chipsWrap) return;
  const tile = SELF_REG_TILE_CONFIG.find((entry) => entry.key === selfRegSelectedCategoryKey);
  if (!tile) {
    chipsWrap.classList.add("hidden");
    chipsWrap.classList.remove("flex");
    chipsWrap.innerHTML = "";
    return;
  }
  const lang = getLangMode() === "english" ? "en" : "hi";
  const items = tile.items[lang] || [];
  chipsWrap.classList.remove("hidden");
  chipsWrap.classList.add("flex");
  chipsWrap.innerHTML = items.map((name) => `<button type="button" data-item-name="${escapeHtml(name)}" onclick="setSelfRegQuickItem(this.dataset.itemName)" class="gh-tag-chip">${escapeHtml(name)}</button>`).join("");
}

function selectSelfRegCategory(key, categoryId) {
  selfRegSelectedCategoryKey = key || "";
  selfRegSelectedCategoryId = categoryId || null;
  renderSelfRegCategoryTiles();
}

function setSelfRegQuickItem(itemName) {
  const input = document.getElementById("selfRegItemName");
  if (input) input.value = String(itemName || "").trim();
}

function setSelfRegStatus(elementId, text, isError = false) {
  const el = document.getElementById(elementId);
  if (!el) return;
  el.textContent = text;
  el.classList.remove("hidden", "text-rose-700", "text-emerald-800", "text-slate-700");
  el.classList.add(isError ? "text-rose-700" : "text-emerald-800");
}

async function sendSelfSupplierOtp() {
  const phone = document.getElementById("selfRegPhone")?.value?.trim() || "";
  const name = document.getElementById("selfRegOwnerName")?.value?.trim() || "";
  if (!phone) {
    setSelfRegStatus("selfRegOtpStatus", t("register_phone_required"), true);
    return;
  }
  const btn = document.getElementById("selfRegSendOtpBtn");
  if (btn) btn.disabled = true;
  try {
    const out = await requestJSON("/api/auth/otp/request", {
      method: "POST",
      body: JSON.stringify({ phone, role: "supplier", name: name || undefined }),
    });
    if (out.status === 200) {
      document.getElementById("selfRegOtpWrap")?.classList.remove("hidden");
      const msg = out.data?.otp
        ? t("self_reg_otp_sent_demo").replace("{otp}", String(out.data.otp))
        : t("self_reg_otp_sent");
      setSelfRegStatus("selfRegOtpStatus", msg, false);
    } else {
      const detail = out.data?.detail ? `${out.data.detail} — ` : "";
      setSelfRegStatus("selfRegOtpStatus", `${detail}${t("self_reg_otp_fail_wa_hint")}`, true);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function verifySelfSupplierOtp() {
  const phone = document.getElementById("selfRegPhone")?.value?.trim() || "";
  const otp = document.getElementById("selfRegOtpCode")?.value?.trim() || "";
  if (!phone) {
    setSelfRegStatus("selfRegOtpStatus", t("register_phone_required"), true);
    return;
  }
  if (!otp) {
    setSelfRegStatus("selfRegOtpStatus", t("self_reg_otp_invalid"), true);
    return;
  }
  const btn = document.getElementById("selfRegVerifyOtpBtn");
  if (btn) btn.disabled = true;
  try {
    const out = await requestJSON("/api/auth/otp/verify", {
      method: "POST",
      body: JSON.stringify({ phone, role: "supplier", otp }),
    });
    if (out.status === 200 && out.data?.access_token) {
      localStorage.setItem("access_token", out.data.access_token);
      document.getElementById("selfRegOtpVerifiedBadge")?.classList.remove("hidden");
      setSelfRegStatus("selfRegOtpStatus", t("self_reg_otp_verified"), false);
      await refreshCurrentUser();
      if (selfRegPendingPhotoFile) {
        await uploadSelfRegPhotoFile(selfRegPendingPhotoFile);
      }
    } else {
      setSelfRegStatus("selfRegOtpStatus", out.data?.detail || t("self_reg_otp_invalid"), true);
    }
  } finally {
    if (btn) btn.disabled = false;
  }
}

async function uploadSelfRegPhotoFile(file) {
  if (!file) return "";
  const formData = new FormData();
  formData.append("file", file);
  try {
    const res = await fetch("/api/suppliers/upload-image", {
      method: "POST",
      headers: { ...authHeader() },
      body: formData,
    });
    if (res.status === 501) {
      setSelfRegStatus("selfRegPhotoStatus", t("self_reg_photo_disabled"), false);
      selfRegPendingPhotoFile = null;
      return "";
    }
    const data = await res.json().catch(() => ({}));
    if (res.ok && data.url) {
      selfRegUploadedPhotoUrl = String(data.url);
      selfRegPendingPhotoFile = null;
      setSelfRegStatus("selfRegPhotoStatus", t("self_reg_photo_uploaded"), false);
      return selfRegUploadedPhotoUrl;
    }
    setSelfRegStatus("selfRegPhotoStatus", t("self_reg_photo_failed"), true);
    return "";
  } catch (_) {
    setSelfRegStatus("selfRegPhotoStatus", t("self_reg_photo_failed"), true);
    return "";
  }
}

async function handleSelfRegPhotoSelect(event) {
  const file = event?.target?.files?.[0] || null;
  const preview = document.getElementById("selfRegPhotoPreview");
  selfRegUploadedPhotoUrl = "";
  selfRegPendingPhotoFile = file;
  if (!file) {
    if (preview) {
      preview.src = "";
      preview.classList.add("hidden");
    }
    document.getElementById("selfRegPhotoStatus")?.classList.add("hidden");
    return;
  }
  if (preview && typeof URL !== "undefined" && typeof URL.createObjectURL === "function") {
    preview.src = URL.createObjectURL(file);
    preview.classList.remove("hidden");
  }
  if (localStorage.getItem("access_token") && (currentUserRole === "supplier" || currentUserRole === "admin")) {
    await uploadSelfRegPhotoFile(file);
  } else {
    setSelfRegStatus("selfRegPhotoStatus", t("self_reg_photo_selected"), false);
  }
}

async function submitSelfSupplierRegistration() {
  const resultEl = document.getElementById("selfRegResult");
  const showResult = (msg) => {
    if (!resultEl) return;
    resultEl.textContent = msg;
    resultEl.classList.remove("hidden");
  };

  if (!localStorage.getItem("access_token") || !["supplier", "admin"].includes(currentUserRole)) {
    showResult(t("self_reg_otp_required"));
    return;
  }

  const phone = document.getElementById("selfRegPhone")?.value?.trim() || "";
  const businessName = document.getElementById("selfRegShopName")?.value?.trim() || "";
  const village = document.getElementById("selfRegVillage")?.value?.trim() || "";
  const itemName = document.getElementById("selfRegItemName")?.value?.trim() || "";
  const priceRaw = document.getElementById("selfRegPrice")?.value?.trim() || "";
  const priceUnitType = document.getElementById("selfRegPriceUnit")?.value?.trim() || "per_item";

  if (businessName.length < 2 || village.length < 5 || phone.length < 7) {
    showResult(t("self_reg_shop_required"));
    return;
  }

  let parsedPrice = null;
  if (priceRaw) {
    parsedPrice = Number(priceRaw);
    if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      showResult(t("self_reg_price_invalid"));
      return;
    }
  }

  const submitBtn = document.getElementById("selfRegSubmitBtn");
  if (submitBtn) submitBtn.disabled = true;
  try {
    if (selfRegPendingPhotoFile && !selfRegUploadedPhotoUrl) {
      await uploadSelfRegPhotoFile(selfRegPendingPhotoFile);
    }

    const profileOut = await requestJSON("/api/suppliers/profile", {
      method: "POST",
      body: JSON.stringify({
        business_name: businessName,
        phone,
        address: village,
      }),
    });
    if (profileOut.status !== 200) {
      showResult(profileOut.data?.detail || t("result_request_failed"));
      return;
    }

    const selectedTile = SELF_REG_TILE_CONFIG.find((entry) => entry.key === selfRegSelectedCategoryKey);
    const serviceItemName = itemName || (selectedTile ? selectedTile[getLangMode() === "english" ? "en" : "hi"] : "");
    if (serviceItemName && serviceItemName.length >= 2) {
      const serviceOut = await requestJSON("/api/suppliers/services", {
        method: "POST",
        body: JSON.stringify({
          category_id: selfRegSelectedCategoryId || null,
          item_name: serviceItemName,
          photo_url_1: selfRegUploadedPhotoUrl || null,
          price: parsedPrice,
          price_unit_type: priceUnitType,
          availability: "available",
        }),
      });
      if (serviceOut.status !== 200) {
        const detail = serviceOut.data?.detail || t("result_request_failed");
        showResult(`${t("self_reg_success")}\n(${detail})`);
        document.getElementById("selfRegSuccessLinks")?.classList.remove("hidden");
        document.getElementById("selfRegSuccessLinks")?.classList.add("flex");
        return;
      }
    }

    showResult(t("self_reg_success"));
    document.getElementById("selfRegSuccessLinks")?.classList.remove("hidden");
    document.getElementById("selfRegSuccessLinks")?.classList.add("flex");
  } finally {
    if (submitBtn) submitBtn.disabled = false;
  }
}

function initSelfSupplierRegistration() {
  if (!document.getElementById("selfSupplierRegPanel")) return;
  populatePriceUnitSelect("selfRegPriceUnit", {
    placeholderKey: "supplier_service_price_unit_placeholder",
    defaultValue: "per_item",
  });
  renderSelfRegCategoryTiles();
}

async function loadSiteSettingsForAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/site-settings");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    const showPhone = document.getElementById("settingShowPhone");
    const enableCall = document.getElementById("settingEnableCall");
    const enableWhatsapp = document.getElementById("settingEnableWhatsapp");
    const supportEmail = document.getElementById("settingSupportEmail");
    const supportPhone = document.getElementById("settingSupportPhone");
    const supportWhatsapp = document.getElementById("settingSupportWhatsapp");
    if (showPhone) showPhone.checked = Boolean(out.data.show_supplier_phone);
    if (enableCall) enableCall.checked = Boolean(out.data.enable_supplier_call);
    if (enableWhatsapp) enableWhatsapp.checked = Boolean(out.data.enable_supplier_whatsapp);
    if (supportEmail) supportEmail.value = out.data.public_support_email || "";
    if (supportPhone) supportPhone.value = out.data.public_support_phone || "";
    if (supportWhatsapp) supportWhatsapp.value = out.data.public_support_whatsapp || "";
    setLocalizedText("adminOutput", "admin_settings_loaded");
  } else {
    setJSON("adminOutput", out);
  }
}

async function saveSiteSettingsForAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const showPhone = document.getElementById("settingShowPhone")?.checked ?? true;
  const enableCall = document.getElementById("settingEnableCall")?.checked ?? true;
  const enableWhatsapp = document.getElementById("settingEnableWhatsapp")?.checked ?? true;
  const supportEmail = document.getElementById("settingSupportEmail")?.value?.trim() || "";
  const supportPhone = document.getElementById("settingSupportPhone")?.value?.trim() || "";
  const supportWhatsapp = document.getElementById("settingSupportWhatsapp")?.value?.trim() || "";
  const payload = {
    show_supplier_phone: showPhone,
    enable_supplier_call: enableCall,
    enable_supplier_whatsapp: enableWhatsapp,
    public_support_email: supportEmail,
    public_support_phone: supportPhone,
    public_support_whatsapp: supportWhatsapp,
  };
  const out = await requestJSON("/api/admin/site-settings", { method: "PUT", body: JSON.stringify(payload) });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    setLocalizedText("adminOutput", "admin_settings_saved");
    await loadSiteSettingsPublic();
  } else {
    setJSON("adminOutput", out);
  }
}

function homeColumnFilterValue(bucketKey) {
  const config = HOME_CATEGORY_COLUMNS[bucketKey];
  if (!config) return "all";
  const select = document.getElementById(config.filterId);
  return select?.value || "all";
}

function homeColumnFilterMatch(item, bucketKey, filterValue) {
  const config = HOME_CATEGORY_COLUMNS[bucketKey];
  if (!config) return true;
  const option = config.filterOptions.find((entry) => entry.value === filterValue) || config.filterOptions[0];
  if (!option || option.value === "all") return true;
  return textContainsAny(item.searchText, option.keywords.map(normalizeText));
}

function populateHomeColumnFilters() {
  Object.entries(HOME_CATEGORY_COLUMNS).forEach(([bucketKey, config]) => {
    const select = document.getElementById(config.filterId);
    if (!select) return;
    const previous = select.value || "all";
    select.innerHTML = config.filterOptions
      .map(
        (option) => `<option value="${escapeHtml(option.value)}">${escapeHtml(t(option.labelKey))}</option>`,
      )
      .join("");
    const hasPrevious = config.filterOptions.some((option) => option.value === previous);
    select.value = hasPrevious ? previous : "all";
  });
}

function renderHomeCategoryColumns() {
  if (!document.getElementById("homeCategoryColumns")) return;
  populateHomeColumnFilters();

  Object.entries(HOME_CATEGORY_COLUMNS).forEach(([bucketKey, config]) => {
    const wrap = document.getElementById(config.containerId);
    if (!wrap) return;

    const filtered = homeCategoryItems
      .filter((item) => item.bucket === bucketKey)
      .filter((item) => homeColumnFilterMatch(item, bucketKey, homeColumnFilterValue(bucketKey)))
      .sort((a, b) => {
        const ratingDiff = Number(b.supplier.average_rating || 0) - Number(a.supplier.average_rating || 0);
        if (ratingDiff !== 0) return ratingDiff;
        return Number(b.service.id || 0) - Number(a.service.id || 0);
      })
      .slice(0, 3);

    if (!filtered.length) {
      wrap.innerHTML = `<div class="rounded-xl border border-dashed border-slate-300 bg-white/80 p-3 text-xs text-slate-600">${escapeHtml(
        t("home_col_empty"),
      )}</div>`;
      return;
    }

    wrap.innerHTML = filtered
      .map((item) => homeCategoryItemCardMarkup(item.supplier, item.service))
      .join("");
  });
}

async function loadHomeCategoryItems() {
  if (!document.getElementById("homeCategoryColumns") && !document.getElementById("homeItemsPopular")) return;
  const out = await requestJSON("/api/suppliers/search");
  if (out.status !== 200 || !Array.isArray(out.data)) {
    Object.values(HOME_CATEGORY_COLUMNS).forEach((config) => {
      const wrap = document.getElementById(config.containerId);
      if (wrap) {
        wrap.innerHTML = `<div class="rounded-xl border border-dashed border-rose-300 bg-white/90 p-3 text-xs text-rose-700">${escapeHtml(
          t("home_col_error"),
        )}</div>`;
      }
    });
    return;
  }

  upsertSupplierCache(out.data);
  homeCategoryItems = [];
  out.data.forEach((supplier) => {
    const services = (Array.isArray(supplier.services) ? supplier.services : []).filter((service) =>
      Boolean(normalizedItemName(service)),
    );
    services.forEach((service) => {
      homeCategoryItems.push({
        bucket: inferHomeBucket(supplier, service),
        supplier,
        service,
        searchText: serviceSearchText(supplier, service),
      });
    });
  });
  renderHomeCategoryColumns();
  renderPopularSuppliers();
}

function renderMarketingCategoryCards() {
  const grid = document.getElementById("categoryGrid");
  if (!grid) return;
  if (!categoriesLoaded) {
    grid.innerHTML = `<p class="text-sm text-rose-700" role="status">${escapeHtml(t("category_load_failed"))}</p>`;
    return;
  }
  if (!categoryList.length) {
    grid.innerHTML = `<p class="text-sm text-slate-600">${escapeHtml(t("coming_soon_empty"))}</p>`;
    return;
  }

  const isEnglish = getLangMode() === "english";
  const localizedTitles = isEnglish
    ? {
        building_material: "Building Materials",
        vehicle_booking: "Vehicles",
        agriculture_supplies: "Agriculture",
        equipment_rental: "Equipment Rental",
        local_services: "Local Services",
      }
    : {
        building_material: "निर्माण सामग्री",
        vehicle_booking: "वाहन",
        agriculture_supplies: "कृषि",
        equipment_rental: "उपकरण किराया",
        local_services: "स्थानीय सेवाएं",
      };
  const localizedDescriptions = isEnglish
    ? {
        building_material: "Cement, sand, stone chips, steel and other construction materials",
        vehicle_booking: "Local transport, trucks, tractors and travel vehicles",
        agriculture_supplies: "Seeds, fertilizer, pesticides and farming services",
        equipment_rental: "JCB, excavator, crane and construction equipment rental",
      }
    : {
        building_material: "सीमेंट, बालू, गिट्टी, स्टील और अन्य निर्माण सामग्री",
        vehicle_booking: "स्थानीय ट्रांसपोर्ट, ट्रक, ट्रैक्टर और यात्रा वाहन",
        agriculture_supplies: "बीज, खाद, कीटनाशक और खेती से जुड़ी सेवाएं",
        equipment_rental: "JCB, एक्सकेवेटर, क्रेन और निर्माण उपकरण किराया",
      };
  const localizedItems = isEnglish
    ? {}
    : {
        building_material: ["सीमेंट", "बालू", "गिट्टी", "स्टील"],
        vehicle_booking: ["ट्रक", "ट्रैक्टर", "ऑटो", "यात्रा"],
        agriculture_supplies: ["बीज", "खाद", "कीटनाशक", "उपकरण"],
        equipment_rental: ["जेसीबी", "खुदाई मशीन", "क्रेन", "जनरेटर"],
      };

  grid.innerHTML = categoryList.map((category) => {
    const key = category.key;
    const config = CATEGORY_MARKETING_CONFIG[key] || {};
    const enabled = Boolean(category.is_enabled);
    const title = localizedTitles[key] || category.name;
    const description = localizedDescriptions[key] || t("category_browse_desc");
    const items = localizedItems[key] || config.items || [];
    const icon = config.icon || CATEGORY_UI_CONFIG[key]?.icon || "fa-solid fa-tags";
    const actionText = enabled ? (isEnglish ? "View all" : "सभी देखें") : (isEnglish ? "Coming soon" : "जल्द आ रहा है");

    return `
      <article class="gh-category-card flex flex-col p-5">
        <div class="flex h-12 w-12 items-center justify-center rounded-2xl ${enabled ? "bg-brand-50 text-brand-700" : "bg-slate-100 text-slate-500"}">
          <i class="${escapeHtml(icon)} text-xl"></i>
        </div>
        <h3 class="font-display mt-4 text-lg font-extrabold text-slate-900">${escapeHtml(title)}</h3>
        <p class="mt-2 text-sm leading-6 text-slate-600">${escapeHtml(description)}</p>
        ${items.length ? `<p class="mt-3 text-xs font-semibold text-slate-500">${items.map(escapeHtml).join(" · ")}</p>` : ""}
        <button type="button" ${enabled ? `onclick="searchCategory(${Number(category.id)})"` : "disabled"}
          class="mt-auto rounded-xl ${enabled ? "bg-brand-700 text-white hover:bg-brand-900" : "cursor-not-allowed border border-slate-200 bg-slate-50 text-slate-500"} px-4 py-2.5 text-sm font-bold"
          aria-label="${escapeHtml(`${actionText}: ${title}`)}">
          ${actionText}
        </button>
      </article>
    `;
  }).join("");
}

async function searchCategory(categoryId) {
  const category = categoryList.find((entry) => Number(entry.id) === Number(categoryId));
  if (!category || !category.is_enabled) return;
  const globalInput = document.getElementById("globalSearchInput");
  if (globalInput) globalInput.value = "";
  await searchSuppliers("advanced", { categoryId: category.id });
  document.getElementById("searchResults")?.scrollIntoView({ behavior: "smooth", block: "start" });
}

function renderPopularSuppliers() {
  const wrap = document.getElementById("homeItemsPopular");
  if (!wrap) return;

  if (!homeCategoryItems.length) {
    const emptyText = getLangMode() === "english"
      ? "No supplier listings are available yet."
      : "अभी कोई supplier listing उपलब्ध नहीं है।";
    wrap.innerHTML = `<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">${escapeHtml(emptyText)}</div>`;
    return;
  }

  const seenSupplierIds = new Set();
  const cards = [];
  homeCategoryItems
    .sort((a, b) => Number(b.supplier.average_rating || 0) - Number(a.supplier.average_rating || 0))
    .forEach((item) => {
      if (seenSupplierIds.has(item.supplier.id) || cards.length >= 6) return;
      seenSupplierIds.add(item.supplier.id);
      cards.push(homeCategoryItemCardMarkup(item.supplier, item.service));
    });

  if (!cards.length) {
    const emptyText = getLangMode() === "english"
      ? "No supplier listings are available yet."
      : "अभी कोई supplier listing उपलब्ध नहीं है।";
    wrap.innerHTML = `<div class="rounded-2xl border border-dashed border-slate-300 bg-white p-5 text-sm text-slate-600">${escapeHtml(emptyText)}</div>`;
    return;
  }
  wrap.innerHTML = cards.join("");
}

function initHomeCategoryFilters() {
  Object.values(HOME_CATEGORY_COLUMNS).forEach((config) => {
    const select = document.getElementById(config.filterId);
    if (!select) return;
    select.addEventListener("change", () => {
      renderHomeCategoryColumns();
    });
  });
}

function renderHomeSearchPrompt() {
  lastRenderedSearchSuppliers = [];
  renderSuppliers([], { emptyMessage: t("home_search_prompt") });
}

function normalizedInputValue(elementId) {
  return document.getElementById(elementId)?.value?.trim() || "";
}

async function searchSuppliers(searchMode = "advanced", options = {}) {
  const silent = options.silent === true;
  const searchSection = document.getElementById("searchResults");
  if (searchSection && !silent) searchSection.classList.remove("hidden");
  const categoryId = options.categoryId ?? document.getElementById("categorySelect")?.value ?? "";
  const globalQuery = normalizedInputValue("globalSearchInput");
  const advancedQuery = normalizedInputValue("supplierQuery") || globalQuery;
  const keywordQuery = normalizedInputValue("supplierKeyword") || globalQuery;

  const params = new URLSearchParams();
  if (categoryId) {
    params.set("category_id", categoryId);
  }

  if (searchMode === "keyword") {
    if (!keywordQuery) {
      setLocalizedText("actionResult", "home_keyword_required");
      return;
    }
    if (keywordQuery) {
      params.set("keyword", keywordQuery);
    }
  } else {
    if (advancedQuery) {
      params.set("q", advancedQuery);
    }
    if (keywordQuery) {
      params.set("keyword", keywordQuery);
    }
  }

  const query = params.toString();
  const out = await requestJSON(`/api/suppliers/search${query ? `?${query}` : ""}`);

  if (out.status !== 200 || !Array.isArray(out.data)) {
    lastRenderedSearchSuppliers = [];
    renderSuppliers([], { emptyMessage: t("home_no_suppliers") });
    setGlobalSearchStatus(t("global_search_failed"), "global_search_failed");
    if (!silent) {
      setJSON("actionResult", out);
    }
    return;
  }

  lastRenderedSearchSuppliers = out.data;
  upsertSupplierCache(out.data);

  renderSuppliers(lastRenderedSearchSuppliers, {
    emptyMessage: t("home_no_suppliers"),
    ...(categoryId ? { limitPerCategory: null } : {}),
  });
  setGlobalSearchStatus(
    formatMessage(t("home_search_result_count"), { count: out.data.length }),
    "home_search_result_count",
    { count: out.data.length },
  );
  if (!silent) {
    setLocalizedText("actionResult", "home_search_result_count", { count: out.data.length });
  }
}

function applyQuickTag(tagValue) {
  const globalInput = document.getElementById("globalSearchInput");
  if (!globalInput) {
    return;
  }
  globalInput.value = tagValue;
  runGlobalSearch();
}

function getBookingDescription(supplier) {
  const typed = document.getElementById("bookingDescription")?.value?.trim();
  if (typed) {
    return typed;
  }
  return formatMessage(t("default_booking_desc"), { businessName: supplier.business_name });
}

function isLikelyPhoneNumber(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  return digits.length >= 7 && digits.length <= 15;
}

function normalizeDialPhone(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  if (!digits) return "";
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) return `+91${digits.slice(1)}`;
  if (digits.startsWith("91") && digits.length === 12) return `+${digits}`;
  if (digits.startsWith("0") && digits.length > 1) return `+${digits.slice(1)}`;
  return digits.startsWith("+") ? digits : `+${digits}`;
}

function isMobileDevice() {
  return /Android|iPhone|iPad|iPod|Mobi/i.test(navigator.userAgent || "");
}

function triggerPhoneCall(rawPhone) {
  const phone = normalizeDialPhone(rawPhone);
  if (!phone) return false;

  if (!isMobileDevice()) {
    showToast({ title: "Call", message: `Call this number: ${phone}`, variant: "info", timeoutMs: 6000 });
    return false;
  }

  const link = document.createElement("a");
  link.href = `tel:${phone}`;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  return true;
}

async function callSupplier(supplierId) {
  const supplier = supplierCache[supplierId];
  const token = localStorage.getItem("access_token");

  if (!token) {
    if (supplier && supplier.phone) {
      setLocalizedText("actionResult", "action_guest_direct_call", { phone: supplier.phone });
      triggerPhoneCall(supplier.phone);
      return;
    }
    setLocalizedText("actionResult", "action_supplier_phone_unavailable");
    return;
  }

  const out = await requestJSON(`/api/suppliers/${supplierId}/call`, { method: "POST" });
  if (handleUnauthorizedResult(out, "actionResult")) return;
  if (out.status === 200) {
    setLocalizedText("actionResult", "action_call_logged", { supplierId, phone: out.data.phone });
    if (out.data?.phone) {
      triggerPhoneCall(out.data.phone);
    }
    return;
  }
  setJSON("actionResult", out);
}

async function bookViaWhatsApp(supplierId) {
  const supplier = supplierCache[supplierId];
  if (!supplier) {
    setLocalizedText("actionResult", "action_supplier_missing_refresh");
    return;
  }

  const description = getBookingDescription(supplier);
  const token = localStorage.getItem("access_token");
  if (token && !["user", "admin"].includes(currentUserRole)) {
    setLocalizedText("actionResult", "buyer_action_only");
    return;
  }
  // Pre-open the tab to avoid popup blockers (some browsers block window.open after async awaits).
  const pendingTab = window.open("", "_blank");
  let out;

  if (token) {
    const payload = { supplier_id: supplierId, description };
    out = await requestJSON("/api/bookings/whatsapp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  } else {
    const prefilledGuestName = normalizedInputValue("guestNameInput");
    const prefilledGuestPhone = normalizedInputValue("guestPhoneInput");

    const guestName = prefilledGuestName || window.prompt(t("prompt_guest_name"), "");
    if (guestName === null || guestName.trim().length < 2) {
      if (pendingTab) pendingTab.close();
      setLocalizedText("actionResult", "error_guest_name");
      return;
    }

    const guestPhone = prefilledGuestPhone || window.prompt(t("prompt_guest_phone"), "");
    if (guestPhone === null || !isLikelyPhoneNumber(guestPhone)) {
      if (pendingTab) pendingTab.close();
      setLocalizedText("actionResult", "error_guest_phone");
      return;
    }

    const payload = {
      supplier_id: supplierId,
      description,
      guest_name: guestName.trim(),
      guest_phone: guestPhone.trim(),
    };

    out = await requestJSON("/api/bookings/guest/whatsapp", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }

  if (out.status !== 200) {
    if (handleUnauthorizedResult(out, "actionResult")) return;
    if (pendingTab) pendingTab.close();
    setJSON("actionResult", out);
    return;
  }

  setLocalizedText("actionResult", "action_booking_created_whatsapp", {
    bookingId: out.data.booking_id,
    phone: out.data.phone,
  });

  if (out.data.whatsapp_url) {
    if (pendingTab) {
      pendingTab.location.href = out.data.whatsapp_url;
    } else {
      window.open(out.data.whatsapp_url, "_blank");
    }
  } else if (pendingTab) {
    pendingTab.close();
  }
}

async function rateSupplier(supplierId) {
  const token = localStorage.getItem("access_token");
  if (!token) {
    setLocalizedText("actionResult", "error_login_for_rating");
    return;
  }
  if (!["user", "admin"].includes(currentUserRole)) {
    setLocalizedText("actionResult", "buyer_action_only");
    return;
  }

  const ratingRaw = window.prompt(t("prompt_rating"), "5");
  if (ratingRaw === null) return;

  const rating = Number(ratingRaw);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    setLocalizedText("actionResult", "error_rating_range");
    return;
  }

  const comment = window.prompt(t("prompt_comment"), "");
  if (comment === null || comment.trim().length < 2) {
    setLocalizedText("actionResult", "error_comment_min");
    return;
  }

  const payload = { supplier_id: supplierId, rating, comment: comment.trim() };
  const out = await requestJSON(`/api/suppliers/${supplierId}/reviews`, {
    method: "POST",
    body: JSON.stringify(payload),
  });

  if (out.status !== 200) {
    if (handleUnauthorizedResult(out, "actionResult")) return;
    setJSON("actionResult", out);
    return;
  }

  setLocalizedText("actionResult", "action_rating_saved", { supplierId });
  await searchSuppliers();
}

async function saveSupplierProfile() {
  if (!requireAnyRole(["supplier", "admin"], "supplierResult", "supplier_auth_required")) return;
  const payload = {
    business_name: document.getElementById("spBusiness").value.trim(),
    phone: document.getElementById("spPhone").value.trim(),
    address: document.getElementById("spAddress").value.trim(),
  };
  const hasAllRequired = payload.business_name && payload.phone && payload.address;
  if (!hasAllRequired) {
    setLocalizedText("supplierResult", "error_supplier_profile_fields_required");
    return;
  }

  const endpoint = activeSupplierProfileId
    ? `/api/suppliers/profiles/${activeSupplierProfileId}`
    : "/api/suppliers/profile";
  const method = activeSupplierProfileId ? "PUT" : "POST";
  const out = await requestJSON(endpoint, { method, body: JSON.stringify(payload) });
  if (handleUnauthorizedResult(out, "supplierResult")) return;
  if (out.status === 200 && out.data && typeof out.data.id === "number") {
    activeSupplierProfileId = out.data.id;
    setLocalizedText("supplierResult", "supplier_profile_saved_with_id", { supplierId: out.data.id });
    return;
  }
  setJSON("supplierResult", out);
}

async function loadSupplierSetupProfile() {
  if (!document.getElementById("spBusiness")) return;
  if (!["supplier", "admin"].includes(currentUserRole)) return;

  const meOut = await requestJSON("/api/users/me");
  if (meOut.status === 200) {
    const phoneInput = document.getElementById("spPhone");
    if (phoneInput && !phoneInput.value.trim() && meOut.data?.phone) {
      phoneInput.value = meOut.data.phone;
    }
  }

  const out = await requestJSON("/api/suppliers/me/profiles");
  if (out.status !== 200 || !Array.isArray(out.data) || out.data.length === 0) {
    activeSupplierProfileId = null;
    return;
  }

  const latestProfile = out.data[0];
  activeSupplierProfileId = latestProfile.id;
  const businessInput = document.getElementById("spBusiness");
  const phoneInput = document.getElementById("spPhone");
  const addressInput = document.getElementById("spAddress");
  const editIdInput = document.getElementById("editSupplierId");
  const editBusinessInput = document.getElementById("editSpBusiness");
  const editPhoneInput = document.getElementById("editSpPhone");
  const editAddressInput = document.getElementById("editSpAddress");

  if (businessInput) businessInput.value = latestProfile.business_name || "";
  if (phoneInput) phoneInput.value = latestProfile.phone || "";
  if (addressInput) addressInput.value = latestProfile.address || "";
  if (editIdInput) editIdInput.value = String(latestProfile.id || "");
  if (editBusinessInput) editBusinessInput.value = latestProfile.business_name || "";
  if (editPhoneInput) editPhoneInput.value = latestProfile.phone || "";
  if (editAddressInput) editAddressInput.value = latestProfile.address || "";
}

async function addSupplierService() {
  if (!requireAnyRole(["supplier", "admin"], "supplierResult", "supplier_auth_required")) return;
  const itemName = document.getElementById("svcItemName")?.value.trim() || "";
  const itemDetails = document.getElementById("svcItemDetails")?.value.trim() || "";
  const itemVariant = document.getElementById("svcItemVariant")?.value.trim() || "";
  const priceUnitType = document.getElementById("svcPriceUnitType")?.value?.trim() || "per_item";
  const categoryRaw = document.getElementById("svcCategoryId")?.value.trim() || "";
  const priceRaw = document.getElementById("svcPrice")?.value.trim() || "";
  const availability = document.getElementById("svcAvailability")?.value.trim() || "available";
  const photo1 = document.getElementById("svcPhoto1")?.value.trim() || "";
  const photo2 = document.getElementById("svcPhoto2")?.value.trim() || "";
  const photo3 = document.getElementById("svcPhoto3")?.value.trim() || "";

  if (!itemName) {
    setLocalizedText("supplierResult", "error_item_name_or_details_required");
    return;
  }

  const payload = {
    item_name: itemName,
    item_details: itemDetails || null,
    item_variant: itemVariant || null,
    price_unit_type: priceUnitType,
    availability,
    photo_url_1: photo1 || null,
    photo_url_2: photo2 || null,
    photo_url_3: photo3 || null,
  };

  if (categoryRaw) {
    const categoryId = Number(categoryRaw);
    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      setLocalizedText("supplierResult", "error_invalid_category_id");
      return;
    }
    payload.category_id = categoryId;
  }
  if (priceRaw) {
    const price = Number(priceRaw);
    if (!Number.isFinite(price) || price <= 0) {
      setLocalizedText("supplierResult", "error_invalid_price");
      return;
    }
    payload.price = price;
  }

  const out = await requestJSON("/api/suppliers/services", { method: "POST", body: JSON.stringify(payload) });
  if (handleUnauthorizedResult(out, "supplierResult")) return;
  if (out.status === 200 && out.data?.id) {
    setLocalizedText("supplierResult", "supplier_item_saved", { serviceId: out.data.id });
    return;
  }
  setJSON("supplierResult", out);
}

async function submitBuyerRequirement(event) {
  event?.preventDefault();
  const requirementText = document.getElementById("buyerRequirementText")?.value.trim() || "";
  const location = document.getElementById("buyerRequirementLocation")?.value.trim() || "";
  const contactName = document.getElementById("buyerRequirementName")?.value.trim() || "";
  const contactPhone = document.getElementById("buyerRequirementPhone")?.value.trim() || "";
  const contactOptIn = Boolean(document.getElementById("buyerRequirementContactOptIn")?.checked);
  const isAuthenticated = Boolean(localStorage.getItem("access_token"));

  if (requirementText.length < 3) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_text_required");
    return;
  }
  if (!isAuthenticated && contactName.length < 2) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_name_required");
    return;
  }
  if (!isAuthenticated && contactOptIn && contactPhone.length < 7) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_phone_required");
    return;
  }

  const categoryValue = document.getElementById("buyerRequirementCategory")?.value || "";
  const payload = {
    requirement_text: requirementText,
    location: location || null,
    category_id: categoryValue ? Number(categoryValue) : null,
    contact_opt_in: contactOptIn,
    allow_call: Boolean(document.getElementById("buyerRequirementAllowCall")?.checked),
    allow_whatsapp: Boolean(document.getElementById("buyerRequirementAllowWhatsapp")?.checked),
  };
  const isGuest = !isAuthenticated;
  if (isGuest) {
    payload.guest_name = contactName;
    payload.guest_phone = contactPhone || null;
  } else {
    payload.contact_name = contactName || null;
    payload.contact_phone = contactPhone || null;
  }

  const out = await requestJSON(isGuest ? "/api/requirements/guest" : "/api/requirements", {
    method: "POST",
    body: JSON.stringify(payload),
  });
  if (handleUnauthorizedResult(out, "buyerRequirementOutput")) return;
  if (out.status === 200 && out.data?.id) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_submitted", { leadId: out.data.id });
    const text = document.getElementById("buyerRequirementText");
    if (text) text.value = "";
    if (!isGuest) await loadMyBuyerRequirements();
    return;
  }
  setJSON("buyerRequirementOutput", out);
}

async function loadMyBuyerRequirements() {
  if (!localStorage.getItem("access_token")) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_login_required");
    return;
  }
  const out = await requestJSON("/api/requirements/mine");
  if (handleUnauthorizedResult(out, "buyerRequirementOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedBuyerRequirements = out.data;
    renderBuyerRequirementList();
    return;
  }
  setJSON("buyerRequirementOutput", out);
}

async function deleteBuyerRequirement(leadId) {
  if (!window.confirm(t("buyer_requirement_delete_confirm"))) return;
  const out = await requestJSON(`/api/requirements/${Number(leadId)}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "buyerRequirementOutput")) return;
  if (out.status === 200) {
    setLocalizedText("buyerRequirementOutput", "buyer_requirement_deleted");
    await loadMyBuyerRequirements();
    return;
  }
  setJSON("buyerRequirementOutput", out);
}

function renderSupplierBookingsList() {
  const wrap = document.getElementById("supplierBookingsList");
  if (!wrap || lastRenderedSupplierBookings === null) return;
  if (!lastRenderedSupplierBookings.length) {
    wrap.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("supplier_no_bookings"))}</p>`;
    return;
  }
  wrap.innerHTML = lastRenderedSupplierBookings.map((booking) => `
    <article class="rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-bold text-slate-900">#${Number(booking.id)}</span>
        <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">${escapeHtml(booking.status || "")}</span>
      </div>
      <p class="mt-2 text-slate-700">${escapeHtml(booking.description || "")}</p>
      <p class="mt-1 text-xs text-slate-500">${booking.guest_name ? `${escapeHtml(booking.guest_name)} · ` : ""}${booking.guest_phone ? `${escapeHtml(booking.guest_phone)} · ` : ""}${booking.created_at ? escapeHtml(new Date(booking.created_at).toLocaleString()) : ""}</p>
    </article>`).join("");
}

async function loadSupplierBookings() {
  if (!requireAnyRole(["supplier", "admin"], "supplierBookings", "supplier_auth_required")) return;
  const out = await requestJSON("/api/suppliers/me/bookings");
  if (handleUnauthorizedResult(out, "supplierBookings")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedSupplierBookings = out.data;
    renderSupplierBookingsList();
    setLocalizedText(
      "supplierBookings",
      out.data.length ? "result_count" : "supplier_no_bookings",
      { count: out.data.length },
    );
    return;
  }
  setJSON("supplierBookings", out);
}

async function loadSupplierRequirementLeads() {
  if (!requireAnyRole(["supplier", "admin"], "supplierRequirementOutput", "supplier_auth_required")) return;
  const out = await requestJSON("/api/requirements/supplier-leads");
  if (handleUnauthorizedResult(out, "supplierRequirementOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedSupplierLeads = out.data;
    renderSupplierRequirementLeads();
    setLocalizedText(
      "supplierRequirementOutput",
      out.data.length ? "result_count" : "supplier_buyer_leads_empty",
      { count: out.data.length },
    );
    return;
  }
  setJSON("supplierRequirementOutput", out);
}

async function loadMySupplierProfiles() {
  if (!requireAnyRole(["supplier", "admin"], "supplierManageOutput", "supplier_auth_required")) return;
  const out = await requestJSON("/api/suppliers/me/profiles");
  if (handleUnauthorizedResult(out, "supplierManageOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    const profile = out.data[0];
    if (!profile) {
      ["editSupplierId", "editSpBusiness", "editSpPhone", "editSpAddress"].forEach((id) => {
        const input = document.getElementById(id);
        if (input) input.value = "";
      });
      setLocalizedText("supplierManageOutput", "supplier_no_profiles");
      return;
    }

    activeSupplierProfileId = profile.id;
    const values = {
      editSupplierId: profile.id,
      editSpBusiness: profile.business_name,
      editSpPhone: profile.phone,
      editSpAddress: profile.address,
    };
    Object.entries(values).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value == null ? "" : String(value);
    });
  }
  setJSON("supplierManageOutput", out);
}

async function updateSupplierProfileById() {
  if (!requireAnyRole(["supplier", "admin"], "supplierManageOutput", "supplier_auth_required")) return;

  const supplierId = Number(document.getElementById("editSupplierId")?.value);
  const businessName = document.getElementById("editSpBusiness")?.value.trim() || "";
  const phone = document.getElementById("editSpPhone")?.value.trim() || "";
  const address = document.getElementById("editSpAddress")?.value.trim() || "";

  if (!supplierId) {
    setLocalizedText("supplierManageOutput", "error_supplier_id_required");
    return;
  }
  if (!businessName || !phone || !address) {
    setLocalizedText("supplierManageOutput", "error_supplier_profile_fields_required");
    return;
  }

  const out = await requestJSON(`/api/suppliers/profiles/${supplierId}`, {
    method: "PUT",
    body: JSON.stringify({
      business_name: businessName,
      phone,
      address,
    }),
  });
  if (handleUnauthorizedResult(out, "supplierManageOutput")) return;
  if (out.status === 200 && out.data && typeof out.data.id === "number") {
    activeSupplierProfileId = out.data.id;
    const setupBusiness = document.getElementById("spBusiness");
    const setupPhone = document.getElementById("spPhone");
    const setupAddress = document.getElementById("spAddress");
    if (setupBusiness) setupBusiness.value = out.data.business_name || "";
    if (setupPhone) setupPhone.value = out.data.phone || "";
    if (setupAddress) setupAddress.value = out.data.address || "";
  }
  setJSON("supplierManageOutput", out);
}

async function loadMySupplierServices() {
  if (!requireAnyRole(["supplier", "admin"], "supplierManageOutput", "supplier_auth_required")) return;
  const out = await requestJSON("/api/suppliers/me/services");
  if (handleUnauthorizedResult(out, "supplierManageOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    const service = out.data[0];
    if (!service) {
      [
        "editServiceId",
        "editSvcCategoryId",
        "editSvcItemName",
        "editSvcItemVariant",
        "editSvcItemDetails",
        "editSvcPriceUnitType",
        "editSvcPrice",
        "editSvcAvailability",
        "editSvcPhoto1",
        "editSvcPhoto2",
        "editSvcPhoto3",
      ].forEach((id) => {
        const input = document.getElementById(id);
        if (input) input.value = "";
      });
      setLocalizedText("supplierManageOutput", "supplier_no_services");
      return;
    }

    const values = {
      editServiceId: service.id,
      editSvcCategoryId: service.category_id,
      editSvcItemName: service.item_name,
      editSvcItemVariant: service.item_variant,
      editSvcItemDetails: service.item_details,
      editSvcPriceUnitType: service.price_unit_type,
      editSvcPrice: service.price,
      editSvcAvailability: service.availability,
      editSvcPhoto1: service.photo_url_1,
      editSvcPhoto2: service.photo_url_2,
      editSvcPhoto3: service.photo_url_3,
    };
    Object.entries(values).forEach(([id, value]) => {
      const input = document.getElementById(id);
      if (input) input.value = value == null ? "" : String(value);
    });
  }
  setJSON("supplierManageOutput", out);
}

async function updateSupplierServiceById() {
  if (!requireAnyRole(["supplier", "admin"], "supplierManageOutput", "supplier_auth_required")) return;

  const serviceId = Number(document.getElementById("editServiceId")?.value);
  const categoryRaw = document.getElementById("editSvcCategoryId")?.value.trim() || "";
  const itemName = document.getElementById("editSvcItemName")?.value.trim() || "";
  const itemDetails = document.getElementById("editSvcItemDetails")?.value.trim() || "";
  const itemVariant = document.getElementById("editSvcItemVariant")?.value.trim() || "";
  const priceUnitType = document.getElementById("editSvcPriceUnitType")?.value.trim() || "";
  const priceRaw = document.getElementById("editSvcPrice")?.value.trim() || "";
  const availability = document.getElementById("editSvcAvailability")?.value.trim() || "";
  const photo1 = document.getElementById("editSvcPhoto1")?.value.trim() || "";
  const photo2 = document.getElementById("editSvcPhoto2")?.value.trim() || "";
  const photo3 = document.getElementById("editSvcPhoto3")?.value.trim() || "";

  if (!serviceId) {
    setLocalizedText("supplierManageOutput", "error_service_id_required");
    return;
  }

  const payload = {};
  if (categoryRaw) {
    const categoryId = Number(categoryRaw);
    if (!Number.isFinite(categoryId) || categoryId <= 0) {
      setLocalizedText("supplierManageOutput", "error_invalid_category_id");
      return;
    }
    payload.category_id = categoryId;
  }
  if (priceRaw) {
    const price = Number(priceRaw);
    if (!Number.isFinite(price) || price <= 0) {
      setLocalizedText("supplierManageOutput", "error_invalid_price");
      return;
    }
    payload.price = price;
  }
  if (itemName) payload.item_name = itemName;
  payload.item_details = itemDetails;
  payload.item_variant = itemVariant;
  if (priceUnitType) payload.price_unit_type = priceUnitType;
  if (availability) payload.availability = availability;
  payload.photo_url_1 = photo1;
  payload.photo_url_2 = photo2;
  payload.photo_url_3 = photo3;

  if (Object.keys(payload).length === 0) {
    setLocalizedText("supplierManageOutput", "error_supplier_service_update_fields_required");
    return;
  }

  const out = await requestJSON(`/api/suppliers/services/${serviceId}`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
  if (handleUnauthorizedResult(out, "supplierManageOutput")) return;
  setJSON("supplierManageOutput", out);
}

async function deleteSupplierServiceById() {
  if (!requireAnyRole(["supplier", "admin"], "supplierManageOutput", "supplier_auth_required")) return;
  const serviceId = Number(document.getElementById("editServiceId")?.value);
  if (!serviceId) {
    setLocalizedText("supplierManageOutput", "error_service_id_required");
    return;
  }

  const out = await requestJSON(`/api/suppliers/services/${serviceId}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "supplierManageOutput")) return;
  if (out.status === 200) {
    await loadMySupplierServices();
    setLocalizedText("supplierManageOutput", "supplier_item_deleted", { serviceId });
    return;
  }
  setJSON("supplierManageOutput", out);
}

async function approveSupplier() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const supplierId = Number(document.getElementById("approveSupplierId").value);
  if (!supplierId) {
    setLocalizedText("adminOutput", "error_supplier_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/suppliers/${supplierId}/approve`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) {
    if (lastRenderedAdminPendingSuppliers !== null) await loadPendingSuppliers();
    if (lastRenderedAdminSuppliers !== null) await loadAllSuppliersForAdmin();
  }
}

async function blockSupplier() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const supplierId = Number(document.getElementById("blockSupplierId").value);
  if (!supplierId) {
    setLocalizedText("adminOutput", "error_supplier_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/suppliers/${supplierId}/block`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200 && lastRenderedAdminSuppliers !== null) await loadAllSuppliersForAdmin();
}

async function unblockSupplier() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const supplierId = Number(document.getElementById("blockSupplierId").value);
  if (!supplierId) {
    setLocalizedText("adminOutput", "error_supplier_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/suppliers/${supplierId}/unblock`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200 && lastRenderedAdminSuppliers !== null) await loadAllSuppliersForAdmin();
}

async function deleteSupplierById(explicitId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const supplierId = Number(explicitId || document.getElementById("deleteSupplierId")?.value);
  if (!supplierId) {
    setLocalizedText("adminOutput", "error_supplier_id_required");
    return;
  }
  if (!window.confirm(t("admin_delete_supplier_confirm"))) return;

  const out = await requestJSON(`/api/admin/suppliers/${supplierId}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) {
    if (lastRenderedAdminPendingSuppliers !== null) await loadPendingSuppliers();
    await loadAllSuppliersForAdmin();
  }
}

async function deleteUserById(explicitId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const userId = Number(explicitId || document.getElementById("deleteUserId")?.value);
  if (!userId) {
    setLocalizedText("adminOutput", "error_user_id_required");
    return;
  }
  if (!window.confirm(t("admin_delete_user_confirm"))) return;

  const out = await requestJSON(`/api/admin/users/${userId}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) await loadUsersForAdmin();
}

async function blockUserByAdmin(explicitId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const userId = Number(explicitId || document.getElementById("blockUserId")?.value);
  if (!userId) {
    setLocalizedText("adminOutput", "error_user_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/users/${userId}/block`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) await loadUsersForAdmin();
}

async function unblockUserByAdmin(explicitId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const userId = Number(explicitId || document.getElementById("blockUserId")?.value);
  if (!userId) {
    setLocalizedText("adminOutput", "error_user_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/users/${userId}/unblock`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) await loadUsersForAdmin();
}

function renderAdminUsersList() {
  const wrap = document.getElementById("adminUserList");
  if (!wrap || lastRenderedAdminUsers === null) return;
  const query = (document.getElementById("adminUserFilter")?.value || "").trim().toLowerCase();
  const rows = lastRenderedAdminUsers.filter((user) => {
    if (!query) return true;
    const haystack = [user.id, user.name, user.email, user.phone, user.role, roleLabel(user.role)]
      .filter((part) => part !== null && part !== undefined)
      .join(" ")
      .toLowerCase();
    return haystack.includes(query);
  });
  if (!rows.length) {
    wrap.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("admin_no_users"))}</p>`;
    return;
  }
  wrap.innerHTML = rows.map((user) => {
    const isBlocked = Boolean(user.blocked);
    const statusBadge = isBlocked
      ? `<span class="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">${escapeHtml(t("admin_status_blocked"))}</span>`
      : `<span class="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">${escapeHtml(t("admin_status_active"))}</span>`;
    const isAdmin = user.role === "admin";
    return `
      <article class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-slate-900">#${Number(user.id)} · ${escapeHtml(user.name || "")}</span>
            <span class="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-bold text-brand-800">${escapeHtml(roleLabel(user.role))}</span>
            ${statusBadge}
          </div>
          <p class="mt-1 break-all text-xs text-slate-600">${escapeHtml(user.email || "-")} ${user.phone ? `· ${escapeHtml(user.phone)}` : ""}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" onclick="startEditAdminUser(${Number(user.id)})" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">${escapeHtml(t("admin_edit_btn"))}</button>
          ${isAdmin ? "" : `<button type="button" onclick="${isBlocked ? "unblockUserByAdmin" : "blockUserByAdmin"}(${Number(user.id)})" class="rounded-lg border ${isBlocked ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50" : "border-amber-300 text-amber-800 hover:bg-amber-50"} px-3 py-1.5 text-xs font-bold">${escapeHtml(t(isBlocked ? "admin_unblock_user_btn" : "admin_block_user_btn"))}</button>`}
          ${isAdmin ? "" : `<button type="button" onclick="deleteUserById(${Number(user.id)})" class="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">${escapeHtml(t("admin_delete_btn"))}</button>`}
        </div>
      </article>`;
  }).join("");
}

function startEditAdminUser(userId) {
  const user = (lastRenderedAdminUsers || []).find((row) => Number(row.id) === Number(userId));
  if (!user) return;
  const idEl = document.getElementById("editUserId");
  const nameEl = document.getElementById("managedUserName");
  const emailEl = document.getElementById("managedUserEmail");
  const phoneEl = document.getElementById("managedUserPhone");
  const roleEl = document.getElementById("managedUserRole");
  const titleEl = document.getElementById("managedUserFormTitle");
  const cancelBtn = document.getElementById("managedUserCancelBtn");
  if (idEl) idEl.value = String(user.id);
  if (nameEl) nameEl.value = user.name || "";
  if (emailEl) emailEl.value = user.email || "";
  if (phoneEl) phoneEl.value = user.phone || "";
  if (roleEl && (user.role === "user" || user.role === "supplier")) {
    roleEl.value = user.role;
    roleEl.disabled = false;
  } else if (roleEl) {
    roleEl.disabled = true;
  }
  if (titleEl) titleEl.textContent = formatMessage(t("admin_edit_user_form_title"), { id: user.id });
  if (cancelBtn) cancelBtn.classList.remove("hidden");
  nameEl?.focus();
}

function resetAdminUserForm() {
  ["editUserId", "managedUserName", "managedUserEmail", "managedUserPhone"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.value = "";
  });
  const roleEl = document.getElementById("managedUserRole");
  if (roleEl) {
    roleEl.value = "user";
    roleEl.disabled = false;
  }
  const titleEl = document.getElementById("managedUserFormTitle");
  if (titleEl) titleEl.textContent = t("admin_add_user_form_title");
  document.getElementById("managedUserCancelBtn")?.classList.add("hidden");
}

async function loadUsersForAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/users");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedAdminUsers = out.data;
    renderAdminUsersList();
    setLocalizedText(
      "adminOutput",
      out.data.length ? "result_count" : "admin_no_users",
      { count: out.data.length },
    );
    return;
  }
  setJSON("adminOutput", out);
}

async function saveManagedUserByAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const editId = Number(document.getElementById("editUserId")?.value || 0);
  const name = document.getElementById("managedUserName")?.value?.trim() || "";
  const email = document.getElementById("managedUserEmail")?.value?.trim() || "";
  const phone = document.getElementById("managedUserPhone")?.value?.trim() || "";
  const roleEl = document.getElementById("managedUserRole");
  const role = roleEl?.value || "user";

  if (!name || (!editId && !email && !phone)) {
    setLocalizedText("adminOutput", "error_managed_user_required");
    return;
  }

  let out;
  if (editId) {
    const payload = { name, phone };
    if (email) payload.email = email;
    if (roleEl && !roleEl.disabled) payload.role = role;
    out = await requestJSON(`/api/admin/users/${editId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  } else {
    const payload = { name, role };
    if (email) payload.email = email;
    if (phone) payload.phone = phone;
    out = await requestJSON("/api/admin/users", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && out.data?.id) {
    resetAdminUserForm();
    await loadUsersForAdmin();
    setLocalizedText("adminOutput", "admin_user_saved", { id: out.data.id });
    return;
  }
  setJSON("adminOutput", out);
}

function createManagedUserByAdmin() {
  return saveManagedUserByAdmin();
}

function renderAdminSuppliersList() {
  const wrap = document.getElementById("adminSupplierList");
  if (!wrap || lastRenderedAdminSuppliers === null) return;
  if (!lastRenderedAdminSuppliers.length) {
    wrap.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("admin_no_suppliers_found"))}</p>`;
    return;
  }
  wrap.innerHTML = lastRenderedAdminSuppliers.map((sup) => {
    const isApproved = Boolean(sup.approved);
    const isBlocked = Boolean(sup.blocked);
    return `
      <article class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <span class="font-bold text-slate-900">#${Number(sup.id)} · ${escapeHtml(sup.business_name || "")}</span>
            <span class="rounded-full ${isApproved ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"} px-2.5 py-0.5 text-xs font-bold">${escapeHtml(t(isApproved ? "admin_status_approved" : "admin_status_pending"))}</span>
            ${isBlocked ? `<span class="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700">${escapeHtml(t("admin_status_blocked"))}</span>` : ""}
          </div>
          <p class="mt-1 text-xs text-slate-600">${escapeHtml(sup.phone || "-")} · ${escapeHtml(sup.address || "-")}</p>
          <p class="mt-0.5 break-all text-xs text-slate-500">${escapeHtml(sup.owner_name || "-")} · ${escapeHtml(sup.owner_email || "-")} ${sup.owner_phone ? `· ${escapeHtml(sup.owner_phone)}` : ""}</p>
        </div>
        <div class="flex flex-wrap gap-2">
          ${isApproved ? "" : `<button type="button" onclick="approveSupplierById(${Number(sup.id)})" class="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-900">${escapeHtml(t("admin_approve_btn"))}</button>`}
          <button type="button" onclick="startEditAdminSupplier(${Number(sup.id)})" class="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50">${escapeHtml(t("admin_edit_btn"))}</button>
          <button type="button" onclick="toggleAdminSupplierBlock(${Number(sup.id)}, ${isBlocked ? "false" : "true"})" class="rounded-lg border ${isBlocked ? "border-emerald-300 text-emerald-800 hover:bg-emerald-50" : "border-amber-300 text-amber-800 hover:bg-amber-50"} px-3 py-1.5 text-xs font-bold">${escapeHtml(t(isBlocked ? "admin_unblock_btn" : "admin_block_btn"))}</button>
          <button type="button" onclick="deleteSupplierById(${Number(sup.id)})" class="rounded-lg border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">${escapeHtml(t("admin_delete_btn"))}</button>
        </div>
      </article>`;
  }).join("");
}

function startEditAdminSupplier(supplierId) {
  const sup = (lastRenderedAdminSuppliers || []).find((row) => Number(row.id) === Number(supplierId));
  if (!sup) return;
  const idEl = document.getElementById("editAdminSupplierId");
  const ownerNameEl = document.getElementById("managedSupplierOwnerName");
  const ownerEmailEl = document.getElementById("managedSupplierOwnerEmail");
  const ownerPhoneEl = document.getElementById("managedSupplierOwnerPhone");
  const businessEl = document.getElementById("managedSupplierBusiness");
  const phoneEl = document.getElementById("managedSupplierPhone");
  const addressEl = document.getElementById("managedSupplierAddress");
  const titleEl = document.getElementById("managedSupplierFormTitle");
  if (idEl) idEl.value = String(sup.id);
  if (ownerNameEl) { ownerNameEl.value = sup.owner_name || ""; ownerNameEl.disabled = true; }
  if (ownerEmailEl) { ownerEmailEl.value = sup.owner_email || ""; ownerEmailEl.disabled = true; }
  if (ownerPhoneEl) { ownerPhoneEl.value = sup.owner_phone || ""; ownerPhoneEl.disabled = true; }
  if (businessEl) businessEl.value = sup.business_name || "";
  if (phoneEl) phoneEl.value = sup.phone || "";
  if (addressEl) addressEl.value = sup.address || "";
  if (titleEl) titleEl.textContent = formatMessage(t("admin_edit_supplier_form_title"), { id: sup.id });
  document.getElementById("managedSupplierCancelBtn")?.classList.remove("hidden");
  businessEl?.focus();
}

function resetAdminSupplierForm() {
  [
    "editAdminSupplierId",
    "managedSupplierOwnerName",
    "managedSupplierOwnerEmail",
    "managedSupplierOwnerPhone",
    "managedSupplierBusiness",
    "managedSupplierPhone",
    "managedSupplierAddress",
  ].forEach((id) => {
    const el = document.getElementById(id);
    if (el) { el.value = ""; el.disabled = false; }
  });
  const titleEl = document.getElementById("managedSupplierFormTitle");
  if (titleEl) titleEl.textContent = t("admin_add_supplier_form_title");
  document.getElementById("managedSupplierCancelBtn")?.classList.add("hidden");
}

async function approveSupplierById(supplierId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON(`/api/admin/suppliers/${Number(supplierId)}/approve`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) {
    if (lastRenderedAdminPendingSuppliers !== null) await loadPendingSuppliers();
    await loadAllSuppliersForAdmin();
  }
}

async function toggleAdminSupplierBlock(supplierId, shouldBlock) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const path = shouldBlock ? "block" : "unblock";
  const out = await requestJSON(`/api/admin/suppliers/${Number(supplierId)}/${path}`, { method: "POST" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
  if (out.status === 200) await loadAllSuppliersForAdmin();
}

async function loadAllSuppliersForAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/suppliers");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedAdminSuppliers = out.data;
    renderAdminSuppliersList();
    setLocalizedText(
      "adminOutput",
      out.data.length ? "result_count" : "admin_no_suppliers_found",
      { count: out.data.length },
    );
    return;
  }
  setJSON("adminOutput", out);
}

async function saveManagedSupplierByAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const editId = Number(document.getElementById("editAdminSupplierId")?.value || 0);
  const ownerName = document.getElementById("managedSupplierOwnerName")?.value?.trim() || "";
  const ownerEmail = document.getElementById("managedSupplierOwnerEmail")?.value?.trim() || "";
  const ownerPhone = document.getElementById("managedSupplierOwnerPhone")?.value?.trim() || "";
  const businessName = document.getElementById("managedSupplierBusiness")?.value?.trim() || "";
  const supplierPhone = document.getElementById("managedSupplierPhone")?.value?.trim() || "";
  const address = document.getElementById("managedSupplierAddress")?.value?.trim() || "";

  let out;
  if (editId) {
    if (!businessName || !supplierPhone || !address) {
      setLocalizedText("adminOutput", "error_managed_supplier_required");
      return;
    }
    out = await requestJSON(`/api/admin/suppliers/${editId}`, {
      method: "PATCH",
      body: JSON.stringify({ business_name: businessName, phone: supplierPhone, address }),
    });
  } else {
    if (!ownerName || (!ownerEmail && !ownerPhone) || !businessName || !supplierPhone || !address) {
      setLocalizedText("adminOutput", "error_managed_supplier_required");
      return;
    }
    const payload = {
      owner_name: ownerName,
      business_name: businessName,
      supplier_phone: supplierPhone,
      address,
    };
    if (ownerEmail) payload.owner_email = ownerEmail;
    if (ownerPhone) payload.owner_phone = ownerPhone;
    out = await requestJSON("/api/admin/suppliers", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  }
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && out.data?.id) {
    resetAdminSupplierForm();
    await loadAllSuppliersForAdmin();
    setLocalizedText("adminOutput", "admin_supplier_saved", { id: out.data.id });
    return;
  }
  setJSON("adminOutput", out);
}

function createManagedSupplierByAdmin() {
  return saveManagedSupplierByAdmin();
}

function renderAdminBookingsList() {
  const wrap = document.getElementById("adminBookingList");
  if (!wrap || lastRenderedAdminBookings === null) return;
  if (!lastRenderedAdminBookings.length) {
    wrap.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("admin_no_bookings"))}</p>`;
    return;
  }
  wrap.innerHTML = lastRenderedAdminBookings.map((booking) => `
    <article class="rounded-xl border border-slate-200 bg-white p-4 text-sm">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="font-bold text-slate-900">#${Number(booking.id)} · Supplier #${Number(booking.supplier_id)}</span>
        <span class="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-700">${escapeHtml(booking.status || "")}</span>
      </div>
      <p class="mt-2 text-slate-700">${escapeHtml(booking.description || "")}</p>
      <p class="mt-1 text-xs text-slate-500">${booking.guest_name ? `${escapeHtml(booking.guest_name)} · ` : ""}${booking.guest_phone ? `${escapeHtml(booking.guest_phone)} · ` : ""}${booking.created_at ? escapeHtml(new Date(booking.created_at).toLocaleString()) : ""}</p>
    </article>`).join("");
}

async function deleteSupplierItemByAdmin() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const serviceId = Number(document.getElementById("adminDeleteServiceId").value);
  if (!serviceId) {
    setLocalizedText("adminOutput", "error_service_id_required");
    return;
  }
  const out = await requestJSON(`/api/admin/services/${serviceId}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  setJSON("adminOutput", out);
}

async function createCategory() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const categoryName = document.getElementById("newCategoryName").value.trim();
  if (!categoryName) {
    setLocalizedText("adminOutput", "error_category_name_required");
    return;
  }
  const payload = { name: categoryName, is_enabled: false };
  const out = await requestJSON("/api/admin/categories", { method: "POST", body: JSON.stringify(payload) });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    document.getElementById("newCategoryName").value = "";
    await loadCategories();
  }
  setJSON("adminOutput", out);
}

async function loadAdminRequirementLeads() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/requirements");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedAdminRequirements = out.data;
    renderAdminRequirementQueue();
    setLocalizedText(
      "adminOutput",
      out.data.length ? "result_count" : "admin_requirements_empty",
      { count: out.data.length },
    );
    return;
  }
  setJSON("adminOutput", out);
}

async function updateAdminRequirementStatus(leadId, status) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  if (!["approved", "rejected"].includes(status)) {
    setLocalizedText("adminOutput", "result_request_failed");
    return;
  }
  const out = await requestJSON(`/api/admin/requirements/${Number(leadId)}`, {
    method: "PATCH",
    body: JSON.stringify({ status }),
  });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    await loadAdminRequirementLeads();
    setLocalizedText("adminOutput", "admin_requirement_status_saved", {
      leadId,
      status: requirementStatusLabel(status),
    });
    return;
  }
  setJSON("adminOutput", out);
}

async function deleteAdminRequirement(leadId) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  if (!window.confirm(t("admin_requirement_delete_confirm"))) return;
  const out = await requestJSON(`/api/admin/requirements/${Number(leadId)}`, { method: "DELETE" });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    await loadAdminRequirementLeads();
    setLocalizedText("adminOutput", "api_requirement_deleted");
    return;
  }
  setJSON("adminOutput", out);
}

async function setCategoryEnabled(categoryId, isEnabled) {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON(`/api/admin/categories/${categoryId}`, {
    method: "PATCH",
    body: JSON.stringify({ is_enabled: isEnabled }),
  });
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200) {
    await loadCategories();
  }
  if (out.status === 200 && out.data?.id !== undefined) {
    const key = out.data.is_enabled ? "admin_category_enabled" : "admin_category_disabled";
    setLocalizedText("adminOutput", key, { category: localizedCategoryName(out.data) });
  } else {
    setJSON("adminOutput", out);
  }
}

function renderAdminPendingSuppliersList() {
  const wrap = document.getElementById("adminPendingSupplierList");
  if (!wrap || lastRenderedAdminPendingSuppliers === null) return;
  if (!lastRenderedAdminPendingSuppliers.length) {
    wrap.innerHTML = `<p class="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">${escapeHtml(t("admin_pending_empty"))}</p>`;
    return;
  }
  wrap.innerHTML = lastRenderedAdminPendingSuppliers.map((sup) => `
    <article class="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/40 p-4">
      <div class="min-w-0">
        <p class="font-bold text-slate-900">#${Number(sup.id)} · ${escapeHtml(sup.business_name || "")}</p>
        <p class="mt-1 text-xs text-slate-600">${escapeHtml(sup.phone || "-")} · ${escapeHtml(sup.address || "-")}</p>
      </div>
      <div class="flex flex-wrap gap-2">
        <button type="button" onclick="approveSupplierById(${Number(sup.id)})" class="rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-brand-900">${escapeHtml(t("admin_approve_btn"))}</button>
        <button type="button" onclick="deleteSupplierById(${Number(sup.id)})" class="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-50">${escapeHtml(t("admin_delete_btn"))}</button>
      </div>
    </article>`).join("");
}

async function loadPendingSuppliers() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/pending-suppliers");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedAdminPendingSuppliers = out.data;
    renderAdminPendingSuppliersList();
    if (out.data.length === 0) {
      setLocalizedText("adminOutput", "admin_pending_empty");
      return;
    }
    setText("adminOutput", formatPendingSuppliers(out.data));
    localizedOutputMessages.set("adminOutput", { type: "pendingSuppliers", payload: out.data });
    return;
  }
  setJSON("adminOutput", out);
}

async function loadAllBookings() {
  if (!requireRole("admin", "adminOutput", "admin_auth_required")) return;
  const out = await requestJSON("/api/admin/bookings");
  if (handleUnauthorizedResult(out, "adminOutput")) return;
  if (out.status === 200 && Array.isArray(out.data)) {
    lastRenderedAdminBookings = out.data;
    renderAdminBookingsList();
    setLocalizedText(
      "adminOutput",
      out.data.length ? "result_count" : "admin_no_bookings",
      { count: out.data.length },
    );
    return;
  }
  setJSON("adminOutput", out);
}

window.addEventListener("popstate", () => {
  if (!document.getElementById("otpRoleStep")) return;
  const hash = window.location.hash;
  if (hash === "#otp") {
    goToOtpStep(3, { pushHistory: false });
  } else if (hash === "#email") {
    goToOtpStep(2, { pushHistory: false });
  } else {
    editOtpRole({ pushHistory: false });
  }
});

document.addEventListener("DOMContentLoaded", async () => {
  initTabs();
  initLanguageToggle();
  initSearchInputHandlers();
  initHomeCategoryFilters();
  initSelfSupplierRegistration();
  document.getElementById("primaryNavLinks")?.querySelectorAll("a, button").forEach((control) => {
    control.addEventListener("click", closeMobileNav);
  });

  // Default font mode aligns with language toggle.
  const body = document.body;
  if (body) {
    body.classList.add(getLangMode() === "english" ? "gh-font-en" : "gh-font-hi");
  }

  const urlParams = new URLSearchParams(window.location.search);
  const prefillKeyword = (urlParams.get("keyword") || urlParams.get("q") || "").trim();
  const globalInput = document.getElementById("globalSearchInput");
  if (globalInput && prefillKeyword) {
    globalInput.value = prefillKeyword;
  }

  await loadSiteSettingsPublic();
  const currentUser = await refreshCurrentUser();
  enforcePageAccess(currentUser);
  await loadCategories();
  await loadSupplierSetupProfile();
  await loadHomeCategoryItems();
  if (currentUser && currentUser.role === "user" && document.getElementById("buyerRequirementList")) {
    await loadMyBuyerRequirements();
  }

  if (document.getElementById("supplierCards")) {
    const uiMode = document.body?.dataset?.uiMode || "v1";
    if (prefillKeyword) {
      await searchSuppliers("keyword", { silent: true });
      return;
    }
    if (uiMode === "v2") {
      renderSuppliers([], { emptyMessage: t("home_search_prompt") });
      return;
    }
    renderHomeSearchPrompt();
  }
});
