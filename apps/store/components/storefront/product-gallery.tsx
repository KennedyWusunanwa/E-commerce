"use client";

import Image from "next/image";
import { useState, type UIEvent } from "react";

import { cn } from "@repo/ui/lib/utils";

type ProductGalleryProps = {
  images: string[];
  title: string;
  labels: { gallery: string; image_alt: string };
};

// Mobile: swipeable carousel with a counter. Desktop: all images in an editorial grid,
// so shoppers see every photo while the purchase panel stays in view.
export function ProductGallery({ images, title, labels }: ProductGalleryProps) {
  const [current, setCurrent] = useState(0);
  const alt = (index: number) => labels.image_alt.replace("{title}", title).replace("{number}", String(index + 1));

  function onScroll(event: UIEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    setCurrent(Math.round(element.scrollLeft / Math.max(element.clientWidth, 1)));
  }

  if (images.length === 0) {
    return (
      // No photo yet: the socket outline, like the product cards.
      <div
        role="img"
        aria-label={title}
        className="bg-card flex aspect-square items-center justify-center rounded-lg border lg:aspect-[5/4]"
      >
        <svg viewBox="0 0 64 64" className="text-border size-1/4" aria-hidden>
          <rect x="2" y="2" width="60" height="60" rx="13" fill="none" stroke="currentColor" strokeWidth="2" />
          <rect x="28" y="12" width="8" height="18" rx="1.5" fill="currentColor" />
          <rect x="11" y="38" width="16" height="8" rx="1.5" fill="currentColor" />
          <rect x="37" y="38" width="16" height="8" rx="1.5" fill="currentColor" />
        </svg>
      </div>
    );
  }

  return (
    <section aria-label={labels.gallery}>
      <div className="relative lg:hidden">
        <div
          onScroll={onScroll}
          className="-mx-4 flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        >
          {images.map((image, index) => (
            <div key={image} className="bg-card relative aspect-square w-full shrink-0 snap-center">
              <Image
                src={image}
                alt={alt(index)}
                fill
                priority={index === 0}
                sizes="100vw"
                className="object-contain p-4"
              />
            </div>
          ))}
        </div>
        {images.length > 1 && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
            {images.map((image, index) => (
              <span
                key={image}
                className={cn(
                  "bg-background/60 h-1.5 rounded-full transition-all",
                  index === current ? "bg-background w-5" : "w-1.5",
                )}
              />
            ))}
          </div>
        )}
      </div>

      <div className="hidden grid-cols-2 gap-3 lg:grid">
        {images.map((image, index) => (
          <div
            key={image}
            className={cn(
              "bg-card relative aspect-square overflow-hidden rounded-lg border",
              index === 0 && "col-span-2 aspect-[5/4]",
            )}
          >
            <Image
              src={image}
              alt={alt(index)}
              fill
              priority={index === 0}
              sizes={index === 0 ? "(min-width: 1280px) 760px, 60vw" : "(min-width: 1280px) 380px, 30vw"}
              className="object-contain p-6"
            />
          </div>
        ))}
      </div>
    </section>
  );
}
