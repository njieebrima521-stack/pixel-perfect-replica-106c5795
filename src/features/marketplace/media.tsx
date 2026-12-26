import { useEffect, useRef, useState, type ImgHTMLAttributes } from "react";
import { ImageOff } from "lucide-react";
import engine from "@/assets/engine.asset.json";
import turbo from "@/assets/turbo.asset.json";
import brakes from "@/assets/brakes.asset.json";
import alternator from "@/assets/alternator.asset.json";
import suspension from "@/assets/suspension.asset.json";
import filter from "@/assets/filter.asset.json";
import radiator from "@/assets/radiator.asset.json";
import engineTemporary from "@/assets/engine-temporary.webp.asset.json";
import turboTemporary from "@/assets/turbo-temporary.webp.asset.json";
import brakesTemporary from "@/assets/brakes-temporary.webp.asset.json";
import alternatorTemporary from "@/assets/alternator-temporary.webp.asset.json";
import suspensionTemporary from "@/assets/suspension-temporary.webp.asset.json";
import filterTemporary from "@/assets/filter-temporary.webp.asset.json";
import radiatorTemporary from "@/assets/radiator-temporary.webp.asset.json";

import engineLight from "@/assets/generated-engine.webp.asset.json";
import turboLight from "@/assets/generated-turbo.webp.asset.json";
import brakesLight from "@/assets/generated-brakes.webp.asset.json";
import alternatorLight from "@/assets/generated-alternator.webp.asset.json";
import suspensionLight from "@/assets/generated-suspension.webp.asset.json";
import filterLight from "@/assets/generated-filter.webp.asset.json";
import radiatorLight from "@/assets/generated-radiator.webp.asset.json";

const replacements: Record<string, string> = Object.fromEntries([
  [engine.url, engineLight.url],
  [engineTemporary.url, engineLight.url],
  [turbo.url, turboLight.url],
  [turboTemporary.url, turboLight.url],
  [brakes.url, brakesLight.url],
  [brakesTemporary.url, brakesLight.url],
  [alternator.url, alternatorLight.url],
  [alternatorTemporary.url, alternatorLight.url],
  [suspension.url, suspensionLight.url],
  [suspensionTemporary.url, suspensionLight.url],
  [filter.url, filterLight.url],
  [filterTemporary.url, filterLight.url],
  [radiator.url, radiatorLight.url],
  [radiatorTemporary.url, radiatorLight.url],
]);
const illustrativeSources = new Set(Object.values(replacements));
const legacyLightSources = [
  "engine",
  "turbo",
  "brakes",
  "alternator",
  "suspension",
  "filter",
  "radiator",
];
const legacyPointers = import.meta.glob<{ default: { url: string } }>(
  "../../assets/*-light.webp.asset.json",
  { eager: true },
);
const previousPointers = import.meta.glob<{ default: { url: string } }>(
  "../../assets/depaneh-*.webp.asset.json",
  { eager: true },
);
for (const name of legacyLightSources) {
  const legacy = legacyPointers[`../../assets/${name}-light.webp.asset.json`]?.default.url;
  const current = [
    engineLight,
    turboLight,
    brakesLight,
    alternatorLight,
    suspensionLight,
    filterLight,
    radiatorLight,
  ][legacyLightSources.indexOf(name)];
  if (legacy && current) replacements[legacy] = current.url;
  const previous = previousPointers[`../../assets/depaneh-${name}.webp.asset.json`]?.default.url;
  if (previous && current) replacements[previous] = current.url;
}
export function isIllustrativeImage(source: string) {
  return source in replacements || illustrativeSources.has(source);
}

// Resolve legacy image URLs here too, so saved products and order snapshots retain their data.
export function MarketplaceImage(props: ImgHTMLAttributes<HTMLImageElement>) {
  const [failedSource, setFailedSource] = useState<string | undefined>();
  const image = useRef<HTMLImageElement>(null);
  const source = replacements[props.src ?? ""] ?? props.src;
  useEffect(() => {
    // A server-rendered image may fail before React attaches its error handler.
    if (image.current?.complete && image.current.naturalWidth === 0) setFailedSource(source);
  }, [source]);
  const unavailable = !source || failedSource === source;
  if (!unavailable)
    return <img {...props} ref={image} src={source} onError={() => setFailedSource(source)} />;
  return (
    <div
      className={`image-unavailable ${props.className ?? ""}`}
      role="img"
      aria-label={`${props.alt || "Product"}: image unavailable`}
    >
      <ImageOff size={24} aria-hidden="true" />
      <span>Image unavailable</span>
    </div>
  );
}
