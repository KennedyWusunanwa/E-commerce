import Image from "next/image";

import { BrandLogo } from "@repo/core/components/brand-mark";

type SiteLogoProps = {
  name: string;
  logo_url: string;
  dark_logo_url?: string;
  width?: number;
  is_inverted?: boolean;
  priority?: boolean;
};

export function SiteLogo({
  name,
  logo_url,
  dark_logo_url,
  width = 150,
  is_inverted = false,
  priority = false,
}: SiteLogoProps) {
  if (!logo_url) return <BrandLogo name={name} />;

  function image(src: string, class_name: string) {
    return (
      <Image
        src={src}
        alt={name}
        width={width}
        height={Math.round(width / 2)}
        unoptimized
        priority={priority}
        style={{ width: `min(${width}px, ${Math.round(width * 0.6)}px + 10vw)` }}
        className={`h-auto max-h-16 object-contain ${class_name}`}
      />
    );
  }

  if (!dark_logo_url) return image(logo_url, "");
  return (
    <>
      {image(logo_url, is_inverted ? "hidden dark:block" : "block dark:hidden")}
      {image(dark_logo_url, is_inverted ? "block dark:hidden" : "hidden dark:block")}
    </>
  );
}
