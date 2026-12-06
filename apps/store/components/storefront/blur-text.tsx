import type { CSSProperties, ReactNode } from "react";

import { cn } from "@repo/ui/lib/utils";

const WORD_DELAY_SECONDS = 0.07;

type BlurTextProps = {
  text: string;
  // Words between *asterisks* are drawn on the signal colour.
  className?: string;
};

// Words that sharpen into place one after another. Adapted from React Bits' BlurText
// (reactbits.dev), as CSS only: the heading is in the server HTML and visible without JavaScript,
// and "reduce motion" turns it off.
export function BlurText({ text, className }: BlurTextProps) {
  let index = 0;
  const word = (content: string, key: string): ReactNode => {
    const style = { "--blur-in-delay": `${(index++ * WORD_DELAY_SECONDS).toFixed(2)}s` } as CSSProperties;
    return (
      <span key={key} style={style} className="animate-blur-in inline-block motion-reduce:animate-none">
        {content}
      </span>
    );
  };
  const words = (part: string, key: string): ReactNode[] =>
    part
      .split(/\s+/)
      .filter(Boolean)
      .flatMap((content, position) => [position > 0 ? " " : null, word(content, `${key}-${position}`)]);

  // "Everything electrical, *delivered.*" → plain, highlighted, plain…
  const parts = text.split("*");
  return (
    <span className={cn(className)}>
      {parts.map((part, position) => {
        const key = `part-${position}`;
        if (position % 2 === 0) return <span key={key}>{words(part, key)} </span>;
        return (
          // A block of its own height, so the colour sits exactly behind these words and never
          // reaches into the line above.
          <mark
            key={key}
            className="bg-brand text-brand-foreground mt-[0.12em] inline-block px-[0.14em] pt-[0.02em] pb-[0.08em] leading-none"
          >
            {words(part, key)}
          </mark>
        );
      })}
    </span>
  );
}

// The same text without the *markers* (page titles, aria labels).
export function plainHeading(text: string): string {
  return text.replaceAll("*", "");
}
