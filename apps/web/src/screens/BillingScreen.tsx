import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSearchParams } from "react-router-dom";
import type { BillingStatus } from "@interview-bot/shared";
import {
  ApiError,
  getBillingConfig,
  getBillingStatus,
  openPortal,
  startCheckout,
  type BillingConfig,
} from "../lib/api";
import { ME_QUERY_KEY } from "../auth/AuthContext";

const PRO_FEATURES = [
  "Unlimited mock interviews",
  "Voice interviews with the AI interviewer",
  "Full written reviews & study plans",
  "Priority access to new features",
];

const FREE_FEATURES = [
  "A few interviews per month",
  "Text chat with the AI interviewer",
  "Coding challenges & code runner",
  "Written reviews",
];

function isProPlan(status: BillingStatus | undefined): boolean {
  return status?.plan?.toLowerCase() === "pro";
}

function formatDate(value: string | null): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export default function BillingScreen() {
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();
  const checkoutStatus = searchParams.get("status");

  const configQuery = useQuery({
    queryKey: ["billing", "config"],
    queryFn: getBillingConfig,
  });
  const statusQuery = useQuery({
    queryKey: ["billing", "status"],
    queryFn: getBillingStatus,
  });

  // After a successful Stripe redirect, refresh billing + user so the UI
  // reflects the new plan immediately.
  useEffect(() => {
    if (checkoutStatus === "success") {
      void queryClient.invalidateQueries({ queryKey: ["billing"] });
      void queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY });
    }
  }, [checkoutStatus, queryClient]);

  const checkout = useMutation({
    mutationFn: (priceId: string) => startCheckout(priceId),
  });
  const portal = useMutation({ mutationFn: openPortal });

  const config = configQuery.data;
  const status = statusQuery.data;
  const stripeEnabled = config?.stripeEnabled ?? false;
  const pro = isProPlan(status);
  const periodEnd = formatDate(status?.currentPeriodEnd ?? null);

  const actionError = checkout.error ?? portal.error;
  const actionErrorMessage = actionError
    ? actionError instanceof ApiError
      ? actionError.message
      : "Something went wrong. Please try again."
    : null;

  function dismissBanner() {
    searchParams.delete("status");
    setSearchParams(searchParams, { replace: true });
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-gray-900">Billing</h1>
      <p className="mb-6 text-sm text-gray-500">
        Manage your plan and subscription.
      </p>

      {checkoutStatus === "success" && (
        <Banner tone="success" onDismiss={dismissBanner}>
          Payment successful — your subscription is now active.
        </Banner>
      )}
      {checkoutStatus === "cancel" && (
        <Banner tone="info" onDismiss={dismissBanner}>
          Checkout canceled. No changes were made to your plan.
        </Banner>
      )}

      {!stripeEnabled && !configQuery.isLoading && (
        <Banner tone="warning">
          Billing is not configured for this environment. Upgrades are
          currently unavailable.
        </Banner>
      )}

      <CurrentPlanCard
        status={status}
        isLoading={statusQuery.isLoading}
        periodEnd={periodEnd}
      />

      {actionErrorMessage && (
        <p
          role="alert"
          className="mb-4 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          {actionErrorMessage}
        </p>
      )}

      {pro ? (
        <ManageSubscription
          onManage={() => portal.mutate()}
          isPending={portal.isPending}
          disabled={!stripeEnabled}
        />
      ) : (
        <PricingSection
          config={config}
          isLoading={configQuery.isLoading}
          stripeEnabled={stripeEnabled}
          checkoutPending={checkout.isPending}
          pendingPriceId={checkout.variables ?? null}
          onUpgrade={(priceId) => checkout.mutate(priceId)}
        />
      )}
    </div>
  );
}

