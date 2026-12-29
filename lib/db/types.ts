import type { Document, ObjectId } from "mongodb";

export interface GuideChunk {
  id: string;
  text: string;
  topic: string;
  title?: string;
  embedding?: number[];
}

export type DestinationOrigin = "curated" | "ai-drafted";

export interface GuideSource {
  id: string;
  topic: string;
  text: string;
  title?: string;
  destinationName: string;
  origin?: DestinationOrigin;
}

export type GuideSourceDetails = Omit<GuideSource, "id">;

export interface Destination extends Document {
  _id: ObjectId;
  slug: string;
  name: string;
  origin?: DestinationOrigin;
  country: string;
  region: string;
  summary: string;
  tags: string[];
  bestMonths: number[];
  avgDailyBudget: {
    low: number;
    mid: number;
    high: number;
    currency: string;
  };
  guideChunks: GuideChunk[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Trip extends Document {
  _id: ObjectId;
  ownerId: string;
  title: string;
  brief: {
    cities: string[];
    startDate: Date;
    endDate: Date;
    interests: string[];
    budget: "low" | "mid" | "high";
    notes?: string;
  };
  destinationIds: ObjectId[];
  status: "draft" | "generated" | "archived";
  share: {
    enabled: boolean;
    slug?: string;
  };
  chatHistory: Array<{
    role: "user" | "assistant";
    content: string;
    createdAt: Date;
  }>;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ItineraryDayItem {
  time?: string;
  name: string;
  description: string;
  category: "food" | "sight" | "activity" | "transport" | "rest";
  durationMinutes?: number;
  sourceChunkIds: string[];
}

export interface ItineraryDay extends Document {
  _id: ObjectId;
  tripId: ObjectId;
  ownerId: string;
  dayNumber: number;
  date: Date;
  destinationId: ObjectId;
  title: string;
  items: ItineraryDayItem[];
  notes?: string;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}
