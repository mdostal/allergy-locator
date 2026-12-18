"use client";

import { useState } from "react";
import { getSavedProfiles, saveProfile, deleteProfile, type SavedProfile } from "@/lib/profiles";

interface Props {
  sensitivities: Record<string, number>;
  onLoad: (sensitivities: Record<string, number>) => void;
  profiles: SavedProfile[];
  onProfilesChange: (profiles: SavedProfile[]) => void;
}

export function ProfileManager({ sensitivities, onLoad, profiles, onProfilesChange }: Props) {
  const [name, setName] = useState("");

  function handleSave() {
    const trimmed = name.trim();
    if (!trimmed) return;
    const saved = saveProfile(trimmed, sensitivities);
    onProfilesChange(getSavedProfiles());
    setName("");
    return saved;
  }

  function handleDelete(id: string) {
    deleteProfile(id);
    onProfilesChange(getSavedProfiles());
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border-default bg-surface-card p-4 text-sm shadow-sm">
      <h3 className="font-semibold text-text-primary">Saved profiles</h3>
      <div className="flex gap-2">
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name this profile (e.g. Me, Partner)"
          aria-label="New profile name"
          className="min-h-[36px] min-w-0 flex-1 rounded-lg border border-border-default bg-surface-canvas px-2.5 py-1.5 text-xs text-text-primary placeholder:text-text-muted"
        />
        <button
          type="button"
          onClick={handleSave}
          disabled={!name.trim()}
          className="min-h-[36px] shrink-0 rounded-lg bg-brand-primary px-3 py-1.5 text-xs font-medium text-brand-primary-fg hover:bg-brand-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
        >
          Save current
        </button>
      </div>

      {profiles.length === 0 ? (
        <p className="text-xs text-text-muted">
          No saved profiles yet — set your sensitivities, then save them here to switch back later.
        </p>
      ) : (
        <ul className="flex flex-col gap-1.5">
          {profiles.map((profile) => (
            <li
              key={profile.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-surface-canvas px-2.5 py-1.5"
            >
              <span className="truncate text-xs font-medium text-text-primary">{profile.name}</span>
              <span className="flex shrink-0 gap-3">
                <button
                  type="button"
                  onClick={() => onLoad(profile.sensitivities)}
                  className="text-xs font-medium text-text-link hover:underline"
                >
                  Load
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(profile.id)}
                  aria-label={`Delete profile ${profile.name}`}
                  className="text-xs font-medium text-severity-high hover:underline"
                >
                  Delete
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
