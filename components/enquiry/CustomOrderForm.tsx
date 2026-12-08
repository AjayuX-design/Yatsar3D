"use client";

import { upload } from "@vercel/blob/client";
import { useActionState, useEffect, useId, useRef, useState } from "react";
import { submitCustomOrder, type CustomOrderState } from "@/app/(store)/custom-print/actions";
import { WhatsAppButton } from "@/components/enquiry/WhatsAppButton";
import { Button } from "@/components/ui/Button";
import { Archive, ArrowLeft, ArrowRight, Briefcase, Camera, Check, Copy, FileUp, Pencil, PenLine, Send, ShieldCheck, X, Lightbulb } from "@/components/ui/Icons";
import { cn } from "@/lib/cn";
import {
  MAX_PHOTOS,
  MAX_PHOTO_BYTES,
  MAX_PRINT_FILE_BYTES,
  PRINT_COLOURS,
  PRINT_FILE_EXTENSIONS,
  REQUEST_TYPES,
  isImageFileName,
  isPrintFileName,
  readFields,
  validateFields,
  type RequestType,
} from "@/lib/custom-orders/request";

const typeIcons: Record<RequestType, typeof Archive> = { printfile: FileUp, drawers: Archive, personalised: PenLine, business: Briefcase, other: Lightbulb };

type Photo = { file: File; url: string };

/**
 * Shrinks a photo in the browser so three of them fit in one request and the
 * email stays small. Phones take 4 to 12 MB photos; this makes them about 300 KB.
 */
async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  let scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
  for (const quality of [0.82, 0.7, 0.6, 0.5]) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", quality));
    if (blob && blob.size <= MAX_PHOTO_BYTES) {
      bitmap.close();
      return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
    }
    scale *= 0.8;
  }
  bitmap.close();
  throw new Error("too large");
}

const missingLabels: Record<string, string> = {
  type: "what you need",
  size: "the drawer size",
  details: "a few details",
  name: "your name",
  phone: "a phone number",
  city: "your city",
  email: "a valid email",
  fileUrl: "your print file",
  colour: "a colour",
  consent: "the file confirmation",
};

/** Which step each missing item belongs to. */
const stepOf: Record<string, 1 | 2 | 3> = { type: 1, size: 2, details: 2, name: 3, phone: 3, city: 3, email: 3, fileUrl: 2, colour: 2, consent: 2 };

const input =
  "h-12 w-full rounded-ctl border bg-surface px-3 text-[16px] text-ink placeholder:text-hint aria-[invalid=true]:border-error border-field";

const steps = [
  { n: 1, label: "Choose", title: "What do you need?", help: "Pick the closest one. Not on the list? Choose \"Something else\" and tell us your idea." },
  { n: 2, label: "Describe", title: "Tell us about it", help: "A few quick details so we can quote." },
  { n: 3, label: "Contact", title: "Where can we reach you?", help: "We reply with your quote. No payment now." },
] as const;

/** Words and colours for each choice, so each one is recognisable at a glance. */
const typeCopy: Record<RequestType, { short: string; example: string; detailsLabel: string; placeholder: string; tint: string }> = {
  printfile: {
    short: "Upload your 3D file or a picture. We print it for you.",
    example: "an STL or 3MF file, or a JPG or PNG picture or logo",
    detailsLabel: "Anything we should know?",
    placeholder: "For example: print it upright, or the size you need",
    tint: "bg-mist text-kiln-deep",
  },
  drawers: {
    short: "Made to your drawer's exact size",
    example: "a cutlery tray, a makeup drawer, a desk drawer",
    detailsLabel: "What will it hold?",
    placeholder: "For example: cutlery, three sections, matte black",
    tint: "bg-mist text-kiln-deep",
  },
  personalised: {
    short: "Names, dates, logos or messages",
    example: "a birthday magnet, a name plate, a wedding favour",
    detailsLabel: "What should we print, and on what?",
    placeholder: "For example: the name Asha on a fridge magnet, plum colour",
    tint: "bg-mist text-kiln-deep",
  },
  other: {
    short: "Any other idea you have",
    example: "a gift, a spare part, a model from a photo",
    detailsLabel: "What would you like us to make?",
    placeholder: "Describe your idea. Add the size and colour if you know them. A photo or sketch helps.",
    tint: "bg-mist text-kiln-deep",
  },
  business: {
    short: "Branded items and bulk orders",
    example: "desk items with your logo, staff gifts, shop displays",
    detailsLabel: "What do you need?",
    placeholder: "For example: 50 desk organisers with our logo",
    tint: "bg-mist text-kiln-deep",
  },
};

