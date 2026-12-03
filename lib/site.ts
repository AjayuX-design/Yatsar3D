/** Absolute address of this site, for links inside WhatsApp messages. */
export function siteUrl() {
  const set = process.env.SITE_URL?.trim().replace(/\/+$/, "");
  if (set) return set;
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL ?? process.env.VERCEL_URL;
  return vercel ? `https://${vercel}` : "http://localhost:3000";
}

/**
 * One switch for search engines. Until ALLOW_INDEXING=true is set, every page says noindex
 * (pages that set their own robots keep it). Set it on Vercel when the shop is ready to launch.
 */
export const indexingOn = () => process.env.ALLOW_INDEXING === "true";

/** Christmas decoration (a Santa hat on the logo). Set NEXT_PUBLIC_CHRISTMAS=true to show it, remove it to hide it. */
export const christmasOn = () => process.env.NEXT_PUBLIC_CHRISTMAS === "true";

/**
 * The Christmas sale banner on the home page. Shown only while NEXT_PUBLIC_CHRISTMAS=true.
 * To change the wording later (for example "End of the Season Sale Started"), edit `headline`.
 * The banner never shows a discount that Shopify does not back with real compare-at prices.
 */
export const christmasBanner = {
  headline: "Christmas Season Sale Started",
  eyebrow: "Christmas Decor",
  image: "/banners/christmas-season.jpg",
  imageAlt: "Knitted-look reindeer, a green swirl Christmas tree, a white star, a red snowflake bauble and Santa, 3D printed Christmas decor",
  cta: "Shop Christmas Decor",
  href: "/collections/christmas",
  /** Three product banners after the main one, in this order, when they exist in the Christmas collection. */
  productHandles: ["knitted-look-christmas-tree", "knitted-look-santa-claus", "editable-christmas-bauble"],
};