function CurrentPlanCard({
  status,
  isLoading,
  periodEnd,
}: {
  status: BillingStatus | undefined;
  isLoading: boolean;
  periodEnd: string | null;
}) {
  const pro = isProPlan(status);
  return (
    <section className="mb-8 rounded-xl border border-gray-200 bg-white p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm text-gray-500">Current plan</p>
          {isLoading ? (
            <p className="text-lg font-semibold text-gray-400">Loading…</p>
          ) : (
            <p className="text-2xl font-bold text-gray-900">
              {pro ? "Pro" : "Free"}
            </p>
          )}
        </div>
        {status && (
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium ${
              pro
                ? "border-blue-300 bg-blue-50 text-blue-700"
                : "border-gray-300 bg-gray-50 text-gray-700"
            }`}
          >
            {status.status}
          </span>
        )}
      </div>
      {periodEnd && (
        <p className="mt-3 text-sm text-gray-500">
          {status?.cancelAtPeriodEnd
            ? `Your subscription ends on ${periodEnd}.`
            : `Renews on ${periodEnd}.`}
        </p>
      )}
    </section>
  );
}

function PricingSection({
  config,
  isLoading,
  stripeEnabled,
  checkoutPending,
  pendingPriceId,
  onUpgrade,
}: {
  config: BillingConfig | undefined;
  isLoading: boolean;
  stripeEnabled: boolean;
  checkoutPending: boolean;
  pendingPriceId: string | null;
  onUpgrade: (priceId: string) => void;
}) {
  const proMonthly = config?.prices.proMonthly ?? null;
  const proYearly = config?.prices.proYearly ?? null;

  return (
    <div className="grid gap-6 md:grid-cols-2">
      <PlanCard title="Free" price="$0" cadence="forever" features={FREE_FEATURES}>
        <button
          type="button"
          disabled
          className="w-full cursor-default rounded-md border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm font-medium text-gray-500"
        >
          Your current plan
        </button>
      </PlanCard>

      <PlanCard
        title="Pro"
        price="$20"
        cadence="per month"
        features={PRO_FEATURES}
        highlighted
      >
        <div className="space-y-2">
          <button
            type="button"
            disabled={!stripeEnabled || isLoading || !proMonthly || checkoutPending}
            onClick={() => proMonthly && onUpgrade(proMonthly)}
            className="w-full rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {checkoutPending && pendingPriceId === proMonthly
              ? "Redirecting…"
              : "Upgrade — Monthly"}
          </button>
          {proYearly && (
            <button
              type="button"
              disabled={!stripeEnabled || isLoading || checkoutPending}
              onClick={() => onUpgrade(proYearly)}
              className="w-full rounded-md border border-blue-600 px-4 py-2.5 text-sm font-medium text-blue-700 hover:bg-blue-50 disabled:opacity-50"
            >
              {checkoutPending && pendingPriceId === proYearly
                ? "Redirecting…"
                : "Upgrade — Yearly (save 2 months)"}
            </button>
          )}
          {stripeEnabled && !isLoading && !proMonthly && (
            <p className="text-xs text-gray-400">
              Pro pricing is not available right now.
            </p>
          )}
        </div>
      </PlanCard>
    </div>
  );
}

function ManageSubscription({
  onManage,
  isPending,
  disabled,
}: {
  onManage: () => void;
  isPending: boolean;
  disabled: boolean;
}) {
  return (
    <section className="rounded-xl border border-blue-200 bg-blue-50 p-6">
      <h2 className="text-lg font-semibold text-gray-900">
        You&apos;re on Pro 🎉
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Manage your payment method, view invoices, or cancel your subscription
        in the customer portal.
      </p>
      <button
        type="button"
        onClick={onManage}
        disabled={isPending || disabled}
        className="mt-4 rounded-md bg-blue-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-50"
      >
        {isPending ? "Opening portal…" : "Manage subscription"}
      </button>
    </section>
  );
}

function PlanCard({
  title,
  price,
  cadence,
  features,
  highlighted = false,
  children,
}: {
  title: string;
  price: string;
  cadence: string;
  features: string[];
  highlighted?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`flex flex-col rounded-xl border bg-white p-6 ${
        highlighted ? "border-blue-300 ring-1 ring-blue-200" : "border-gray-200"
      }`}
    >
      <div className="mb-4">
        <div className="flex items-center gap-2">
          <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
          {highlighted && (
            <span className="rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
              Recommended
            </span>
          )}
        </div>
        <p className="mt-2">
          <span className="text-3xl font-bold text-gray-900">{price}</span>{" "}
          <span className="text-sm text-gray-500">{cadence}</span>
        </p>
      </div>
      <ul className="mb-6 flex-1 space-y-2">
        {features.map((feature) => (
          <li key={feature} className="flex items-start gap-2 text-sm text-gray-700">
            <span aria-hidden className="mt-0.5 text-green-600">
              ✓
            </span>
            {feature}
          </li>
        ))}
      </ul>
      {children}
    </section>
  );
}

function Banner({
  tone,
  children,
  onDismiss,
}: {
  tone: "success" | "info" | "warning";
  children: React.ReactNode;
  onDismiss?: () => void;
}) {
  const toneClasses: Record<typeof tone, string> = {
    success: "border-green-200 bg-green-50 text-green-800",
    info: "border-gray-200 bg-gray-50 text-gray-700",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div
      className={`mb-6 flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${toneClasses[tone]}`}
    >
      <span>{children}</span>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss"
          className="shrink-0 text-current opacity-60 hover:opacity-100"
        >
          ✕
        </button>
      )}
    </div>
  );
}
