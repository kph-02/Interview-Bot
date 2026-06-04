import { Router } from "express";
import type Stripe from "stripe";
import { CheckoutRequestSchema } from "@interview-bot/shared";
import { env } from "../env.js";
import { requireAuth } from "../middleware/auth.js";
import {
  createCheckoutSession,
  createPortalSession,
  getOrCreateCustomer,
  getStripe,
  syncSubscriptionFromStripe,
} from "../services/stripe.js";
import { validateBody } from "../utils/validate.js";

export const billingRouter = Router();

billingRouter.get("/config", (_req, res) => {
  res.json({
    stripeEnabled: env.hasStripe,
    prices: {
      proMonthly: env.STRIPE_PRICE_PRO_MONTHLY ?? null,
      proYearly: env.STRIPE_PRICE_PRO_YEARLY ?? null,
    },
  });
});

billingRouter.get("/status", requireAuth, (req, res) => {
  const sub = req.subscription;
  res.json({
    plan: sub?.plan ?? "free",
    status: sub?.status ?? "inactive",
    currentPeriodEnd: sub?.currentPeriodEnd?.toISOString() ?? null,
    cancelAtPeriodEnd: sub?.cancelAtPeriodEnd ?? false,
  });
});

billingRouter.post(
  "/checkout",
  requireAuth,
  validateBody(CheckoutRequestSchema),
  async (req, res, next) => {
    try {
      if (!env.hasStripe) {
        res.status(400).json({ error: "Billing is not configured." });
        return;
      }

      const { priceId } = req.body;
      const configuredPrices = [
        env.STRIPE_PRICE_PRO_MONTHLY,
        env.STRIPE_PRICE_PRO_YEARLY,
      ].filter((id): id is string => Boolean(id));

      if (configuredPrices.length > 0 && !configuredPrices.includes(priceId)) {
        res.status(400).json({ error: "Invalid price." });
        return;
      }

      const session = await createCheckoutSession({
        user: req.user!,
        priceId,
      });

      if (!session.url) {
        next(new Error("Checkout session missing url"));
        return;
      }

      res.json({ url: session.url });
    } catch (err) {
      next(err);
    }
  },
);

billingRouter.post("/portal", requireAuth, async (req, res, next) => {
  try {
    if (!env.hasStripe) {
      res.status(400).json({ error: "Billing is not configured." });
      return;
    }

    const customerId =
      req.user!.stripeCustomerId ?? (await getOrCreateCustomer(req.user!));
    const session = await createPortalSession(customerId);

    if (!session.url) {
      next(new Error("Portal session missing url"));
      return;
    }

    res.json({ url: session.url });
  } catch (err) {
    next(err);
  }
});

billingRouter.post("/webhook", async (req, res, next) => {
  try {
    if (!env.STRIPE_WEBHOOK_SECRET) {
      res.status(400).json({ error: "Webhook not configured." });
      return;
    }

    const sig = req.headers["stripe-signature"];
    if (!sig || typeof sig !== "string") {
      res.status(400).json({ error: "Missing stripe-signature header." });
      return;
    }

    let event: Stripe.Event;
    try {
      event = getStripe().webhooks.constructEvent(
        req.body as Buffer,
        sig,
        env.STRIPE_WEBHOOK_SECRET,
      );
    } catch {
      res.status(400).json({ error: "Webhook signature verification failed." });
      return;
    }

    const stripe = getStripe();

    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        if (session.subscription) {
          const subscriptionId =
            typeof session.subscription === "string"
              ? session.subscription
              : session.subscription.id;
          const subscription =
            await stripe.subscriptions.retrieve(subscriptionId);
          await syncSubscriptionFromStripe(
            subscription,
            session.client_reference_id,
          );
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        await syncSubscriptionFromStripe(subscription);
        break;
      }
      default:
        break;
    }

    res.json({ received: true });
  } catch (err) {
    next(err);
  }
});
