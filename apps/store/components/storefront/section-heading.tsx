import { ArrowRightIcon } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";

type SectionHeadingProps = {
  title: string;
  link?: { href: string; label: string };
};

// A section's title on a hairline rule, with an optional "view all" link in the label face.
export function SectionHeading({ title, link }: SectionHeadingProps) {
  return (
    <div className="flex items-end justify-between gap-4 border-t pt-5">
      <h2 className="font-display text-2xl font-bold tracking-[-0.03em] text-balance sm:text-[2rem] sm:leading-tight">
        {title}
      </h2>
      {link && (
        <Link
          href={link.href}
          className="group text-muted-foreground hover:text-foreground flex shrink-0 items-center gap-1.5 pb-1 font-mono text-xs tracking-[0.1em] uppercase transition-colors"
        >
          {link.label}
          <ArrowRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}
