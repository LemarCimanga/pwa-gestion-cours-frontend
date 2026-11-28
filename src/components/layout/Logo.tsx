import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils/cn";

export type LogoVariant = "icon" | "horizontal" | "full";

interface LogoProps {
  variant?: LogoVariant;
  showText?: boolean;
  className?: string;
}

const VARIANT_CONFIG: Record<
  LogoVariant,
  { src: string; imgClass: string }
> = {
  // Symbole seul bien centré (Sidebar / mobile)
  icon: {
    src: "/logo/logo-square.png",
    imgClass: "h-8 w-8 rounded-md object-contain",
  },
  // Disposition côte-à-côte (Topbar desktop)
  horizontal: {
    src: "/logo/logo-full.png",
    imgClass: "h-10 w-auto object-contain",
  },
  // Disposition empilée icône + texte CET/RDC (Login / Register)
  full: {
    src: "/logo/logo-horizontal.png",
    imgClass: "h-28 w-auto object-contain",
  },
};

export function Logo({
  variant = "icon",
  showText = true,
  className,
}: LogoProps) {
  const config = VARIANT_CONFIG[variant];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2.5 select-none",
        variant === "full" && "flex-col justify-center",
        className,
      )}
    >
      <img
        src={config.src}
        alt={APP_NAME}
        className={config.imgClass}
      />

      {showText && variant === "icon" && (
        <span className="text-sm font-semibold tracking-tight text-foreground">
          CET/RDC
        </span>
      )}
    </span>
  );
}