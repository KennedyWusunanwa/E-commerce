"use client";

import { PlusIcon, Trash2Icon, XIcon } from "lucide-react";
import { useState } from "react";

import type { SelectOption } from "../options";
import type { AdminDictionary } from "@repo/core/lib/i18n";
import { convertPrice, MARKET_ROUNDINGS, type Market, type MarketRounding } from "@repo/core/lib/schemas/markets";
import { formatCurrency } from "@repo/core/lib/utils/format";
import { useStoreLocales } from "@repo/core/providers/store-languages";
import { Button } from "@repo/ui/components/ui/button";
import { Checkbox } from "@repo/ui/components/ui/checkbox";
import { Field, FieldDescription, FieldLabel } from "@repo/ui/components/ui/field";
import { Input } from "@repo/ui/components/ui/input";
import { NativeSelect, NativeSelectOption } from "@repo/ui/components/ui/native-select";
import { Switch } from "@repo/ui/components/ui/switch";

type MarketsEditorProps = {
  value: unknown;
  onChange: (value: Market[]) => void;
  is_disabled: boolean;
  // Name fields, one per admin language (like shipping zones).
  locales: SelectOption[];
  countries: SelectOption[];
  // Two-decimal currencies only.
  currencies: SelectOption[];
  // The store currency (CURRENCY): prices are stored in it.
  currency: string;
  lang: string;
  dictionary: AdminDictionary["settings"]["markets"];
};

type Country = Market["countries"][number];

// An example price shown under the rate, so the owner sees what the rounding does.
const EXAMPLE_CENTS = 4990;

function newId(): string {
  return `market_${crypto.randomUUID().slice(0, 8)}`;
}

function toMarkets(value: unknown): Market[] {
  return Array.isArray(value) ? (value as Market[]) : [];
}

