import type { ComponentProps } from "react";

// A section's main heading: the page's h1 when the section comes first, an h2 otherwise.
export function HeadingTag({ is_first, ...props }: ComponentProps<"h1"> & { is_first: boolean }) {
  return is_first ? <h1 {...props} /> : <h2 {...props} />;
}
