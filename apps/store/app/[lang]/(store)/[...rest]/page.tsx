import { notFound } from "next/navigation";

// Any store address that isn't a page: shows the store's 404 (../not-found.tsx) with a 404 status,
// inside the header and footer.
export default function UnknownStorePage() {
  notFound();
}