// Settings → Markets: groups of countries with their own currency, exchange rate and rounding.
export function MarketsEditor({
  value,
  onChange,
  is_disabled,
  locales,
  countries,
  currencies,
  currency,
  lang,
  dictionary,
}: MarketsEditorProps) {
  const [markets, setMarkets] = useState<Market[]>(() => toMarkets(value));
  const [searches, setSearches] = useState<Record<string, string>>({});
  const store_locales = useStoreLocales();
  const country_label = new Map(countries.map((country) => [country.value, country.label]));

  function commit(next: Market[]) {
    setMarkets(next);
    onChange(next);
  }

  function updateMarket(id: string, patch: Partial<Market>) {
    commit(markets.map((market) => (market.id === id ? { ...market, ...patch } : market)));
  }

  return (
    <div className="flex flex-col gap-4">
      {markets.length === 0 && (
        <p className="text-muted-foreground text-sm">{dictionary.empty.replace("{currency}", currency)}</p>
      )}
      {markets.map((market, index) => {
        const taken = new Set(markets.filter((other) => other.id !== market.id).flatMap((other) => other.countries));
        const search = (searches[market.id] ?? "").trim().toLowerCase();
        const matches = search
          ? countries.filter(
              (country) => country.label.toLowerCase().includes(search) || country.value.toLowerCase() === search,
            )
          : [];
        const example =
          market.rate > 0
            ? dictionary.example
                .replace("{base}", formatCurrency(EXAMPLE_CENTS, currency, lang))
                .replace(
                  "{converted}",
                  formatCurrency(
                    convertPrice(EXAMPLE_CENTS, { currency: market.currency, rate: market.rate, rounding: market.rounding }),
                    market.currency,
                    lang,
                  ),
                )
            : "";
        return (
          <fieldset key={market.id} className="flex flex-col gap-4 rounded-lg border p-4" disabled={is_disabled}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <legend className="font-medium">{dictionary.market_legend.replace("{number}", String(index + 1))}</legend>
              <div className="flex items-center gap-3">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={market.is_active}
                    onCheckedChange={(checked) => updateMarket(market.id, { is_active: checked })}
                  />
                  {dictionary.active}
                </label>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="text-destructive"
                  onClick={() => commit(markets.filter((other) => other.id !== market.id))}
                >
                  <Trash2Icon />
                  {dictionary.remove}
                </Button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              {locales.map((locale) => (
                <Field key={locale.value}>
                  <FieldLabel htmlFor={`${market.id}-name-${locale.value}`}>
                    {dictionary.name} ({locale.value.toUpperCase()})
                  </FieldLabel>
                  <Input
                    id={`${market.id}-name-${locale.value}`}
                    value={market.name[locale.value] ?? ""}
                    onChange={(event) =>
                      updateMarket(market.id, { name: { ...market.name, [locale.value]: event.target.value } })
                    }
                  />
                </Field>
              ))}
            </div>

            <Field>
              <FieldLabel htmlFor={`${market.id}-countries`}>{dictionary.countries}</FieldLabel>
              {market.countries.length > 0 && (
                <ul className="flex flex-wrap gap-1.5">
                  {market.countries.map((code) => (
                    <li key={code} className="bg-muted flex items-center gap-1 rounded-md px-2 py-1 text-xs">
                      {country_label.get(code) ?? code}
                      <button
                        type="button"
                        aria-label={dictionary.remove_country.replace("{name}", country_label.get(code) ?? code)}
                        onClick={() =>
                          updateMarket(market.id, { countries: market.countries.filter((item) => item !== code) })
                        }
                      >
                        <XIcon className="size-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <Input
                id={`${market.id}-countries`}
                type="search"
                placeholder={dictionary.search_countries}
                value={searches[market.id] ?? ""}
                onChange={(event) => setSearches((current) => ({ ...current, [market.id]: event.target.value }))}
              />
              {matches.length > 0 && (
                <ul className="max-h-48 divide-y overflow-y-auto rounded-md border">
                  {matches.slice(0, 40).map((country) => {
                    const code = country.value as Country;
                    const is_taken = taken.has(code);
                    return (
                      <li key={country.value}>
                        <label className="hover:bg-muted flex cursor-pointer items-center gap-2 px-3 py-1.5 text-sm">
                          <Checkbox
                            checked={market.countries.includes(code)}
                            disabled={is_taken}
                            onCheckedChange={(checked) =>
                              updateMarket(market.id, {
                                countries:
                                  checked === true
                                    ? [...market.countries, code]
                                    : market.countries.filter((item) => item !== code),
                              })
                            }
                          />
                          {country.label}
                          {is_taken && (
                            <span className="text-muted-foreground text-xs">({dictionary.in_other_market})</span>
                          )}
                        </label>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Field>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor={`${market.id}-currency`}>{dictionary.currency}</FieldLabel>
                <NativeSelect
                  id={`${market.id}-currency`}
                  value={market.currency}
                  onChange={(event) => updateMarket(market.id, { currency: event.target.value })}
                >
                  {currencies.map((option) => (
                    <NativeSelectOption key={option.value} value={option.value}>
                      {option.label}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
              </Field>
              <Field>
                <FieldLabel htmlFor={`${market.id}-rate`}>
                  {dictionary.rate.replace("{base}", currency).replace("{currency}", market.currency)}
                </FieldLabel>
                <Input
                  id={`${market.id}-rate`}
                  type="number"
                  min={0}
                  step="0.0001"
                  value={Number.isFinite(market.rate) ? market.rate : ""}
                  onChange={(event) => updateMarket(market.id, { rate: event.target.valueAsNumber })}
                />
              </Field>
              <Field>
                <FieldLabel htmlFor={`${market.id}-rounding`}>{dictionary.rounding}</FieldLabel>
                <NativeSelect
                  id={`${market.id}-rounding`}
                  value={market.rounding}
                  onChange={(event) => {
                    const rounding = MARKET_ROUNDINGS.find((item) => item === event.target.value);
                    if (rounding) updateMarket(market.id, { rounding: rounding satisfies MarketRounding });
                  }}
                >
                  {MARKET_ROUNDINGS.map((rounding) => (
                    <NativeSelectOption key={rounding} value={rounding}>
                      {dictionary.roundings[rounding]}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldDescription>{example}</FieldDescription>
              </Field>
              <Field>
                <FieldLabel htmlFor={`${market.id}-locale`}>{dictionary.language}</FieldLabel>
                <NativeSelect
                  id={`${market.id}-locale`}
                  value={market.locale}
                  onChange={(event) => updateMarket(market.id, { locale: event.target.value })}
                >
                  <NativeSelectOption value="">{dictionary.language_auto}</NativeSelectOption>
                  {store_locales.map((locale) => (
                    <NativeSelectOption key={locale} value={locale}>
                      {locale.toUpperCase()}
                    </NativeSelectOption>
                  ))}
                </NativeSelect>
                <FieldDescription>{dictionary.language_hint}</FieldDescription>
              </Field>
            </div>
          </fieldset>
        );
      })}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="self-start"
        disabled={is_disabled}
        onClick={() =>
          commit([
            ...markets,
            {
              id: newId(),
              name: {},
              countries: [],
              currency: currency === "USD" ? "EUR" : "USD",
              rate: 1,
              rounding: "none",
              locale: "",
              is_active: true,
            },
          ])
        }
      >
        <PlusIcon />
        {dictionary.add}
      </Button>
    </div>
  );
}
