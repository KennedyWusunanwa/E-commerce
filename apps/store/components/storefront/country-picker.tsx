"use client";

import { setMarketCountry, useMarketCountry } from "@repo/core/providers/markets-provider";
import { NativeSelect, NativeSelectOption } from "@repo/ui/components/ui/native-select";

type CountryPickerProps = {
  label: string;
  // Every country with the currency it sees prices in, sorted by name (built on the server).
  options: { code: string; name: string; currency: string }[];
};

// Footer "Country / currency" picker (only shown when the store has markets): saves the choice in
// the "market" cookie, and every price on the page switches currency.
export function CountryPicker({ label, options }: CountryPickerProps) {
  const country = useMarketCountry();
  return (
    <NativeSelect
      size="sm"
      aria-label={label}
      value={options.some((option) => option.code === country) ? country : ""}
      onChange={(event) => setMarketCountry(event.target.value)}
      className="max-w-56"
    >
      <NativeSelectOption value="" disabled>
        {label}
      </NativeSelectOption>
      {options.map((option) => (
        <NativeSelectOption key={option.code} value={option.code}>
          {`${option.name} (${option.currency})`}
        </NativeSelectOption>
      ))}
    </NativeSelect>
  );
}
