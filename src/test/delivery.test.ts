import { describe, expect, it } from "vitest";
import {
  demoInitialState,
  checkout,
  migrateState,
  reconcile,
  cancelOrder,
  updateOrder,
  advanceDelivery,
  activeUserId,
} from "@/features/marketplace/operations";
import {
  acceptDelivery,
  declineDelivery,
  deliveryEarnings,
  deliveryProfile,
  eligibleDelivery,
  updateDelivery,
  reassignDelivery,
} from "@/features/marketplace/delivery";
import { registerAccount, signInAccount } from "@/features/marketplace/enhancements";
const fresh = () => structuredClone(demoInitialState);
const job = () => {
  const s = checkout(
    { ...fresh(), cart: { turbo: 1 } },
    { name: "Buyer", phone: "+2207654321", address: "Bakau", fulfilment: "Delivery" },
  );
  return { ...s, role: "Delivery", accountIds: { Delivery: "delivery-2" } };
};
describe("connected delivery management", () => {
  it("creates an unassigned opportunity with its actual order fee", () => {
    const s = job();
    const d = s.deliveries[0]!;
    expect(d).toMatchObject({ personnelId: "", status: "Awaiting Acceptance", fee: 250 });
    expect(d.history).toHaveLength(1);
    expect(eligibleDelivery(s, d)).toBe(true);
  });
  it("assigns the actual account and prevents a second acceptance", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    const accepted = reconcile(s, acceptDelivery(s, id));
    expect(accepted.deliveries[0]).toMatchObject({ personnelId: "delivery-2", status: "Accepted" });
    expect(accepted.orders[0]?.status).toBe("Confirmed");
    const other = { ...accepted, accountIds: { Delivery: "delivery-1" } };
    expect(acceptDelivery(other, id)).toBe(other);
    expect(eligibleDelivery(other, other.deliveries[0]!)).toBe(false);
  });
  it("declines only for that account and leaves the job available to others", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    const declined = reconcile(s, declineDelivery(s, id));
    expect(eligibleDelivery(declined, declined.deliveries[0]!)).toBe(false);
    expect(eligibleDelivery(declined, declined.deliveries[0]!, "delivery-1")).toBe(true);
  });
  it("enforces availability, service area and suspended account restrictions", () => {
    const s = job();
    const d = s.deliveries[0]!;
    for (const availability of ["Busy", "Offline"] as const) {
      const unavailable = {
        ...s,
        deliveryProfiles: { "delivery-2": { ...deliveryProfile(s), availability } },
      };
      expect(acceptDelivery(unavailable, d.id)).toBe(unavailable);
    }
    const outside = {
      ...s,
      deliveryProfiles: { "delivery-2": { ...deliveryProfile(s), serviceAreas: ["Basse"] } },
    };
    expect(eligibleDelivery(outside, d)).toBe(false);
    const suspended = {
      ...s,
      users: s.users.map((u) => (u.id === "delivery-2" ? { ...u, status: "Suspended" } : u)),
    };
    expect(acceptDelivery(suspended, d.id)).toBe(suspended);
  });
  it("requires exact progress, updates the timeline and completes the same order", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    let accepted = reconcile(s, acceptDelivery(s, id));
    expect(updateDelivery(accepted, id, "Delivered")).toBe(accepted);
    for (const status of [
      "Heading to Pickup",
      "Arrived at Pickup",
      "Picked Up",
      "On the Way to Customer",
      "Arrived at Destination",
      "Delivered",
    ])
      accepted = reconcile(accepted, updateDelivery(accepted, id, status));
    expect(accepted.deliveries[0]?.status).toBe("Delivered");
    expect(accepted.deliveries[0]?.history).toHaveLength(8);
    expect(accepted.deliveries[0]?.completedAt).toBeTruthy();
    expect(accepted.orders[0]?.status).toBe("Completed");
    expect(advanceDelivery(accepted, id)).toBe(accepted);
    expect(deliveryEarnings(accepted).total).toBe(250);
  });
  it("requires failure reasons, shares failed status and excludes failed jobs from earnings", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    const accepted = reconcile(s, acceptDelivery(s, id));
    expect(updateDelivery(accepted, id, "Failed Delivery", "  ")).toBe(accepted);
    const failed = reconcile(
      accepted,
      updateDelivery(accepted, id, "Failed Delivery", "Customer unavailable"),
    );
    expect(failed.deliveries[0]?.failureReason).toBe("Customer unavailable");
    expect(failed.orders[0]?.status).toBe("Failed Delivery");
    expect(failed.deliveries[0]?.history?.at(-1)?.reason).toBe("Customer unavailable");
    expect(deliveryEarnings(failed).total).toBe(0);
  });
  it("notifies the customer, correct seller and delivery account on acceptance", () => {
    const s = job();
    const accepted = acceptDelivery(s, s.deliveries[0]!.id);
    const recipients = accepted.notifications
      .filter((n) => n.text.includes(": Accepted"))
      .map((n) => n.userId);
    expect(recipients).toContain("customer-1");
    expect(recipients).toContain("user-dealer-1");
    expect(recipients).toContain("delivery-2");
  });
  it("blocks foreign delivery changes through both operations and shared reconciliation", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    const accepted = acceptDelivery(s, id);
    const other = { ...accepted, accountIds: { Delivery: "delivery-1" } };
    expect(updateDelivery(other, id, "Heading to Pickup")).toBe(other);
    const forged = reconcile(other, {
      ...other,
      deliveries: other.deliveries.map((d) => ({
        ...d,
        personnelId: "delivery-1",
        status: "Delivered",
        fee: 9999,
      })),
    });
    expect(forged.deliveries[0]).toEqual(accepted.deliveries[0]);
    const forgedOrder = reconcile(other, {
      ...other,
      deliveries: other.deliveries.map((d) => ({
        ...d,
        personnelId: "delivery-1",
        status: "Delivered",
      })),
      orders: other.orders.map((o) => ({ ...o, status: "Completed" })),
    });
    expect(forgedOrder.orders[0]?.status).toBe("Confirmed");
  });
  it("cancels the assignment when the customer cancels a pending order", () => {
    const s = job();
    const customer = { ...s, role: "Customer" };
    const cancelled = reconcile(customer, cancelOrder(customer, customer.orders[0]!.id));
    expect(cancelled.deliveries[0]?.status).toBe("Cancelled");
    expect(cancelled.products.find((p) => p.id === "turbo")?.stock).toBe(8);
    expect(eligibleDelivery(cancelled, cancelled.deliveries[0]!, "delivery-2")).toBe(false);
  });
  it("allows only administrators to return eligible jobs to the pool", () => {
    const s = job();
    const id = s.deliveries[0]!.id;
    const accepted = acceptDelivery(s, id);
    expect(reassignDelivery(accepted, id)).toBe(accepted);
    const admin = { ...accepted, role: "Admin" };
    const returned = reconcile(admin, reassignDelivery(admin, id));
    expect(returned.deliveries[0]).toMatchObject({
      personnelId: "",
      status: "Awaiting Acceptance",
    });
    const moving = updateDelivery(accepted, id, "Heading to Pickup");
    const adminMoving = { ...moving, role: "Admin" };
    expect(reassignDelivery(adminMoving, id)).toBe(adminMoving);
  });
  it("computes today, week, month and total from completed fee records", () => {
    const s = job();
    s.deliveries = [
      {
        ...s.deliveries[0]!,
        id: "today",
        personnelId: "delivery-2",
        status: "Delivered",
        fee: 310,
        completedAt: "2026-12-26T10:00:00",
      },
      {
        ...s.deliveries[0]!,
        id: "week",
        personnelId: "delivery-2",
        status: "Delivered",
        fee: 170,
        completedAt: "2026-12-23T10:00:00",
      },
      {
        ...s.deliveries[0]!,
        id: "month",
        personnelId: "delivery-2",
        status: "Delivered",
        fee: 420,
        completedAt: "2026-12-01T10:00:00",
      },
      {
        ...s.deliveries[0]!,
        id: "old",
        personnelId: "delivery-2",
        status: "Delivered",
        fee: 50,
        completedAt: "2026-11-10T10:00:00",
      },
      {
        ...s.deliveries[0]!,
        id: "failed",
        personnelId: "delivery-2",
        status: "Failed Delivery",
        fee: 900,
      },
    ];
    expect(deliveryEarnings(s, "delivery-2", new Date("2026-12-26T18:00:00"))).toMatchObject({
      today: 310,
      week: 480,
      month: 900,
      total: 950,
      count: 4,
    });
  });
  it("migrates legacy deliveries without erasing completed assignments or IDs", () => {
    const s = fresh();
    s.deliveries = [
      { id: "legacy", orderId: "DP-2048", status: "Assigned", personnelId: "delivery-1" },
      { id: "done", orderId: "DP-2048", status: "Delivery completed", personnelId: "delivery-2" },
    ];
    const migrated = migrateState(s);
    expect(migrated.deliveries[0]).toMatchObject({
      id: "legacy",
      personnelId: "",
      status: "Awaiting Acceptance",
    });
    expect(migrated.deliveries[1]).toMatchObject({
      id: "done",
      personnelId: "delivery-2",
      status: "Delivered",
      fee: 250,
    });
  });
  it("registers and signs in delivery personnel with their own vehicle and service profile", () => {
    const account = {
      id: "registered-delivery",
      name: "Driver",
      phone: "7654321",
      role: "Delivery" as const,
      salt: "test",
      passwordHash: "hash",
      deliveryProfile: {
        ...deliveryProfile(job()),
        name: "Driver",
        location: "Bakau",
        registration: "BJL 123",
        serviceAreas: ["Bakau"],
      },
    };
    const registered = reconcile(fresh(), registerAccount(fresh(), account));
    expect(activeUserId(registered)).toBe(account.id);
    expect(deliveryProfile(registered).registration).toBe("BJL 123");
    expect(signInAccount({ ...registered, role: "Customer" }, registered.accounts[0]!).role).toBe(
      "Delivery",
    );
    expect(registerAccount(registered, { ...account, id: "duplicate", phone: "+2207654321" })).toBe(
      registered,
    );
    const invalid = {
      ...account,
      deliveryProfile: { ...account.deliveryProfile, registration: "" },
    };
    expect(registerAccount(fresh(), invalid).accounts).toHaveLength(0);
  });
  it("keeps another delivery profile unchanged", () => {
    const s = job();
    s.deliveryProfiles = { "delivery-1": deliveryProfile(s, "delivery-1") };
    const changed = reconcile(s, {
      ...s,
      deliveryProfiles: {
        "delivery-1": { ...deliveryProfile(s, "delivery-1"), availability: "Offline" },
      },
    });
    expect(changed.deliveryProfiles?.["delivery-1"]?.availability).toBe("Available");
  });
  it("prevents a dealer from completing a delivery order before delivery completion", () => {
    const s = job();
    s.orders[0]!.status = "Out for delivery";
    const dealer = { ...s, role: "Dealer", activeDealerId: "dealer-1" };
    expect(updateOrder(dealer, s.orders[0]!.id, "Completed")).toBe(dealer);
  });
});
