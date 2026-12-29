"use client";

import type { GuideSourceDetails, ItineraryDayItem } from "@/lib/db/types";
import styles from "./source-chips.module.css";

const categoryGlyphs: Record<ItineraryDayItem["category"], string> = {
  food: "✳",
  sight: "◇",
  activity: "✦",
  transport: "↗",
  rest: "☾",
};

export function CategoryLabel({
  category,
}: {
  category: ItineraryDayItem["category"];
}) {
  return (
    <span className={styles.category}>
      <span aria-hidden="true">{categoryGlyphs[category]}</span>
      <span>{category}</span>
    </span>
  );
}

export function SourceNote() {
  return (
    <p className={styles.note}>
      Sources show which guide passages each suggestion is based on.
    </p>
  );
}

export default function SourceChips({
  sources,
}: {
  sources: GuideSourceDetails[];
}) {
  if (sources.length === 0) {
    return null;
  }

  return (
    <div className={styles.sources}>
      {sources.map((source, index) => {
        const originLabel =
          source.origin === "curated"
            ? "curated"
            : source.origin === "ai-drafted"
              ? "AI-drafted guide"
              : "guide";
        return (
          <details className={styles.source} key={`${source.topic}-${index}`}>
            <summary>
              From the {source.destinationName} guide · {source.topic}
              {source.title ? ` · ${source.title}` : ""} · {originLabel}
            </summary>
            <p>{source.text}</p>
          </details>
        );
      })}
    </div>
  );
}
