import { AppHeader } from "@/components/AppHeader";
import { AboutTabs } from "@/components/about/AboutTabs";
import { loadAboutContent, loadMyStoryContent } from "@/lib/content/story";

export const metadata = {
  title: "About — Allergy Locator",
};

export default function AboutPage() {
  const { aboutV1, aboutV2, methodology } = loadAboutContent();
  const { myStory, whyThisExists, immunotherapy, myAnswer } = loadMyStoryContent();

  return (
    <div className="flex flex-1 flex-col bg-surface-canvas">
      <AppHeader
        activeRoute="about"
        title="About Allergy Locator"
        subtitle="Methodology, open data sources, confidence levels, and project background."
      />
      <main id="main-content" className="flex flex-1 flex-col">
        <AboutTabs
          aboutV1={aboutV1}
          aboutV2={aboutV2}
          methodology={methodology}
          myStory={myStory}
          whyThisExists={whyThisExists}
          immunotherapy={immunotherapy}
          myAnswer={myAnswer}
        />
      </main>
    </div>
  );
}
