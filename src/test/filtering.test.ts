import { describe, expect, it } from "vitest";
import {
  filterParts,
  normalizeChassis,
  chassisError,
  chassisVehicle,
} from "@/features/marketplace/filtering";
import { demoInitialState, migrateState } from "@/features/marketplace/operations";

describe("Combined marketplace filters", () => {
  it("normalizes sample chassis numbers and accepts shorter older identifiers", () => {
    expect(normalizeChassis(" demo-hilux-2020 ")).toBe("DEMO-HILUX-2020");
    expect(chassisError("AE86-12345")).toBe("");
    expect(chassisError("a!")).not.toBe("");
    expect(chassisVehicle(" demo-hilux-2020 ")?.model).toBe("Hilux");
    expect(chassisVehicle("UNKNOWN123")).toBeUndefined();
  });
  it("respects name/number, sample VIN, vehicle, condition, location and category together", () => {
    const s = structuredClone(demoInitialState);
    s.products = s.products.map((p) =>
      p.id === "brakes" ? { ...p, condition: "Used", location: "Brikama" } : p,
    );
    const filters = {
      q: "BR-09241",
      vin: "demo-hilux-2020",
      make: "Toyota",
      model: "Hilux",
      year: "2020",
      engine: "2.8L Diesel",
      condition: "Used",
      location: "Brikama",
      category: "Braking System",
    };
    expect(filterParts(s, filters).map((p) => p.id)).toEqual(["brakes"]);
    expect(filterParts(s, { ...filters, year: "2025" })).toHaveLength(0);
    expect(filterParts(s, { ...filters, location: "Bakau" })).toHaveLength(0);
  });
  it("uses manual data for unknown chassis numbers and never invents a vehicle", () => {
    const s = structuredClone(demoInitialState);
    expect(
      filterParts(s, { vin: "UNKNOWN123", make: "Nissan", model: "Navara", year: "2020" }).map(
        (p) => p.id,
      ),
    ).toEqual(["radiator"]);
    expect(filterParts(s, { vin: "UNKNOWN123" })).toHaveLength(s.products.length);
  });
  it("checks complete compatibility entries instead of mixing specifications", () => {
    const s = structuredClone(demoInitialState);
    s.products = [
      {
        ...s.products[0]!,
        compatibility: [{ make: "Honda", model: "Civic", year: 2020, engine: "1.8L Petrol" }],
      },
    ];
    expect(filterParts(s, { make: "Honda", model: "Civic", year: "2020" })).toHaveLength(1);
    expect(filterParts(s, { make: "Toyota", model: "Civic" })).toHaveLength(0);
  });
  it("preserves sorting, availability, saved filters and moderation restrictions", () => {
    const s = structuredClone(demoInitialState);
    s.saved = ["turbo", "brakes"];
    expect(filterParts(s, { saved: "yes", sort: "Price: low to high" }).map((p) => p.id)).toEqual([
      "brakes",
      "turbo",
    ]);
    s.products = s.products.map((p) => (p.id === "brakes" ? { ...p, stock: 0 } : p));
    expect(filterParts(s, { saved: "yes", available: "yes" }).map((p) => p.id)).toEqual(["turbo"]);
    s.products = s.products.map((p) => ({ ...p, moderation: "Pending" }));
    expect(filterParts(s, {})).toHaveLength(0);
  });
  it("adds clearly named sample profiles without replacing saved dealer records", () => {
    const s = structuredClone(demoInitialState);
    const original = { ...s.dealers[0]!, name: "My saved store" };
    const next = migrateState({ ...s, dealers: [original, ...s.dealers.slice(1, 3)] });
    expect(next.dealers[0]?.name).toBe("My saved store");
    expect(next.dealers.filter((d) => d.verified && d.status === "Approved")).toHaveLength(5);
  });
});
