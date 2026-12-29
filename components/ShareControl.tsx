"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Trip } from "@/lib/db/types";
import styles from "./ShareControl.module.css";

export default function ShareControl({
  tripId,
  share,
  siteUrl,
}: {
  tripId: string;
  share: Trip["share"];
  siteUrl: string;
}) {
  const router = useRouter();
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const shareUrl = share.slug
    ? `${siteUrl.replace(/\/+$/, "")}/share/${share.slug}`
    : "";

  async function updateSharing(enabled: boolean, regenerate = false) {
    setIsUpdating(true);
    setError("");
    setCopied(false);

    try {
      const response = await fetch(`/api/trips/${tripId}/share`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled, ...(regenerate ? { regenerate } : {}) }),
      });

      if (!response.ok) {
        const payload: unknown = await response.json();
        setError(
          typeof payload === "object" &&
            payload !== null &&
            "error" in payload &&
            typeof payload.error === "string"
            ? payload.error
            : "Unable to update sharing.",
        );
        return;
      }

      router.refresh();
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to update sharing.",
      );
    } finally {
      setIsUpdating(false);
    }
  }

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setError("");
    } catch (caughtError) {
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to copy the share link.",
      );
    }
  }

  return (
    <section className={styles.control} aria-labelledby="share-control-title">
      <h2 id="share-control-title">Public sharing</h2>
      <label className={styles.toggle}>
        <input
          type="checkbox"
          checked={share.enabled}
          disabled={isUpdating}
          onChange={(event) => updateSharing(event.currentTarget.checked)}
        />
        <span>Allow anyone with the link to view this itinerary</span>
      </label>

      {share.enabled && shareUrl && (
        <div className={styles.linkActions}>
          <a className={styles.link} href={shareUrl}>
            {shareUrl}
          </a>
          <div className={styles.buttons}>
            <button
              className={styles.button}
              type="button"
              onClick={copyLink}
              disabled={isUpdating}
            >
              Copy link
            </button>
            <button
              className={styles.button}
              type="button"
              onClick={() => updateSharing(true, true)}
              disabled={isUpdating}
            >
              Create a new link
            </button>
          </div>
        </div>
      )}

      <p className={styles.notice}>
        Anyone with the link can view this itinerary (title, cities, dates,
        activities and sources). Your name and chat history are never shown.
      </p>
      <p className={styles.status} aria-live="polite">
        {error || (copied ? "Link copied." : "")}
      </p>
    </section>
  );
}
