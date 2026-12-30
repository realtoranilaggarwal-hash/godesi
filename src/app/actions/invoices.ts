"use server";

import { redirect } from "next/navigation";
import { siteUrl } from "@/lib/format";
import { findInvoice, invoicePaid } from "@/lib/invoices";
import { getStripe, stripeEnabled } from "@/lib/stripe";

export async function startInvoiceCheckout(formData: FormData) {
  const invoice = findInvoice(String(formData.get("key") ?? ""));
  if (!invoice || !stripeEnabled()) redirect("/venmo");
  const back = `${siteUrl()}/pay/${invoice.key}`;
  if (await invoicePaid(invoice.key)) redirect(back);

  const metadata = { kind: "invoice", invoiceKey: invoice.key };
  const yearly = Boolean(invoice.renewsYearly);
  const session = await getStripe().checkout.sessions.create({
    mode: yearly ? "subscription" : "payment",
    ...(invoice.email ? { customer_email: invoice.email } : {}),
    payment_method_types: ["card"],
    metadata,
    ...(yearly ? { subscription_data: { metadata } } : { payment_intent_data: { metadata } }),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "usd",
          unit_amount: invoice.amountMinor,
          ...(yearly ? { recurring: { interval: "year" as const } } : {}),
          product_data: {
            name: `${invoice.title} — ${invoice.client}`,
            description: invoice.description,
          },
        },
      },
    ],
    success_url: `${back}?paid=1`,
    cancel_url: back,
  });
  redirect(session.url ?? back);
}
