import type { Metadata } from "next";
import Link from "next/link";
import { ProductCard } from "@/components/product/ProductCard";
import { StatePanel } from "@/components/ui/StatePanel";
import { CUSTOM_ORDERS_HANDLE, categoryHref, categoryImage } from "@/lib/categories";
import { getCollection, getNavCollections, getProducts } from "@/lib/data";
import { Suspense } from "react";
import { CategoryIcon } from "@/components/collection/CategoryIcon";
import { ArrowRight } from "@/components/ui/Icons";
import { Button } from "@/components/ui/Button";
import { ImagePlaceholder } from "@/components/ui/ImagePlaceholder";
import { HeroCarousel, type HeroSlide } from "@/components/home/HeroCarousel";
import { christmasBanner, christmasOn, siteUrl } from "@/lib/site";
import { percentOff } from "@/lib/format/discount";
import { sampleStore } from "@/lib/sample-data";

// Search appearance: brand name first, so a search for "Yatsar 3D" shows this page. Christmas wording only while the switch is on.
const brandDescription =
  "Yatsar 3D is a Hyderabad 3D-printing studio. Shop 3D-printed desk stands, home organisers, storage boxes and gifts, or order a custom print made for you. Delivery across India, free above ₹999.";
export const metadata: Metadata = {
  title: {
    absolute: christmasOn()
      ? "Yatsar 3D | 3D-Printed Christmas Decor, Gifts and Home Products"
      : "Yatsar 3D | 3D-Printed Products for Your Desk, Home and Gifts",
  },
  description: christmasOn()
    ? "Yatsar 3D, Hyderabad. Shop 3D-printed Christmas decor: knitted-look trees, Santa and personalised baubles, plus desk and home products. Free delivery above ₹999."
    : brandDescription,
  alternates: { canonical: "/" },
  openGraph: { url: "/", title: "Yatsar 3D | 3D-Printed Products Made in Hyderabad", description: brandDescription },
};

/** Tells Google who the business is and that the site has search. */
function homeJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${url}/#organization`,
        name: "Yatsar 3D",
        alternateName: ["Yatsar3D", "Yatsar 3D Printing"],
        url,
        logo: `${url}/brand/yatsar3d-profile-white-2000.png`,
        description: brandDescription,
        slogan: "From idea to reality, 3D printed.",
        email: sampleStore.helpEmail,
        areaServed: { "@type": "Country", name: "India" },
        address: { "@type": "PostalAddress", addressLocality: "Hyderabad", addressRegion: "Telangana", addressCountry: "IN" },
        contactPoint: [
          { "@type": "ContactPoint", contactType: "customer support", email: sampleStore.helpEmail, areaServed: "IN" },
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${url}/#website`,
        url,
        name: "Yatsar 3D",
        inLanguage: "en-IN",
        publisher: { "@id": `${url}/#organization` },
        potentialAction: { "@type": "SearchAction", target: `${url}/search?q={search_term_string}`, "query-input": "required name=search_term_string" },
      },
    ],
  };
}

const section = "mt-16 lg:mt-24";

/**
 * Sections: hero (product banners), categories, featured products, delivery area, custom-print steps.
 * The fact strip was removed until delivery, payment and WhatsApp details are settled.
 * Optional sections (materials, maker note, FAQ preview) wait for their real content.
 */
export default function HomePage() {
  return (
    <main id="main" tabIndex={-1} className="outline-none mx-auto w-full max-w-[1200px] px-4 pt-4 md:px-6 lg:px-8 lg:pt-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd()).replace(/</g, "\\u003c") }} />
      {/* Hero: product banners */}
      <h1 className="sr-only">
        {christmasOn() ? "Yatsar 3D, 3D-printed Christmas decor and gifts for your home" : "Yatsar 3D, 3D-printed products for your desk and home"}
      </h1>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero />
      </Suspense>

      {/* Bundles: products tagged "bundle" in Shopify, else the first products */}
      <section className={section} aria-labelledby="featured">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="featured" className="t-h2 text-ink">
            Bundles and sets
          </h2>
          <Link href="/collections/all" className="inline-flex min-h-11 items-center t-label text-kiln-deep underline underline-offset-[3px] hover:no-underline">
            View all
          </Link>
        </div>
        <Suspense fallback={<FeaturedSkeleton />}>
          <Featured />
        </Suspense>
      </section>

      {/* Shop by category */}
      <Suspense fallback={<CategoriesSkeleton />}>
        <Categories />
      </Suspense>

      {/* Custom orders: one slim banner */}
      <section className={`${section} flex flex-col gap-4 rounded-card bg-mist p-6 md:flex-row md:items-center md:justify-between md:p-8`} aria-labelledby="custom">
        <div>
          <h2 id="custom" className="t-h3 text-ink">
            Want something made just for you?
          </h2>
          <p className="mt-1 t-body text-graphite">Tell us your idea. We send a price before you pay.</p>
        </div>
        <Button href="/custom-print" className="md:shrink-0">
          Get a quote
        </Button>
      </section>
    </main>
  );
}

