import mongoose, { Document, Model, Schema } from "mongoose";

export type StockNotificationStatus = "pending" | "notified" | "unsubscribed";

export interface IStockNotification extends Document {
  _id: mongoose.Types.ObjectId;
  productId: mongoose.Types.ObjectId;
  variantId: string | null;
  email: string;
  userId?: string | null;
  locale: string;
  status: StockNotificationStatus;
  unsubscribeToken: string;
  notifiedAt?: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const StockNotificationSchema = new Schema<IStockNotification>(
  {
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    variantId: {
      type: String,
      default: null,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    userId: {
      type: String,
      default: null,
      trim: true,
    },
    locale: {
      type: String,
      default: "en",
      trim: true,
      maxlength: 16,
    },
    status: {
      type: String,
      enum: ["pending", "notified", "unsubscribed"],
      default: "pending",
      index: true,
    },
    unsubscribeToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    notifiedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

// Prevent duplicate active (pending) subscriptions for the same product, variant, and normalized email.
StockNotificationSchema.index(
  { productId: 1, variantId: 1, email: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
    name: "uniq_pending_stock_notify_product_variant_email",
  },
);

StockNotificationSchema.index({ productId: 1, status: 1, createdAt: 1 });

export const StockNotification: Model<IStockNotification> =
  (mongoose.models.StockNotification as Model<IStockNotification>) ||
  mongoose.model<IStockNotification>("StockNotification", StockNotificationSchema);
