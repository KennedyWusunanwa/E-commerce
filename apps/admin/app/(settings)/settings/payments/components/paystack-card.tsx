"use client";

import { CheckIcon, CopyIcon } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { SectionCard } from "@repo/admin-ui/components/detail-layout";
import { StatusBadge } from "@repo/admin-ui/components/status-badge";
import type { PaymentsOverview } from "@repo/core/actions/payments";
import { FormField } from "@repo/core/components/form-field";
import { useSavePaystackKey } from "@repo/core/hooks/use-payments";
import { errorText } from "@repo/core/lib/action-result";
import type { AdminDictionary } from "@repo/core/lib/i18n";
import { Button } from "@repo/ui/components/ui/button";
import { Input } from "@repo/ui/components/ui/input";
import { Spinner } from "@repo/ui/components/ui/spinner";

type PaystackCardProps = {
  overview: PaymentsOverview;
  can_edit: boolean;
  dictionary: AdminDictionary["payments"];
  errors: AdminDictionary["errors"];
};

// The Paystack connection. The secret key is write-only: the page only knows whether it is set.
export function PaystackCard({ overview, can_edit, dictionary, errors }: PaystackCardProps) {
  const text = dictionary.paystack;
  const save = useSavePaystackKey();
  const { paystack } = overview;
  const [secret_key, setSecretKey] = useState("");
  const [is_copied, setIsCopied] = useState(false);
  const status = paystack.secret_key;
  const hint = status.is_from_env ? text.from_env : status.is_set ? text.saved_hint : text.secret_hint;

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = secret_key.trim();
    if (!value) return;
    save.mutate(
      { secret_key: value },
      {
        onSuccess: () => {
          setSecretKey("");
          toast.success(value.startsWith("sk_test_") ? `${text.saved} ${text.test_mode}` : text.saved);
        },
        onError: (error) => toast.error(errorText(errors, error)),
      },
    );
  }

  return (
    <SectionCard
      title={text.title}
      description={text.description}
      action={
        paystack.is_ready ? (
          <StatusBadge tone="success">{text.connected}</StatusBadge>
        ) : (
          <StatusBadge tone="attention">{text.not_connected}</StatusBadge>
        )
      }
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
        {!overview.can_store_secrets && (
          <p className="bg-warning text-warning-foreground rounded-md px-3 py-2 text-sm">{text.encryption_missing}</p>
        )}
        <FormField id="paystack-secret" label={text.secret_key} description={hint}>
          {(control) => (
            <Input
              {...control}
              type="password"
              autoComplete="off"
              value={secret_key}
              onChange={(event) => setSecretKey(event.target.value)}
              placeholder={status.is_set ? "••••••••" : "sk_test_…"}
              disabled={!can_edit || !overview.can_store_secrets}
              className="font-mono text-xs"
            />
          )}
        </FormField>
        <div className="bg-muted/50 flex flex-col gap-2 rounded-md p-3 text-sm">
          <p className="font-medium">{text.webhook_title}</p>
          <p className="text-muted-foreground text-xs">{text.webhook_steps}</p>
          <div className="flex items-center gap-2">
            <code className="bg-background flex-1 truncate rounded border px-2 py-1.5 text-xs">
              {paystack.webhook_url}
            </code>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label={text.copy}
              onClick={() => {
                void navigator.clipboard.writeText(paystack.webhook_url).then(() => {
                  setIsCopied(true);
                  window.setTimeout(() => setIsCopied(false), 1500);
                });
              }}
            >
              {is_copied ? <CheckIcon /> : <CopyIcon />}
            </Button>
          </div>
        </div>
        {can_edit && (
          <div className="flex justify-end">
            <Button type="submit" disabled={save.isPending || !secret_key.trim()}>
              {save.isPending && <Spinner />}
              {text.save}
            </Button>
          </div>
        )}
      </form>
    </SectionCard>
  );
}
