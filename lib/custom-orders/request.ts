/*
  Custom order requests: validation, request numbers and the email text.
  Pure, so it can be checked without a network. Everything a shopper types is
  treated as untrusted: trimmed, length-limited, and escaped before it goes into
  an email.
*/

export const REQUEST_TYPES = [
  { key: "printfile", label: "Print my file" },
  { key: "drawers", label: "Custom-fit drawers" },
  { key: "personalised", label: "Personalisation" },
  { key: "business", label: "Business order" },
  { key: "other", label: "Something else" },
] as const;

export type RequestType = (typeof REQUEST_TYPES)[number]["key"];

export type RequestFields = {
  type: RequestType;
  name: string;
  phone: string;
  email: string;
  city: string;
  details: string;
  size: string;
  quantity: string;
  /** Print-file requests only. */
  colour: string;
  fileUrl: string;
  fileName: string;
  consent: string;
};

export type FieldErrors = Partial<Record<keyof RequestFields, string>>;

/** Print files go straight to file storage from the browser, so they can be large. */
export const PRINT_FILE_EXTENSIONS = [".stl", ".3mf", ".obj", ".step", ".stp", ".jpg", ".jpeg", ".png"] as const;
export const MAX_PRINT_FILE_BYTES = 100 * 1024 * 1024;
export const PRINT_COLOURS = ["White", "Black", "Grey", "Red", "Green", "Blue", "Other (tell us below)"] as const;

/** A picture or logo, not a 3D file. It has to be turned into a 3D design first. */
export const isImageFileName = (name: string) => /\.(jpe?g|png)$/i.test(name);

export const isPrintFileName = (name: string) => PRINT_FILE_EXTENSIONS.some((e) => name.toLowerCase().endsWith(e));

/** True when file storage is set up. Without it the "Print my file" choice is not offered. */
export const isPrintFileUploadReady = (env: Record<string, string | undefined> = process.env) => !!env.BLOB_READ_WRITE_TOKEN;

/** Only links to our own file storage are accepted, so nobody can slip another link into the email. */
export const isOwnFileUrl = (url: string) => {
  try {
    const u = new URL(url);
    return u.protocol === "https:" && u.hostname.endsWith(".public.blob.vercel-storage.com") && u.pathname.startsWith("/print-files/");
  } catch {
    return false;
  }
};

export const MAX_PHOTOS = 3;
/** Each photo is shrunk in the browser before upload. This is the server's ceiling. */
export const MAX_PHOTO_BYTES = 1_300_000;
export const MAX_TOTAL_PHOTO_BYTES = 3_700_000;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Reads the raw form values into clean strings. Anything unexpected becomes empty. */
export function readFields(get: (name: string) => unknown): RequestFields {
  const type = REQUEST_TYPES.find((t) => t.key === get("type"))?.key ?? ("" as RequestType);
  return {
    type,
    name: text(get("name"), 80),
    phone: text(get("phone"), 20),
    email: text(get("email"), 120),
    city: text(get("city"), 80),
    details: text(get("details"), 2000),
    size: text(get("size"), 200),
    quantity: text(get("quantity"), 40),
    colour: text(get("colour"), 40),
    fileUrl: text(get("fileUrl"), 500),
    fileName: text(get("fileName"), 120),
    consent: get("consent") === "yes" ? "yes" : "",
  };
}

export function validateFields(f: RequestFields): FieldErrors {
  const e: FieldErrors = {};
  if (!f.type) e.type = "Choose what you need.";
  if (f.name.length < 2) e.name = "Enter your name.";
  const digits = f.phone.replace(/[\s()+-]/g, "");
  if (!/^\d{10,15}$/.test(digits)) e.phone = "Enter a phone number with 10 to 15 digits.";
  if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email)) e.email = "Check the email address.";
  if (f.city.length < 2) e.city = "Enter your city.";
  if (f.type === "printfile") {
    if (!isOwnFileUrl(f.fileUrl)) e.fileUrl = "Add your print file.";
    if (!f.colour) e.colour = "Choose a colour.";
    if (!f.consent) e.consent = "Please confirm this file is yours to print.";
    if (isImageFileName(f.fileName || f.fileUrl) && f.details.length < 10) e.details = "Tell us what you want made from this picture.";
  } else if (f.details.length < 10) e.details = "Tell us a little more, at least a sentence.";
  if (f.type === "drawers" && f.size.length < 3) e.size = "Add the inside size of the drawer.";
  return e;
}

// No 0, O, 1, I or L, so a number read out loud or copied by hand stays clear.
const ID_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

