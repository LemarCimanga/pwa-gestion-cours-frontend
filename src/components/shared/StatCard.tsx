import Link from "next/link";
import { cn } from "@/lib/utils/cn";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: React.ElementType;
  trend?: {
    value: number;
    label: string;
  };
  variant?:
    | "default"
    | "primary"
    | "accent"
    | "success"
    | "warning"
    | "danger"
    | "info";
  href?: string;
  className?: string;
}

const VARIANT_STYLES: Record<
  NonNullable<StatCardProps["variant"]>,
  { bg: string; text: string }
> = {
  default: { bg: "bg-surface-hover", text: "text-foreground" },
  primary: { bg: "bg-primary/10", text: "text-primary" },
  accent: { bg: "bg-accent/10", text: "text-accent" },
  success: { bg: "bg-success/10", text: "text-success" },
  warning: { bg: "bg-warning/10", text: "text-warning" },
  danger: { bg: "bg-danger/10", text: "text-danger" },
  info: { bg: "bg-info/10", text: "text-info" },
};

export function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  variant = "default",
  href,
  className,
}: StatCardProps) {
  const styles = VARIANT_STYLES[variant];

  const baseClassName = cn(
    "group relative block overflow-hidden rounded-md border border-border bg-surface p-5",
    "transition-all duration-base ease-out",
    "hover:shadow-md hover:-translate-y-0.5 hover:border-primary/40 hover:bg-surface-hover/50",
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    className,
  );

  const content = (
    <>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted">
            {label}
          </p>
          <p className="mt-2 text-2xl font-semibold tracking-tight text-foreground">
            {value}
          </p>
          {trend && (
            <p className="mt-1 text-xs text-muted">
              <span
                className={cn(
                  "font-medium",
                  trend.value >= 0 ? "text-success" : "text-danger",
                )}
              >
                {trend.value >= 0 ? "+" : ""}
                {trend.value}%
              </span>{" "}
              {trend.label}
            </p>
          )}
        </div>
        {Icon && (
          <div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-md transition-transform duration-base ease-out group-hover:scale-105",
              styles.bg,
              styles.text,
            )}
          >
            <Icon className="h-5 w-5" />
          </div>
        )}
      </div>
      <div
        aria-hidden="true"
        className={cn(
          "pointer-events-none absolute inset-x-0 bottom-0 h-0.5 origin-left scale-x-0 transition-transform duration-base ease-out group-hover:scale-x-100",
          variant === "primary" && "bg-primary",
          variant === "accent" && "bg-accent",
          variant === "success" && "bg-success",
          variant === "warning" && "bg-warning",
          variant === "danger" && "bg-danger",
          variant === "info" && "bg-info",
          variant === "default" && "bg-border",
        )}
      />
    </>
  );

  if (href) {
    return (
      <Link href={href} className={baseClassName}>
        {content}
      </Link>
    );
  }

  return <div className={baseClassName}>{content}</div>;
}