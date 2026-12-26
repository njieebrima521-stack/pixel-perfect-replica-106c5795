import type { DemoState, Product } from "./data";
import { publicProduct } from "./operations";

export type PartsFilters = {
  q?: string;
  category?: string;
  fits?: string;
  saved?: string;
  sellerType?: string;
  condition?: string;
  location?: string;
  available?: string;
  sort?: string;
  vin?: string;
  make?: string;
  model?: string;
  year?: string;
  engine?: string;
};
export const vehicleMakes = [
  "Toyota",
  "Mercedes-Benz",
  "Nissan",
  "Honda",
  "BMW",
  "Hyundai",
  "Ford",
  "Mitsubishi",
];
// Explicit sample chassis records, not a VIN decoder or real-world vehicle registry.
export const demoChassisVehicles = [
  { chassis: "DEMO-HILUX-2020", make: "Toyota", model: "Hilux", year: 2020, engine: "2.8L Diesel" },
  {
    chassis: "DEMO-COROLLA-2018",
    make: "Toyota",
    model: "Corolla",
    year: 2018,
    engine: "1.8L Petrol",
  },
];
export const normalizeChassis = (value: string) => value.trim().replace(/\s+/g, "").toUpperCase();
export function chassisError(value: string) {
  const normalized = normalizeChassis(value);
  return normalized && !/^[A-Z0-9-]{4,30}$/.test(normalized)
    ? "Use 4–30 letters, numbers or hyphens. Older chassis numbers may be shorter than 17 characters."
    : "";
}
export function chassisVehicle(value = "") {
  return chassisError(value)
    ? undefined
    : demoChassisVehicles.find((v) => v.chassis === normalizeChassis(value));
}
export function filterParts(state: DemoState, filters: PartsFilters): Product[] {
  const match = chassisVehicle(filters.vin);
  const make = filters.make || match?.make;
  const model = filters.model || match?.model;
  const year = filters.year || (match ? String(match.year) : "");
  const engine = filters.engine || match?.engine;
  const same = (a: string, b: string) => a.toLowerCase() === b.trim().toLowerCase();
  let items = state.products.filter((p) => {
    if (!publicProduct(state, p)) return false;
    if (
      filters.q &&
      !`${p.name} ${p.part} ${p.oem} ${p.make} ${p.model}`
        .toLowerCase()
        .includes(filters.q.trim().toLowerCase())
    )
      return false;
    if (filters.category && filters.category !== "All" && p.category !== filters.category)
      return false;
    if (filters.sellerType && (p.sellerType ?? "Verified Dealer") !== filters.sellerType)
      return false;
    if (filters.condition && p.condition !== filters.condition) return false;
    if (filters.available === "yes" && p.stock <= 0) return false;
    if (filters.saved === "yes" && !state.saved?.includes(p.id)) return false;
    if (
      filters.location &&
      !`${p.region ?? ""} ${p.area ?? ""} ${p.location ?? state.dealers.find((d) => d.id === p.dealerId)?.location ?? ""}`
        .toLowerCase()
        .includes(filters.location.trim().toLowerCase())
    )
      return false;
    const vehicle = filters.fits === "yes" ? state.vehicle : null;
    const wanted = {
      make: make || vehicle?.make,
      model: model || vehicle?.model,
      year: year || (vehicle ? String(vehicle.year) : ""),
      engine: engine || vehicle?.engine,
    };
    const specs = [
      { make: p.make, model: p.model, from: p.from, to: p.to, engine: p.engine },
      ...(p.compatibility ?? []).map((c) => ({ ...c, from: c.year, to: c.year })),
    ];
    return specs.some(
      (c) =>
        (!wanted.make || same(c.make, wanted.make)) &&
        (!wanted.model || same(c.model, wanted.model)) &&
        (!wanted.year || (Number(wanted.year) >= c.from && Number(wanted.year) <= c.to)) &&
        (!wanted.engine || same(c.engine, wanted.engine)),
    );
  });
  if (filters.sort === "Price: low to high") items = items.sort((a, b) => a.price - b.price);
  if (filters.sort === "Price: high to low") items = items.sort((a, b) => b.price - a.price);
  return items;
}
