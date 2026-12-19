"use client";

import { useState } from "react";
import { MyStoryTab } from "@/components/about/MyStoryTab";
import { ProjectTab } from "@/components/about/ProjectTab";
import { MarkdownContent } from "@/components/about/MarkdownContent";
import { ByoKeySettings } from "@/components/ByoKeySettings";

interface Props {
  aboutV1: string;
  aboutV2: string;
  methodology: string;
  myStory: string;
  whyThisExists: string;
  immunotherapy: string;
  myAnswer: string;
}

type TabId = "my-story" | "project" | "methodology";
type LayoutVariant = "a" | "b";

const TABS: { id: TabId; label: string }[] = [
  { id: "my-story", label: "My Story" },
  { id: "project", label: "The Project" },
  { id: "methodology", label: "Methodology" },
];

export function AboutTabs(props: Props) {
  const [activeTab, setActiveTab] = useState<TabId>("project");
  const [layout, setLayout] = useState<LayoutVariant>("a");

  const content =
    activeTab === "project" ? (
      <ProjectTab aboutV1={props.aboutV1} aboutV2={props.aboutV2} />
    ) : activeTab === "methodology" ? (
      <div className="flex flex-col gap-6">
        <MarkdownContent content={props.methodology} />
        <ByoKeySettings />
      </div>
    ) : (
      <MyStoryTab
        myStory={props.myStory}
        whyThisExists={props.whyThisExists}
        immunotherapy={props.immunotherapy}
        myAnswer={props.myAnswer}
      />
    );

  const layoutToggle = (
    <div className="mt-6 flex items-center justify-end gap-2 border-t border-border-subtle pt-4 text-xs text-text-muted">
      <span>Reading layout:</span>
      <button
        type="button"
        onClick={() => setLayout("a")}
        className={`rounded px-2 py-1 ${
          layout === "a"
            ? "bg-surface-subtle font-semibold text-text-primary"
            : "text-text-link hover:underline"
        }`}
      >
        A
      </button>
      <button
        type="button"
        onClick={() => setLayout("b")}
        className={`rounded px-2 py-1 ${
          layout === "b"
            ? "bg-surface-subtle font-semibold text-text-primary"
            : "text-text-link hover:underline"
        }`}
      >
        B
      </button>
    </div>
  );

  if (layout === "b") {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:flex-row">
        <div className="flex flex-col gap-4 md:w-52 md:flex-shrink-0">
          <nav className="flex flex-col gap-1" aria-label="About sections">
            {TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={activeTab === tab.id ? "page" : undefined}
                className={`min-h-[44px] rounded-lg px-3 py-2 text-left text-sm font-medium ${
                  activeTab === tab.id
                    ? "bg-brand-primary text-brand-primary-fg"
                    : "text-text-secondary hover:bg-surface-subtle hover:text-text-primary"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
        <div className="min-w-0 flex-1 rounded-2xl border border-border-default bg-surface-card p-6 shadow-sm">
          {content}
          {layoutToggle}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 py-6 sm:px-6">
      <div className="border-b border-border-default">
        <nav className="-mb-px flex gap-5" aria-label="About sections">
          {TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              aria-current={activeTab === tab.id ? "page" : undefined}
              className={`min-h-[44px] border-b-2 px-1 pb-2.5 text-sm font-medium ${
                activeTab === tab.id
                  ? "border-brand-primary text-text-primary"
                  : "border-transparent text-text-secondary hover:text-text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </nav>
      </div>
      <div className="rounded-2xl border border-border-default bg-surface-card p-6 shadow-sm">
        {content}
        {layoutToggle}
      </div>
    </div>
  );
}
