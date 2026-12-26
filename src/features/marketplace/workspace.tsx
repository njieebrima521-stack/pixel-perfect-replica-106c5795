import { DeliveryWorkspace } from "./delivery-ui";
import { moderateDealerListing } from "./listings";
import { IndividualModeration, MyListingsPage, readPhotos } from "./listing-ui";
import { BookingsPage } from "./booking-ui";
import { useState, type ReactNode } from "react";
import { Link, useParams } from "@tanstack/react-router";
import {
  LayoutDashboard,
  Package,
  Wrench,
  ShoppingBag,
  Truck,
  Users,
  ShieldCheck,
  Settings,
  Bell,
  Car,
  Plus,
  ArrowRight,
  MapPin,
  CheckCircle2,
  ClipboardList,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { useDemo } from "./store";
import { MarketplaceImage } from "./media";
import { money, initialProducts, sellers, deliverySteps, nextDelivery, type Product } from "./data";
import { Heading, Pick, Confirm } from "./ui";
import {
  activeDealer,
  dealerSales,
  activeUserId,
  canOperate,
  publicProduct,
  visibleOrders,
  submitOffer,
  updateOrder,
  allowedOrderStatuses,
  advanceDelivery,
} from "./operations";
import { RequestsPage, VehiclesPage, NotificationsPage, SettingsPage, RequestList } from "./pages";
const navigation: Record<string, { section: string; label: string; Icon: typeof Package }[]> = {
  mechanic: [
    { section: "dashboard", label: "Overview", Icon: LayoutDashboard },
    { section: "requests", label: "Part requests", Icon: Wrench },
    { section: "vehicles", label: "My vehicles", Icon: Car },
    { section: "listings", label: "My listings", Icon: Package },
    { section: "bookings", label: "Service requests", Icon: Wrench },
    { section: "orders", label: "Orders & fulfilment", Icon: ShoppingBag },
    { section: "notifications", label: "Notifications", Icon: Bell },
    { section: "profile", label: "Profile & settings", Icon: Settings },
  ],
  dealer: [
    { section: "dashboard", label: "Overview", Icon: LayoutDashboard },
    { section: "inventory", label: "Inventory", Icon: Package },
    { section: "requests", label: "Incoming requests", Icon: Wrench },
    { section: "offers", label: "Submitted offers", Icon: ClipboardList },
    { section: "orders", label: "Orders", Icon: ShoppingBag },
    { section: "fulfilment", label: "Pickup & delivery", Icon: Truck },
    { section: "store", label: "Store profile", Icon: ShieldCheck },
    { section: "notifications", label: "Notifications", Icon: Bell },
    { section: "profile", label: "Account settings", Icon: Settings },
  ],
  delivery: [
    { section: "dashboard", label: "Overview", Icon: LayoutDashboard },
    { section: "available", label: "Available deliveries", Icon: Truck },
    { section: "assigned", label: "My deliveries", Icon: ClipboardList },
    { section: "active", label: "Active deliveries", Icon: Truck },
    { section: "earnings", label: "Earnings", Icon: ShoppingBag },
    { section: "settings", label: "Settings", Icon: Settings },
    { section: "history", label: "Delivery history", Icon: CheckCircle2 },
    { section: "notifications", label: "Notifications", Icon: Bell },
    { section: "profile", label: "My profile", Icon: Users },
  ],
  admin: [
    { section: "dashboard", label: "Overview", Icon: LayoutDashboard },
    { section: "dealers", label: "Dealer verification", Icon: ShieldCheck },
    { section: "users", label: "User management", Icon: Users },
    { section: "moderation", label: "Product moderation", Icon: Package },
    { section: "inventory", label: "Inventory directory", Icon: ClipboardList },
    { section: "requests", label: "Part request directory", Icon: Wrench },
    { section: "orders", label: "Order management", Icon: ShoppingBag },
    { section: "deliveries", label: "Delivery oversight", Icon: Truck },
    { section: "activity", label: "Activity monitoring", Icon: LayoutDashboard },
    { section: "notifications", label: "Notifications", Icon: Bell },
    { section: "settings", label: "Platform settings", Icon: Settings },
  ],
};
export function WorkspacePage() {
  const { role, section } = useParams({ from: "/workspace/$role/$section" });
  const { state, setState, ready } = useDemo();
  if (!ready) return <div className="empty">Loading workspace…</div>;
  const label = role === "admin" ? "Admin" : role.charAt(0).toUpperCase() + role.slice(1);
  if (navigation[role] && state.role !== label)
    return (
      <div className="empty">
        <h2>Choose the matching demo account</h2>
        <p>This workspace belongs to a different role. Use the account switcher to explore it.</p>
        <Link to="/account" className="btn mt-5">
          Your account
        </Link>
      </div>
    );
  if (!navigation[role] || !navigation[role]!.some((item) => item.section === section))
    return (
      <div className="empty">
        <h2>Workspace not found</h2>
        <Link to="/account" className="btn mt-5">
          Explore accounts
        </Link>
      </div>
    );
  return (
    <div className="workspace">
      <aside className="side-nav">
        <span className="side-label">
          {role === "admin" ? "Administrator" : role.charAt(0).toUpperCase() + role.slice(1)}{" "}
          workspace
        </span>
        {navigation[role]!.map(({ section: s, label, Icon }) => (
          <Link
            key={s}
            to="/workspace/$role/$section"
            params={{ role, section: s }}
            className={section === s ? "active" : ""}
          >
            <Icon size={16} />
            {label}
          </Link>
        ))}
        <Link to="/">
          <ShoppingBag size={16} />
          Back to marketplace
        </Link>
      </aside>
      <div className="min-w-0">
        {role === "delivery" && (
          <div className="panel row mb-6">
            <div>
              <span className="muted text-sm">Simulated delivery account</span>
              <h3>{state.users.find((u) => u.id === activeUserId(state))?.name}</h3>
            </div>
            <Pick
              label="Active delivery account"
              value={
                state.users.find((u) => u.id === activeUserId(state))?.name ?? "Delivery personnel"
              }
              options={state.users.filter((u) => u.role === "Delivery").map((u) => u.name)}
              onChange={(name) =>
                setState((s) => ({
                  ...s,
                  accountIds: {
                    ...s.accountIds,
                    Delivery: s.users.find((u) => u.role === "Delivery" && u.name === name)!.id!,
                  },
                }))
              }
            />
          </div>
        )}
        {role === "dealer" && (
          <div className="panel row mb-6">
            <div>
              <span className="muted text-sm whitespace-nowrap">Demo dealer account</span>
              <h3>{activeDealer(state).name}</h3>
            </div>
            <Pick
              label="Active dealer account"
              value={activeDealer(state).name}
              options={state.dealers.map((d) => d.name)}
              onChange={(name) =>
                setState((s) => ({
                  ...s,
                  activeDealerId: s.dealers.find((d) => d.name === name)!.id,
                }))
              }
            />
          </div>
        )}
        {!canOperate(state) && (
          <div role="alert" className="toast-demo mb-6">
            This simulated account is suspended. Operational actions are disabled; an administrator
            can reactivate it.
          </div>
        )}
        <fieldset disabled={!canOperate(state)} className="min-w-0">
          {role === "delivery" && section !== "notifications" ? (
            <DeliveryWorkspace section={section} />
          ) : role === "admin" && section === "deliveries" ? (
            <DeliveryWorkspace section={section} />
          ) : section === "dashboard" ? (
            <Dashboard role={role} />
          ) : section === "notifications" ? (
            <NotificationsPage />
          ) : section === "profile" ? (
            <SettingsPage />
          ) : section === "vehicles" ? (
            <VehiclesPage />
          ) : section === "requests" ? (
            role === "mechanic" ? (
              <RequestsPage />
            ) : role === "dealer" ? (
              <DealerRequests />
            ) : (
              <>
                <Heading
                  title="Part request directory"
                  description="Review sourcing activity across the marketplace."
                />
                <RequestList />
              </>
            )
          ) : section === "listings" && role === "mechanic" ? (
            <MyListingsPage />
          ) : section === "bookings" && role === "mechanic" ? (
            <BookingsPage mechanic />
          ) : section === "inventory" || section === "moderation" ? (
            <>
              {role === "admin" && section === "moderation" && <IndividualModeration />}
              <Inventory admin={role === "admin"} moderation={section === "moderation"} />
            </>
          ) : section === "orders" || section === "fulfilment" ? (
            <OperationalOrders role={role} />
          ) : section === "assigned" || section === "history" || section === "deliveries" ? (
            <DeliveryWorkspace section={section} />
          ) : section === "users" ? (
            <AdminUsers />
          ) : section === "dealers" ? (
            <DealerVerification />
          ) : section === "store" ? (
            <StoreProfile />
          ) : section === "offers" ? (
            <SubmittedOffers />
          ) : section === "activity" ? (
            <Activity />
          ) : section === "settings" ? (
            <PlatformSettings />
          ) : (
            <div className="empty">
              <h2>This workspace page does not exist</h2>
              <Link
                to="/workspace/$role/$section"
                params={{ role, section: "dashboard" }}
                className="btn"
              >
                Return to overview
              </Link>
            </div>
          )}
        </fieldset>
      </div>
    </div>
  );
}
function Dashboard({ role }: { role: string }) {
  const { state } = useDemo();
  const products =
    role === "dealer"
      ? state.products.filter((p) => p.dealerId === state.activeDealerId)
      : state.products;
  const orders = visibleOrders(state, role);
  const deliveries = state.deliveries.filter(
    (d) => role === "admin" || d.personnelId === activeUserId(state),
  );
  const requests = state.requests.filter(
    (r) =>
      role === "admin" ||
      (role === "dealer" && r.status !== "Draft") ||
      r.ownerId === activeUserId(state),
  );
  const stats =
    role === "dealer"
      ? [
          ["Total listings", products.length],
          ["Active listings", products.filter((p) => p.published).length],
          [
            "Pending requests",
            requests.filter((r) => ["Awaiting offers", "Offers received"].includes(r.status))
              .length,
          ],
          ["Orders received", orders.length],
        ]
      : role === "admin"
        ? [
            ["Total users", state.users.length],
            ["Registered dealers", state.dealers.length],
            [
              "Pending applications",
              state.applications.filter((a) => a.status === "Pending").length,
            ],
            ["Active listings", products.filter((p) => p.published).length],
          ]
        : role === "delivery"
          ? [
              ["Assigned deliveries", deliveries.filter((d) => d.status !== "Delivered").length],
              [
                "In progress",
                deliveries.filter((d) => !["Awaiting Acceptance", "Delivered"].includes(d.status))
                  .length,
              ],
              ["Completed deliveries", deliveries.filter((d) => d.status === "Delivered").length],
              [
                "Today’s earnings",
                money(
                  deliveries
                    .filter((d) => d.status === "Delivered")
                    .reduce((sum, d) => sum + (d.fee ?? 0), 0),
                ),
              ],
            ]
          : [
              [
                "Open requests",
                requests.filter((r) => ["Awaiting offers", "Offers received"].includes(r.status))
                  .length,
              ],
              ["Dealer offers", requests.reduce((n, r) => n + r.offers.length, 0)],
              ["Selected offers", requests.filter((r) => !!r.selectedOfferId).length],
              [
                "Active orders",
                orders.filter((o) => !["Completed", "Cancelled"].includes(o.status)).length,
              ],
            ];
  return (
    <>
      <Heading
        title={
          role === "admin"
            ? "Marketplace overview"
            : role === "dealer"
              ? "Store overview"
              : role === "delivery"
                ? "Delivery overview"
                : "Workshop overview"
        }
        description={
          role === "admin"
            ? "Dealers, listings, users and orders."
            : "What needs your attention today."
        }
      ></Heading>
      <div className="stats">
        {stats.map(([title, value]) => (
          <div className="stat" key={title}>
            <span>{title}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="two-col">
        <div className="panel">
          <div className="section-head">
            <h2>
              {role === "dealer" || role === "mechanic"
                ? "Recent part requests"
                : role === "delivery"
                  ? "Today’s assignment"
                  : "Marketplace activity"}
            </h2>
          </div>
          {role === "delivery" ? (
            <div className="stack">
              <h3>
                {deliveries.filter((d) => d.status !== "Delivered").length} active assignments
              </h3>
              {deliveries
                .filter((d) => d.status !== "Delivered")
                .map((d) => (
                  <p className="muted text-xs" key={d.id}>
                    {d.orderId} · {d.status}
                  </p>
                ))}
              <Link
                className="btn"
                to="/workspace/$role/$section"
                params={{ role, section: "assigned" }}
              >
                View assignments
              </Link>
            </div>
          ) : (
            requests.slice(0, 3).map((r) => (
              <Link
                key={r.id}
                className="row py-4 border-b border-border"
                to="/request/$id"
                params={{ id: r.id }}
              >
                <div>
                  <h3>{r.part}</h3>
                  <p className="muted text-xs mt-2">{r.vehicle}</p>
                </div>
                <span className="badge">{r.status}</span>
              </Link>
            ))
          )}
        </div>
        <div className="panel stack">
          <h2>Quick actions</h2>
          {role === "dealer" ? (
            <>
              <Link
                className="btn"
                to="/workspace/$role/$section"
                params={{ role, section: "inventory" }}
              >
                Manage inventory <Plus size={14} />
              </Link>
              <Link
                className="btn secondary"
                to="/workspace/$role/$section"
                params={{ role, section: "requests" }}
              >
                Respond to requests
              </Link>
            </>
          ) : role === "admin" ? (
            <>
              <Link
                className="btn"
                to="/workspace/$role/$section"
                params={{ role, section: "dealers" }}
              >
                Review dealer applications
              </Link>
              <Link
                className="btn secondary"
                to="/workspace/$role/$section"
                params={{ role, section: "moderation" }}
              >
                Review product listings
              </Link>
            </>
          ) : role === "delivery" ? (
            <>
              <Link
                className="btn"
                to="/workspace/$role/$section"
                params={{ role, section: "assigned" }}
              >
                Manage delivery
              </Link>
              <Link
                className="btn secondary"
                to="/workspace/$role/$section"
                params={{ role, section: "history" }}
              >
                Delivery history
              </Link>
            </>
          ) : (
            <>
              <Link className="btn" to="/requests">
                Create a part request <Plus size={14} />
              </Link>
              <Link className="btn secondary" to="/search">
                Explore marketplace
              </Link>
              <Link className="btn secondary" to="/vehicles">
                Manage vehicles
              </Link>
            </>
          )}
        </div>
      </div>
      {role === "admin" && (
        <div className="stats mt-6">
          {[
            ["Pending moderation", products.filter((p) => p.moderation === "Pending").length],
            ["Total requests", state.requests.length],
            [
              "Active orders",
              orders.filter((o) => !["Completed", "Cancelled"].includes(o.status)).length,
            ],
            ["Completed deliveries", deliveries.filter((d) => d.status === "Delivered").length],
          ].map(([t, v]) => (
            <div className="stat" key={t}>
              <span>{t}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      )}
      {role === "dealer" && (
        <div className="stats mt-6">
          {[
            [
              "Submitted offers",
              requests.reduce(
                (n, r) => n + r.offers.filter((o) => o.dealerId === state.activeDealerId).length,
                0,
              ),
            ],
            ["Completed orders", orders.filter((o) => o.status === "Completed").length],
            ["Completed sales", money(dealerSales(state).revenue)],
            ["Parts sold", dealerSales(state).units],
          ].map(([t, v]) => (
            <div className="stat" key={t}>
              <span>{t}</span>
              <strong>{v}</strong>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
function Inventory({ admin, moderation }: { admin: boolean; moderation: boolean }) {
  const { state, setState } = useDemo();
  const [filter, setFilter] = useState("");
  const [editor, setEditor] = useState<Product | null>(null);
  const [open, setOpen] = useState(false);
  const [rejectId, setRejectId] = useState("");
  const [rejectReason, setRejectReason] = useState("");
  const [action, setAction] = useState<{ title: string; fn: () => void } | null>(null);
  return (
    <>
      <Heading
        title={moderation ? "Product moderation" : admin ? "Inventory directory" : "Your inventory"}
        description="Automotive listings, stock and availability in one place."
      >
        {!admin && (
          <button
            className="btn"
            onClick={() => {
              setEditor(null);
              setOpen(true);
            }}
          >
            <Plus size={14} />
            Add product
          </button>
        )}
      </Heading>
      <input
        className="mb-5"
        aria-label="Filter inventory"
        placeholder="Filter by name, part number or seller"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Product / Part number</th>
              <th>Price</th>
              <th>Stock</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {state.products
              .filter(
                (p) =>
                  !p.sellerId &&
                  (admin || p.dealerId === state.activeDealerId) &&
                  `${p.name} ${p.part} ${p.seller}`.toLowerCase().includes(filter.toLowerCase()),
              )
              .map((p) => (
                <tr key={p.id}>
                  <td>
                    <div className="flex items-center gap-3">
                      <MarketplaceImage src={p.image} alt="" className="w-10 h-10 rounded-md" />
                      <div>
                        <strong>{p.name}</strong>
                        <p className="muted text-[10px] mt-1">
                          {p.part} · {p.make} {p.model} · {p.seller}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td>{money(p.price)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <span className="badge">
                      {p.moderation !== "Approved"
                        ? p.moderation
                        : p.published
                          ? "Published"
                          : "Unpublished"}
                    </span>
                    {p.rejectionReason && <p className="form-error">{p.rejectionReason}</p>}
                  </td>
                  <td>
                    <div className="action-group">
                      {!admin && (
                        <button
                          className="btn secondary"
                          onClick={() => {
                            setEditor(p);
                            setOpen(true);
                          }}
                        >
                          Edit
                        </button>
                      )}
                      <button
                        className="btn secondary"
                        disabled={p.moderation !== "Approved"}
                        onClick={() =>
                          setAction({
                            title: p.published
                              ? "Unpublish this listing?"
                              : "Publish this listing?",
                            fn: () =>
                              setState((s) => ({
                                ...s,
                                products: s.products.map((x) =>
                                  x.id === p.id ? { ...x, published: !x.published } : x,
                                ),
                              })),
                          })
                        }
                      >
                        {p.published ? "Unpublish" : "Publish"}
                      </button>
                      {moderation && (
                        <>
                          <button
                            className="btn secondary"
                            onClick={() =>
                              setAction({
                                title: "Approve this product?",
                                fn: () =>
                                  setState((s) => moderateDealerListing(s, p.id, "Approved")),
                              })
                            }
                          >
                            Approve
                          </button>
                          <button
                            className="btn ghost"
                            onClick={() => {
                              setRejectId(p.id);
                              setRejectReason("");
                            }}
                          >
                            Reject
                          </button>
                        </>
                      )}
                      <Link className="btn ghost" to="/product/$id" params={{ id: p.id }}>
                        Details
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="dialog-content">
          <DialogHeader>
            <DialogTitle>{editor ? "Edit product" : "Add automotive product"}</DialogTitle>
            <DialogDescription>
              Manage this store listing. New products require administrator approval. Photographs
              persist only in this browser.
            </DialogDescription>
          </DialogHeader>
          <ProductEditor key={editor?.id ?? "new"} product={editor} onDone={() => setOpen(false)} />
        </DialogContent>
      </Dialog>
      <Dialog open={!!rejectId} onOpenChange={(v) => !v && setRejectId("")}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reject dealer listing</DialogTitle>
            <DialogDescription>
              Explain what the seller needs to correct before resubmission.
            </DialogDescription>
          </DialogHeader>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              if (!rejectReason.trim()) return;
              setState((s) => moderateDealerListing(s, rejectId, "Rejected", rejectReason));
              setRejectId("");
            }}
          >
            <label className="field">
              Rejection reason
              <textarea
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              />
            </label>
            <button className="btn" disabled={!rejectReason.trim()}>
              Reject listing
            </button>
          </form>
        </DialogContent>
      </Dialog>
      <Confirm
        open={!!action}
        title={action?.title ?? ""}
        description="This changes the listing in the frontend demonstration only."
        onConfirm={() => action?.fn()}
        onClose={() => setAction(null)}
      />
    </>
  );
}
function ProductEditor({ product: p, onDone }: { product: Product | null; onDone: () => void }) {
  const { state, setState } = useDemo();
  const [category, setCategory] = useState(p?.category ?? "Engine Parts");
  const [condition, setCondition] = useState(p?.condition ?? "New");
  const [image, setImage] = useState(p?.image ?? initialProducts[0]!.image);
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="stack"
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const from = Number(f.get("from")),
          to = Number(f.get("to"));
        if (
          !Number.isInteger(from) ||
          !Number.isInteger(to) ||
          from < 1980 ||
          to > new Date().getFullYear() + 1 ||
          from > to
        ) {
          toast.error("End year must be after start year");
          return;
        }
        if (
          !Number.isFinite(Number(f.get("price"))) ||
          Number(f.get("price")) <= 0 ||
          !Number.isInteger(Number(f.get("stock"))) ||
          Number(f.get("stock")) < 0
        ) {
          toast.error("Enter a positive price and whole-number stock.");
          return;
        }
        const product: Product = {
          id: p?.id ?? `part-${Date.now()}`,
          name: String(f.get("name")),
          part: String(f.get("part")),
          oem: String(f.get("oem")),
          category,
          condition,
          image: image.startsWith("blob:") ? (p?.image ?? initialProducts[0]!.image) : image,
          price: Number(f.get("price")),
          stock: Number(f.get("stock")),
          make: String(f.get("make")),
          model: String(f.get("model")),
          from,
          to,
          engine: String(f.get("engine")),
          seller: p?.seller ?? activeDealer(state).name,
          dealerId: p?.dealerId ?? state.activeDealerId,
          description: String(f.get("description")),
          published: p?.moderation === "Rejected" ? false : (p?.published ?? false),
          moderation: p?.moderation === "Rejected" ? "Pending" : (p?.moderation ?? "Pending"),
        };
        setState((s) => ({
          ...s,
          products: p
            ? s.products.map((x) => (x.id === p.id ? product : x))
            : [product, ...s.products],
        }));
        toast.success(p ? "Product updated" : "Product submitted for moderation");
        onDone();
      }}
    >
      <div className="form-grid">
        {[
          ["name", "Product name", p?.name ?? "", "text"],
          ["part", "Part number", p?.part ?? "", "text"],
          ["oem", "OEM reference", p?.oem ?? "", "text"],
          ["price", "Price (GMD)", p?.price ?? "", "number"],
          ["stock", "Quantity", p?.stock ?? 1, "number"],
          ["make", "Compatible make", p?.make ?? "Toyota", "text"],
          ["model", "Compatible model", p?.model ?? "Hilux", "text"],
          ["from", "Production year from", p?.from ?? 2018, "number"],
          ["to", "Production year to", p?.to ?? 2022, "number"],
          ["engine", "Engine variant", p?.engine ?? "2.8L Diesel", "text"],
        ].map(([name, label, value, type]) => (
          <label className="field" key={name}>
            {label}
            <input
              name={String(name)}
              type={String(type)}
              min={type === "number" ? 0 : undefined}
              required
              defaultValue={value}
            />
          </label>
        ))}
        <label className="field">
          Category
          <Pick
            label="Product category"
            value={category}
            options={[
              "Engine Parts",
              "Braking System",
              "Suspension",
              "Electrical",
              "Transmission",
              "Cooling System",
              "Filters",
              "Body Parts",
              "Steering",
              "Lighting",
            ]}
            onChange={setCategory}
          />
        </label>
        <label className="field">
          Condition
          <Pick
            label="Product condition"
            value={condition}
            options={["New", "Used", "Refurbished"]}
            onChange={setCondition}
          />
        </label>
        <label className="field full">
          Description
          <textarea name="description" required defaultValue={p?.description ?? ""} />
        </label>
        <label className="field full">
          Product photograph (saved in this browser)
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={busy}
            onChange={async (e) => {
              setBusy(true);
              try {
                const photos = await readPhotos(e.target.files);
                if (photos[0]) setImage(photos[0]);
              } catch (error) {
                toast.error(
                  error instanceof Error ? error.message : "Unable to prepare photograph",
                );
              } finally {
                setBusy(false);
              }
            }}
          />
          <MarketplaceImage src={image} alt="Listing preview" className="w-20 rounded-md" />
        </label>
      </div>
      <button className="btn" type="submit" disabled={busy}>
        {p ? "Save product" : "Submit product for approval"}
      </button>
    </form>
  );
}
function DealerRequests() {
  const { state, setState } = useDemo();
  const [id, setId] = useState<string | null>(null);
  const [condition, setCondition] = useState("New");
  const request = state.requests.find((r) => r.id === id);
  return (
    <>
      <Heading
        title="Incoming part requests"
        description="Help workshops find the right part. Send a competitive offer."
      />
      <div className="stack">
        {state.requests
          .filter((r) => r.status !== "Draft")
          .map((r) => (
            <div className="panel" key={r.id}>
              <div className="row">
                <div>
                  <h2>{r.part}</h2>
                  <p className="muted text-xs mt-3">
                    {r.id} · {r.vehicle} · Quantity {r.quantity}
                  </p>
                </div>
                <span className="badge">{r.status}</span>
              </div>
              <p className="muted text-xs mt-4">{r.description}</p>
              <div className="action-group mt-5">
                <Link className="btn secondary" to="/request/$id" params={{ id: r.id }}>
                  View request
                </Link>
                <button
                  className="btn"
                  disabled={
                    !["Submitted", "Awaiting offers", "Offers received"].includes(r.status) ||
                    r.offers.some((o) => o.dealerId === state.activeDealerId)
                  }
                  onClick={() => {
                    setCondition(r.condition);
                    setId(r.id);
                  }}
                >
                  Submit offer
                </button>
              </div>
            </div>
          ))}
      </div>
      <Dialog open={!!request} onOpenChange={(v) => !v && setId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Offer for {request?.part}</DialogTitle>
            <DialogDescription>
              Offer from {activeDealer(state).name} · {activeDealer(state).location}. All values are
              simulated.
            </DialogDescription>
          </DialogHeader>
          <form
            className="stack"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              setState((s) =>
                submitOffer(s, id!, {
                  price: Number(f.get("price")),
                  quantity: Number(f.get("quantity")),
                  condition,
                  notes: String(f.get("notes")),
                }),
              );
              toast.success("Offer sent to the mechanic");
              setId(null);
            }}
          >
            <label className="field">
              Unit price (GMD)
              <input name="price" type="number" min="1" required />
            </label>
            <label className="field">
              Quantity available
              <input
                name="quantity"
                type="number"
                min={request?.quantity ?? 1}
                required
                defaultValue={request?.quantity ?? 1}
              />
            </label>
            <label className="field">
              Condition
              <Pick
                label="Offer condition"
                value={condition}
                options={["New", "Used", "Refurbished"]}
                onChange={setCondition}
              />
            </label>
            <label className="field">
              Availability & seller notes
              <textarea
                name="notes"
                required
                placeholder="Available now. Pickup in Serrekunda or delivery."
              />
            </label>
            <button className="btn" type="submit">
              Send offer
            </button>
          </form>
        </DialogContent>
      </Dialog>
    </>
  );
}
function SubmittedOffers() {
  const { state } = useDemo();
  return (
    <>
      <Heading title="Submitted offers" description="Your responses to workshop part requests." />
      <div className="stack">
        {state.requests.flatMap((r) =>
          r.offers
            .filter((o) => o.dealerId === state.activeDealerId)
            .map((o) => (
              <div className="panel row" key={o.id}>
                <div>
                  <h3>{r.part}</h3>
                  <p className="muted text-xs mt-2">
                    {r.id} · {o.notes}
                  </p>
                  <p className="price mt-3">{money(o.price)}</p>
                </div>
                <Link className="btn secondary" to="/request/$id" params={{ id: r.id }}>
                  View offers
                </Link>
              </div>
            )),
        )}
      </div>
    </>
  );
}
function OperationalOrders({ role }: { role: string }) {
  const { state, setState } = useDemo();
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState("Confirmed");
  const order = state.orders.find((o) => o.id === selected);
  return (
    <>
      <Heading
        title="Orders & fulfilment"
        description="Manage simulated orders, pickup and delivery progress."
      />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>Order</th>
              <th>Customer / Parts</th>
              <th>Fulfilment</th>
              <th>Total</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {visibleOrders(state, role).map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td>
                <td>
                  <strong>{o.name}</strong>
                  <p className="muted text-[10px] mt-2">
                    {o.items.map((i) => i.product.name).join(", ")}
                  </p>
                </td>
                <td>{o.fulfilment}</td>
                <td>{money(o.total)}</td>
                <td>
                  <span className="badge">{o.status}</span>
                </td>
                <td>
                  <button
                    className="btn secondary"
                    onClick={() => {
                      setSelected(o.id);
                      setStatus(o.status);
                    }}
                  >
                    View order
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!order} onOpenChange={(v) => !v && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Order {order?.id}</DialogTitle>
            <DialogDescription>Review customer details and simulated fulfilment.</DialogDescription>
          </DialogHeader>
          {order && (
            <div className="stack">
              <h3>{order.name}</h3>
              <p className="muted">{order.address}</p>
              <p className="muted text-xs">{order.phone} · sample contact</p>
              {order.items.map((i) => (
                <div className="row" key={i.product.id}>
                  <span>
                    {i.product.name} × {i.qty}
                  </span>
                  <span>{money(i.product.price * i.qty)}</span>
                </div>
              ))}
              {state.deliveries
                .filter((d) => d.orderId === order.id)
                .map((d) => (
                  <div className="toast-demo" key={d.id}>
                    <p>Delivery progress: {d.status}</p>
                    <Link className="text-link" to="/delivery/$id" params={{ id: d.id }}>
                      View delivery timeline
                    </Link>
                  </div>
                ))}
              <div className="row">
                <strong>Total</strong>
                <span className="price">{money(order.total)}</span>
              </div>
              {role === "mechanic" && order.dealerId !== activeUserId(state) ? (
                <span className="badge">{order.status}</span>
              ) : (
                <>
                  <Pick
                    label="Order status"
                    value={status}
                    options={allowedOrderStatuses(order).filter(
                      (x) => !(order.fulfilment === "Delivery" && x === "Completed"),
                    )}
                    onChange={setStatus}
                  />
                  <button
                    className="btn"
                    onClick={() => {
                      setState((s) => updateOrder(s, order.id, status));
                      toast.success("Order status updated");
                      setSelected(null);
                    }}
                  >
                    Update order status
                  </button>
                </>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
function AdminUsers() {
  const { state, setState } = useDemo();
  const [target, setTarget] = useState<string | null>(null);
  const user = state.users.find((u) => u.id === target);
  const [details, setDetails] = useState<string | null>(null);
  const detailUser = state.users.find((u) => u.id === details);
  return (
    <>
      <Heading title="User management" description="Keep the community safe and accountable." />
      <div className="panel table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Role</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {state.users.map((u) => (
              <tr key={u.id}>
                <td>
                  <strong>{u.name}</strong>
                </td>
                <td>{u.role}</td>
                <td>
                  <span className="badge">{u.status}</span>
                </td>
                <td>
                  <div className="action-group">
                    <button className="btn ghost" onClick={() => setDetails(u.id ?? null)}>
                      View user
                    </button>
                    <button className="btn secondary" onClick={() => setTarget(u.id ?? null)}>
                      {u.status === "Active" ? "Suspend" : "Reactivate"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Dialog open={!!detailUser} onOpenChange={(v) => !v && setDetails(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detailUser?.name}</DialogTitle>
            <DialogDescription>Simulated marketplace user profile.</DialogDescription>
          </DialogHeader>
          <div className="stack">
            <span className="badge">{detailUser?.role}</span>
            <p>Status: {detailUser?.status}</p>
            <p className="muted text-xs">Sample account · The Gambia</p>
            <p className="muted text-xs">
              No real account or private contact data is stored in this prototype.
            </p>
          </div>
        </DialogContent>
      </Dialog>
      <Confirm
        open={!!user}
        title={`${user?.status === "Active" ? "Suspend" : "Reactivate"} ${user?.name}?`}
        description={`${user?.role} account. This changes only the simulated user status.`}
        onClose={() => setTarget(null)}
        onConfirm={() =>
          setState((s) => ({
            ...s,
            users: s.users.map((u) =>
              u.id === target
                ? { ...u, status: u.status === "Active" ? "Suspended" : "Active" }
                : u,
            ),
          }))
        }
      />
    </>
  );
}
function DealerVerification() {
  const { state, setState } = useDemo();
  const [action, setAction] = useState<{ name: string; status: string } | null>(null);
  return (
    <>
      <Heading
        title="Dealer verification"
        description="Review store applications before welcoming new dealers."
      />
      <div className="stack">
        {state.applications.map((a) => (
          <div className="panel row" key={a.name}>
            <div>
              <h2>{a.name}</h2>
              <p className="muted text-xs mt-3">{a.location}, The Gambia · Sample application</p>
              <p className="muted text-xs mt-2">
                Business registration and store information supplied for demo review.
              </p>
            </div>
            <div className="stack">
              <span className="badge">{a.status}</span>
              {a.status === "Pending" && (
                <div className="action-group">
                  <button
                    className="btn"
                    onClick={() => setAction({ name: a.name, status: "Approved" })}
                  >
                    Approve
                  </button>
                  <button
                    className="btn ghost"
                    onClick={() => setAction({ name: a.name, status: "Rejected" })}
                  >
                    Reject
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <Confirm
        open={!!action}
        title={`${action?.status === "Approved" ? "Approve" : "Reject"} ${action?.name}?`}
        description="This changes the simulated dealer application status."
        onClose={() => setAction(null)}
        onConfirm={() => {
          setState((s) => ({
            ...s,
            applications: s.applications.map((a) =>
              a.name === action?.name ? { ...a, status: action.status } : a,
            ),
          }));
          toast.success("Dealer application updated");
        }}
      />
    </>
  );
}
function StoreProfile() {
  const { state, setState } = useDemo();
  const dealer = activeDealer(state);
  return (
    <>
      <Heading
        title="Store profile"
        description="Your independent storefront and collection information."
      />
      <form
        key={dealer.id}
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const name = String(f.get("name"));
          setState((s) => ({
            ...s,
            dealers: s.dealers.map((d) =>
              d.id === dealer.id
                ? {
                    ...d,
                    name,
                    location: String(f.get("location")),
                    contact: String(f.get("contact")),
                    description: String(f.get("description")),
                  }
                : d,
            ),
            products: s.products.map((p) =>
              p.dealerId === dealer.id ? { ...p, seller: name } : p,
            ),
            requests: s.requests.map((r) => ({
              ...r,
              offers: r.offers.map((o) => (o.dealerId === dealer.id ? { ...o, dealer: name } : o)),
            })),
          }));
          toast.success("Store profile saved in this browser");
        }}
      >
        {(
          [
            ["name", "Store name"],
            ["location", "Location"],
            ["contact", "Contact number (sample)"],
          ] as const
        ).map(([key, label]) => (
          <label className="field" key={key}>
            {label}
            <input required name={key} defaultValue={dealer[key]} />
          </label>
        ))}
        <label className="field">
          Store description
          <textarea name="description" defaultValue={dealer.description} />
        </label>
        <button className="btn self-start">Save store profile</button>
        <span className="badge">{dealer.verified ? "Verified demo dealer" : "Not verified"}</span>
      </form>
    </>
  );
}
function Activity() {
  const { state } = useDemo();
  return (
    <>
      <Heading
        title="Activity monitoring"
        description="A shared view of recent simulated marketplace actions."
      />
      <div className="panel stack">
        {state.activity.map((n) => (
          <div className="row py-4 border-b border-border" key={n.id}>
            <span>{n.text}</span>
            <span className="badge">Demo event</span>
          </div>
        ))}
      </div>
    </>
  );
}
function PlatformSettings() {
  const { state, setState } = useDemo();
  const settings = state.platform;
  const setSettings = (fn: (s: typeof settings) => typeof settings) =>
    setState((s) => ({ ...s, platform: fn(s.platform) }));
  return (
    <>
      <Heading title="Platform settings" description="Demonstration marketplace preferences." />
      <form
        className="panel stack"
        onSubmit={(e) => {
          e.preventDefault();
          toast.success("Platform preferences saved in this browser");
        }}
      >
        <label className="field">
          Marketplace name
          <input
            value={settings.marketplace}
            onChange={(e) => setSettings((s) => ({ ...s, marketplace: e.target.value }))}
            required
          />
        </label>
        <label className="field">
          Currency
          <input value="GMD — Gambian Dalasi" readOnly />
        </label>
        <label className="field">
          Support email (sample)
          <input
            type="email"
            value={settings.support}
            onChange={(e) => setSettings((s) => ({ ...s, support: e.target.value }))}
            required
          />
        </label>
        <label className="field">
          Announcement
          <textarea
            value={settings.announcement}
            onChange={(e) => setSettings((s) => ({ ...s, announcement: e.target.value }))}
            placeholder="Write a marketplace announcement"
          />
        </label>
        <button className="btn self-start">Save platform settings</button>
        <p className="muted text-xs">
          These preferences are simulated. No real services or payments are connected.
        </p>
      </form>
    </>
  );
}