/** The red star that marks a required field. Read out as "required" by screen readers. */
function Star() {
  return (
    <>
      <span aria-hidden="true" className="text-error"> *</span>
      <span className="sr-only"> (required)</span>
    </>
  );
}

function Field({
  label,
  hint,
  error,
  optional,
  required,
  children,
  id,
}: {
  label: string;
  hint?: string;
  error?: string;
  optional?: boolean;
  required?: boolean;
  children: React.ReactNode;
  id: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 block t-label text-ink">
        {label}
        {required && <Star />}
        {optional && <span className="font-normal text-graphite"> (optional)</span>}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-2 t-small text-graphite">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-2 t-small text-error">
          {error}
        </p>
      )}
    </div>
  );
}


/** A simple drawer, with the three measurements marked in the same colours as the boxes beside it. */
function DrawerDiagram() {
  return (
    <svg viewBox="0 0 240 150" role="img" aria-label="A drawer seen from above and the front. Length runs left to right, width runs front to back, depth runs top to bottom." className="mx-auto w-full max-w-[220px]">
      <g fill="none" strokeLinejoin="round" strokeWidth="2" className="text-graphite" stroke="currentColor">
        <path d="M30 60h140v70H30z" />
        <path d="M30 60l40-30h140l-40 30" />
        <path d="M210 30v70l-40 30" />
      </g>
      {/* Length: along the front */}
      <path d="M30 142h140M30 138v8M170 138v8" strokeWidth="3" strokeLinecap="round" className="text-kiln-deep" stroke="currentColor" fill="none" />
      <text x="100" y="124" textAnchor="middle" fontSize="12" fontWeight="600" className="fill-kiln-deep">Length</text>
      {/* Depth: the height of the front */}
      <path d="M18 60v70M14 60h8M14 130h8" strokeWidth="3" strokeLinecap="round" className="text-slate" stroke="currentColor" fill="none" />
      <text x="50" y="99" textAnchor="middle" fontSize="12" fontWeight="600" className="fill-slate">Depth</text>
      {/* Width: front to back */}
      <path d="M176 56l40-30" strokeWidth="3" strokeLinecap="round" className="text-moss" stroke="currentColor" fill="none" />
      <text x="140" y="46" textAnchor="middle" fontSize="12" fontWeight="600" className="fill-moss">Width</text>
    </svg>
  );
}

