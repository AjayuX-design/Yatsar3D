"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Accordion, type AccordionItem } from "@/components/ui/Accordion";
import { Button } from "@/components/ui/Button";
import type { Status } from "@/components/ui/Chip";
import { percentOff } from "@/lib/format/discount";
import { Price } from "@/components/ui/Price";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { Check, Clock } from "@/components/ui/Icons";
import { Stars } from "@/components/reviews/Stars";
import { EnquiryCta } from "@/components/enquiry/EnquiryCta";
import { FulfilmentBox } from "@/components/product/FulfilmentBox";
import { ProductGallery } from "@/components/product/ProductGallery";
import { StickyBuyBar } from "@/components/product/StickyBuyBar";
import { VariantSelector } from "@/components/product/VariantSelector";
import { defaultSelection, findVariant } from "@/lib/product/select";
import { formatDays } from "@/lib/format/leadtime";
import { productEnquiryMessage } from "@/lib/whatsapp";
import { useCart } from "@/lib/cart/CartProvider";
import type { Rating } from "@/lib/reviews/types";
import type { Days, Product } from "@/lib/types";

type Store = {
  whatsappNumber?: string;
  deliveryAreaText: string;
  freeDeliveryText: string;
  defaultDeliveryDays?: Days;
  /** Absolute URL of this product, for the WhatsApp message. */
  productUrl: string;
};

type CartState = "idle" | "adding" | "added" | "failed";

/**
 * Everything on the product page that depends on the chosen variant.
 * Order follows the blueprint: gallery, title and price, variants, button,
 * fulfilment, specs, scale, included, description, accordions, custom card.
 */
