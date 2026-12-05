"use client";

import React from "react";
import Link from "next/link";
import { getToolBySlug } from "@/lib/tools";
import { ToolShell } from "@/components/tools/ToolShell";
import {
  PdfCompressTool,
  PdfMergeTool,
  PdfOrganizeTool,
  PdfSplitTool,
  PdfWatermarkTool,
} from "@/components/tools/pdf/PdfCoreTools";
import {
  ImagesToPdfTool,
  OfficeToPdfTool,
  PdfToImagesTool,
  PdfToOfficeTool,
} from "@/components/tools/pdf/PdfConvertTools";
import {
  PdfCompareTool,
  PdfEditorTool,
  PdfFormsTool,
  PdfOcrTool,
  PdfRedactTool,
  PdfRepairTool,
  PdfSecurityTool,
} from "@/components/tools/pdf/PdfAdvancedTools";
import {
  ImageBgRemoveTool,
  ImageCompressTool,
  ImageConvertTool,
  ImageEditorTool,
  ImageExifTool,
  ImageResizeTool,
  ImageWatermarkTool,
  ScreenshotMockupTool,
} from "@/components/tools/images/ImageStudioTools";
import {
  CsvStudioTool,
  DataConverterTool,
  JsonStudioTool,
} from "@/components/tools/data/DataStudioTools";
import {
  CodeFormatterTool,
  DiffCheckerTool,
  EncodingTools,
  HashGeneratorTool,
  IdGeneratorTool,
  JwtDecoderTool,
  RegexTesterTool,
  TimestampConverterTool,
} from "@/components/tools/developer/DeveloperTools";
import {
  MarkdownEditorTool,
  TextCleanerTool,
  TextExtractorTool,
  WordCounterTool,
} from "@/components/tools/suites/TextTools";
import {
  ColorPaletteTool,
  ContrastCheckerTool,
  CssToolsStudio,
  FontPairingTool,
  GradientGeneratorTool,
} from "@/components/tools/suites/DesignTools";
import {
  AudioStudioTool,
  GifMakerTool,
  MediaRecorderTool,
  VideoStudioTool,
} from "@/components/tools/suites/MediaTools";
import {
  BusinessCalculatorsTool,
  FileHasherTool,
  FileInspectorTool,
  InvoiceGeneratorTool,
  MetadataCleanerTool,
  PasswordGeneratorTool,
  QrGeneratorTool,
  ScientificCalculatorTool,
  TextRedactorTool,
  UnitConverterTool,
  ZipToolsStudio,
} from "@/components/tools/suites/SecurityBusinessUtilities";

const TOOL_COMPONENTS: Record<string, React.ComponentType> = {
  // PDF
  "pdf-merge": PdfMergeTool,
  "pdf-split": PdfSplitTool,
  "pdf-compress": PdfCompressTool,
  "pdf-organize": PdfOrganizeTool,
  "pdf-editor": PdfEditorTool,
  "pdf-watermark": PdfWatermarkTool,
  "pdf-to-images": PdfToImagesTool,
  "images-to-pdf": ImagesToPdfTool,
  "pdf-to-office": PdfToOfficeTool,
  "office-to-pdf": OfficeToPdfTool,
  "pdf-redact": PdfRedactTool,
  "pdf-compare": PdfCompareTool,
  "pdf-security": PdfSecurityTool,
  "pdf-forms": PdfFormsTool,
  "pdf-repair": PdfRepairTool,
  "pdf-ocr": PdfOcrTool,
  // Images
  "image-editor": ImageEditorTool,
  "image-compress": ImageCompressTool,
  "image-convert": ImageConvertTool,
  "image-resize": ImageResizeTool,
  "image-bg-remove": ImageBgRemoveTool,
  "image-exif": ImageExifTool,
  "screenshot-mockup": ScreenshotMockupTool,
  "image-watermark": ImageWatermarkTool,
  // Data
  "csv-studio": CsvStudioTool,
  "json-studio": JsonStudioTool,
  "data-converter": DataConverterTool,
  // Developer
  "regex-tester": RegexTesterTool,
  "diff-checker": DiffCheckerTool,
  "jwt-decoder": JwtDecoderTool,
  "encoding-tools": EncodingTools,
  "hash-generator": HashGeneratorTool,
  "id-generator": IdGeneratorTool,
  "timestamp-converter": TimestampConverterTool,
  "code-formatter": CodeFormatterTool,
  // Text
  "markdown-editor": MarkdownEditorTool,
  "text-cleaner": TextCleanerTool,
  "word-counter": WordCounterTool,
  "text-extractor": TextExtractorTool,
  // Design
  "color-palette": ColorPaletteTool,
  "gradient-generator": GradientGeneratorTool,
  "css-tools": CssToolsStudio,
  "contrast-checker": ContrastCheckerTool,
  "font-pairing": FontPairingTool,
  // Media
  "video-studio": VideoStudioTool,
  "audio-studio": AudioStudioTool,
  "gif-maker": GifMakerTool,
  "media-recorder": MediaRecorderTool,
  // Security
  "password-generator": PasswordGeneratorTool,
  "file-hasher": FileHasherTool,
  "metadata-cleaner": MetadataCleanerTool,
  "text-redactor": TextRedactorTool,
  // Business
  "invoice-generator": InvoiceGeneratorTool,
  "business-calculators": BusinessCalculatorsTool,
  // Utilities
  "qr-generator": QrGeneratorTool,
  "zip-tools": ZipToolsStudio,
  "file-inspector": FileInspectorTool,
  "unit-converter": UnitConverterTool,
  "scientific-calculator": ScientificCalculatorTool,
};

export function ToolRenderer({ slug }: { slug: string }) {
  const tool = getToolBySlug(slug);
  const Component = TOOL_COMPONENTS[slug];

  if (!tool || !Component) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center dark:border-zinc-800 dark:bg-zinc-900">
        <h1 className="text-lg font-bold">Tool not found</h1>
        <p className="mt-1 text-sm text-slate-500">
          The requested tool &ldquo;{slug}&rdquo; is not available.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white"
        >
          Return to Workspace
        </Link>
      </div>
    );
  }

  return (
    <ToolShell tool={tool}>
      <Component />
    </ToolShell>
  );
}
