export type Language = "en" | "hi";

export interface Dictionary {
  appName: string;
  tagline: string;
  subTagline: string;
  privacyBadge: string;
  searchPlaceholder: string;
  commandHint: string;
  dropZoneTitle: string;
  dropZoneSubtitle: string;
  dropZoneHint: string;
  recommendedTools: string;
  allTools: string;
  favorites: string;
  recentFiles: string;
  clearRecent: string;
  noFavorites: string;
  noRecent: string;
  categories: Record<string, string>;
  nav: {
    home: string;
    privacy: string;
    about: string;
    settings: string;
    support: string;
    batchMode: string;
  };
  settings: {
    title: string;
    subtitle: string;
    appearance: string;
    themeSystem: string;
    themeLight: string;
    themeDark: string;
    language: string;
    storage: string;
    clearData: string;
    clearDataDesc: string;
    cleared: string;
    offlineStatus: string;
  };
  common: {
    download: string;
    downloadAllZip: string;
    process: string;
    processing: string;
    reset: string;
    copy: string;
    copied: string;
    addFiles: string;
    remove: string;
    preview: string;
    backHome: string;
    openTool: string;
    privacyNote: string;
    largeFileWarning: string;
    batchReady: string;
  };
}

export const dictionaries: Record<Language, Dictionary> = {
  en: {
    appName: "Zenvault",
    tagline: "Everything you need. Nothing leaves your device.",
    subTagline:
      "A 100% client-side, offline-ready workspace for PDFs, images, data, code, media, and security.",
    privacyBadge: "100% Client-Side • Zero Uploads",
    searchPlaceholder: "Search tools, actions, or press Cmd/Ctrl + K...",
    commandHint: "⌘K",
    dropZoneTitle: "Drop any file anywhere to begin",
    dropZoneSubtitle:
      "PDFs, images, CSV, JSON, audio, video, DOCX, or ZIP — Zenvault detects the format locally and recommends the exact tools you need.",
    dropZoneHint: "Files stay in browser memory & IndexedDB. Never uploaded.",
    recommendedTools: "Recommended for your files",
    allTools: "All Tools",
    favorites: "Favorites",
    recentFiles: "Recent Local Files",
    clearRecent: "Clear history",
    noFavorites: "Star any tool to pin it here for instant keyboard access.",
    noRecent: "Files you process stay locally in your browser for quick re-opening.",
    categories: {
      pdf: "PDF Suite",
      images: "Images",
      data: "Data Studio",
      developer: "Developer",
      text: "Text & Writing",
      design: "Design & CSS",
      media: "Media Studio",
      security: "Security",
      business: "Business",
      utilities: "Utilities & Files",
    },
    nav: {
      home: "Workspace",
      privacy: "Privacy Guarantee",
      about: "About Zenvault",
      settings: "Settings",
      support: "Support Project",
      batchMode: "Batch Ready",
    },
    settings: {
      title: "Settings & Local Vault",
      subtitle: "Customize appearance, language, and manage your browser-only storage.",
      appearance: "Appearance",
      themeSystem: "System",
      themeLight: "Light",
      themeDark: "Dark",
      language: "Interface Language",
      storage: "Local Storage (IndexedDB)",
      clearData: "Clear All Local Data",
      clearDataDesc: "Removes saved favorites, recent local file previews, and preferences.",
      cleared: "Local vault data cleared.",
      offlineStatus: "Offline PWA Engine",
    },
    common: {
      download: "Download",
      downloadAllZip: "Download All (ZIP)",
      process: "Process Locally",
      processing: "Processing in Web Worker...",
      reset: "Reset",
      copy: "Copy",
      copied: "Copied",
      addFiles: "Add Files",
      remove: "Remove",
      preview: "Preview",
      backHome: "Workspace",
      openTool: "Open Tool",
      privacyNote: "Processed 100% locally in your browser. Zero network transfer.",
      largeFileWarning: "Large file detected (>100 MB). Processing uses streaming/Web Workers to stay responsive.",
      batchReady: "Batch Processing Supported",
    },
  },
  hi: {
    appName: "Zenvault",
    tagline: "जो कुछ भी आपको चाहिए। कुछ भी आपके डिवाइस से बाहर नहीं जाता।",
    subTagline:
      "PDF, इमेज, डेटा, कोड, मीडिया और सुरक्षा के लिए 100% क्लाइंट-साइड, ऑफ़लाइन-सक्षम वर्कस्पेस।",
    privacyBadge: "100% क्लाइंट-साइड • शून्य अपलोड",
    searchPlaceholder: "टूल खोजें या Cmd/Ctrl + K दबाएँ...",
    commandHint: "⌘K",
    dropZoneTitle: "शुरू करने के लिए कोई भी फ़ाइल यहाँ छोड़ें",
    dropZoneSubtitle:
      "PDF, इमेज, CSV, JSON, ऑडियो, वीडियो, DOCX या ZIP — Zenvault फ़ाइल पहचान कर सही टूल सुझाता है।",
    dropZoneHint: "फ़ाइलें केवल आपके ब्राउज़र मेमोरी और IndexedDB में रहती हैं। कभी अपलोड नहीं होतीं।",
    recommendedTools: "आपकी फ़ाइलों के लिए सुझाए गए टूल",
    allTools: "सभी टूल",
    favorites: "पसंदीदा",
    recentFiles: "हाल की स्थानीय फ़ाइलें",
    clearRecent: "इतिहास साफ़ करें",
    noFavorites: "त्वरित उपयोग के लिए किसी भी टूल को स्टार करें।",
    noRecent: "प्रोसेस की गई फ़ाइलें त्वरित एक्सेस के लिए आपके ब्राउज़र में स्थानीय रूप से सहेजी जाती हैं।",
    categories: {
      pdf: "PDF सुइट",
      images: "इमेज",
      data: "डेटा स्टूडियो",
      developer: "डेवलपर",
      text: "टेक्स्ट और लेखन",
      design: "डिज़ाइन और CSS",
      media: "मीडिया स्टूडियो",
      security: "सुरक्षा",
      business: "बिज़नेस",
      utilities: "यूटिलिटीज़ और फ़ाइलें",
    },
    nav: {
      home: "वर्कस्पेस",
      privacy: "गोपनीयता गारंटी",
      about: "Zenvault के बारे में",
      settings: "सेटिंग्स",
      support: "परियोजना का समर्थन करें",
      batchMode: "बैच सक्षम",
    },
    settings: {
      title: "सेटिंग्स और लोकल वॉल्ट",
      subtitle: "थीम, भाषा और ब्राउज़र स्टोरेज को नियंत्रित करें।",
      appearance: "दिखावट (थीम)",
      themeSystem: "सिस्टम",
      themeLight: "लाइट",
      themeDark: "डार्क",
      language: "भाषा",
      storage: "लोकल स्टोरेज (IndexedDB)",
      clearData: "सारा लोकल डेटा साफ़ करें",
      clearDataDesc: "सहेजे गए पसंदीदा, हाल की फ़ाइलें और सेटिंग्स हटाता है।",
      cleared: "लोकल डेटा सफलतापूर्वक साफ़ हो गया।",
      offlineStatus: "ऑफ़लाइन PWA इंजन",
    },
    common: {
      download: "डाउनलोड करें",
      downloadAllZip: "सभी डाउनलोड करें (ZIP)",
      process: "लोकल प्रोसेस करें",
      processing: "Web Worker में प्रोसेस हो रहा है...",
      reset: "रीसेट",
      copy: "कॉपी करें",
      copied: "कॉपी हो गया",
      addFiles: "फ़ाइलें जोड़ें",
      remove: "हटाएँ",
      preview: "प्रीव्यू",
      backHome: "वर्कस्पेस",
      openTool: "टूल खोलें",
      privacyNote: "100% आपके ब्राउज़र में प्रोसेस किया गया। कोई नेटवर्क अपलोड नहीं।",
      largeFileWarning: "बड़ी फ़ाइल (>100 MB) मिली। ब्राउज़र को तेज़ रखने के लिए Web Worker का उपयोग हो रहा है।",
      batchReady: "बैच प्रोसेसिंग समर्थित",
    },
  },
};