/** Short request number like YC-7K4M2. `random` gives bytes, so tests can pass fixed ones. */
export function newRequestId(random: (n: number) => Uint8Array) {
  const bytes = random(5);
  return "YC-" + Array.from(bytes, (b) => ID_ALPHABET[b % ID_ALPHABET.length]).join("");
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

const typeLabel = (t: RequestType) => REQUEST_TYPES.find((x) => x.key === t)?.label ?? t;

/** The phone number as digits for a wa.me link. A 10 digit Indian number gets 91 added. */
export const whatsappDigits = (phone: string) => {
  const d = phone.replace(/\D/g, "");
  return d.length === 10 ? `91${d}` : d;
};

export function buildEmail(id: string, f: RequestFields, photoCount: number) {
  const rows: Array<[string, string]> = [
    ["Request", id],
    ["Type", typeLabel(f.type)],
    ["Name", f.name],
    ["Phone", f.phone],
    ["Email", f.email || "Not given"],
    ["City", f.city],
    ["Quantity", f.quantity || "Not given"],
    ["Size", f.size || "Not given"],
    ["Photos", photoCount ? `${photoCount} attached` : "None"],
    ...(f.type === "printfile"
      ? ([
          ["Colour", f.colour],
          ["File", f.fileName || "Print file"],
          ["File link", f.fileUrl],
        ] as Array<[string, string]>)
      : []),
  ];
  const subject = `[${id}] ${typeLabel(f.type)} from ${f.name} (${f.city})`;
  const wa = `https://wa.me/${whatsappDigits(f.phone)}`;
  const html =
    `<div style="font-family:Arial,Helvetica,sans-serif;font-size:15px;color:#171717">` +
    `<h2 style="margin:0 0 12px">New custom order request ${escapeHtml(id)}</h2>` +
    `<table style="border-collapse:collapse">` +
    rows
      .map(
        ([k, v]) =>
          `<tr><td style="padding:4px 16px 4px 0;color:#5b5b5b">${escapeHtml(k)}</td><td style="padding:4px 0">${escapeHtml(v)}</td></tr>`,
      )
      .join("") +
    `</table>` +
    `<h3 style="margin:20px 0 6px">Details</h3>` +
    `<p style="white-space:pre-wrap;margin:0">${escapeHtml(f.details || "None")}</p>` +
    (f.type === "printfile" ? `<p style="margin:16px 0 0"><a href="${escapeHtml(f.fileUrl)}">Download the print file</a></p>` : "") +
    `<p style="margin:20px 0 0"><a href="${wa}">Reply on WhatsApp</a></p>` +
    `</div>`;
  const plain =
    `New custom order request ${id}\n\n` +
    rows.map(([k, v]) => `${k}: ${v}`).join("\n") +
    `\n\nDetails:\n${f.details || "None"}\n\nReply on WhatsApp: ${wa}\n`;
  return { subject, html, text: plain };
}

/** Looks at the first bytes, so a file called photo.jpg that is not an image is refused. */
export function imageKind(bytes: Uint8Array): "jpeg" | "png" | "webp" | null {
  if (bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpeg";
  if (bytes.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (
    bytes.length > 12 &&
    String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
    String.fromCharCode(...bytes.slice(8, 12)) === "WEBP"
  )
    return "webp";
  return null;
}

export type EmailConfig = {
  host: string;
  port: number;
  user: string;
  password: string;
  /** Where requests are delivered. */
  to: string;
  /** Hostinger only sends as the mailbox you log in with. */
  from: string;
};

/**
 * Reads the mailbox settings. SMTP_USER and SMTP_PASSWORD are the Hostinger
 * mailbox login. Missing settings keep the form hidden.
 */
export function readEmailConfig(
  env: Record<string, string | undefined>,
): { ok: true; config: EmailConfig } | { ok: false; missing: string[] } {
  const user = (env.SMTP_USER ?? "").trim();
  const password = env.SMTP_PASSWORD ?? "";
  const missing = [!user && "SMTP_USER", !password && "SMTP_PASSWORD"].filter((x): x is string => !!x);
  if (missing.length) return { ok: false, missing };
  const port = Number(env.SMTP_PORT) || 465;
  return {
    ok: true,
    config: {
      host: (env.SMTP_HOST ?? "").trim() || "smtp.hostinger.com",
      port,
      user,
      password,
      to: (env.CUSTOM_ORDER_TO_EMAIL ?? "").trim() || user,
      from: `Yatsar 3D <${user}>`,
    },
  };
}
