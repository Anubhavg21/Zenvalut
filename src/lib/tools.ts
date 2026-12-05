export type ToolCategoryId =
  | "pdf"
  | "images"
  | "data"
  | "developer"
  | "text"
  | "design"
  | "media"
  | "security"
  | "business"
  | "utilities";

export interface ToolDefinition {
  slug: string;
  name: string;
  shortDesc: string;
  category: ToolCategoryId;
  keywords: string[];
  acceptedExtensions: string[];
  acceptedMimePrefixes: string[];
  batchSupported?: boolean;
  workerPowered?: boolean;
  featured?: boolean;
  badge?: string;
}

export interface CategoryMeta {
  id: ToolCategoryId;
  label: string;
  accent: string;
  description: string;
}

export const CATEGORIES: CategoryMeta[] = [
  {
    id: "pdf",
    label: "PDF Suite",
    accent: "from-rose-500 to-orange-500",
    description: "Merge, edit, convert, redact, OCR, forms & repair — zero uploads.",
  },
  {
    id: "images",
    label: "Images",
    accent: "from-indigo-500 to-cyan-500",
    description: "Photo editor, smart compression, upscaling, EXIF & mockups.",
  },
  {
    id: "data",
    label: "Data Studio",
    accent: "from-emerald-500 to-teal-500",
    description: "CSV & JSON studios, profiling, charts & cross-format conversion.",
  },
  {
    id: "developer",
    label: "Developer",
    accent: "from-violet-500 to-purple-500",
    description: "Regex, JWT, Diff, Hashing, UUIDs, timestamps & formatters.",
  },
  {
    id: "text",
    label: "Text & Writing",
    accent: "from-amber-500 to-yellow-500",
    description: "Markdown studio, text cleaning, SEO counters & entity extraction.",
  },
  {
    id: "design",
    label: "Design & CSS",
    accent: "from-pink-500 to-fuchsia-500",
    description: "OKLCH palettes, gradients, CSS shadows, WCAG contrast & fonts.",
  },
  {
    id: "media",
    label: "Media Studio",
    accent: "from-sky-500 to-blue-600",
    description: "Video/audio trim & convert, GIF maker, screen & voice recorder.",
  },
  {
    id: "security",
    label: "Security",
    accent: "from-slate-600 to-zinc-800",
    description: "Passphrases, file integrity hashing, metadata scrubbing & redaction.",
  },
  {
    id: "business",
    label: "Business",
    accent: "from-teal-500 to-emerald-600",
    description: "Invoice/quote PDF builder and financial margin/tax calculators.",
  },
  {
    id: "utilities",
    label: "Utilities & Files",
    accent: "from-cyan-500 to-indigo-500",
    description: "QR studio, ZIP explorer, hex inspector, units & scientific calc.",
  },
];

