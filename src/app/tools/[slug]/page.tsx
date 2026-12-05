import { TOOLS } from "@/lib/tools";
import { ToolRenderer } from "@/components/tools/ToolRegistry";

export function generateStaticParams() {
  return TOOLS.map((tool) => ({ slug: tool.slug }));
}

export default async function ToolPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return <ToolRenderer slug={slug} />;
}
