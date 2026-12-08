import { businessEnquiryMessage, printFileEnquiryMessage, drawerEnquiryMessage, generalEnquiryMessage, personalisedEnquiryMessage } from "@/lib/whatsapp";

/*
  Custom orders content. WhatsApp-first: the shopper messages us, we reply with a
  quote, and nothing is paid before the quote is approved.
  Draft wording. Pricing, lead time, minimum quantities and delivery beyond the
  delivery area are open business decisions, so this copy makes no promises
  about them.
*/

export const customSteps = [
  { title: "Message us", text: "Tell us on WhatsApp what you want printed." },
  { title: "Share the details", text: "Send a photo or sketch, a rough size and your city." },
  { title: "Get a quote", text: "We reply with a price and timing before you pay." },
  { title: "Approve and pay", text: "Once you approve the quote, we start printing." },
];

export const customOptions = [
  {
    id: "printfile",
    title: "Print my file",
    text: "Have a 3D file or a picture ready? Send it to us. We print a 3D file exactly as it is, and turn a picture into a 3D design first.",
    icon: "printfile",
    message: printFileEnquiryMessage,
    cta: "Send your file on WhatsApp",
  },
  {
    id: "drawers",
    title: "Custom-fit drawers",
    text: "Organisers made to the exact inside size of your drawer, so everything has a place.",
    icon: "drawer",
    message: drawerEnquiryMessage,
    cta: "Ask about drawers",
  },
  {
    id: "personalised",
    title: "Personalisation",
    text: "A name, a date, a logo or a short message on a print, for yourself or as a gift.",
    icon: "personalise",
    message: personalisedEnquiryMessage,
    cta: "Ask about personalising",
  },
  {
    id: "business",
    title: "Business orders",
    text: "Branded desk items, gifts and repeat orders for your team or your customers.",
    icon: "business",
    message: businessEnquiryMessage,
    cta: "Ask about business orders",
  },
  {
    id: "other",
    title: "Something else",
    text: "Have a different idea? Describe it, and we will tell you if we can make it and what it would cost.",
    icon: "other",
    message: generalEnquiryMessage,
    cta: "Tell us your idea",
  },
] as const;

export const customFaq = [
  {
    id: "file",
    title: "I have my own 3D file or a picture. Can you print it?",
    content: "Yes. Choose \"Print my file\" and upload an STL, 3MF, OBJ or STEP file, or a JPG or PNG picture, up to 100 MB. We check it, and send you a price and timing before you pay anything. A 3D file is printed exactly as it is. A picture or logo is first turned into a 3D design, so tell us what you want made. Please upload only files you made or have the right to print.",
  },
  {
    id: "price",
    title: "How much will it cost?",
    content: "It depends on the size, the shape and how many you need. We send you a price before you pay anything.",
  },
  {
    id: "time",
    title: "How long does it take?",
    content: "We confirm the timing in your quote, once we know the size and quantity.",
  },
  {
    id: "other",
    title: "Can you make something that is not listed?",
    content: "Choose \"Something else\" and describe your idea, with a photo or sketch if you have one. We look at it and tell you if we can make it, and the price, before you pay anything.",
  },
  {
    id: "area",
    title: "Where do you deliver?",
    content: "Message us your pincode and we will confirm delivery to your area.",
  },
  {
    id: "approve",
    title: "What if I do not like the quote?",
    content: "Nothing is printed or charged until you approve the quote. You can say no at any point before that.",
  },
];

/** Three short steps for the page sidebar. Icons, not numbers, so they do not clash with the form's own steps. */
export const nextSteps = [
  { icon: "send", title: "Tell us what you need", text: "A short form. It takes about two minutes." },
  { icon: "quote", title: "We send a quote", text: "A price and timing, by phone or WhatsApp." },
  { icon: "approve", title: "You approve, then pay", text: "We start printing only after you say yes." },
] as const;
