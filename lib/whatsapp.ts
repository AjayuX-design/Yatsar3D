// Builds wa.me links. Returns null when the number is missing or invalid,
// so every WhatsApp component can hide itself instead of breaking.
export function buildWhatsAppUrl(number: string | undefined, message: string) {
  const digits = (number ?? "").replace(/\D/g, "");
  if (digits.length < 10) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

// Message templates from the spec (section H). Blanks are for the buyer to fill.
export const generalEnquiryMessage =
  "Hi Yatsar 3D, I'd like a custom print. Idea: __ Size: __ Colour or material: __ Quantity: __ City: __";

export function productEnquiryMessage(p: {
  title: string;
  variant?: string;
  url: string;
}) {
  const named = p.variant ? `${p.title} (${p.variant})` : p.title;
  return `Hi Yatsar 3D, I'd like a custom version of ${named}. Link: ${p.url}. Size: __ Colour: __ Quantity: __ City: __`;
}

// Custom order messages. Blanks are for the buyer to fill.
export const printFileEnquiryMessage =
  "Hi Yatsar 3D, I have a 3D print file I'd like printed. I'll send the file here. Colour: __ Quantity: __ City: __";

export const drawerEnquiryMessage =
  "Hi Yatsar 3D, I'd like a custom-fit drawer organiser. Inside size (length x width x depth in mm): __ What it will hold: __ Colour: __ Quantity: __ City: __";

export const personalisedEnquiryMessage =
  "Hi Yatsar 3D, I'd like a personalised print. Product: __ Name, text or logo: __ Colour: __ Quantity: __ City: __";

export const businessEnquiryMessage =
  "Hi Yatsar 3D, I'd like to enquire about a business order. Company: __ What we need: __ Quantity: __ Needed by: __ City: __";

export const trackOrderMessage =
  "Hi Yatsar 3D, I'd like an update on my order. Order number: __ Name: __";

export const orderHelpMessage = (orderName: string) =>
  `Hi Yatsar 3D, I need help with order ${orderName}. My question: __`;
