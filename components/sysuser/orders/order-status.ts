import type { BadgeTone } from "@/components/ui/badge";
import { STATUS_TRANSITIONS, type OrderStatus } from "@/lib/orders/constants";
import type { DeliveryEventName } from "@/lib/fulfilment/constants";

// One vocabulary for order status on the list and the order page.

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "Pending",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
};

export const ORDER_STATUS_TONE: Record<OrderStatus, BadgeTone> = {
  pending: "neutral",
  confirmed: "gold",
  shipped: "gold",
  delivered: "success",
  cancelled: "danger",
};

/** The verb staff read on the button that moves an order to this status. */
export const ORDER_ACTION_LABEL: Record<OrderStatus, string> = {
  pending: "Reopen",
  confirmed: "Confirm order",
  shipped: "Mark shipped",
  delivered: "Mark delivered",
  cancelled: "Cancel order",
};

/** The most likely next move: the first forward transition (never cancel). */
export function nextOrderStatus(status: OrderStatus): OrderStatus | null {
  return STATUS_TRANSITIONS[status]?.find((s) => s !== "cancelled") ?? null;
}

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Payment pending",
  completed: "Paid",
  refund_owed: "Refund owed",
};

export function paymentStatusTone(status: string): BadgeTone {
  return status === "completed" ? "success" : status === "refund_owed" ? "danger" : "neutral";
}

/** Every status change emails the customer; say so wherever one is made. */
export function statusChangedMessage(number: string, to: OrderStatus): string {
  return `Order ${number} is now ${ORDER_STATUS_LABEL[to].toLowerCase()}. The customer was emailed.`;
}

export const DELIVERY_EVENT_TONE: Record<DeliveryEventName, BadgeTone> = {
  packed: "neutral",
  dispatched: "gold",
  out_for_delivery: "gold",
  failed_attempt: "danger",
  delivered: "success",
  returned: "danger",
  exchanged: "neutral",
};