export const TOOLS: ToolDefinition[] = [
  // 1. PDF Suite
  {
    slug: "pdf-merge",
    name: "Merge PDF",
    shortDesc: "Combine multiple PDFs in custom order with page counts & instant preview.",
    category: "pdf",
    keywords: ["combine", "join", "pdf", "append", "batch"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    batchSupported: true,
    workerPowered: true,
    featured: true,
    badge: "Batch",
  },
  {
    slug: "pdf-split",
    name: "Split PDF",
    shortDesc: "Split by page ranges, fixed intervals, or burst every page into a ZIP.",
    category: "pdf",
    keywords: ["split", "extract", "separate", "burst", "range"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    batchSupported: true,
    workerPowered: true,
    featured: true,
  },
  {
    slug: "pdf-compress",
    name: "Compress PDF",
    shortDesc: "Shrink PDF size locally with smart image resampling & stream cleanup.",
    category: "pdf",
    keywords: ["reduce", "shrink", "optimize", "size", "compress"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    batchSupported: true,
    workerPowered: true,
    featured: true,
  },
  {
    slug: "pdf-organize",
    name: "Organize, Rotate & Delete Pages",
    shortDesc: "Visual page grid to reorder, rotate, delete, or extract PDF pages.",
    category: "pdf",
    keywords: ["rotate", "reorder", "delete", "extract", "pages", "sort"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
    featured: true,
  },
  {
    slug: "pdf-editor",
    name: "PDF Editor & Sign",
    shortDesc: "Add text, stamps, shapes, highlights, images & hand-drawn signatures.",
    category: "pdf",
    keywords: ["edit", "sign", "signature", "annotate", "draw", "text"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
    featured: true,
    badge: "Pro",
  },
  {
    slug: "pdf-watermark",
    name: "Watermark, Numbers & Crop",
    shortDesc: "Stamp watermarks, page numbers, headers/footers, or crop page margins.",
    category: "pdf",
    keywords: ["watermark", "header", "footer", "page numbers", "crop", "margin"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "pdf-to-images",
    name: "PDF → Images",
    shortDesc: "Render PDF pages as crisp PNG, JPEG, or WebP images with custom DPI.",
    category: "pdf",
    keywords: ["convert", "png", "jpg", "webp", "render", "export"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "images-to-pdf",
    name: "Images → PDF",
    shortDesc: "Turn PNG, JPEG, or WebP photos into a clean multi-page PDF document.",
    category: "pdf",
    keywords: ["jpg to pdf", "png to pdf", "photos", "scan", "combine"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "pdf-to-office",
    name: "PDF → Word / Excel / PPT",
    shortDesc: "Extract structured paragraphs, tables & slides into DOCX, CSV/XLS or PPTX.",
    category: "pdf",
    keywords: ["docx", "word", "excel", "csv", "pptx", "powerpoint", "convert"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
    badge: "Smart",
  },
  {
    slug: "office-to-pdf",
    name: "Word / Data / Docs → PDF",
    shortDesc: "Convert DOCX, Markdown, CSV, TXT, or HTML cleanly into printable PDFs.",
    category: "pdf",
    keywords: ["docx", "word", "excel", "csv", "markdown", "html", "to pdf"],
    acceptedExtensions: [".docx", ".txt", ".md", ".csv", ".html"],
    acceptedMimePrefixes: [
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "text/",
    ],
    workerPowered: true,
  },
  {
    slug: "pdf-redact",
    name: "Secure Redact PDF",
    shortDesc: "Permanently burn out sensitive regions with rasterized redaction.",
    category: "pdf",
    keywords: ["redact", "censor", "privacy", "blackout", "pii"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
    badge: "Secure",
  },
  {
    slug: "pdf-compare",
    name: "Compare PDFs",
    shortDesc: "Side-by-side text and visual page diff between two PDF versions.",
    category: "pdf",
    keywords: ["diff", "compare", "changes", "versions"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
  },
  {
    slug: "pdf-security",
    name: "Protect & Unlock PDF",
    shortDesc: "Inspect PDF encryption, remove metadata, or strip owner restrictions.",
    category: "pdf",
    keywords: ["password", "protect", "unlock", "encrypt", "decrypt", "lock"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
  },
  {
    slug: "pdf-forms",
    name: "PDF Forms Studio",
    shortDesc: "Fill existing AcroForm fields or append new interactive text/check fields.",
    category: "pdf",
    keywords: ["form", "fill", "acroform", "checkbox", "input"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
  },
  {
    slug: "pdf-repair",
    name: "Repair & PDF/A Export",
    shortDesc: "Rebuild cross-reference tables, clean broken streams & tag PDF/A metadata.",
    category: "pdf",
    keywords: ["repair", "fix", "corrupt", "pdf/a", "archive", "validate"],
    acceptedExtensions: [".pdf"],
    acceptedMimePrefixes: ["application/pdf"],
    workerPowered: true,
  },
  {
    slug: "pdf-ocr",
    name: "Local OCR (PDF & Image)",
    shortDesc: "Extract searchable text from scanned PDFs & images via local Tesseract WASM.",
    category: "pdf",
    keywords: ["ocr", "scan", "text recognition", "tesseract", "searchable"],
    acceptedExtensions: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["application/pdf", "image/"],
    workerPowered: true,
    badge: "WASM",
  },

  // 2. Images
  {
    slug: "image-editor",
    name: "Photo Editor Studio",
    shortDesc: "Crop, rotate, color-grade filters, text overlays & annotations on canvas.",
    category: "images",
    keywords: ["photo", "edit", "crop", "filter", "brightness", "annotate"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif"],
    acceptedMimePrefixes: ["image/"],
    featured: true,
    badge: "Studio",
  },
  {
    slug: "image-compress",
    name: "Smart Image Compressor",
    shortDesc: "Live split-slider quality comparison with batch ZIP download.",
    category: "images",
    keywords: ["compress", "optimize", "tiny", "jpg", "webp", "batch"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
    workerPowered: true,
    featured: true,
    badge: "Batch",
  },
  {
    slug: "image-convert",
    name: "Image Format Converter",
    shortDesc: "Batch convert between PNG, JPEG, WebP, AVIF & BMP with OffscreenCanvas.",
    category: "images",
    keywords: ["convert", "png", "webp", "avif", "jpg", "ico"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif", ".bmp", ".svg"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "image-resize",
    name: "Batch Resize & Upscale",
    shortDesc: "Batch resize by px/% and 2x–4x high-quality sharpness upscaling.",
    category: "images",
    keywords: ["resize", "upscale", "dimensions", "scale", "batch"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "image-bg-remove",
    name: "Background Remover",
    shortDesc: "Smart local color/edge segmentation & magic-wand transparency cleanup.",
    category: "images",
    keywords: ["background", "transparent", "cutout", "png", "remove"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
  },
  {
    slug: "image-exif",
    name: "EXIF Viewer & Stripper",
    shortDesc: "Inspect camera, GPS & lens EXIF metadata and scrub it cleanly.",
    category: "images",
    keywords: ["exif", "gps", "metadata", "camera", "privacy", "strip"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".heic"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
  },
  {
    slug: "screenshot-mockup",
    name: "Screenshot Beautifier",
    shortDesc: "Wrap screenshots in macOS/browser frames, mesh gradients & soft shadows.",
    category: "images",
    keywords: ["screenshot", "mockup", "frame", "gradient", "social"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
    featured: true,
  },
  {
    slug: "image-watermark",
    name: "Image Watermark",
    shortDesc: "Stamp tiled or corner text/logo watermarks across single or batch images.",
    category: "images",
    keywords: ["watermark", "logo", "copyright", "stamp", "batch"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    acceptedMimePrefixes: ["image/"],
    batchSupported: true,
  },

  // 3. Data Studio
  {
    slug: "csv-studio",
    name: "CSV Studio & Profiler",
    shortDesc: "Explore, filter, clean whitespace/dupes, profile columns & plot charts.",
    category: "data",
    keywords: ["csv", "table", "spreadsheet", "chart", "clean", "profile"],
    acceptedExtensions: [".csv", ".tsv"],
    acceptedMimePrefixes: ["text/csv", "text/tab-separated-values"],
    featured: true,
    badge: "Pro",
  },
  {
    slug: "json-studio",
    name: "JSON Studio",
    shortDesc: "Format, validate, query paths, infer JSON Schema & diff two JSON payloads.",
    category: "data",
    keywords: ["json", "format", "validate", "schema", "diff", "path"],
    acceptedExtensions: [".json"],
    acceptedMimePrefixes: ["application/json"],
    featured: true,
  },
  {
    slug: "data-converter",
    name: "Data Format Converter",
    shortDesc: "Convert seamlessly between CSV, JSON, YAML, SQL Inserts & TypeScript types.",
    category: "data",
    keywords: ["csv", "json", "yaml", "sql", "typescript", "convert"],
    acceptedExtensions: [".csv", ".json", ".yaml", ".yml"],
    acceptedMimePrefixes: ["application/json", "text/csv", "text/yaml"],
  },

  // 4. Developer
  {
    slug: "regex-tester",
    name: "Regex Tester",
    shortDesc: "Live match highlighting, capture group breakdown & common pattern presets.",
    category: "developer",
    keywords: ["regex", "regexp", "pattern", "match", "groups"],
    acceptedExtensions: [".txt", ".log"],
    acceptedMimePrefixes: ["text/"],
    featured: true,
  },
  {
    slug: "diff-checker",
    name: "Diff Checker",
    shortDesc: "Side-by-side and inline line/word diff with change statistics.",
    category: "developer",
    keywords: ["diff", "compare", "merge", "text", "code"],
    acceptedExtensions: [".txt", ".json", ".md", ".ts", ".js", ".css"],
    acceptedMimePrefixes: ["text/"],
  },
  {
    slug: "jwt-decoder",
    name: "JWT Decoder & Verifier",
    shortDesc: "Inspect JWT claims, expiry timers & verify HS256/384/512 signatures locally.",
    category: "developer",
    keywords: ["jwt", "token", "auth", "decode", "verify", "hs256"],
    acceptedExtensions: [".txt", ".jwt"],
    acceptedMimePrefixes: ["text/"],
  },
  {
    slug: "encoding-tools",
    name: "Base64, URL & HTML Tools",
    shortDesc: "Encode/decode Base64 (text & files), URL components & HTML entities.",
    category: "developer",
    keywords: ["base64", "url", "html", "encode", "decode", "escape"],
    acceptedExtensions: [".txt", ".png", ".jpg"],
    acceptedMimePrefixes: ["text/", "image/"],
  },
  {
    slug: "hash-generator",
    name: "Hash & HMAC Generator",
    shortDesc: "Compute SHA-1, SHA-256, SHA-384, SHA-512 & HMAC digests via WebCrypto.",
    category: "developer",
    keywords: ["hash", "sha256", "sha512", "hmac", "checksum", "crypto"],
    acceptedExtensions: [".txt"],
    acceptedMimePrefixes: ["text/"],
  },
  {
    slug: "id-generator",
    name: "UUID & NanoID Generator",
    shortDesc: "Batch generate cryptographically random UUID v4, time-ordered v7 & NanoIDs.",
    category: "developer",
    keywords: ["uuid", "guid", "nanoid", "id", "random", "bulk"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "timestamp-converter",
    name: "Timestamp Converter",
    shortDesc: "Convert Unix epochs (sec/ms) ↔ ISO 8601, UTC & local timezones live.",
    category: "developer",
    keywords: ["unix", "epoch", "timestamp", "date", "time", "iso"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "code-formatter",
    name: "Code Formatter",
    shortDesc: "Beautify & minify JSON, SQL queries, YAML, HTML & CSS offline.",
    category: "developer",
    keywords: ["format", "pretty", "sql", "yaml", "css", "html", "minify"],
    acceptedExtensions: [".json", ".sql", ".yaml", ".yml", ".html", ".css"],
    acceptedMimePrefixes: ["text/", "application/json"],
  },

  // 5. Text & Writing
  {
    slug: "markdown-editor",
    name: "Markdown Studio",
    shortDesc: "Split-pane Markdown editor with GFM preview, HTML & print/PDF export.",
    category: "text",
    keywords: ["markdown", "md", "preview", "write", "notes", "export"],
    acceptedExtensions: [".md", ".markdown", ".txt"],
    acceptedMimePrefixes: ["text/markdown", "text/plain"],
    featured: true,
  },
  {
    slug: "text-cleaner",
    name: "Text Cleaner & Transformer",
    shortDesc: "Strip dupes, sort lines, change case, clean spaces & batch find/replace.",
    category: "text",
    keywords: ["clean", "case", "sort", "dedupe", "trim", "slug"],
    acceptedExtensions: [".txt", ".log"],
    acceptedMimePrefixes: ["text/"],
  },
  {
    slug: "word-counter",
    name: "Word Counter & SEO Analyzer",
    shortDesc: "Words, chars, sentences, reading/speaking time & keyword density metrics.",
    category: "text",
    keywords: ["word", "character", "count", "seo", "reading time"],
    acceptedExtensions: [".txt", ".md"],
    acceptedMimePrefixes: ["text/"],
  },
  {
    slug: "text-extractor",
    name: "Entity Extractor",
    shortDesc: "Pull emails, URLs, hashtags, phone numbers & IPv4 addresses from any text.",
    category: "text",
    keywords: ["extract", "emails", "urls", "hashtags", "phones"],
    acceptedExtensions: [".txt", ".csv", ".log"],
    acceptedMimePrefixes: ["text/"],
  },

  // 6. Design & CSS
  {
    slug: "color-palette",
    name: "Color & OKLCH Studio",
    shortDesc: "Pick colors, convert HEX/RGB/HSL/OKLCH & generate harmonious palettes.",
    category: "design",
    keywords: ["color", "oklch", "hex", "palette", "harmony", "picker"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    featured: true,
  },
  {
    slug: "gradient-generator",
    name: "CSS Gradient Generator",
    shortDesc: "Craft multi-stop linear, radial & conic gradients with instant CSS copy.",
    category: "design",
    keywords: ["gradient", "css", "linear", "radial", "conic"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "css-tools",
    name: "CSS Shadow & Glass Studio",
    shortDesc: "Visual multi-layer box-shadow, border-radius & glassmorphism builder.",
    category: "design",
    keywords: ["shadow", "border-radius", "glass", "css", "blur"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "contrast-checker",
    name: "WCAG Contrast Checker",
    shortDesc: "Check AA/AAA text & UI contrast ratios with auto-suggested accessible pairs.",
    category: "design",
    keywords: ["contrast", "wcag", "accessibility", "a11y", "ratio"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "font-pairing",
    name: "Font Pairing & Type Scale",
    shortDesc: "Preview curated heading + body font pairs with modular type scales.",
    category: "design",
    keywords: ["font", "typography", "pairing", "scale", "heading"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },

  // 7. Media Studio
  {
    slug: "video-studio",
    name: "Video Trim, Crop & Convert",
    shortDesc: "Trim, crop, rotate & transcode video segments locally via Canvas/MediaRecorder.",
    category: "media",
    keywords: ["video", "trim", "crop", "rotate", "webm", "mp4"],
    acceptedExtensions: [".mp4", ".webm", ".mov", ".m4v"],
    acceptedMimePrefixes: ["video/"],
  },
  {
    slug: "audio-studio",
    name: "Audio Trim, Gain & Join",
    shortDesc: "Trim clips, adjust volume, fade in/out, normalize, merge & export WAV.",
    category: "media",
    keywords: ["audio", "mp3", "wav", "trim", "normalize", "fade", "join"],
    acceptedExtensions: [".mp3", ".wav", ".ogg", ".m4a", ".flac"],
    acceptedMimePrefixes: ["audio/"],
    featured: true,
  },
  {
    slug: "gif-maker",
    name: "GIF Maker & Frame Extractor",
    shortDesc: "Create animated GIFs from images/video or extract crisp PNG frames.",
    category: "media",
    keywords: ["gif", "frames", "extract", "animation", "video to gif"],
    acceptedExtensions: [".mp4", ".webm", ".png", ".jpg", ".jpeg"],
    acceptedMimePrefixes: ["video/", "image/"],
  },
  {
    slug: "media-recorder",
    name: "Screen, Webcam & Voice Recorder",
    shortDesc: "Record screen, camera, or microphone audio directly to local files.",
    category: "media",
    keywords: ["screen", "record", "webcam", "mic", "voice", "capture"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },

  // 8. Security
  {
    slug: "password-generator",
    name: "Password & Passphrase Studio",
    shortDesc: "CSPRNG passwords & Diceware passphrases with real entropy & crack-time math.",
    category: "security",
    keywords: ["password", "passphrase", "entropy", "random", "security"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "file-hasher",
    name: "File Integrity Hasher",
    shortDesc: "Compute SHA-256/512/1 checksums for any file & verify expected hashes.",
    category: "security",
    keywords: ["checksum", "sha256", "verify", "file", "integrity"],
    acceptedExtensions: ["*"],
    acceptedMimePrefixes: [],
    batchSupported: true,
    workerPowered: true,
  },
  {
    slug: "metadata-cleaner",
    name: "Universal Metadata Cleaner",
    shortDesc: "Strip identifying EXIF, author, creator & timestamp tags from files.",
    category: "security",
    keywords: ["metadata", "exif", "privacy", "scrub", "clean", "pdf"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".pdf"],
    acceptedMimePrefixes: ["image/", "application/pdf"],
    batchSupported: true,
  },
  {
    slug: "text-redactor",
    name: "Sensitive Text Redactor",
    shortDesc: "Auto-mask emails, phone numbers, cards, IPs & custom secrets in text.",
    category: "security",
    keywords: ["redact", "pii", "mask", "anonymize", "secrets"],
    acceptedExtensions: [".txt", ".log", ".csv"],
    acceptedMimePrefixes: ["text/"],
  },

  // 9. Business
  {
    slug: "invoice-generator",
    name: "Invoice & Quote PDF Builder",
    shortDesc: "Create polished invoices, quotes & receipts and export crisp PDFs locally.",
    category: "business",
    keywords: ["invoice", "quote", "receipt", "billing", "pdf", "tax"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    featured: true,
    badge: "PDF",
  },
  {
    slug: "business-calculators",
    name: "Business & Tax Calculators",
    shortDesc: "Profit margin, markup, GST/VAT split, loan EMI & freelance rate planner.",
    category: "business",
    keywords: ["margin", "markup", "gst", "vat", "emi", "calculator", "roi"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },

  // 10. Utilities & Files
  {
    slug: "qr-generator",
    name: "QR Code Studio",
    shortDesc: "Generate custom styled QR codes for URLs, Wi-Fi, vCards & download PNG/SVG.",
    category: "utilities",
    keywords: ["qr", "barcode", "wifi", "vcard", "svg", "png"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
    featured: true,
  },
  {
    slug: "zip-tools",
    name: "ZIP Explorer & Archiver",
    shortDesc: "Inspect & extract ZIP contents without uploading, or bundle files into ZIP.",
    category: "utilities",
    keywords: ["zip", "archive", "extract", "unzip", "compress", "bundle"],
    acceptedExtensions: [".zip", "*"],
    acceptedMimePrefixes: ["application/zip", "application/x-zip-compressed"],
    batchSupported: true,
  },
  {
    slug: "file-inspector",
    name: "File & Hex Inspector",
    shortDesc: "Inspect magic bytes, MIME signature, entropy & hex/ASCII dump of any file.",
    category: "utilities",
    keywords: ["hex", "binary", "mime", "magic", "inspect", "bytes"],
    acceptedExtensions: ["*"],
    acceptedMimePrefixes: [],
  },
  {
    slug: "unit-converter",
    name: "Unit Converter",
    shortDesc: "Instant conversion for Length, Weight, Temp, Storage, Speed, Area & Time.",
    category: "utilities",
    keywords: ["unit", "convert", "length", "weight", "temperature", "bytes"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
  {
    slug: "scientific-calculator",
    name: "Scientific & Base Calculator",
    shortDesc: "Scientific math expressions plus Dec/Hex/Bin/Oct programmer conversions.",
    category: "utilities",
    keywords: ["calculator", "math", "scientific", "hex", "binary"],
    acceptedExtensions: [],
    acceptedMimePrefixes: [],
  },
];

export function getToolBySlug(slug: string): ToolDefinition | undefined {
  return TOOLS.find((t) => t.slug === slug);
}

export function getCategoryMeta(id: ToolCategoryId): CategoryMeta {
  return CATEGORIES.find((c) => c.id === id) ?? CATEGORIES[0];
}

export function detectToolsForFiles(files: { name: string; type: string }[]): ToolDefinition[] {
  if (files.length === 0) return [];
  const scores = new Map<string, number>();

  for (const file of files) {
    const lowerName = file.name.toLowerCase();
    const ext = lowerName.includes(".") ? "." + lowerName.split(".").pop() : "";
    const mime = file.type.toLowerCase();

    for (const tool of TOOLS) {
      let score = scores.get(tool.slug) ?? 0;
      if (ext && tool.acceptedExtensions.includes(ext)) {
        score += 10;
      } else if (mime && tool.acceptedMimePrefixes.some((p) => mime.startsWith(p))) {
        score += 7;
      } else if (tool.acceptedExtensions.includes("*")) {
        score += 1;
      }
      if (files.length > 1 && tool.batchSupported && score >= 7) {
        score += 4;
      }
      scores.set(tool.slug, score);
    }
  }

  return TOOLS.filter((t) => (scores.get(t.slug) ?? 0) >= 5).sort(
    (a, b) => (scores.get(b.slug) ?? 0) - (scores.get(a.slug) ?? 0)
  );
}

export function fuzzySearchTools(query: string): ToolDefinition[] {
  const q = query.trim().toLowerCase();
  if (!q) return TOOLS;
  const terms = q.split(/\s+/);

  return TOOLS.map((tool) => {
    const haystack = `${tool.name} ${tool.shortDesc} ${tool.category} ${tool.keywords.join(" ")}`.toLowerCase();
    let score = 0;
    for (const term of terms) {
      if (tool.name.toLowerCase().includes(term)) score += 10;
      else if (tool.keywords.some((k) => k.includes(term))) score += 6;
      else if (haystack.includes(term)) score += 3;
      else {
        // lightweight subsequence match
        let ti = 0;
        for (let hi = 0; hi < haystack.length && ti < term.length; hi++) {
          if (haystack[hi] === term[ti]) ti++;
        }
        if (ti === term.length) score += 1;
        else return { tool, score: -1 };
      }
    }
    return { tool, score };
  })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.tool);
}
