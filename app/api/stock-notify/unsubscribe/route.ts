import { NextResponse } from "next/server";
import { withApi } from "@/lib/api/handler";
import { StockNotification } from "@/models";

/**
 * GET /api/stock-notify/unsubscribe?token=...
 * One-click unsubscribe for back-in-stock notification requests.
 */
export const GET = withApi({}, async ({ request }) => {
  const { searchParams } = new URL(request.url);
  const token = (searchParams.get("token") || "").trim();

  if (!token || token.length < 16) {
    return new NextResponse(
      "<!doctype html><html><body style=\"font-family:system-ui;padding:32px;text-align:center\"><h2>Invalid unsubscribe link</h2><p>This link is missing or invalid.</p></body></html>",
      { status: 400, headers: { "Content-Type": "text/html; charset=utf-8" } },
    );
  }

  await StockNotification.updateOne(
    { unsubscribeToken: token },
    { $set: { status: "unsubscribed" } },
  );

  return new NextResponse(
    "<!doctype html><html><body style=\"font-family:system-ui;padding:32px;text-align:center\"><h2>Unsubscribed</h2><p>You will no longer receive back-in-stock alerts for this item.</p></body></html>",
    { status: 200, headers: { "Content-Type": "text/html; charset=utf-8" } },
  );
});
