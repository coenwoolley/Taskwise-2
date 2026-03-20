"use client";

import { Check, Circle, Plus } from "lucide-react";

export function HeroPreview() {
  return (
    <div className="hero-preview" aria-hidden>
      <div className="hero-preview-chrome">
        <div className="hero-preview-dots">
          <span />
          <span />
          <span />
        </div>
        <span className="hero-preview-label">Taskwise</span>
      </div>
      <div className="hero-preview-list">
        <div className="hero-preview-row done">
          <Check style={{ width: 16, height: 16, flexShrink: 0 }} className="text-accent" strokeWidth={2.5} />
          <span style={{ fontSize: 14, fontWeight: 500 }} className="text-default">
            Ship landing page
          </span>
        </div>
        <div className="hero-preview-row">
          <Circle style={{ width: 16, height: 16, flexShrink: 0 }} className="text-muted" strokeWidth={2} />
          <span style={{ fontSize: 14 }} className="text-default">
            Review team progress
          </span>
        </div>
        <div className="hero-preview-row">
          <Circle style={{ width: 16, height: 16, flexShrink: 0 }} className="text-muted" strokeWidth={2} />
          <span style={{ fontSize: 14 }} className="text-default">
            Sync with MindStudio
          </span>
        </div>
        <button type="button" className="hero-preview-add" tabIndex={-1}>
          <Plus style={{ width: 14, height: 14 }} />
          Add to-do
        </button>
      </div>
    </div>
  );
}
