"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import type { GuideSourceDetails, ItineraryDayItem } from "@/lib/db/types";
import { SITE_NAME } from "@/lib/site";
import SourceChips, {
  CategoryLabel,
  SourceNote,
} from "@/components/SourceChips";
import styles from "../app/trips/trips.module.css";

export type TripChatDay = {
  _id: string;
  dayNumber: number;
  date: string;
  city: string;
  title: string;
  items: (ItineraryDayItem & { sources: GuideSourceDetails[] })[];
  notes?: string;
  updatedAt: string;
};

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type DayUpdate = {
  _id: string;
  dayNumber: number;
  date: string;
  title: string;
  items: TripChatDay["items"];
  notes?: string;
  updatedAt: string;
};

type UpdatedItem = {
  dayNumber: number;
  name: string;
};

type PendingChat = {
  user: string;
  assistant: string;
  savedAssistant?: string;
};

const editSuggestions = [
  "Make this day slower",
  "Add more food",
  "Swap one activity for something outdoors",
];

function normalizeItemName(name: string): string {
  return name.trim().toLowerCase();
}

function hasPendingChatHistory(
  history: ChatMessage[],
  pending: PendingChat,
): boolean {
  if (!pending.savedAssistant) return false;

  return history.some(
    (message, index) =>
      message.role === "user" &&
      message.content === pending.user &&
      history[index + 1]?.role === "assistant" &&
      history[index + 1]?.content === pending.savedAssistant,
  );
}

