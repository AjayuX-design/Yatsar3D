import type { Metadata } from "next";
import { CustomOrderForm } from "@/components/enquiry/CustomOrderForm";
import { EnquiryCta } from "@/components/enquiry/EnquiryCta";
import { WhatsAppButton } from "@/components/enquiry/WhatsAppButton";
import { Accordion } from "@/components/ui/Accordion";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Archive, Briefcase, FileUp, Lightbulb, PackageCheck, PenLine, ReceiptText, Send } from "@/components/ui/Icons";
import { isPrintFileUploadReady } from "@/lib/custom-orders/request";
import { isCustomOrderFormReady } from "@/app/(store)/custom-print/actions";
import { customFaq, customOptions, nextSteps } from "@/lib/custom-orders";
import { sampleStore } from "@/lib/sample-data";
import { generalEnquiryMessage } from "@/lib/whatsapp";

export const metadata: Metadata = {
  title: "Custom orders | Yatsar 3D",
  description: "Custom-fit drawers, personalised prints and business orders. We send a quote before you pay.",
};

const icons = { printfile: FileUp, drawer: Archive, personalise: PenLine, business: Briefcase, other: Lightbulb } as const;
const stepIcons = { send: Send, quote: ReceiptText, approve: PackageCheck } as const;

/*
  One job for this page: get a request sent. The form comes first, three steps
  guide it, and a short sidebar answers "what happens next?". Without email
  settings the form is hidden and the three choices open WhatsApp instead.
*/
export default async function CustomPrintPage() {
  const formReady = await isCustomOrderFormReady();
  const fileUpload = isPrintFileUploadReady();
  return (
    <main id="main" tabIndex={-1} className="outline-none mx-auto w-full max-w-[1200px] px-4 pb-8 pt-2 md:px-6 lg:px-8">
      <Breadcrumb items={[{ label: "Home", href: "/" }, { label: "Custom orders" }]} />

      <header className="mt-2 max-w-[640px]">
        <h1 className="t-h1 text-ink">Custom orders</h1>
        <p className="mt-3 t-body-l text-graphite">Tell us what you need. We send you a price. You pay only if you like it.</p>
      </header>

      <a
        href={formReady && fileUpload ? "/custom-print?type=printfile#custom-form" : "#custom-form"}
        className="mt-6 flex items-center gap-4 rounded-card border border-line bg-mist p-4 transition-colors hover:border-graphite/50 md:p-5"
      >
        <span aria-hidden="true" className="grid size-12 shrink-0 place-items-center rounded-pill bg-surface text-kiln-deep">
          <FileUp className="size-6" />
        </span>
        <span>
          <span className="block t-label text-ink">Have a file or a picture? We will print it.</span>
          <span className="mt-1 block t-small text-graphite">Upload a 3D file (STL, 3MF, OBJ, STEP) or a JPG or PNG picture. We print it and send it to you.</span>
        </span>
      </a>

      <ol aria-label="How it works" className="mt-8 grid sm:grid-cols-3 sm:gap-3 max-sm:divide-y max-sm:divide-line max-sm:rounded-card max-sm:bg-mist">
        {nextSteps.map((s, i) => {
          const Icon = stepIcons[s.icon];
          return (
            <li key={s.title} className="flex items-start gap-4 p-4 sm:rounded-card sm:bg-mist">
              <span aria-hidden="true" className="hidden size-10 shrink-0 place-items-center rounded-pill bg-surface text-kiln-deep sm:grid">
                <Icon className="size-5" />
              </span>
              <div>
                <p className="t-label text-ink">
                  <span className="text-kiln-deep [font-variant-numeric:tabular-nums]">{i + 1}. </span>
                  {s.title}
                </p>
                <p className="mt-1 t-small text-graphite">{s.text}</p>
              </div>
            </li>
          );
        })}
      </ol>

      <div className="mt-8 grid gap-6 lg:grid-cols-12 lg:items-stretch lg:gap-12">
        <div id="custom-form" className="scroll-mt-32 lg:col-span-7">
          {formReady ? (
            <div className="flex h-full flex-col card p-5 md:p-8">
              <CustomOrderForm whatsappNumber={sampleStore.whatsappNumber} fileUpload={fileUpload} />
            </div>
          ) : (
            <ul className="grid gap-3">
              {customOptions.map((o) => {
                const Icon = icons[o.icon];
                return (
                  <li key={o.id} className="flex flex-col rounded-card bg-mist p-5">
                    <span aria-hidden="true" className="grid size-10 place-items-center rounded-pill bg-kiln/10 text-kiln-deep">
                      <Icon className="size-5" />
                    </span>
                    <h2 className="mt-4 t-h3 text-ink">{o.title}</h2>
                    <p className="mt-2 t-body text-graphite">{o.text}</p>
                    <EnquiryCta variant="link" className="-ml-1 mt-2 self-start" label={o.cta} number={sampleStore.whatsappNumber} message={o.message} />
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <aside className="space-y-6 lg:sticky lg:top-[129px] lg:col-span-5 lg:self-start" aria-label="Reassurance and help">
          <div className="card p-4">
            <p className="t-label text-ink">Prefer to chat?</p>
            <p className="mt-1 t-small text-graphite">Message us on WhatsApp instead. {sampleStore.responseHours}</p>
            <WhatsAppButton number={sampleStore.whatsappNumber} message={generalEnquiryMessage} label="Chat on WhatsApp" className="mt-4" />
          </div>
        </aside>
      </div>

      <section className="mt-12 lg:mt-16" aria-labelledby="faq">
        <h2 id="faq" className="t-h2 text-ink">
          Common questions
        </h2>
        <Accordion items={customFaq} className="mt-6 lg:max-w-[720px]" />
      </section>
    </main>
  );
}