/** Three segments that show where you are. Finished steps get a tick. */
function Progress({ step }: { step: number }) {
  return (
    <ol className="grid grid-cols-3 gap-2" aria-label="Progress">
      {steps.map((s) => {
        const done = s.n < step;
        const current = s.n === step;
        return (
          <li key={s.n} aria-current={current ? "step" : undefined}>
            <span className={cn("block h-1 rounded-pill transition-colors duration-200", done || current ? "bg-kiln" : "bg-line")} />
            <span className={cn("mt-2 flex items-center gap-2 t-caption", current ? "text-ink" : "text-graphite")}>
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 place-items-center rounded-pill text-[11px] font-semibold leading-none",
                  done || current ? "bg-kiln text-surface" : "bg-mist text-graphite",
                )}
              >
                {done ? <Check className="size-3" /> : s.n}
              </span>
              {s.label}
              <span className="sr-only">{done ? " (done)" : current ? " (current step)" : ""}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/** Remounts the form to start again, so a second request begins from a clean slate. */
export function CustomOrderForm({ whatsappNumber, fileUpload = false }: { whatsappNumber?: string; fileUpload?: boolean }) {
  const [round, setRound] = useState(0);
  return <CustomOrderFormInner key={round} whatsappNumber={whatsappNumber} fileUpload={fileUpload} onReset={() => setRound((r) => r + 1)} />;
}

type Sent = { typeLabel: string; size?: string; photos: number; city: string; phone: string; quantity?: string; file?: string; colour?: string };
type PrintFile = { name: string; url: string };

function CustomOrderFormInner({ whatsappNumber, fileUpload, onReset }: { whatsappNumber?: string; fileUpload: boolean; onReset: () => void }) {
  const uid = useId();
  const [sent, setSent] = useState<Sent | null>(null);
  const [copied, setCopied] = useState(false);
  const [state, action, pending] = useActionState<CustomOrderState, FormData>(submitCustomOrder, { status: "idle" });
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [photoNote, setPhotoNote] = useState<string | null>(null);
  const [type, setType] = useState<RequestType | "">("");
  const [printFile, setPrintFile] = useState<PrintFile | null>(null);
  const [uploading, setUploading] = useState<number | null>(null);
  const [fileNote, setFileNote] = useState<string | null>(null);
  const printInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [dims, setDims] = useState({ l: "", w: "", d: "" });
  const [unit, setUnit] = useState<"cm" | "mm" | "in">("cm");
  const sizeOk = [dims.l, dims.w, dims.d].every((v) => Number(v) > 0);
  const sizeText = `${dims.l} × ${dims.w} × ${dims.d} ${unit === "in" ? "inch" : unit}`;
  const [company, setCompany] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const successRef = useRef<HTMLDivElement>(null);
  const firstRender = useRef(true);
  const [missing, setMissing] = useState<string[]>(["type", "details", "name", "phone", "city"]);

  const err = state.status === "error" ? state.fieldErrors : undefined;
  const values = state.status === "error" ? state.values : undefined;
  const copy = type ? typeCopy[type] : null;
  const typeLabel = REQUEST_TYPES.find((t) => t.key === type)?.label;

  // What is still missing, in the order of the form.
  const check = () => {
    const form = formRef.current;
    if (!form) return;
    const data = new FormData(form);
    const errors = validateFields(readFields((n) => data.get(n)));
    const list: string[] = [];
    if (errors.type) list.push("type");
    if (type === "drawers" && !sizeOk) list.push("size");
    if (type === "printfile") {
      if (uploading !== null) list.push("fileUrl");
      else for (const k of ["fileUrl", "colour", "consent"] as const) if (errors[k]) list.push(k);
    }
    if (errors.details) list.push("details");
    for (const k of ["name", "phone", "city", "email"] as const) if (errors[k]) list.push(k);
    setMissing(list);
  };

  // The "Have a file?" banner links here with ?type=printfile, which opens that choice.
  useEffect(() => {
    if (fileUpload && new URLSearchParams(window.location.search).get("type") === "printfile") setType("printfile");
  }, [fileUpload]);

  useEffect(() => {
    check();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, type, dims, printFile, uploading]);

  // When the server sends back an error, jump to the first step that has a problem.
  // Done while drawing (React's pattern for state that follows other state), not in an effect.
  const [seenState, setSeenState] = useState(state);
  if (state !== seenState) {
    setSeenState(state);
    if (state.status === "error" && state.fieldErrors) {
      const e = state.fieldErrors;
      setStep(e.type ? 1 : e.details || e.size ? 2 : 3);
    }
  }

  // After each step change, move focus to the new step's heading so screen readers announce it.
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    document.getElementById(`${uid}-step-${step}`)?.focus();
  }, [step, uid]);

  useEffect(() => {
    if (state.status === "ok") successRef.current?.focus();
  }, [state.status]);

  useEffect(() => () => photos.forEach((p) => URL.revokeObjectURL(p.url)), [photos]);

  const addPhotos = async (list: FileList | null) => {
    if (!list?.length) return;
    setPhotoNote(null);
    const room = MAX_PHOTOS - photos.length;
    const chosen = Array.from(list).slice(0, room);
    if (list.length > room) setPhotoNote(`You can add up to ${MAX_PHOTOS} photos.`);
    const added: Photo[] = [];
    for (const f of chosen) {
      try {
        const small = await shrink(f);
        added.push({ file: small, url: URL.createObjectURL(small) });
      } catch {
        setPhotoNote("We could not read one of those photos. Try another, or send it to us on WhatsApp.");
      }
    }
    setPhotos((cur) => [...cur, ...added]);
    if (fileInput.current) fileInput.current.value = "";
  };

  const addPrintFile = async (list: FileList | null) => {
    const file = list?.[0];
    if (printInput.current) printInput.current.value = "";
    if (!file) return;
    setFileNote(null);
    if (!isPrintFileName(file.name)) return setFileNote(`Use a ${PRINT_FILE_EXTENSIONS.join(", ")} file.`);
    if (file.size > MAX_PRINT_FILE_BYTES) return setFileNote("That file is over 100 MB. Please send it to us on WhatsApp instead.");
    setUploading(0);
    try {
      const blob = await upload(`print-files/${file.name.replace(/[^\w.\-]+/g, "-")}`, file, {
        access: "public",
        handleUploadUrl: "/api/print-file",
        multipart: file.size > 8 * 1024 * 1024,
        onUploadProgress: (p) => setUploading(Math.round(p.percentage)),
      });
      setPrintFile({ name: file.name, url: blob.url });
    } catch {
      setFileNote("The upload did not finish. Check your connection and try again, or send the file on WhatsApp.");
    }
    setUploading(null);
  };

  if (state.status === "ok") {
    const rows: Array<[string, string]> = sent
      ? ([
          ["You asked for", sent.typeLabel],
          sent.size ? ["Drawer size", sent.size] : null,
          sent.quantity ? ["How many", sent.quantity] : null,
          sent.file ? ["Your file", sent.file] : null,
          sent.colour ? ["Colour", sent.colour] : null,
          sent.photos ? ["Photos", `${sent.photos} attached`] : null,
          ["City", sent.city],
          ["We will contact", sent.phone],
        ] as Array<[string, string] | null>).filter((r): r is [string, string] => !!r)
      : [];
    return (
      <div ref={successRef} tabIndex={-1} role="status" className="my-auto outline-none">
        <div className="flex items-center gap-4">
          <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-pill bg-moss-tint text-moss">
            <Check className="size-7" />
          </span>
          <div>
            <h2 className="t-h2 text-ink">Request received</h2>
            <p className="mt-1 t-body text-graphite">We will reply with a quote by phone or WhatsApp.</p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between gap-4 rounded-card bg-mist p-4 md:p-5">
          <div>
            <p className="t-caption text-graphite">Request number</p>
            <p className="mt-1 font-heading text-[28px] font-semibold leading-8 tracking-tight text-ink [font-variant-numeric:tabular-nums]">{state.id}</p>
          </div>
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard?.writeText(state.id).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              });
            }}
            className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-ctl border border-line bg-surface px-4 t-label text-ink hover:border-graphite/50"
          >
            {copied ? <Check className="size-4" aria-hidden="true" /> : <Copy className="size-4" aria-hidden="true" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>

        {rows.length > 0 && (
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {rows.map(([k, v]) => (
              <div key={k} className="flex items-baseline justify-between gap-6 py-3">
                <dt className="t-small text-graphite">{k}</dt>
                <dd className="text-right t-value text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}

        <p className="mt-6 flex gap-3 t-small text-graphite">
          <ShieldCheck className="mt-0.5 size-5 shrink-0 text-moss" aria-hidden="true" />
          You pay nothing until you approve the quote. Mention this number if you message us.
        </p>

        <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          <WhatsAppButton
            number={whatsappNumber}
            message={`Hi Yatsar 3D, I just sent custom order request ${state.id}. I'm messaging so you have my WhatsApp.`}
            label="Message us on WhatsApp"
            block={false}
          />
          <button type="button" onClick={onReset} className="inline-flex min-h-11 items-center px-2 t-label text-ink underline underline-offset-[3px]">
            Send another request
          </button>
        </div>
      </div>
    );
  }

  const here = missing.filter((k) => stepOf[k] === step);
  const canContinue = here.length === 0;
  const meta = steps[step - 1];

  return (
    <form
      ref={formRef}
      onInput={check}
      noValidate
      // Enter in a text box moves forward instead of sending the form early.
      onKeyDown={(e) => {
        if (e.key === "Enter" && step < 3 && (e.target as HTMLElement).tagName === "INPUT") {
          e.preventDefault();
          if (canContinue) setStep((s) => (s + 1) as 1 | 2 | 3);
        }
      }}
      action={(fd) => {
        setSent({
          typeLabel: typeLabel ?? "",
          size: type === "drawers" && sizeOk ? sizeText : undefined,
          quantity: String(fd.get("quantity") ?? "").trim() || undefined,
          photos: photos.length,
          file: type === "printfile" ? printFile?.name : undefined,
          colour: type === "printfile" ? String(fd.get("colour") ?? "") || undefined : undefined,
          city: String(fd.get("city") ?? "").trim(),
          phone: String(fd.get("phone") ?? "").trim(),
        });
        fd.delete("photos");
        photos.forEach((p) => fd.append("photos", p.file));
        // The three drawer boxes become one line of text, and a company name joins the details.
        if (type === "drawers" && sizeOk) fd.set("size", `${sizeText.replaceAll("×", "x")} (length x width x depth)`);
        if (type === "business" && company.trim()) fd.set("details", `Company: ${company.trim()}\n\n${String(fd.get("details") ?? "")}`);
        action(fd);
      }}
    >
      {/* Hidden trap field for bots. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label>
          Website
          <input type="text" name="website" tabIndex={-1} autoComplete="off" />
        </label>
      </div>

      <Progress step={step} />

      <p className="mt-8 t-label text-graphite [font-variant-numeric:tabular-nums]">Step {step} of 3</p>
      <h2 id={`${uid}-step-${step}`} tabIndex={-1} className="mt-1 t-h2 text-ink outline-none">
        {meta.title}
      </h2>
      <p className="mt-2 t-body text-graphite">{meta.help}</p>
      {step > 1 && (
        <p className="mt-1 t-small text-graphite">
          <span aria-hidden="true" className="text-error">*</span> means you need to fill it in.
        </p>
      )}

      {/* Every step stays in the page, hidden, so nothing typed is lost when you go back. */}
      <div hidden={step !== 1} className="mt-6">
        <fieldset>
          <legend className="sr-only">What do you need? (required)</legend>
          <div className="grid auto-rows-fr gap-3 sm:grid-cols-2">
            {REQUEST_TYPES.filter((t) => t.key !== "printfile" || fileUpload).map((t) => {
              const Icon = typeIcons[t.key];
              const selected = type === t.key;
              return (
                <label
                  key={t.key}
                  className={cn(
                    "relative flex cursor-pointer items-center gap-4 rounded-card border-2 p-4 transition-colors duration-150 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-kiln sm:flex-col sm:items-start sm:gap-5 sm:p-5",
                    selected ? "border-kiln bg-mist" : "border-line hover:border-graphite/50",
                  )}
                >
                  <input type="radio" name="type" value={t.key} checked={selected} onChange={() => setType(t.key)} className="sr-only" />
                  <span aria-hidden="true" className={cn("grid size-12 shrink-0 place-items-center rounded-pill", typeCopy[t.key].tint)}>
                    <Icon className="size-6" />
                  </span>
                  <span>
                    <span className="block t-label text-ink">{t.label}</span>
                    <span className="mt-1 block t-small text-graphite">{typeCopy[t.key].short}</span>
                    <span className="mt-2 block t-small text-ink">
                      <span className="text-graphite">For example: </span>
                      {typeCopy[t.key].example}
                    </span>
                  </span>
                  {selected && (
                    <span aria-hidden="true" className="absolute right-3 top-3 grid size-6 place-items-center rounded-pill bg-kiln text-surface">
                      <Check className="size-4" />
                    </span>
                  )}
                </label>
              );
            })}
          </div>
        </fieldset>
      </div>

      <div hidden={step !== 2} className="mt-6 space-y-5">
        {copy && (
          <>
            <p className="inline-flex items-center gap-2 rounded-pill bg-mist py-1 pl-1 pr-3 t-small text-ink">
              <span aria-hidden="true" className={cn("grid size-6 place-items-center rounded-pill", copy.tint)}>
                {type && (() => { const I = typeIcons[type]; return <I className="size-3.5" />; })()}
              </span>
              {typeLabel}
            </p>

            {type === "drawers" && (
              <fieldset className="rounded-card bg-mist p-4 sm:p-5">
                <legend className="sr-only">Inside size of the drawer</legend>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="t-label text-ink">Inside size of your drawer<Star /></p>
                  <div role="group" aria-label="Unit" className="flex rounded-pill bg-surface p-1">
                    {([
                      ["cm", "cm"],
                      ["mm", "mm"],
                      ["in", "inch"],
                    ] as const).map(([k, label]) => (
                      <button
                        key={k}
                        type="button"
                        aria-pressed={unit === k}
                        onClick={() => setUnit(k)}
                        className={cn("min-h-9 min-w-12 rounded-pill px-3 t-label", unit === k ? "bg-kiln text-surface" : "text-ink hover:bg-mist")}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="mt-4 grid items-center gap-4 sm:grid-cols-[1fr_200px]">
                  <div className="grid grid-cols-3 gap-3">
                    {([
                      ["l", "Length", "text-kiln-deep"],
                      ["w", "Width", "text-moss"],
                      ["d", "Depth", "text-slate"],
                    ] as const).map(([k, label, colour]) => (
                      <div key={k}>
                        <label htmlFor={`${uid}-dim-${k}`} className={cn("mb-2 block t-label", colour)}>
                          {label}
                        </label>
                        <input
                          id={`${uid}-dim-${k}`}
                          inputMode="decimal"
                          maxLength={5}
                          value={dims[k]}
                          onChange={(e) => setDims((cur) => ({ ...cur, [k]: e.target.value.replace(/[^\d.]/g, "").replace(/(\..*)\./g, "$1") }))}
                          placeholder={unit === "in" ? "inch" : unit}
                          className={input}
                        />
                      </div>
                    ))}
                  </div>
                  <DrawerDiagram />
                </div>
                <p className="mt-3 t-small text-graphite">Measure the empty space inside, from wall to wall, with a ruler or tape. Pick the unit you measured in.</p>
              </fieldset>
            )}

            {type === "business" && (
              <Field id={`${uid}-company`} label="Company name" optional>
                <input id={`${uid}-company`} value={company} maxLength={80} onChange={(e) => setCompany(e.target.value)} autoComplete="organization" className={input} />
              </Field>
            )}

            {type === "printfile" && (
              <div className="space-y-5">
                <div>
                  <p className="mb-2 t-label text-ink">Your print file<Star /></p>
                  <input type="hidden" name="fileUrl" value={printFile?.url ?? ""} />
                  <input type="hidden" name="fileName" value={printFile?.name ?? ""} />
                  {printFile ? (
                    <div className="flex items-center justify-between gap-3 rounded-card bg-mist p-4">
                      <span className="flex min-w-0 items-center gap-3">
                        <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-pill bg-moss-tint text-moss">
                          <Check className="size-5" />
                        </span>
                        <span className="min-w-0">
                          <span className="block truncate t-label text-ink">{printFile.name}</span>
                          <span className="block t-small text-graphite">Uploaded</span>
                        </span>
                      </span>
                      <button type="button" onClick={() => setPrintFile(null)} className="inline-flex min-h-11 shrink-0 items-center t-label text-ink underline underline-offset-[3px]">
                        Change
                      </button>
                    </div>
                  ) : (
                    <>
                      <input ref={printInput} id={`${uid}-printfile`} type="file" accept={PRINT_FILE_EXTENSIONS.join(",")} className="peer sr-only" disabled={uploading !== null} onChange={(e) => void addPrintFile(e.target.files)} />
                      <label
                        htmlFor={`${uid}-printfile`}
                        className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-1 rounded-card border border-dashed border-field bg-mist p-6 text-center hover:border-kiln hover:bg-surface peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-kiln"
                      >
                        <span aria-hidden="true" className="mb-1 grid size-12 place-items-center rounded-pill bg-surface text-kiln-deep"><FileUp className="size-6" /></span>
                        <span className="t-label text-ink">{uploading !== null ? `Uploading… ${uploading}%` : "Choose your file"}</span>
                        <span className="t-small text-graphite">STL, 3MF, OBJ, STEP, JPG or PNG, up to 100 MB</span>
                      </label>
                      {uploading !== null && (
                        <div role="progressbar" aria-label="Upload progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={uploading} className="mt-3 h-1.5 overflow-hidden rounded-pill bg-line">
                          <div className="h-full rounded-pill bg-kiln transition-[width] duration-150" style={{ width: `${uploading}%` }} />
                        </div>
                      )}
                    </>
                  )}
                  {printFile && isImageFileName(printFile.name) && (
                    <p className="mt-2 t-small text-graphite">
                      This is a picture, so we turn it into a 3D design first. Tell us below what you want made, for example a keychain, a name plate or a photo lamp. Design time can add to the price. We confirm the design and price before printing.
                    </p>
                  )}
                  <p className="mt-2 t-small text-error" role={fileNote ? "alert" : undefined}>
                    {fileNote}
                  </p>
                </div>

                <Field id={`${uid}-colour`} label="Colour" required error={err?.colour}>
                  <select id={`${uid}-colour`} name="colour" defaultValue={values?.colour ?? ""} aria-required="true" className={input}>
                    <option value="" disabled>
                      Choose a colour
                    </option>
                    {PRINT_COLOURS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </Field>

                <label className="flex cursor-pointer items-start gap-3 rounded-card bg-mist p-4">
                  <input type="checkbox" name="consent" value="yes" className="mt-1 size-5 shrink-0 accent-kiln" />
                  <span className="t-small text-ink">
                    I confirm this file or picture is mine, or I have the right to have it printed.<Star />
                    <span className="mt-1 block text-graphite">We print a 3D file exactly as it is. We do not change the design.</span>
                  </span>
                </label>
                {err?.consent && (
                  <p role="alert" className="t-small text-error">
                    {err.consent}
                  </p>
                )}
              </div>
            )}

            <Field id={`${uid}-details`} label={type === "printfile" && printFile && isImageFileName(printFile.name) ? "What should we make from this picture?" : copy.detailsLabel} required={type !== "printfile" || (!!printFile && isImageFileName(printFile.name))} optional={type === "printfile" && !(printFile && isImageFileName(printFile.name))} error={err?.details}>
              <textarea
                id={`${uid}-details`}
                name="details"
                rows={4}
                defaultValue={values?.details}
                placeholder={copy.placeholder}
                aria-required="true" aria-invalid={!!err?.details}
                aria-describedby={err?.details ? `${uid}-details-error` : undefined}
                className={cn(input, "h-auto min-h-28 py-3")}
              />
            </Field>

            <Field id={`${uid}-qty`} label="How many" optional>
              <input id={`${uid}-qty`} name="quantity" inputMode="numeric" defaultValue={values?.quantity} className={cn(input, "sm:max-w-[200px]")} />
            </Field>

            {type !== "printfile" && (
            <div>
              <p className="mb-2 t-label text-ink">
                Photos or a sketch <span className="font-normal text-graphite">(optional)</span>
              </p>
              {photos.length > 0 && (
                <ul className="mb-3 flex flex-wrap gap-3">
                  {photos.map((p, i) => (
                    <li key={p.url} className="relative size-20 overflow-hidden rounded-ctl border border-line bg-mist">
                      {/* A local preview, not a site image, so a plain img is right. */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={p.url} alt={`Photo ${i + 1}`} className="size-full object-cover" />
                      <button
                        type="button"
                        aria-label={`Remove photo ${i + 1}`}
                        onClick={() => setPhotos((cur) => cur.filter((x) => x !== p))}
                        className="absolute right-1 top-1 grid size-6 place-items-center rounded-pill bg-surface/90 text-ink hover:bg-surface"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              {photos.length < MAX_PHOTOS && (
                <>
                  <input ref={fileInput} id={`${uid}-photos`} type="file" accept="image/*" multiple className="peer sr-only" onChange={(e) => void addPhotos(e.target.files)} />
                  <label
                    htmlFor={`${uid}-photos`}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-ctl border border-line px-4 t-label text-ink hover:border-graphite/50 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-kiln"
                  >
                    <Camera className="size-[18px]" aria-hidden="true" />
                    Add photos
                  </label>
                </>
              )}
              <p className="mt-2 t-small text-graphite" role={photoNote ? "alert" : undefined}>
                {photoNote ?? `Up to ${MAX_PHOTOS}. They are made smaller on your phone before sending.`}
              </p>
            </div>
            )}
          </>
        )}
      </div>

      <div hidden={step !== 3} className="mt-6 space-y-5">
        {typeLabel && (
          <p className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-card bg-mist p-4 t-small text-ink">
            <span className="t-label">Your request</span>
            <span className="text-graphite">
              {typeLabel}
              {type === "drawers" && sizeOk ? `, ${sizeText}` : ""}
              {photos.length ? `, ${photos.length} ${photos.length === 1 ? "photo" : "photos"}` : ""}
            </span>
            <button
              type="button"
              onClick={() => setStep(2)}
              className="ml-auto inline-flex min-h-11 items-center gap-1.5 t-label text-ink underline underline-offset-[3px]"
            >
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit
            </button>
          </p>
        )}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field id={`${uid}-name`} label="Your name" required error={err?.name}>
            <input id={`${uid}-name`} name="name" autoComplete="name" defaultValue={values?.name} aria-required="true" aria-invalid={!!err?.name} aria-describedby={err?.name ? `${uid}-name-error` : undefined} className={input} />
          </Field>
          <Field id={`${uid}-phone`} label="Phone or WhatsApp" required error={err?.phone}>
            <input id={`${uid}-phone`} name="phone" type="tel" inputMode="tel" autoComplete="tel" defaultValue={values?.phone} aria-required="true" aria-invalid={!!err?.phone} aria-describedby={err?.phone ? `${uid}-phone-error` : undefined} className={input} />
          </Field>
          <Field id={`${uid}-city`} label="City" required error={err?.city}>
            <input id={`${uid}-city`} name="city" autoComplete="address-level2" defaultValue={values?.city} aria-required="true" aria-invalid={!!err?.city} aria-describedby={err?.city ? `${uid}-city-error` : undefined} className={input} />
          </Field>
          <Field id={`${uid}-email`} label="Email" optional error={err?.email}>
            <input id={`${uid}-email`} name="email" type="email" inputMode="email" autoComplete="email" defaultValue={values?.email} aria-invalid={!!err?.email} aria-describedby={err?.email ? `${uid}-email-error` : undefined} className={input} />
          </Field>
        </div>
      </div>

      {state.status === "error" && !state.fieldErrors && (
        <p role="alert" className="mt-6 rounded-ctl bg-error-tint px-3 py-2 t-small text-error">
          {state.message}
        </p>
      )}

      <div className="mt-8 flex items-center justify-between gap-3 border-t border-line pt-5">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep((s) => (s - 1) as 1 | 2 | 3)}
            className="inline-flex min-h-11 items-center gap-2 rounded-ctl px-2 t-label text-ink hover:bg-mist"
          >
            <ArrowLeft className="size-[18px]" aria-hidden="true" />
            Back
          </button>
        ) : (
          <span />
        )}
        {step < 3 ? (
          <Button type="button" disabled={!canContinue} onClick={() => setStep((s) => (s + 1) as 1 | 2 | 3)} icon={<ArrowRight className="size-5" aria-hidden="true" />} className="min-w-[160px]">
            Continue
          </Button>
        ) : (
          <Button type="submit" loading={pending} disabled={!canContinue} icon={<Send className="size-[18px]" aria-hidden="true" />} className="min-w-[180px]">
            Send request
          </Button>
        )}
      </div>
      <p aria-live="polite" className="mt-3 text-center t-small text-graphite">
        {!canContinue
          ? here.includes("type")
            ? "Choose one option above to continue."
            : `To continue, add ${here.map((k) => missingLabels[k] ?? k).join(", ")}.`
          : step === 3
            ? "We use these details only to reply to your request. No payment is taken here."
            : ""}
      </p>
    </form>
  );
}
