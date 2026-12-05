import React from "react";
import {
  FileText,
  Image as ImageIcon,
  Database,
  Terminal,
  Type,
  Palette,
  Film,
  Shield,
  Briefcase,
  Wrench,
} from "lucide-react";
import type { ToolCategoryId } from "@/lib/tools";

const ICONS: Record<ToolCategoryId, React.ComponentType<{ className?: string }>> = {
  pdf: FileText,
  images: ImageIcon,
  data: Database,
  developer: Terminal,
  text: Type,
  design: Palette,
  media: Film,
  security: Shield,
  business: Briefcase,
  utilities: Wrench,
};

export function CategoryIcon({
  category,
  className = "h-4 w-4",
}: {
  category: ToolCategoryId;
  className?: string;
}) {
  const Icon = ICONS[category] ?? Wrench;
  return <Icon className={className} />;
}