export default function TripChatPanel({
  tripId,
  initialDays,
  initialChatHistory,
}: {
  tripId: string;
  initialDays: TripChatDay[];
  initialChatHistory: ChatMessage[];
}) {
  const router = useRouter();
  const hasBeenVisible = useRef(false);
  const [optimisticDay, setOptimisticDay] = useState<DayUpdate | null>(null);
  const [pendingChat, setPendingChat] = useState<PendingChat | null>(null);
  const [dayNumber, setDayNumber] = useState(initialDays[0]?.dayNumber ?? 1);
  const [instruction, setInstruction] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");
  const [updatedItems, setUpdatedItems] = useState<UpdatedItem[]>([]);
  const days = initialDays.map((day) => {
    if (
      !optimisticDay ||
      day.dayNumber !== optimisticDay.dayNumber ||
      day.updatedAt >= optimisticDay.updatedAt
    ) {
      return day;
    }

    return {
      ...day,
      title: optimisticDay.title,
      items: optimisticDay.items,
      notes: optimisticDay.notes,
      date: optimisticDay.date,
    };
  });
  const hasSavedPendingChat =
    pendingChat !== null &&
    hasPendingChatHistory(initialChatHistory, pendingChat);
  const messages = [
    ...initialChatHistory,
    ...(!pendingChat || hasSavedPendingChat
      ? []
      : [
          { role: "user" as const, content: pendingChat.user },
          ...(pendingChat.assistant
            ? [{ role: "assistant" as const, content: pendingChat.assistant }]
            : []),
        ]),
  ];

  useEffect(() => {
    if (hasBeenVisible.current) {
      router.refresh();
    } else {
      hasBeenVisible.current = true;
    }
  }, [router]);

  if (optimisticDay && pendingChat && hasSavedPendingChat) {
    const savedDay = initialDays.find(
      (day) => day.dayNumber === optimisticDay.dayNumber,
    );
    if (savedDay && savedDay.updatedAt >= optimisticDay.updatedAt) {
      setOptimisticDay(null);
      setPendingChat(null);
    }
  }

  async function submitEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedInstruction = instruction.trim();
    if (!trimmedInstruction) return;

    setIsSending(true);
    setError("");
    setUpdatedItems([]);
    setOptimisticDay(null);
    setPendingChat({ user: trimmedInstruction, assistant: "" });
    setInstruction("");

    try {
      const response = await fetch(`/api/trips/${tripId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ dayNumber, instruction: trimmedInstruction }),
      });
      if (!response.ok) {
        setPendingChat(null);
        const payload: unknown = await response.json();
        setError(
          typeof payload === "object" &&
          payload !== null &&
          "error" in payload &&
          typeof payload.error === "string"
            ? payload.error
            : "Unable to update the itinerary day.",
        );
        return;
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error("Unable to read the trip update.");
      const decoder = new TextDecoder();
      let buffer = "";
      let assistantReply = "";
      let receivedDayUpdate = false;
      let streamFailed = false;

      function processLine(line: string) {
        const payloadText = line.startsWith("data:")
          ? line.slice(5).trim()
          : line.trim();
        if (!payloadText) return;

        try {
          const payload = JSON.parse(payloadText) as
            | { type?: string; delta?: string }
            | { type: "data-day-update"; data: DayUpdate };
          if ("type" in payload && payload.type === "text-delta" && "delta" in payload) {
            const delta = payload.delta;
            if (typeof delta === "string") {
              assistantReply += delta;
              setPendingChat((current) =>
                current ? { ...current, assistant: assistantReply } : current,
              );
            }
          }
          if (
            "type" in payload &&
            payload.type === "data-day-update" &&
            "data" in payload &&
            payload.data
          ) {
            const update = payload.data;
            receivedDayUpdate = true;
            const previousItems =
              days.find((day) => day.dayNumber === update.dayNumber)?.items ?? [];
            setUpdatedItems(
              update.items
                .filter((item) => {
                  const previousItem = previousItems.find(
                    (candidate) =>
                      normalizeItemName(candidate.name) ===
                      normalizeItemName(item.name),
                  );
                  return (
                    !previousItem ||
                    previousItem.description !== item.description ||
                    previousItem.time !== item.time ||
                    previousItem.category !== item.category ||
                    previousItem.durationMinutes !== item.durationMinutes
                  );
                })
                .map((item) => ({
                  dayNumber: update.dayNumber,
                  name: normalizeItemName(item.name),
                })),
            );
            setOptimisticDay(update);
            setPendingChat((current) =>
              current
                ? {
                    ...current,
                    savedAssistant: `Updated day ${update.dayNumber}: ${update.title}`,
                  }
                : current,
            );
          }
          if ("type" in payload && payload.type === "error" && "errorText" in payload) {
            streamFailed = true;
            setError(String(payload.errorText));
          }
        } catch {
          // The stream can contain keep-alive comments or incomplete frames.
        }
      }

      while (true) {
        const { done, value } = await reader.read();
        buffer += decoder.decode(value, { stream: !done });
        const lines = buffer.split("\n");
        buffer = lines.pop() ?? "";
        lines.forEach(processLine);
        if (done) {
          if (buffer) processLine(buffer);
          break;
        }
      }

      if (receivedDayUpdate && !streamFailed) {
        router.refresh();
      } else {
        setOptimisticDay(null);
        setPendingChat(null);
      }
    } catch (caughtError) {
      setOptimisticDay(null);
      setPendingChat(null);
      setError(
        caughtError instanceof Error
          ? caughtError.message
          : "Unable to update the itinerary day.",
      );
    } finally {
      setIsSending(false);
    }
  }

  return (
    <>
      <section className={styles.itinerary}>
        {days.some((day) => day.items.some((item) => item.sources.length > 0)) && (
          <SourceNote />
        )}
        {days.map((day) => (
          <article className={styles.day} key={day._id}>
            <span className={styles.dayNumber}>
              DAY {String(day.dayNumber).padStart(2, "0")}
            </span>
            <div>
              <span className={styles.dayCity}>{day.city}</span>
              <h2>{day.title}</h2>
              {day.items.map((item, index) => (
                <div className={styles.item} key={`${item.name}-${index}`}>
                  <p>
                    {item.time && <span className={styles.itemTime}>{item.time} · </span>}
                    <CategoryLabel category={item.category} />
                    <strong>{item.name}</strong>
                    {updatedItems.some(
                      (updatedItem) =>
                        updatedItem.dayNumber === day.dayNumber &&
                        updatedItem.name === normalizeItemName(item.name),
                    ) && <span className={styles.updatedTag}>Updated</span>}
                    {" — "}{item.description}
                  </p>
                  <SourceChips sources={item.sources} />
                </div>
              ))}
              {day.notes && <p className={styles.item}>{day.notes}</p>}
            </div>
          </article>
        ))}
      </section>

      <aside className={styles.chat}>
        <div className={styles.chatHeader}>
          <strong>Refine this trip</strong>
          <span>Ask for a change to any day.</span>
        </div>
        <div className={styles.messages} aria-live="polite">
          {messages.map((message, index) => (
            <div className={styles.message} key={`${message.role}-${index}`}>
              <strong>{message.role === "user" ? "You" : SITE_NAME}: </strong>
              {message.content}
            </div>
          ))}
          {messages.length === 0 && (
            <div className={styles.message}>Try: “Add a slower morning to day two.”</div>
          )}
        </div>
        <form className={styles.chatForm} onSubmit={submitEdit} aria-busy={isSending}>
          <label>
            Day
            <select value={dayNumber} onChange={(event) => setDayNumber(Number(event.target.value))}>
              {days.map((day) => (
                <option value={day.dayNumber} key={day.dayNumber}>
                  Day {day.dayNumber}
                </option>
              ))}
            </select>
          </label>
          <div className={styles.suggestions} role="group" aria-label="Suggested changes">
            {editSuggestions.map((suggestion) => (
              <button
                className={styles.suggestion}
                type="button"
                key={suggestion}
                onClick={() => setInstruction(suggestion)}
              >
                {suggestion}
              </button>
            ))}
          </div>
          <label>
            Your change
            <textarea
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              maxLength={4000}
              rows={3}
              placeholder="Make day 2 more relaxed…"
            />
          </label>
          {error && <span className={styles.error} role="alert">{error}</span>}
          <button className={styles.sendButton} type="submit" disabled={isSending || !instruction.trim()}>
            {isSending ? "Updating…" : "Update itinerary"}
          </button>
          {isSending && (
            <span className={styles.aiStatus} role="status" aria-live="polite">
              {SITE_NAME} is updating this day…
            </span>
          )}
        </form>
      </aside>
    </>
  );
}
