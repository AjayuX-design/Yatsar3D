import { Truck } from "@/components/ui/Icons";

/** One useful line. Renders nothing when there is no message. Same tint, small truck, dots and a dashed road line. */
export function AnnouncementBar({ text }: { text?: string }) {
  if (!text) return null;
  const dot = (
    <span aria-hidden="true" className="size-1 shrink-0 rotate-45 bg-kiln/60" />
  );
  return (
    <div className="bg-surface">
      <p className="border-b border-dashed border-kiln/40 bg-kiln/[0.14] px-4 py-2 text-center t-caption font-medium text-ink">
        <span className="mx-auto flex max-w-[1200px] items-center justify-center gap-2">
          {dot}
          <Truck
            aria-hidden="true"
            className="size-4 shrink-0 text-kiln-deep"
          />
          <span className="truncate">{text}</span>
          {dot}
        </span>
      </p>
    </div>
  );
}
