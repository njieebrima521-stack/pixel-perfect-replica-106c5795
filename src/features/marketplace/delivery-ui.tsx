import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Truck, MapPin, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { useDemo } from "./store";
import { activeUserId, canOperate } from "./operations";
import { money, type DeliveryAssignment } from "./data";
import {
  acceptDelivery,
  declineDelivery,
  updateDelivery,
  eligibleDelivery,
  allowedDeliveryStatuses,
  deliveryEarnings,
  deliveryProfile,
  deliveryTerminal,
  reassignDelivery,
} from "./delivery";
import { Heading, Pick } from "./ui";
import { readPhotos, regions } from "./listing-ui";
import { normalizePhone } from "./enhancements";
import { MarketplaceImage } from "./media";

export function DeliveryWorkspace({ section }: { section: string }) {
  const { state, setState } = useDemo();
  const id = activeUserId(state);
  const admin = state.role === "Admin";
  const own = state.deliveries.filter((d) => d.personnelId === id);
  const available = state.deliveries.filter((d) => eligibleDelivery(state, d));
  const earnings = deliveryEarnings(state);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("All statuses");
  const [date, setDate] = useState("");
  if (section === "profile") return <DeliveryProfilePage key={id} />;
  if (section === "settings")
    return (
      <>
        <Heading
          title="Delivery settings"
          description="Control your availability. All activity stays in this browser."
        />
        <div className="panel stack max-w-2xl">
          <AvailabilityControl />
          <p className="notice">
            Notifications are simulated in-app updates. No SMS, GPS, dispatch or payments are
            connected.
          </p>
          <Link
            className="btn secondary"
            to="/workspace/$role/$section"
            params={{ role: "delivery", section: "profile" }}
          >
            Manage service areas and vehicle
          </Link>
        </div>
      </>
    );
  if (section === "earnings")
    return (
      <>
        <Heading
          title="Delivery earnings"
          description="Completed delivery fees from shared records. No real payouts are made."
        />
        <div className="stats">
          {[
            ["Today’s earnings", earnings.today],
            ["Weekly earnings", earnings.week],
            ["Monthly earnings", earnings.month],
            ["Total earnings", earnings.total],
          ].map(([label, value]) => (
            <div className="stat" key={label}>
              <span>{label}</span>
              <strong>{money(Number(value))}</strong>
            </div>
          ))}
        </div>
        <div className="panel stack">
          <h2>Earnings history</h2>
          <p>{earnings.count} completed deliveries</p>
          {earnings.completed.length ? (
            earnings.completed.map((d) => (
              <div className="row" key={d.id}>
                <Link to="/delivery/$id" params={{ id: d.id }}>
                  {d.orderId}
                  <small className="muted block">
                    {new Date(d.completedAt ?? "").toLocaleString()}
                  </small>
                </Link>
                <strong>{money(d.fee ?? 0)}</strong>
              </div>
            ))
          ) : (
            <p className="muted">Complete your first delivery to start earning.</p>
          )}
        </div>
      </>
    );
  if (section === "dashboard")
    return (
      <>
        <Heading
          title="Delivery overview"
          description="Your assignments, available opportunities and recorded earnings."
        >
          <AvailabilityControl />
        </Heading>
        <div className="stats">
          {[
            ["Total deliveries", own.length],
            ["Available deliveries", available.length],
            ["Pending acceptance", available.length],
            ["Active deliveries", own.filter((d) => !deliveryTerminal.includes(d.status)).length],
            ["Completed deliveries", earnings.count],
            ["Failed deliveries", own.filter((d) => d.status === "Failed Delivery").length],
            ["Today’s earnings", money(earnings.today)],
            ["Total earnings", money(earnings.total)],
          ].map(([label, value]) => (
            <div className="stat" key={label}>
              <span>{label}</span>
              <strong>{value}</strong>
            </div>
          ))}
        </div>
        <div className="two-col">
          <div className="panel stack">
            <h2>Your next delivery</h2>
            {own
              .filter((d) => !deliveryTerminal.includes(d.status))
              .slice(0, 3)
              .map((d) => (
                <div className="row" key={d.id}>
                  <span>
                    {d.orderId} · {d.status}
                  </span>
                  <Link className="btn secondary" to="/delivery/$id" params={{ id: d.id }}>
                    Open delivery
                  </Link>
                </div>
              ))}
            {!own.some((d) => !deliveryTerminal.includes(d.status)) && (
              <p className="muted">No active deliveries. Explore available jobs to get started.</p>
            )}
          </div>
          <div className="panel stack">
            <h2>Quick actions</h2>
            <Link
              className="btn"
              to="/workspace/$role/$section"
              params={{ role: "delivery", section: "available" }}
            >
              Browse available deliveries <ArrowRight size={16} />
            </Link>
            <Link
              className="btn secondary"
              to="/workspace/$role/$section"
              params={{ role: "delivery", section: "earnings" }}
            >
              View earnings
            </Link>
            <Link
              className="btn secondary"
              to="/workspace/$role/$section"
              params={{ role: "delivery", section: "profile" }}
            >
              Manage profile
            </Link>
          </div>
        </div>
      </>
    );
  const titles: Record<string, string> = {
    available: "Available deliveries",
    assigned: "My deliveries",
    active: "Active deliveries",
    history: "Delivery history",
    deliveries: "Delivery oversight",
  };
  const source = admin
    ? state.deliveries
    : section === "available"
      ? available
      : own.filter((d) =>
          section === "history"
            ? deliveryTerminal.includes(d.status)
            : section === "active"
              ? !deliveryTerminal.includes(d.status)
              : true,
        );
  const jobs = source.filter((d) => {
    const order = state.orders.find((o) => o.id === d.orderId);
    return (
      `${d.id} ${d.orderId} ${order?.name ?? ""} ${order?.address ?? ""}`
        .toLowerCase()
        .includes(query.toLowerCase()) &&
      (status === "All statuses" || d.status === status) &&
      (!date ||
        (section === "history" ? d.history?.at(-1)?.date : d.assignedAt)?.slice(0, 10) === date)
    );
  });
  return (
    <>
      <Heading
        title={titles[section] ?? "Deliveries"}
        description={
          admin
            ? "Shared deliveries, assignment ownership and progress across the marketplace."
            : "Order-linked jobs with transparent fees and timestamped progress."
        }
      />
      {section === "available" && deliveryProfile(state).availability !== "Available" && (
        <div role="status" className="notice mb-5">
          You are {deliveryProfile(state).availability.toLowerCase()}. Set yourself Available to see
          new opportunities.
        </div>
      )}
      <div className="panel form-grid mb-5">
        <label className="field">
          Search deliveries
          <input
            placeholder="Reference, customer or destination"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          Status
          <Pick
            label="Delivery status filter"
            value={status}
            options={[
              "All statuses",
              "Awaiting Acceptance",
              "Accepted",
              "Heading to Pickup",
              "Arrived at Pickup",
              "Picked Up",
              "On the Way to Customer",
              "Arrived at Destination",
              "Delivered",
              "Failed Delivery",
              "Cancelled",
            ]}
            onChange={setStatus}
          />
        </label>
        <label className="field">
          {section === "history" ? "Completion / last update date" : "Assignment date"}
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
      </div>
      {jobs.length ? (
        <div className="stack">
          {jobs.map((d) => (
            <DeliveryCard
              key={d.id}
              delivery={d}
              available={section === "available"}
              admin={admin}
            />
          ))}
        </div>
      ) : (
        <div className="empty">
          <Truck size={38} className="mx-auto" />
          <h2>No matching deliveries</h2>
          <p>
            {section === "available"
              ? "Eligible unassigned delivery orders will appear here. Check your availability and service areas."
              : "Your delivery records will appear here."}
          </p>
        </div>
      )}
      {admin && (
        <div className="panel stack mt-6">
          <h2>Delivery personnel</h2>
          {state.users
            .filter((u) => u.role === "Delivery")
            .map((u) => {
              const profile = deliveryProfile(state, u.id);
              return (
                <details key={u.id}>
                  <summary>
                    {profile.name} · {profile.availability} · {u.status}
                  </summary>
                  <p>
                    {profile.phone} · {profile.location}, {profile.region}
                  </p>
                  <p>
                    {profile.vehicleType} · {profile.registration}
                  </p>
                  <p>Service areas: {profile.serviceAreas.join(", ")}</p>
                  {profile.photo && (
                    <MarketplaceImage
                      src={profile.photo}
                      alt={profile.name}
                      className="w-20 rounded-md"
                    />
                  )}
                </details>
              );
            })}
        </div>
      )}
    </>
  );
}
function DeliveryCard({
  delivery: d,
  available,
  admin,
}: {
  delivery: DeliveryAssignment;
  available: boolean;
  admin: boolean;
}) {
  const { state, setState } = useDemo();
  const order = state.orders.find((o) => o.id === d.orderId);
  if (!order) return null;
  const dealer = state.dealers.find((x) => x.id === order.dealerId);
  return (
    <article className="panel stack">
      <div className="row">
        <div>
          <span className="eyebrow">{d.id}</span>
          <h2 className="mt-2">Order {order.id}</h2>
        </div>
        <span className="badge">{d.status}</span>
      </div>
      <div className="two-col">
        <div>
          <h3>Pickup · {dealer?.name ?? order.items[0]?.product.seller}</h3>
          <p className="muted mt-2">
            {dealer?.location ?? order.items[0]?.product.location ?? "Contact seller for pickup"}
          </p>
        </div>
        <div>
          <h3>Destination · {order.name}</h3>
          <p className="muted mt-2">
            <MapPin size={14} className="inline" /> {order.address}
          </p>
          <p className="muted">{order.phone}</p>
        </div>
      </div>
      <p>{order.items.map((i) => `${i.product.name} × ${i.qty}`).join(", ")}</p>
      <p>
        <strong>Delivery fee: {money(d.fee ?? 0)}</strong>
      </p>
      <p className="muted text-xs">
        Assigned {new Date(d.assignedAt ?? "").toLocaleString()} ·{" "}
        {d.instructions || "Confirm pickup and destination with the customer."}
        {admin &&
          ` · Personnel: ${d.personnelId ? deliveryProfile(state, d.personnelId).name : "Unassigned"}`}
      </p>
      <div className="action-group">
        <Link className="btn secondary" to="/delivery/$id" params={{ id: d.id }}>
          Delivery details
        </Link>
        {available && (
          <>
            <button className="btn" onClick={() => setState((s) => acceptDelivery(s, d.id))}>
              Accept delivery
            </button>
            <button className="btn ghost" onClick={() => setState((s) => declineDelivery(s, d.id))}>
              Decline delivery
            </button>
          </>
        )}
        {admin && ["Awaiting Acceptance", "Accepted"].includes(d.status) && (
          <button
            className="btn secondary"
            onClick={() => setState((s) => reassignDelivery(s, d.id))}
          >
            Return to available pool
          </button>
        )}
      </div>
    </article>
  );
}
export function DeliveryDetailPage({ id }: { id: string }) {
  const { state, setState, ready } = useDemo();
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");
  if (!ready) return <div className="empty">Loading delivery…</div>;
  const d = state.deliveries.find((x) => x.id === id);
  const own = activeUserId(state);
  const order = state.orders.find((o) => o.id === d?.orderId);
  const allowed =
    d &&
    order &&
    (state.role === "Admin" ||
      (state.role === "Delivery" && (d.personnelId === own || eligibleDelivery(state, d))) ||
      order.customerId === own ||
      order.dealerId === (state.role === "Dealer" ? state.activeDealerId : own));
  if (!d || !order || !allowed)
    return (
      <div className="empty">
        <h2>Delivery unavailable</h2>
        <p>This delivery does not belong to your account or is not eligible for you.</p>
        <Link className="btn mt-5" to="/account">
          Your account
        </Link>
      </div>
    );
  const dealer = state.dealers.find((x) => x.id === order.dealerId);
  const sellerPhone =
    dealer?.contact ??
    state.accounts.find((a) => a.id === order.dealerId)?.phone ??
    state.profilesByUser?.[order.dealerId ?? ""]?.phone ??
    "Sample seller contact unavailable";
  const mayProgress =
    canOperate(state) &&
    (state.role === "Admin" || (state.role === "Delivery" && d.personnelId === own));
  return (
    <>
      <Heading
        title={`Delivery ${d.id}`}
        description={`Order ${order.id} · Simulated delivery, no GPS tracking.`}
      />
      <div className="two-col">
        <div className="panel stack">
          <span className="badge">{d.status}</span>
          <h2>Pickup</h2>
          <h3>{dealer?.name ?? order.items[0]?.product.seller}</h3>
          <p>
            {dealer?.location ?? order.items[0]?.product.location ?? "Confirm pickup with seller"}
          </p>
          <p>{sellerPhone}</p>
          <div className="divider" />
          <h2>Destination</h2>
          <h3>{order.name}</h3>
          <p>{order.phone}</p>
          <p>{order.address}</p>
          <div className="divider" />
          {order.items.map((i) => (
            <div className="row" key={i.product.id}>
              <span>{i.product.name}</span>
              <strong>× {i.qty}</strong>
            </div>
          ))}
          <h3>Delivery fee {money(d.fee ?? 0)}</h3>
          <p>
            Instructions: {d.instructions || "Confirm pickup and destination before travelling."}
          </p>
          <p className="muted">
            Delivery personnel:{" "}
            {d.personnelId ? deliveryProfile(state, d.personnelId).name : "Awaiting acceptance"}
          </p>
          {d.failureReason && <p className="form-error">Failure reason: {d.failureReason}</p>}
          {eligibleDelivery(state, d) && state.role === "Delivery" && (
            <div className="action-group">
              <button className="btn" onClick={() => setState((s) => acceptDelivery(s, id))}>
                Accept delivery
              </button>
              <button
                className="btn secondary"
                onClick={() => setState((s) => declineDelivery(s, id))}
              >
                Decline delivery
              </button>
            </div>
          )}
          {mayProgress && allowedDeliveryStatuses(d).length > 0 && (
            <div className="stack">
              <label className="field">
                Failure reason (required for failed delivery)
                <textarea
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    setError("");
                  }}
                />
              </label>
              <div className="action-group">
                {allowedDeliveryStatuses(d).map((status) => (
                  <button
                    key={status}
                    className={`btn ${status === "Failed Delivery" || status === "Cancelled" ? "secondary" : ""}`}
                    onClick={() => {
                      const next = updateDelivery(state, id, status, reason);
                      if (next === state) {
                        setError(
                          status === "Failed Delivery" && !reason.trim()
                            ? "Enter a reason for the failed delivery."
                            : "This update is no longer available.",
                        );
                        return;
                      }
                      setState((s) => updateDelivery(s, id, status, reason));
                      setError("");
                      toast.success(`Delivery updated: ${status}`);
                    }}
                  >
                    {status === "Failed Delivery"
                      ? "Report failed delivery"
                      : status === "Cancelled"
                        ? "Cancel delivery"
                        : `Mark as ${status}`}
                  </button>
                ))}
              </div>
              {error && (
                <p role="alert" className="form-error">
                  {error}
                </p>
              )}
            </div>
          )}
        </div>
        <div className="panel stack">
          <h2>Delivery timeline</h2>
          <ol className="history-list">
            {(d.history ?? []).map((event, i) => (
              <li key={i}>
                <strong>{event.status}</strong>
                <small>{new Date(event.date).toLocaleString()}</small>
                {event.reason && <p>{event.reason}</p>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </>
  );
}
function AvailabilityControl() {
  const { state, setState } = useDemo();
  const id = activeUserId(state);
  const profile = deliveryProfile(state);
  return (
    <Pick
      label="Delivery availability"
      value={profile.availability}
      options={["Available", "Busy", "Offline"]}
      onChange={(availability) =>
        setState((s) => ({
          ...s,
          deliveryProfiles: {
            ...s.deliveryProfiles,
            [id]: {
              ...deliveryProfile(s),
              availability: availability as "Available" | "Busy" | "Offline",
            },
          },
        }))
      }
    />
  );
}
function DeliveryProfilePage() {
  const { state, setState } = useDemo();
  const id = activeUserId(state);
  const [profile, setProfile] = useState(() => deliveryProfile(state));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  return (
    <>
      <Heading
        title="My delivery profile"
        description="Your contact details, service areas, vehicle and availability."
      />
      <form
        className="panel stack max-w-3xl"
        onSubmit={(e) => {
          e.preventDefault();
          const phone = normalizePhone(profile.phone);
          if (
            !phone ||
            !profile.name.trim() ||
            !profile.location.trim() ||
            !profile.registration.trim() ||
            !profile.serviceAreas.length ||
            state.accounts.some((a) => a.id !== id && normalizePhone(a.phone) === phone)
          ) {
            setError(
              "Enter a full name, unused Gambian number, location, registration and at least one service area.",
            );
            return;
          }
          setState((s) => ({
            ...s,
            profile: { ...s.profile, name: profile.name.trim(), phone },
            deliveryProfiles: {
              ...s.deliveryProfiles,
              [id]: { ...profile, name: profile.name.trim(), phone },
            },
          }));
          setError("");
          toast.success("Delivery profile saved");
        }}
      >
        <div className="form-grid">
          {(
            [
              ["name", "Full name"],
              ["phone", "Phone number"],
              ["location", "Operating location"],
              ["registration", "Vehicle registration number"],
            ] as const
          ).map(([key, label]) => (
            <label className="field" key={key}>
              {label}
              <input
                required
                value={profile[key]}
                onChange={(e) => setProfile({ ...profile, [key]: e.target.value })}
              />
            </label>
          ))}
          <label className="field">
            Region
            <Pick
              label="Profile region"
              value={profile.region}
              options={regions}
              onChange={(region) => setProfile({ ...profile, region })}
            />
          </label>
          <label className="field">
            Vehicle type
            <Pick
              label="Profile vehicle type"
              value={profile.vehicleType}
              options={["Motorcycle", "Car", "Van", "Bicycle", "Truck"]}
              onChange={(vehicleType) => setProfile({ ...profile, vehicleType })}
            />
          </label>
          <label className="field">
            Service areas (comma separated)
            <input
              required
              defaultValue={profile.serviceAreas.join(", ")}
              onChange={(e) =>
                setProfile({
                  ...profile,
                  serviceAreas: e.target.value
                    .split(",")
                    .map((a) => a.trim())
                    .filter(Boolean),
                })
              }
            />
          </label>
          <label className="field">
            Availability
            <Pick
              label="Profile availability"
              value={profile.availability}
              options={["Available", "Busy", "Offline"]}
              onChange={(availability) =>
                setProfile({
                  ...profile,
                  availability: availability as "Available" | "Busy" | "Offline",
                })
              }
            />
          </label>
          <label className="field">
            Profile photo
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              disabled={busy}
              onChange={async (e) => {
                setBusy(true);
                try {
                  const photos = await readPhotos(e.target.files);
                  if (photos[0]) setProfile({ ...profile, photo: photos[0] });
                } catch (err) {
                  setError(err instanceof Error ? err.message : "Photo could not be opened.");
                } finally {
                  setBusy(false);
                }
              }}
            />
          </label>
          {profile.photo && (
            <div>
              <MarketplaceImage
                src={profile.photo}
                alt="Profile preview"
                className="w-20 rounded-md"
              />
              <button
                type="button"
                className="btn ghost"
                onClick={() => setProfile({ ...profile, photo: "" })}
              >
                Remove photo
              </button>
            </div>
          )}
        </div>
        {error && (
          <p role="alert" className="form-error">
            {error}
          </p>
        )}
        <button className="btn self-start" disabled={busy}>
          Save delivery profile
        </button>
        <p className="notice">
          Photos and account details are stored only in this browser. Never upload sensitive
          documents.
        </p>
      </form>
    </>
  );
}
