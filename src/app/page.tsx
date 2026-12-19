import { AppHeader } from "@/components/AppHeader";
import { MapView } from "@/components/MapView";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-surface-canvas">
      <AppHeader
        activeRoute="map"
        title="Allergy Locator"
        subtitle="Pick your allergens to see seasonal severity across 168 US cities."
      />
      <main id="main-content" className="flex flex-1 flex-col">
        <MapView />
      </main>
    </div>
  );
}
