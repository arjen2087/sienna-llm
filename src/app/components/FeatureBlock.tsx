import type { LucideIcon } from "lucide-react";

interface FeatureBlockProps {
  icon: LucideIcon;
  title: string;
  description: string;
  side: "left" | "right";
}

export default function FeatureBlock({
  icon: Icon,
  title,
  description,
  side,
}: FeatureBlockProps) {
  const rowClass =
    side === "left"
      ? "flex-col md:flex-row"
      : "flex-col md:flex-row-reverse";

  return (
    <div
      className={`flex items-start gap-6 ${rowClass} border border-border bg-bg-card p-6 transition-all hover:bg-bg-alt md:items-center md:gap-12 md:p-10`}
    >
      <div className="flex h-10 w-10 shrink-0 items-center justify-center border border-border bg-bg">
        <Icon className="h-5 w-5 text-terracotta" />
      </div>
      <div className="space-y-2">
        <h3 className="font-serif text-xl font-semibold text-text-heading">
          {title}
        </h3>
        <p className="max-w-md text-sm leading-relaxed text-text-muted">
          {description}
        </p>
      </div>
    </div>
  );
}
