import { cn } from "../lib/utils";
import brandAsset from "../asset/1797873614503.png";
import christmasAsset from "../asset/chrismaslogo.png";

export function isChristmasSeason(date = new Date()) {
  return date.getMonth() === 11;
}

export const brandLogoSrc = isChristmasSeason() ? christmasAsset : brandAsset;

type BrandLogoProps = {
  /** `onDark` is for deep navy surfaces; `onLight` is for warm off-white surfaces. */
  surface?: "onDark" | "onLight";
  size?: "xs" | "sm" | "md" | "lg";
  /** Hide the TIJA wordmark and show only the logo crest. */
  compact?: boolean;
  seasonal?: boolean;
  className?: string;
};

const tileSizes = {
  xs: "h-8 w-8 rounded-lg p-[3px]",
  sm: "h-10 w-10 rounded-lg p-1",
  md: "h-12 w-12 rounded-xl p-1.5",
  lg: "h-16 w-16 rounded-2xl p-2",
};

const wordSizes = {
  xs: "text-sm",
  sm: "text-base",
  md: "text-lg",
  lg: "text-2xl",
};

export function BrandMark({
  size = "sm",
  seasonal = true,
  className,
}: Pick<BrandLogoProps, "size" | "seasonal" | "className">) {
  const logoSrc = seasonal && isChristmasSeason() ? christmasAsset : brandAsset;
  return (
    <span
      className={cn(
        "brand-mark inline-grid shrink-0 place-items-center border border-[#c9ef35] bg-white shadow-[0_4px_14px_-6px_rgba(0,0,0,0.35)]",
        tileSizes[size],
        className
      )}
      aria-hidden="true"
    >
      <img src={logoSrc} alt="" className="h-full w-full object-contain" />
    </span>
  );
}

export default function BrandLogo({
  surface = "onDark",
  size = "sm",
  compact = false,
  seasonal = true,
  className,
}: BrandLogoProps) {
  return (
    <span className={cn("brand-logo inline-flex items-center", compact ? "gap-0" : "gap-2.5", className)}>
      <BrandMark size={size} seasonal={seasonal} />
      {!compact && (
        <span
          className={cn(
            "font-extrabold tracking-[0.16em] leading-none",
            wordSizes[size],
            surface === "onDark" ? "text-[#c9ef35]" : "text-[#111111]"
          )}
        >
          TIJA
        </span>
      )}
    </span>
  );
}