/** Shop by category: one tile per category. */
async function Categories() {
  const found = await getNavCollections();
  // Count products in each category from Shopify. Each default category has its own cover image.
  const counted = await Promise.all(
    found.map(async (c) => {
      const r = await getCollection(c.handle);
      const products = r.state === "ok" && r.data ? r.data.products : [];
      const cover = categoryImage(c.handle);
      return { ...c, count: products.length, image: cover ? { src: cover, onWhite: false } : products[0]?.images[0] };
    }),
  );
  const collections = counted;
  if (!collections.length) return null;
  return (
    <section className={section} aria-labelledby="categories">
      <h2 id="categories" className="t-h2 text-ink">
        Shop by category
      </h2>
      <ul className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:gap-4 xl:grid-cols-6">
        {collections.map((c, i) => {
          const n = collections.length;
          // On phones an odd last tile spans the full row. On tablets (3 columns) two sit under three.
          const span = n % 2 === 1 && i === n - 1 ? "col-span-2 md:col-span-1" : "";
          return (
            <li key={c.handle} className={span}>
              <Link href={categoryHref(c.handle)} className="group relative block h-[160px] overflow-hidden rounded-card bg-mist outline-offset-4 transition-[transform,box-shadow] duration-200 ease-out md:h-[200px] lg:h-[200px] [@media(hover:hover)]:hover:-translate-y-0.5 [@media(hover:hover)]:hover:shadow-lift">
                <span className="absolute inset-0 transition-transform duration-300 ease-out [@media(hover:hover)]:group-hover:scale-[1.03]">
                  <ImagePlaceholder src={c.image?.src} alt="" label="" sizes="(min-width: 1024px) 560px, 100vw" onWhite={c.image?.onWhite} />
                </span>
                {!c.image?.src && (
                  <span aria-hidden="true" className="absolute inset-0 grid place-items-center text-graphite">
                    <CategoryIcon handle={c.handle} title={c.title} className="size-10" />
                  </span>
                )}
                {/* Dark fade at the bottom so the white name always reads, whatever the photo. */}
                <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/5 bg-linear-to-t from-ink/85 via-ink/35 to-transparent" />
                <span className="absolute inset-x-3 bottom-3 flex items-end justify-between gap-2 sm:inset-x-4 sm:bottom-4 sm:gap-3">
                  <span>
                    <span className="block font-heading text-[17px] font-semibold leading-5 text-surface sm:text-[18px] sm:leading-6">{c.title}</span>
                    <span className="mt-0.5 block t-small text-surface/90 [font-variant-numeric:tabular-nums]">
                      {c.handle === CUSTOM_ORDERS_HANDLE
                        ? "Get a quote"
                        : c.count === 0
                          ? "Coming soon"
                          : `${c.count} ${c.count === 1 ? "product" : "products"}`}
                    </span>
                  </span>
                  <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-pill bg-surface text-ink sm:size-9 transition-transform duration-150 group-hover:translate-x-0.5">
                    <ArrowRight className="size-5" />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Up to four product banners, from products that have a photo. */
/** "Knitted-Look Santa Claus - Christmas Table Decor (4 cm)" becomes "Knitted-Look Santa Claus". */
const bannerName = (title: string) => title.split(" - ")[0].replace(/\s*\([^)]*\)/g, "").trim();

/** Christmas: one sale banner, then three Christmas products. Falls back to the usual banner if the collection is empty. */
async function ChristmasHero() {
  const [col, all] = await Promise.all([getCollection("christmas"), getProducts(8)]);
  const pool = col.state === "ok" && col.data ? col.data.products : [];
  const withPhoto = (list: typeof pool) => list.filter((p) => p.images[0]?.src);
  const picked = christmasBanner.productHandles
    .map((h) => pool.find((p) => p.handle === h))
    .filter((p): p is (typeof pool)[number] => !!p && !!p.images[0]?.src);
  // Not enough named ones: top up from the Christmas collection, then from the whole shop.
  const extra = [...withPhoto(pool), ...(all.state === "ok" ? withPhoto(all.data) : [])].filter((p) => !picked.some((q) => q.handle === p.handle));
  const products = [...picked, ...extra].slice(0, 2);
  // "Up to N% off" uses the biggest real saving across the collection. No saving, no badge.
  const best = Math.max(0, ...pool.flatMap((p) => p.variants.map((v) => percentOff(v.price, v.compareAt) ?? 0)));
  const slides: HeroSlide[] = [
    {
      handle: "christmas-season",
      title: christmasBanner.headline,
      eyebrow: christmasBanner.eyebrow,
      body: `Trees, ornaments and festive pieces for your home. Free delivery above ₹${sampleStore.freeDeliveryMin}.`,
      badge: best >= 1 ? `Up to ${best}% off` : undefined,
      href: christmasBanner.href,
      cta: christmasBanner.cta,
      // Colour taken from the photo itself, and the photo fades into it, so there is no seam.
      tint: "bg-[#ecdfc9]",
      image: { src: christmasBanner.image, alt: christmasBanner.imageAlt, fill: true, fade: "edge" },
    },
    ...products.map((p): HeroSlide => {
      const live = p.variants.filter((v) => v.availableForSale);
      const variants = [...(live.length ? live : p.variants)].sort((a, b) => Number(a.price.amount) - Number(b.price.amount));
      const prices = variants.map((v) => v.price);
      const img = p.images[0];
      return {
        handle: p.handle,
        // Name only: no size or "- Table Decor (6 cm)" tail on a banner.
        title: bannerName(p.title),
        eyebrow: "Christmas Decor",
        tint: "bg-[#f4f3ef]",
        price: prices[0],
        compareAt: variants[0].compareAt,
        from: Number(prices[prices.length - 1].amount) > Number(prices[0].amount),
        image: { src: img.src!, alt: img.alt, fade: "x" },
      };
    }),
  ];
  return <HeroCarousel slides={slides} />;
}

async function Hero() {
  if (christmasOn()) return <ChristmasHero />;
  const r = await getProducts(8);
  const slides: HeroSlide[] = r.state === "ok" ? r.data.filter((p) => p.images[0]?.src).slice(0, 4).map((p) => {
    const live = p.variants.filter((v) => v.availableForSale);
    const variants = [...(live.length ? live : p.variants)].sort((a, b) => Number(a.price.amount) - Number(b.price.amount));
    const prices = variants.map((v) => v.price);
    const img = p.images[0];
    return {
      handle: p.handle,
      title: p.title,
      price: prices[0],
      compareAt: variants[0].compareAt,
      from: Number(prices[prices.length - 1].amount) > Number(prices[0].amount),
      // Product photos sit on white. Blending them into the banner colour leaves only the product.
      image: { src: img.src!, alt: img.alt, onWhite: true },
    };
  }) : [];
  if (slides.length === 0) {
    return (
      <section className="grid min-h-[320px] place-items-center rounded-card bg-mist px-6 py-12 text-center">
        <div>
          <p className="t-display text-ink">Yatsar 3D</p>
          <p className="mt-3 t-body-l text-graphite">3D-printed products for your desk and home.</p>
          <Button href="/custom-print" className="mt-6">Ask for a custom print</Button>
        </div>
      </section>
    );
  }
  // One product, big. No cycling banners: they hide products behind arrows.
  return <HeroCarousel slides={slides.slice(0, 1)} />;
}

function HeroSkeleton() {
  return <div aria-busy="true" aria-label="Loading featured products" className="aspect-[5/4] rounded-card bg-mist md:aspect-auto md:min-h-[440px] lg:min-h-[480px]" />;
}

/** Four products from the store. Loading, empty and error states included. */
async function Featured() {
  const bundles = await getProducts(4, "tag:bundle");
  const r = bundles.state === "ok" && bundles.data.length > 0 ? bundles : await getProducts(4);
  if (r.state === "error") {
    return (
      <StatePanel tone="error" title="Products could not be loaded" className="mt-6" action={<Button href="/" variant="secondary">Try again</Button>}>
        {r.message}
      </StatePanel>
    );
  }
  if (r.data.length === 0) {
    return (
      <StatePanel title="Products are coming soon" className="mt-6">
        Our first prints are being added. Ask us on WhatsApp if you want something made.
      </StatePanel>
    );
  }
  return (
    <div className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-6 lg:gap-y-10">
      {r.data.map((p, i) => (
        <ProductCard key={p.handle} product={p} priority={i < 2} compact />
      ))}
    </div>
  );
}

/** Same size as the real tiles, so the page below does not jump when they arrive. */
function CategoriesSkeleton() {
  return (
    <section className={section} aria-busy="true" aria-label="Loading categories">
      <div className="h-8 w-48 rounded-ctl bg-mist" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-[160px] rounded-card bg-mist md:h-[200px] ${i === 4 ? "col-span-2 md:col-span-1" : ""}`} />
        ))}
      </div>
    </section>
  );
}

function FeaturedSkeleton() {
  return (
    <div aria-busy="true" aria-label="Loading products" className="mt-6 grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 lg:gap-x-6">
      {[0, 1, 2, 3].map((i) => (
        <div key={i}>
          <div className="aspect-square rounded-card bg-mist" />
          <div className="mt-3 h-4 w-3/4 rounded-ctl bg-mist" />
          <div className="mt-2 h-4 w-1/3 rounded-ctl bg-mist" />
        </div>
      ))}
    </div>
  );
}
