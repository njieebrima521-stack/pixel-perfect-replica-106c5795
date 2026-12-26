import {
  deliverySteps,
  type DemoState,
  type DeliveryAssignment,
  type DeliveryProfile,
  type Order,
} from "./data";
import { activeUserId, canOperate, notify } from "./operations";

export const deliveryTerminal = ["Delivered", "Failed Delivery", "Cancelled"];
const legacyStatuses: Record<string, string> = {
  Assigned: "Awaiting Acceptance",
  "Heading to seller": "Heading to Pickup",
  "Item collected": "Picked Up",
  "In transit": "On the Way to Customer",
  "Delivery completed": "Delivered",
};
export function normalizeDelivery(d: DeliveryAssignment, order?: Order): DeliveryAssignment {
  const status = legacyStatuses[d.status] ?? d.status;
  const date = d.assignedAt ?? order?.date ?? "2026-12-24T08:00:00Z";
  return {
    ...d,
    status,
    personnelId: status === "Awaiting Acceptance" ? "" : d.personnelId,
    fee: d.fee ?? order?.deliveryFee ?? 0,
    assignedAt: date,
    declinedBy: d.declinedBy ?? [],
    history: d.history?.length
      ? d.history.map((h) => ({ ...h, status: legacyStatuses[h.status] ?? h.status }))
      : [{ status, date }],
    ...(status === "Delivered" ? { completedAt: d.completedAt ?? date } : {}),
  };
}
export function deliveryProfile(s: DemoState, id = activeUserId(s)): DeliveryProfile {
  const stored = s.deliveryProfiles?.[id];
  if (stored) return stored;
  const account = s.accounts.find((a) => a.id === id);
  return (
    account?.deliveryProfile ?? {
      name: account?.name ?? s.users.find((u) => u.id === id)?.name ?? "Delivery personnel",
      phone: account?.phone ?? "+220 000 0000 (sample)",
      photo: "",
      location: "The Gambia",
      region: "Kanifing",
      serviceAreas: ["The Gambia"],
      vehicleType: "Motorcycle",
      registration: "Demo vehicle",
      availability: "Available",
    }
  );
}
export function eligibleDelivery(
  s: DemoState,
  d: DeliveryAssignment,
  id = activeUserId(s),
): boolean {
  const user = s.users.find((u) => u.id === id);
  const profile = deliveryProfile(s, id);
  const order = s.orders.find((o) => o.id === d.orderId);
  const location =
    `${order?.address ?? ""} ${order?.items[0]?.product.location ?? ""}`.toLowerCase();
  return (
    user?.role === "Delivery" &&
    user.status === "Active" &&
    profile.availability === "Available" &&
    !d.personnelId &&
    d.status === "Awaiting Acceptance" &&
    !!order &&
    order.status !== "Cancelled" &&
    order.customerId !== id &&
    order.dealerId !== id &&
    !(d.declinedBy ?? []).includes(id) &&
    profile.serviceAreas.some(
      (area) => area === "The Gambia" || location.includes(area.toLowerCase()),
    )
  );
}
function deliveryNotice(s: DemoState, d: DeliveryAssignment, status: string): DemoState {
  const order = s.orders.find((o) => o.id === d.orderId);
  if (!order) return s;
  const seller =
    s.users.find((u) => u.id === order.dealerId || u.dealerId === order.dealerId)?.id ?? "";
  return notify(
    s,
    `delivery:${d.id}:${status}`,
    `Delivery ${order.id}: ${status}${d.failureReason ? ` — ${d.failureReason}` : ""}.`,
    [order.customerId ?? "", seller, d.personnelId, "admin-1"].filter(Boolean),
    "/orders",
  );
}
export function acceptDelivery(s: DemoState, id: string): DemoState {
  const d = s.deliveries.find((x) => x.id === id);
  if (s.role !== "Delivery" || !canOperate(s) || !d || !eligibleDelivery(s, d)) return s;
  const date = new Date().toISOString();
  const accepted = {
    ...d,
    personnelId: activeUserId(s),
    status: "Accepted",
    history: [...(d.history ?? []), { status: "Accepted", date }],
  };
  return deliveryNotice(
    {
      ...s,
      deliveries: s.deliveries.map((x) => (x.id === id ? accepted : x)),
      orders: s.orders.map((o) =>
        o.id === d.orderId && o.status === "Pending" ? { ...o, status: "Confirmed" } : o,
      ),
    },
    accepted,
    "Accepted",
  );
}
export function declineDelivery(s: DemoState, id: string): DemoState {
  const d = s.deliveries.find((x) => x.id === id);
  if (s.role !== "Delivery" || !d || !eligibleDelivery(s, d)) return s;
  return {
    ...s,
    deliveries: s.deliveries.map((x) =>
      x.id === id ? { ...x, declinedBy: [...(x.declinedBy ?? []), activeUserId(s)] } : x,
    ),
  };
}
export function allowedDeliveryStatuses(d: DeliveryAssignment): string[] {
  if (deliveryTerminal.includes(d.status) || d.status === "Awaiting Acceptance") return [];
  const next = deliverySteps[deliverySteps.indexOf(d.status) + 1];
  return [
    ...(next ? [next] : []),
    "Failed Delivery",
    ...(["Accepted", "Heading to Pickup", "Arrived at Pickup"].includes(d.status)
      ? ["Cancelled"]
      : []),
  ];
}
export function updateDelivery(s: DemoState, id: string, status: string, reason = ""): DemoState {
  const d = s.deliveries.find((x) => x.id === id);
  const order = s.orders.find((o) => o.id === d?.orderId);
  if (
    !d ||
    !order ||
    !canOperate(s) ||
    order.status === "Cancelled" ||
    (s.role !== "Admin" && (s.role !== "Delivery" || d.personnelId !== activeUserId(s))) ||
    !allowedDeliveryStatuses(d).includes(status) ||
    (status === "Failed Delivery" && !reason.trim())
  )
    return s;
  const date = new Date().toISOString();
  const updated: DeliveryAssignment = {
    ...d,
    status,
    history: [
      ...(d.history ?? []),
      { status, date, ...(reason.trim() ? { reason: reason.trim() } : {}) },
    ],
    ...(status === "Failed Delivery" ? { failureReason: reason.trim() } : {}),
    ...(status === "Delivered" ? { completedAt: date } : {}),
  };
  const orderStatus =
    status === "Delivered"
      ? "Completed"
      : status === "Failed Delivery"
        ? "Failed Delivery"
        : status === "Cancelled"
          ? "Cancelled"
          : ["Picked Up", "On the Way to Customer", "Arrived at Destination"].includes(status)
            ? "Out for delivery"
            : order.status;
  return deliveryNotice(
    {
      ...s,
      deliveries: s.deliveries.map((x) => (x.id === id ? updated : x)),
      orders: s.orders.map((o) => (o.id === order.id ? { ...o, status: orderStatus } : o)),
      requests: s.requests.map((r) =>
        r.orderId === order.id && deliveryTerminal.includes(status)
          ? { ...r, status: orderStatus }
          : r,
      ),
    },
    updated,
    status,
  );
}
export function reassignDelivery(s: DemoState, id: string): DemoState {
  const d = s.deliveries.find((x) => x.id === id);
  if (
    s.role !== "Admin" ||
    !canOperate(s) ||
    !d ||
    !["Awaiting Acceptance", "Accepted"].includes(d.status)
  )
    return s;
  const updated = {
    ...d,
    personnelId: "",
    declinedBy: [],
    status: "Awaiting Acceptance",
    history: [
      ...(d.history ?? []),
      {
        status: "Awaiting Acceptance",
        date: new Date().toISOString(),
        reason: "Administrator returned job to available pool",
      },
    ],
  };
  const next = deliveryNotice(
    { ...s, deliveries: s.deliveries.map((x) => (x.id === id ? updated : x)) },
    updated,
    "Awaiting Acceptance",
  );
  return notify(
    next,
    `reassignment:${id}:${updated.history.length}`,
    `Delivery ${d.orderId} returned to the available pool.`,
    [
      d.personnelId,
      ...next.users.filter((u) => u.id && eligibleDelivery(next, updated, u.id)).map((u) => u.id!),
    ].filter(Boolean),
    "/workspace/delivery/available",
  );
}
export function deliveryEarnings(s: DemoState, id = activeUserId(s), now = new Date()) {
  const completed = s.deliveries.filter((d) => d.personnelId === id && d.status === "Delivered");
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const week = new Date(start);
  week.setDate(week.getDate() - ((week.getDay() + 6) % 7));
  const month = new Date(now.getFullYear(), now.getMonth(), 1);
  const sum = (since?: Date) =>
    completed
      .filter(
        (d) =>
          !since ||
          (Date.parse(d.completedAt ?? "") >= since.getTime() &&
            Date.parse(d.completedAt ?? "") <= now.getTime()),
      )
      .reduce((n, d) => n + (d.fee ?? 0), 0);
  return {
    today: sum(start),
    week: sum(week),
    month: sum(month),
    total: sum(),
    count: completed.length,
    completed,
  };
}
export function reconciledDeliveries(
  previous: DemoState,
  incoming: DemoState,
): DeliveryAssignment[] {
  return previous.deliveries
    .map((old) => {
      const d = incoming.deliveries.find((x) => x.id === old.id);
      if (!d) return old;
      if (JSON.stringify(d) === JSON.stringify(old)) return old;
      const attempts = [
        acceptDelivery(previous, old.id),
        declineDelivery(previous, old.id),
        updateDelivery(previous, old.id, d.status, d.failureReason ?? ""),
      ];
      if (previous.role === "Admin") attempts.push(reassignDelivery(previous, old.id));
      for (const attempt of attempts) {
        if (attempt === previous) continue;
        const valid = attempt.deliveries.find((x) => x.id === old.id)!;
        if (
          valid.status === d.status &&
          valid.personnelId === d.personnelId &&
          JSON.stringify(valid.declinedBy) === JSON.stringify(d.declinedBy) &&
          valid.fee === d.fee
        )
          return valid;
      }
      return old;
    })
    .concat(
      incoming.deliveries.filter(
        (d) =>
          !previous.deliveries.some((old) => old.id === d.id) &&
          incoming.orders.some(
            (o) =>
              o.id === d.orderId &&
              !previous.orders.some((old) => old.id === o.id) &&
              o.customerId === activeUserId(previous),
          ),
      ),
    );
}
