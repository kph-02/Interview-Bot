import Stripe from "stripe";
import type { User } from "@prisma/client";
import { prisma } from "../db.js";
import { env } from "../env.js";

let client: Stripe | null = null;

/**
 * Lazily-instantiated Stripe client. Throws a clear error when used without a
 * configured secret key so misconfiguration surfaces at call sites rather than
 * at module load (the server must still boot without Stripe configured).
 */
export function getStripe(): Stripe {
  if (!env.STRIPE_SECRET_KEY) {
    throw new Error(
      "Stripe is not configured: set STRIPE_SECRET_KEY to enable billing.",
    );
  }
  if (!client) {
    client = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return client;
}

/**
 * Returns the user's Stripe customer id, creating the customer (and persisting
 * the id on both the User and its Subscription) on first use.
 */
export async function getOrCreateCustomer(user: User): Promise<string> {
  if (user.stripeCustomerId) return user.stripeCustomerId;

  const stripe = getStripe();
  const customer = await stripe.customers.create({
    email: user.email,
    name: user.name ?? undefined,
    metadata: { userId: user.id },
  });

  await prisma.user.update({
    where: { id: user.id },
    data: { stripeCustomerId: customer.id },
  });
  await prisma.subscription.updateMany({
    where: { userId: user.id },
    data: { stripeCustomerId: customer.id },
  });

  return customer.id;
}

export async function createCheckoutSession(params: {
  user: User;
  priceId: string;
}): Promise<Stripe.Checkout.Session> {
  const stripe = getStripe();
  const customerId = await getOrCreateCustomer(params.user);

  return stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    client_reference_id: params.user.id,
    line_items: [{ price: params.priceId, quantity: 1 }],
    success_url: `${env.APP_URL}/billing?status=success`,
    cancel_url: `${env.APP_URL}/billing?status=cancel`,
  });
}

export async function createPortalSession(
  customerId: string,
): Promise<Stripe.BillingPortal.Session> {
  const stripe = getStripe();
  return stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${env.APP_URL}/billing`,
  });
}

function customerIdFromSubscription(sub: Stripe.Subscription): string | null {
  if (typeof sub.customer === "string") return sub.customer;
  return sub.customer?.id ?? null;
}

/**
 * Upserts the local Subscription row from a Stripe Subscription object. The
 * user is resolved via `clientReferenceId` (set on the Checkout Session) when
 * provided, otherwise by matching the Stripe customer id.
 *
 * Note: in the current Stripe API version `current_period_end` lives on the
 * subscription *item* rather than the subscription itself.
 */
export async function syncSubscriptionFromStripe(
  sub: Stripe.Subscription,
  clientReferenceId?: string | null,
): Promise<void> {
  const customerId = customerIdFromSubscription(sub);

  let userId: string | null = null;
  if (clientReferenceId) {
    const user = await prisma.user.findUnique({
      where: { id: clientReferenceId },
      select: { id: true },
    });
    userId = user?.id ?? null;
  }
  if (!userId && customerId) {
    const user = await prisma.user.findUnique({
      where: { stripeCustomerId: customerId },
      select: { id: true },
    });
    userId = user?.id ?? null;
  }
  if (!userId) return; // Unknown user — nothing to sync.

  const item = sub.items.data[0];
  const isActive = sub.status === "active" || sub.status === "trialing";
  const currentPeriodEnd = item?.current_period_end
    ? new Date(item.current_period_end * 1000)
    : null;

  const data = {
    stripeSubscriptionId: sub.id,
    stripeCustomerId: customerId ?? undefined,
    stripePriceId: item?.price.id ?? null,
    status: sub.status,
    plan: isActive ? "pro" : "free",
    currentPeriodEnd,
    cancelAtPeriodEnd: sub.cancel_at_period_end,
  };

  await prisma.subscription.upsert({
    where: { userId },
    create: { userId, ...data },
    update: data,
  });

  if (customerId) {
    await prisma.user.updateMany({
      where: { id: userId, stripeCustomerId: null },
      data: { stripeCustomerId: customerId },
    });
  }
}
