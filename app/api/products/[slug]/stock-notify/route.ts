import crypto from "node:crypto";
import mongoose from "mongoose";
import * as z from "zod";
import { withApi } from "@/lib/api/handler";
import { validateBody } from "@/lib/api/validate";
import { errorResponse, successResponse } from "@/lib/api/response";
import { Product, StockNotification } from "@/models";

const StockNotifySchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").max(254).optional(),
  variantId: z.string().trim().max(100).optional().nullable(),
  locale: z.string().trim().max(16).optional(),
});

/**
 * POST /api/products/[slug]/stock-notify
 * Subscribe a signed-in user or guest email to a one-time back-in-stock alert.
 */
export const POST = withApi<{ slug: string }>(
  {
    auth: "optional",
    rateLimit: { action: "store:stock-notify", preset: "moderate" },
  },
  async ({ request, params, session }) => {
    const parsed = await validateBody(request, StockNotifySchema);
    if (!parsed.ok) return parsed.response;

    const rawEmail = (session?.user?.email || parsed.data.email || "").trim().toLowerCase();
    if (!rawEmail || !z.string().email().safeParse(rawEmail).success) {
      return errorResponse("Please provide a valid email address.", 400);
    }

    const key = decodeURIComponent(params.slug || "").trim();
    if (!key) {
      return errorResponse("Product not found.", 404);
    }

    const query = mongoose.Types.ObjectId.isValid(key)
      ? { $or: [{ _id: key }, { slug: key }] }
      : { slug: key };

    const product = (await Product.findOne(query)
      .select("_id status inventory variants")
      .lean()) as {
      _id: mongoose.Types.ObjectId;
      status?: string;
      inventory?: {
        quantity?: number;
        trackQuantity?: boolean;
        continueSellingWhenOutOfStock?: boolean;
      };
      variants?: Array<{ _id?: mongoose.Types.ObjectId | string; inventory?: number; quantity?: number }>;
    } | null;

    if (!product || product.status === "archived") {
      return errorResponse("Product not found.", 404);
    }

    const variantId = parsed.data.variantId ? String(parsed.data.variantId).trim() : null;
    if (variantId && Array.isArray(product.variants) && product.variants.length > 0) {
      const matched = product.variants.find((v) => String(v._id) === variantId);
      if (!matched) {
        return errorResponse("Selected option is no longer available.", 404);
      }
      if (Number(matched.inventory ?? matched.quantity ?? 0) > 0) {
        return successResponse({
          subscribed: false,
          reason: "in_stock",
          message: "This item is already in stock.",
        });
      }
    } else if (
      product.inventory?.trackQuantity === false ||
      product.inventory?.continueSellingWhenOutOfStock ||
      Number(product.inventory?.quantity ?? 0) > 0
    ) {
      return successResponse({
        subscribed: false,
        reason: "in_stock",
        message: "This item is already in stock.",
      });
    }

    const existing = await StockNotification.findOne({
      productId: product._id,
      variantId,
      email: rawEmail,
      status: "pending",
    }).lean();

    if (existing) {
      return successResponse({
        subscribed: true,
        alreadySubscribed: true,
        message: "Subscription saved. We will notify you when this item is back in stock.",
      });
    }

    const unsubscribeToken = crypto.randomBytes(24).toString("hex");
    try {
      await StockNotification.create({
        productId: product._id,
        variantId,
        email: rawEmail,
        userId: session?.user?.id ?? null,
        locale: parsed.data.locale || "en",
        status: "pending",
        unsubscribeToken,
      });
    } catch (err: unknown) {
      // Handle race condition on the unique partial index gracefully as idempotent success.
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        return successResponse({
          subscribed: true,
          alreadySubscribed: true,
          message: "Subscription saved. We will notify you when this item is back in stock.",
        });
      }
      throw err;
    }

    return successResponse({
      subscribed: true,
      alreadySubscribed: false,
      message: "Subscription saved. We will notify you when this item is back in stock.",
    });
  },
);
