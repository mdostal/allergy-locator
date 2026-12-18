import { AppHeader } from "@/components/AppHeader";
import { CareAccessView } from "@/components/CareAccessView";

export const metadata = {
  title: "Care access — Allergy Locator",
};

export default function CareAccessPage() {
  return (
    <div className="flex flex-1 flex-col bg-surface-canvas">
      <AppHeader
        activeRoute="care-access"
        title="Care access"
        subtitle="Nearest hospital access across 168 US cities — general, pediatric specialty, and pediatric cardiac surgery."
      />
      <main id="main-content" className="flex flex-1 flex-col">
        <CareAccessView />
      </main>
    </div>
  );
}
