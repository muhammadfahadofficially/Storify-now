import "server-only";

import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { sendEmail } from "@/lib/email/email";
import { escapeHtml } from "@/lib/email/escape-html";
import { Product, StockNotification } from "@/models";

interface ProductLike {
  _id: mongoose.Types.ObjectId;
  title?: string;
  name?: string;
  slug?: string;
  status?: string;
  inventory?: {
    quantity?: number;
    trackQuantity?: boolean;
    continueSellingWhenOutOfStock?: boolean;
  };
  variants?: Array<{
    _id?: mongoose.Types.ObjectId | string;
    inventory?: number;
    quantity?: number;
    status?: string;
  }>;
}

function isProductRestocked(product: ProductLike): boolean {
  if (product.status && product.status !== "active") return false;
  if (Array.isArray(product.variants) && product.variants.length > 0) {
    return product.variants.some((v) => {
      const qty = Number(v.inventory ?? v.quantity ?? 0);
      return qty > 0 && v.status !== "archived";
    });
  }
  if (product.inventory?.trackQuantity === false) return true;
  if (product.inventory?.continueSellingWhenOutOfStock) return true;
  return Number(product.inventory?.quantity ?? 0) > 0;
}

function isVariantRestocked(product: ProductLike, variantId: string | null): boolean {
  if (!variantId) return isProductRestocked(product);
  const v = product.variants?.find((item) => String(item._id) === variantId);
  if (!v) return false;
  return Number(v.inventory ?? v.quantity ?? 0) > 0 && v.status !== "archived";
}

/**
 * Notify pending back-in-stock subscribers when a product or variant has stock again.
 * Uses atomic per-row status transitions (`pending` -> `notified`) and `dedupeKey`
 * so concurrent saves or retries never double-send.
 */
export async function notifyBackInStockForProduct(productId: string): Promise<{
  checked: number;
  notified: number;
}> {
  if (!mongoose.Types.ObjectId.isValid(productId)) {
    return { checked: 0, notified: 0 };
  }

  await connectDB();

  const product = (await Product.findById(productId)
    .select("title name slug status inventory variants")
    .lean()) as ProductLike | null;

  if (!product || !isProductRestocked(product)) {
    return { checked: 0, notified: 0 };
  }

  const pending = await StockNotification.find({
    productId: product._id,
    status: "pending",
  })
    .limit(200)
    .lean();

  if (pending.length === 0) {
    return { checked: 0, notified: 0 };
  }

  const baseUrl = (
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.BETTER_AUTH_URL ||
    ""
  ).replace(/\/+$/, "");

  const productTitle = product.title || product.name || "Your requested item";
  const productPath = product.slug
    ? `/products/${encodeURIComponent(product.slug)}`
    : `/products/${String(product._id)}`;

  let notified = 0;

  for (const sub of pending) {
    if (!isVariantRestocked(product, sub.variantId ?? null)) {
      continue;
    }

    // Atomically claim this pending row so concurrent restocks cannot double-send.
    const claimed = await StockNotification.findOneAndUpdate(
      { _id: sub._id, status: "pending" },
      { $set: { status: "notified", notifiedAt: new Date() } },
      { new: true },
    ).lean();

    if (!claimed) continue;

    const productUrl = baseUrl ? `${baseUrl}${productPath}` : productPath;
    const unsubscribeUrl = baseUrl
      ? `${baseUrl}/api/stock-notify/unsubscribe?token=${encodeURIComponent(sub.unsubscribeToken)}`
      : `/api/stock-notify/unsubscribe?token=${encodeURIComponent(sub.unsubscribeToken)}`;

    const safeTitle = escapeHtml(productTitle);
    const safeProductUrl = escapeHtml(productUrl);
    const safeUnsubscribeUrl = escapeHtml(unsubscribeUrl);

    const sent = await sendEmail({
      to: sub.email,
      subject: `${productTitle} is back in stock`,
      dedupeKey: `back-in-stock:${String(sub._id)}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;">
          <h2 style="margin:0 0 12px;font-size:20px;">Good news &mdash; it&rsquo;s back in stock</h2>
          <p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
            <strong>${safeTitle}</strong> is available again. Stock can be limited, so you may want to order soon.
          </p>
          <p style="margin:0 0 24px;">
            <a href="${safeProductUrl}" style="display:inline-block;padding:10px 18px;border-radius:9999px;background:#111827;color:#ffffff;text-decoration:none;font-size:14px;font-weight:600;">
              View product
            </a>
          </p>
          <p style="margin:0;font-size:12px;color:#6b7280;">
            You received this one-time alert because you asked to be notified when this item returned to stock.
            <a href="${safeUnsubscribeUrl}" style="color:#6b7280;text-decoration:underline;">Unsubscribe</a>.
          </p>
        </div>
      `,
    });

    if (sent) {
      notified += 1;
    } else {
      // Revert to pending if SMTP is not configured or send failed so a later
      // configured run can still deliver without falsely marking notified.
      await StockNotification.updateOne(
        { _id: sub._id, status: "notified" },
        { $set: { status: "pending", notifiedAt: null } },
      );
    }
  }

  return { checked: pending.length, notified };
}
