import { createFileRoute } from "@tanstack/react-router";
import { DeliveryDetailPage } from "@/features/marketplace/delivery-ui";

export const Route = createFileRoute("/delivery/$id")({
  head: () => ({
    meta: [
      { title: "Delivery details | DEPANEH" },
      { name: "description", content: "Follow your simulated spare-parts delivery in The Gambia." },
      { property: "og:title", content: "Delivery details | DEPANEH" },
      {
        property: "og:description",
        content: "Shared delivery progress, fees and assignment history.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: DeliveryRoute,
});
function DeliveryRoute() {
  const { id } = Route.useParams();
  return <DeliveryDetailPage id={id} />;
}
