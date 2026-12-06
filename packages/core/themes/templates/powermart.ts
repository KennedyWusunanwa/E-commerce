import type { ThemeData } from "@repo/core/lib/schemas/theme";
import type { ThemeTemplate } from "@repo/core/themes/types";
import { defaultFooterGroup, defaultHeaderGroup, defaultPages, defaultSection } from "@repo/core/themes/sections";

// The product page gets a specification table (Settings → Custom data) between the product and
// the related products.
function withSpecifications(pages: ThemeData["pages"]): ThemeData["pages"] {
  const [main, ...rest] = pages.product;
  const table = defaultSection("custom_fields", { heading: { en: "Specifications" }, keys: "" }, "specifications");
  return { ...pages, product: main ? [main, table, ...rest] : [table, ...rest] };
}

// An electrical supplies store: graphite on warm paper with one signal yellow, a tight grotesk for
// headings and a mono face for labels and specifications. No photos needed to look finished.
// Text between *asterisks* in a hero heading is drawn on the signal colour.
export const powermart: ThemeTemplate = {
  id: "powermart",
  name: "Powermart",
  data: {
    settings: {
      colors: {
        light: {
          background: "#f3f2ee",
          foreground: "#1a1a1a",
          primary: "#1a1a1a",
          muted: "#e8e6de",
          accent: "#fdd507",
        },
        dark: {
          background: "#121212",
          foreground: "#f3f2ee",
          primary: "#f3f2ee",
          muted: "#1f1f1d",
          accent: "#fdd507",
        },
      },
      fonts: { heading: "manrope", body: "ibm_plex_sans" },
      is_uppercase_headings: false,
      radius: "small",
      buttons: "solid",
      product_card: "framed",
    },
    header_group: defaultHeaderGroup(
      { layout: "inline", show_utility_bar: true, logo_width: 150 },
      { color_scheme: "inverse" },
    ),
    footer_group: defaultFooterGroup({
      show_newsletter: true,
      newsletter_heading: { en: "Price drops and new stock" },
      newsletter_body: { en: "One short email when prices change or new products arrive." },
      color_scheme: "inverse",
    }),
    pages: withSpecifications(
      defaultPages([
        defaultSection(
          "hero",
          {
            // apps/store/public/hero.png; replace it in the theme editor.
            image_url: "/hero.png",
            heading: { en: "Everything electrical, *delivered.*" },
            subtitle: {
              en: "Cables, switches, lighting, breakers and solar from brands electricians trust. Order online and pay with Mobile Money or card.",
            },
            primary_button: { label: { en: "Shop all products" }, href: "/shop" },
            secondary_button: { label: { en: "Request a bulk quote" }, href: "/contact" },
            alignment: "left",
            size: "large",
          },
          "hero",
        ),
        defaultSection("trust_badges", {}, "trust"),
        defaultSection("category_tiles", { heading: { en: "Shop by category" }, limit: 8 }, "categories"),
        // Two promo cards (apps/store/public/promo-*.png); the links go to categories of the
        // sample catalogue.
        defaultSection(
          "multicolumn",
          {
            heading: {},
            columns: 2,
            alignment: "left",
            items: [
              {
                id: "promo-solar",
                image_url: "/promo-solar.png",
                heading: { en: "Solar and backup power" },
                body: { en: "Panels, hybrid inverters and the breakers to protect them, for homes and shops." },
                button: { label: { en: "Shop solar" }, href: "/shop?category=solar-inverters" },
              },
              {
                id: "promo-lighting",
                image_url: "/promo-lighting.png",
                heading: { en: "LED lighting that cuts the bill" },
                body: { en: "Bulbs, ceiling panels and floodlights for rooms, shops and compounds." },
                button: { label: { en: "Shop lighting" }, href: "/shop?category=lighting" },
              },
            ],
          },
          "promos",
        ),
        defaultSection("product_grid", { heading: { en: "Best sellers" }, limit: 8 }, "featured"),
        // Brands are collections with a logo as their picture (Products → Collections).
        defaultSection(
          "collection_list",
          { heading: { en: "Brands we stock" }, collection_ids: [], columns: 4, style: "logos" },
          "brands",
        ),
        {
          ...defaultSection(
            "image_banner",
            {
              heading: { en: "Buying for a site or a whole building?" },
              body: {
                en: "Send us your materials list. We price it the same day, hold the stock and deliver to site.",
              },
              button: { label: { en: "Request a bulk quote" }, href: "/contact" },
              height: "small",
              overlay: 0,
              alignment: "left",
            },
            "trade",
          ),
          color_scheme: "inverse",
        },
        defaultSection("product_grid", { heading: { en: "New in stock" }, source: "newest", limit: 4 }, "newest"),
        defaultSection(
          "multicolumn",
          {
            heading: { en: "How ordering works" },
            columns: 4,
            alignment: "left",
            items: [
              ["Find the part", "Search by name, brand or rating, or browse a category."],
              ["Pay your way", "Mobile Money, card, or cash when it arrives."],
              ["We deliver", "Dispatch from our store to your door or your site."],
              ["Covered after", "Manufacturer warranty on every product, and help if something is wrong."],
            ].map(([heading, body], index) => ({
              id: `step-${index + 1}`,
              image_url: "",
              heading: { en: heading ?? "" },
              body: { en: body ?? "" },
              button: { label: {}, href: "" },
            })),
          },
          "steps",
        ),
        {
          ...defaultSection(
            "faq",
            {
              heading: { en: "Questions before you order" },
              items: [
                [
                  "Where do you deliver?",
                  "Across Ghana. Delivery options and prices for your address are shown at checkout before you pay.",
                ],
                [
                  "How can I pay?",
                  "With Mobile Money or a bank card through Paystack, or with cash on delivery where it is available.",
                ],
                [
                  "Are the products genuine?",
                  "Yes. We buy from the manufacturers and their authorised distributors, and each product carries the manufacturer's warranty.",
                ],
                [
                  "Do you give trade or bulk prices?",
                  "Yes. Send your materials list through the contact page and we reply with a quote.",
                ],
              ].map(([question, answer], index) => ({
                id: `faq-${index + 1}`,
                question: { en: question ?? "" },
                answer: { en: answer ?? "" },
              })),
            },
            "faq",
          ),
          color_scheme: "muted",
        },
      ]),
    ),
  },
};
