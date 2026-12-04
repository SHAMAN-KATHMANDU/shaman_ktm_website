import Image from "next/image";
import Link from "next/link";

const SIZE_PX: Record<"sm" | "md" | "lg", number> = {
  sm: 28,
  md: 40,
  lg: 72,
};

export function Logo({
  className = "",
  size = "md",
  href = "/",
  label = "Shaman Kathmandu",
  ringClassName = "focus-visible:outline-accent",
}: {
  className?: string;
  size?: "sm" | "md" | "lg";
  href?: string;
  /** Accessible name of the link (the caller passes the localised one). */
  label?: string;
  /** Focus-ring colour class: pine on the light ground, band-ink on the dark band. */
  ringClassName?: string;
}) {
  const px = SIZE_PX[size];
  return (
    <Link
      href={href}
      className={`inline-flex min-h-11 min-w-11 items-center justify-center focus-visible:outline-2 focus-visible:outline-offset-2 ${ringClassName} ${className}`}
      aria-label={label}
    >
      <Image
        src="/shaman_gold_icon.png"
        alt="Shaman Kathmandu"
        width={px}
        height={px}
        priority={size !== "sm"}
        className="block"
        style={{ height: px, width: "auto" }}
      />
    </Link>
  );
}
