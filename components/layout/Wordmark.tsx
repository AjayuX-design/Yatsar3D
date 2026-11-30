import Link from "next/link";
import { cn } from "@/lib/cn";
import { christmasOn } from "@/lib/site";

/** A small Santa hat. The pom hangs to the right. */
function Hat() {
  return (
    <svg viewBox="0 0 32 28" aria-hidden="true" className="absolute -top-[13px] left-[-2px] h-[19px] w-[22px] origin-bottom-left rotate-[16deg]">
      <path d="M4 22 C6 8 14 2 24 4 C22 10 24 16 28 22 Z" className="fill-kiln" />
      <rect x="2" y="20" width="28" height="7" rx="3.5" className="fill-surface stroke-line" />
      <circle cx="26" cy="5" r="3.8" className="fill-surface stroke-line" />
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <Link
      href="/"
      aria-label="Yatsar 3D, home"
      className={cn("inline-flex min-h-11 items-center font-heading text-[22px] font-bold leading-none tracking-tight text-ink", className)}
    >
      Yatsar <span className="ml-1 text-kiln">{christmasOn() ? <>3<span className="relative">D<Hat /></span></> : "3D"}</span>
    </Link>
  );
}
