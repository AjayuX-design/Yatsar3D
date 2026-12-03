"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { SaleBadge } from "@/components/ui/ImageBadges";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { percentOff } from "@/lib/format/discount";
import { ArrowLeft, ArrowRight, Pause, Play } from "@/components/ui/Icons";
import { Price } from "@/components/ui/Price";
import { cn } from "@/lib/cn";
import type { Money } from "@/lib/format/money";

export type HeroSlide = {
  handle: string;
  title: string;
  /** Left out on a campaign banner, which has no single price. */
  price?: Money;
  /** Shopify's higher "was" price, when the product is marked down. */
  compareAt?: Money | null;
  /** The price is a range, so it reads "From ...". */
  from?: boolean;
  image?: {
    src: string;
    alt: string;
    onWhite?: boolean;
    /** Fill the frame and crop, for a banner photo with its own background. */
    fill?: boolean;
    /** Fade the photo into the banner colour: "x" fades the left and right edges, "edge" fades the side next to the text. */
    fade?: "x" | "edge";
  };
  /** Campaign banner extras. Product banners leave these out. */
  href?: string;
  cta?: string;
  eyebrow?: string;
  body?: string;
  /** A short claim pill, for example "Up to 33% off". Only pass a number that is true. */
  badge?: string;
  tint?: string;
};

// One soft tint per banner, from the palette.
const tints = ["bg-mist", "bg-amber-tint", "bg-kiln/[0.08]", "bg-mist"];
const SECONDS = 5;

// Soft edges, so a photo whose background is a shade off the banner colour leaves no visible box.
const fades = {
  x: [
    "[mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)] [-webkit-mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]",
    "[mask-image:linear-gradient(to_bottom,transparent,black_6%,black_88%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,transparent,black_6%,black_88%,transparent)]",
  ],
  edge: [
    "[mask-image:linear-gradient(to_bottom,black_88%,transparent)] [-webkit-mask-image:linear-gradient(to_bottom,black_88%,transparent)] md:[mask-image:linear-gradient(to_right,transparent,black_10%)] md:[-webkit-mask-image:linear-gradient(to_right,transparent,black_10%)]",
  ],
};

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const m = window.matchMedia(reducedQuery);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/**
 * Product banners, one product each, that slide every few seconds. Swipe,
 * arrows and dots work too. It stops while the pointer or focus is on it, while
 * the tab is hidden, when the visitor taps Pause, and always when they prefer
 * reduced motion.
 */
export function HeroCarousel({ slides }: { slides: HeroSlide[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [hold, setHold] = useState(false);
  const reduced = useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );
  const playing = !paused && !reduced;
  const many = slides.length > 1;

  const goTo = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: i * el.clientWidth, behavior: reduced ? "auto" : "smooth" });
  };

  // Restarts after every slide change, so a swipe gets a full pause before the next move.
  useEffect(() => {
    if (!many || !playing || hold) return;
    const t = setTimeout(() => goTo((index + 1) % slides.length), SECONDS * 1000);
    return () => clearTimeout(t);
    // goTo only reads refs and `reduced`, which cannot change while this timer waits.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, playing, hold, many, slides.length]);

  // Do not keep moving in a background tab.
  useEffect(() => {
    const onVis = () => setHold(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  const control =
    "grid size-11 place-items-center rounded-pill bg-surface text-ink shadow-rest hover:bg-mist disabled:opacity-0";

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured banners"
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={() => setHold(false)}
      className="relative"
    >
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        // Live only while it is not moving by itself, so screen readers are not interrupted.
        aria-live={playing ? "off" : "polite"}
        className="relative flex snap-x snap-mandatory overflow-x-auto rounded-card [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {slides.map((s, i) => (
          <div
            key={s.handle}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${slides.length}`}
            inert={i !== index ? true : undefined}
            className={cn("grid w-full shrink-0 snap-center md:grid-cols-2", s.tint ?? tints[i % tints.length])}
          >
            <div className={cn("relative md:order-2 md:aspect-auto md:min-h-[440px] lg:min-h-[480px]", many ? "aspect-[5/4]" : "aspect-[4/3]")}>
              <div className="absolute inset-0">
              {(s.image?.fade ? fades[s.image.fade] : []).reduceRight(
                (child, c) => <div className={cn("absolute inset-0", c)}>{child}</div>,
                <ImagePlaceholder
                src={s.image?.src}
                alt={s.image?.alt ?? s.title}
                label="Photo coming soon"
                priority
                onWhite={s.image?.onWhite}
                sizes="(min-width: 1024px) 600px, 100vw"
                whole={!s.image?.fill}
              />,
              )}
              </div>
            </div>
            <div className={cn("flex flex-col justify-center px-6 pt-6 md:order-1 md:px-10 md:py-12 lg:px-14", many ? "pb-14" : "pb-6")}>
              {/* The discount sits with the text, above the name, so it never floats over the photo. */}
              {s.eyebrow && <p className="mb-3 t-label text-kiln-deep">{s.eyebrow}</p>}
              {s.badge && (
                <span className="mb-4 inline-flex h-8 items-center self-start rounded-pill bg-kiln-deep px-4 text-[14px] font-semibold leading-5 text-surface">
                  {s.badge}
                </span>
              )}
              {!s.badge && s.price && !s.from && percentOff(s.price, s.compareAt) !== null && (
                <span className="mb-4 self-start">
                  <SaleBadge percent={percentOff(s.price, s.compareAt)!} size="lg" />
                </span>
              )}
              <h2 className="line-clamp-3 text-balance t-display text-ink">{s.title}</h2>
              {s.body && <p className="mt-3 max-w-[420px] t-body-l text-graphite">{s.body}</p>}
              {s.price && <Price className="mt-4" size="l" from={!!s.from} price={s.price} compareAt={s.from ? null : s.compareAt} />}
              <Button href={s.href ?? `/products/${s.handle}`} block className="mt-6 sm:w-auto sm:self-start">
                {s.cta ?? "Shop now"}
              </Button>
            </div>
          </div>
        ))}
      </div>

      {many && (
        <div className="absolute inset-x-4 bottom-3 flex items-center justify-between md:inset-x-10 md:bottom-4 lg:inset-x-14">
          <div className="flex items-center rounded-pill bg-surface/90 px-1 backdrop-blur-sm">
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              disabled={reduced}
              aria-label={playing ? "Pause slideshow" : "Play slideshow"}
              className="grid size-11 place-items-center rounded-pill text-ink disabled:hidden"
            >
              {playing ? <Pause className="size-5" aria-hidden="true" /> : <Play className="size-5" aria-hidden="true" />}
            </button>
            {slides.map((s, i) => (
              <button
                key={s.handle}
                type="button"
                onClick={() => goTo(i)}
                aria-label={`Show banner ${i + 1}: ${s.title}`}
                aria-current={i === index}
                className="grid h-11 w-6 place-items-center"
              >
                <span className={cn("h-1.5 rounded-pill transition-all duration-300", i === index ? "w-6 bg-kiln" : "w-1.5 bg-graphite/40")} />
              </button>
            ))}
          </div>
          <div className="hidden gap-2 md:flex">
            <button type="button" className={control} disabled={index === 0} aria-label="Previous banner" onClick={() => goTo(index - 1)}>
              <ArrowLeft className="size-5" aria-hidden="true" />
            </button>
            <button type="button" className={control} disabled={index === slides.length - 1} aria-label="Next banner" onClick={() => goTo(index + 1)}>
              <ArrowRight className="size-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
