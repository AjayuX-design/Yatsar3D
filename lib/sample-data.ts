import type { Money } from "@/lib/format/money";

/*
  SAMPLE DATA ONLY. Used by the foundations preview.
  Nothing here is real. Prices, numbers and wording are placeholders and
  will be replaced by Shopify data and approved copy before launch.
*/

export const sampleStore = {
  // Placeholder. The real number is still an open decision.
  whatsappNumber: "919247955115",
  deliveryAreaText: "Message us your pincode and we will confirm delivery before you order.",
  // Confirmed by the shop. Must match the free shipping rate set in Shopify (minimum order price).
  freeDeliveryText: "Free delivery on orders above ₹1,500.",
  // The same minimum, as a number, for the cart progress bar.
  freeDeliveryMin: 1500,
  // Placeholder wording. Shown only when there is a useful message.
  announcementText: "Free delivery above ₹1,500. Custom quotes on WhatsApp.",
  responseHours: "We reply between 10 am and 10 pm.",
  // Customer email addresses shown in the footer.
  ordersEmail: "orders@yatsar3d.com",
  helpEmail: "hello@yatsar3d.com",
  mixedCartNote:
    "Your cart has ready to ship and made to order items. Made to order items take longer, so check the timing on each product.",
  // Placeholder. The real value is Shopify's checkoutUrl for the cart.
  checkoutUrl: "#checkout-handoff",
  // City shown at the bottom of the footer. Add GST details here when registered. Empty hides the line.
  businessLine: "Hyderabad, Telangana",
};

// SAMPLE discount codes for testing the cart. The real ones live in Shopify.
export const sampleDiscountCodes: Record<string, number> = { WELCOME10: 10 };

export const inr = (amount: string): Money => ({ amount, currencyCode: "INR" });

export const samplePrices = {
  regular: inr("1299"),
  compareAt: inr("1599"),
  withPaise: inr("849.5"),
  large: inr("125000"),
};

export const sampleProduct = {
  title: "Sample product",
  variant: "Tougher, 18 cm",
  url: "https://example.com/products/sample-product",
};

export const sampleFaq = [
  {
    id: "material",
    title: "Material and care",
    body: "Placeholder text. Material, heat limits and cleaning notes will come from product data.",
  },
  {
    id: "finish",
    title: "About the print finish",
    body: "Placeholder text. Fine layer lines are part of a printed surface. Final wording is pending.",
  },
  {
    id: "delivery",
    title: "Delivery and returns",
    body: "Placeholder text. Final delivery and returns wording is pending business decisions.",
  },
];