export function ProductDetail({ product, store, rating }: { product: Product; store: Store; rating?: Rating }) {
  const [selection, setSelection] = useState(() => defaultSelection(product));
  const [qty, setQty] = useState(1);
  const [cart, setCart] = useState<CartState>("idle");
  const [stickyVisible, setStickyVisible] = useState(false);
  const { add: addLine, openCart, open: cartOpen, error: cartError } = useCart();
  const buyButton = useRef<HTMLDivElement>(null);

  const variant = findVariant(product, selection);
  const canBuy = !!variant?.availableForSale;
  const maxQty = product.fulfilment === "ready_stock" ? variant?.quantityAvailable : undefined;

  // Show the sticky bar once the main button has scrolled above the screen.
  // A scroll listener, not IntersectionObserver, so a jump past the button
  // (anchor link, fast flick) is still caught.
  useEffect(() => {
    const el = buyButton.current;
    if (!el) return;
    const update = () => {
      const buttonAbove = el.getBoundingClientRect().bottom < 0;
      // Step aside once the footer comes into view, so the bar never covers it.
      const footer = document.querySelector("footer");
      const atFooter = !!footer && footer.getBoundingClientRect().top < window.innerHeight - 72;
      setStickyVisible(buttonAbove && !atFooter);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  // Keep quantity inside stock when the variant changes.
  const qtyShown = maxQty ? Math.min(qty, maxQty) : qty;

  // Adds the line, then opens the cart. The cart is a sample client cart for now;
  // it will call cartLinesAdd on Shopify.
  const addToCart = async () => {
    if (!variant || cart === "adding" || cart === "added") return;
    setCart("adding");
    const ok = await addLine(product, variant, qtyShown);
    if (!ok) return setCart("failed"); // stays until the shopper tries again
    setCart("added");
    openCart();
    setTimeout(() => setCart("idle"), 1500);
  };

  const status: Status = !canBuy
    ? "sold-out"
    : product.fulfilment === "made_to_order"
      ? "made-to-order"
      : "ready";

  const variantLabel = product.options.length ? variant?.title : undefined;
  const addLabel = !canBuy ? "Sold out" : cart === "adding" ? "Adding" : cart === "added" ? "Added" : "Add to cart";
  const addButton = (block: boolean, className?: string) => (
    <Button
      block={block}
      className={className}
      disabled={!canBuy}
      loading={cart === "adding"}
      icon={cart === "added" ? <Check className="size-5" aria-hidden="true" /> : undefined}
      onClick={addToCart}
    >
      {addLabel}
    </Button>
  );

  const price = variant ? (
    <Price size="l" saving="line" price={variant.price} compareAt={variant.compareAt} />
  ) : null;

  const d = product.dimensions;
  const size = d?.lengthMm && d.widthMm && d.heightMm ? `${d.lengthMm} × ${d.widthMm} × ${d.heightMm} mm` : null;
  const delivery = product.deliveryDays ?? store.defaultDeliveryDays;
  const production = variant?.productionDays ?? product.productionDays;
  const weight = variant?.weightG ?? product.weightG;
  // Description: a short intro, then the key facts as bullets (size, weight, finish, what is in the box).
  const facts: [string, string][] = [
    ["Size", size ?? ""],
    ["Weight", weight ? `${weight} g` : ""],
    ["Colour", product.colour ?? ""],
    ["In the box", product.included.join(", ")],
    ["Not included", product.notIncluded.join(", ")],
  ].filter(([, v]) => v) as [string, string][];

  const accordionItems: AccordionItem[] = [
    {
      id: "about",
      title: "Description",
      content: (
        <div className="space-y-4">
          <div className="space-y-3">
            {product.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          {facts.length > 0 && (
            <ul className="list-disc space-y-2 pl-5 marker:text-graphite">
              {facts.map(([k, v]) => (
                <li key={k}>
                  <span className="font-medium text-ink">{k}:</span> {v}
                </li>
              ))}
            </ul>
          )}
        </div>
      ),
    },
    {
      id: "care",
      title: "Care and print finish",
      content: (
        <div className="space-y-3">
          <p>{product.careNote ?? "Wipe with a dry or slightly damp cloth. Keep away from direct sunlight and heat."}</p>
          <p>
            {product.printNote ??
              "Fine layer lines are part of a printed surface. Small variations between prints are normal."}
          </p>
        </div>
      ),
    },
    {
      id: "delivery",
      // Draft wording. Final delivery and returns policy is a pending business decision.
      title: "Delivery and returns",
      content: (
        <div className="space-y-3">
          <p>
            {product.fulfilment === "ready_stock" ? "Ships in" : "Printed to order in"}{" "}
            {production ? formatDays(production) : "a few days"}.
            {delivery && ` Delivery takes ${formatDays(delivery)} after dispatch.`}
          </p>
          <p>
            {store.deliveryAreaText} {store.freeDeliveryText} Below that, any charge is shown at checkout.
          </p>
          <p>
            Returns: if your item arrives damaged or is not what you ordered, message us on WhatsApp within 48
            hours with photos. We will replace it or refund you.
          </p>
          {product.customAvailable && <p>Custom orders are made for you and cannot be returned.</p>}
          <p>
            <Link href="/policies/shipping" className="font-medium text-ink underline underline-offset-[3px]">
              Shipping policy
            </Link>
            {" and "}
            <Link href="/policies/returns" className="font-medium text-ink underline underline-offset-[3px]">
              returns policy
            </Link>
          </p>
        </div>
      ),
    },
  ];

  return (
    <>
      <div className="md:grid md:grid-cols-2 md:items-start md:gap-8 lg:gap-12 xl:gap-16">
        <div>
          <div className="md:sticky md:top-[113px] lg:top-[129px]">
            <ProductGallery images={product.images} focusSrc={variant?.imageSrc} title={product.title} percent={canBuy && variant ? percentOff(variant.price, variant.compareAt) : null} status={status === "sold-out" ? status : undefined} />
          </div>
        </div>

        <div className="mt-6 space-y-6 md:mt-0 lg:space-y-8">
          <header>
            <h1 className="t-h1 text-ink [overflow-wrap:anywhere]">{product.title}</h1>
            {rating && rating.count > 0 && (
              <a href="#reviews" className="-mb-1 mt-2 inline-flex min-h-11 items-center gap-2 t-small text-ink">
                <Stars value={rating.average} />
                <span className="underline underline-offset-[3px] [font-variant-numeric:tabular-nums]">
                  {rating.average.toFixed(1)} ({rating.count} {rating.count === 1 ? "review" : "reviews"})
                </span>
              </a>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
              {price}
            </div>
            {status === "made-to-order" && (
              <div className="mt-4 flex items-start gap-3 rounded-card border border-amber-dot/30 bg-amber-tint p-3">
                <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-pill bg-surface text-amber-text">
                  <Clock className="size-5" />
                </span>
                <p className="t-small text-amber-text">
                  <span className="block font-semibold">Made to order</span>
                  Printed fresh after you order{production ? `, ready in ${formatDays(production)}` : ""}.
                </p>
              </div>
            )}
          </header>

          {/* One soft panel groups everything used to buy: options, quantity, button. */}
          <div className="-mt-2 space-y-5 rounded-card bg-mist/70 p-4 lg:p-5">
            <VariantSelector product={product} selection={selection} onChange={setSelection} />

            <div ref={buyButton} className="flex flex-col gap-4 sm:flex-row sm:items-center">
              {canBuy && (
                <QuantityStepper
                  className="self-start sm:self-auto"
                  value={qtyShown}
                  onChange={setQty}
                  max={maxQty}
                />
              )}
              <div className="flex-1">{addButton(true)}</div>
            </div>
            {cart === "failed" && (
              <p role="alert" className="t-small text-error">
                {cartError ?? "We could not add this to your cart. Please try again."}
              </p>
            )}
            {variant && !canBuy && (
              <p className="t-small text-graphite">
                This option is not available right now.
                {product.customAvailable && " You can ask us about a custom one below."}
              </p>
            )}
          </div>

          <FulfilmentBox
            fulfilment={product.fulfilment}
            productionDays={variant?.productionDays ?? product.productionDays}
            deliveryDays={product.deliveryDays}
            defaultDeliveryDays={store.defaultDeliveryDays}
            whatsappNumber={store.whatsappNumber}
          />

          <Accordion items={accordionItems} defaultOpenId="about" single={false} />
        </div>
      </div>

      <div className="mt-12 space-y-16 lg:mx-auto lg:max-w-[960px]">
        {product.customAvailable && (
          <EnquiryCta
            variant="card"
            number={store.whatsappNumber}
            message={productEnquiryMessage({
              title: product.title,
              variant: variantLabel,
              url: store.productUrl,
            })}
          />
        )}
      </div>

      <StickyBuyBar
        // Hidden while the cart is open, and when there is nothing to buy.
        visible={stickyVisible && canBuy && !cartOpen}
        price={variant && <Price price={variant.price} compareAt={variant.compareAt} />}
        summary={cart === "failed" ? "Could not add. Please try again." : variantLabel}
      >
        {addButton(false, "h-11 px-5")}
      </StickyBuyBar>
    </>
  );
}
