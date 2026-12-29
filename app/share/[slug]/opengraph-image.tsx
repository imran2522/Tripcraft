import { ImageResponse } from "next/og";
import { connection } from "next/server";
import { getSharedItinerary } from "@/lib/db/sharedTrip";
import { SITE_NAME } from "@/lib/site";

export const alt = `A ${SITE_NAME} shared itinerary`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

type SharedTripImageProps = {
  params: Promise<{ slug: string }>;
};

export default async function OpenGraphImage({
  params,
}: SharedTripImageProps) {
  await connection();
  const { slug } = await params;
  const shared = await getSharedItinerary(slug);
  const title = shared?.trip.title ?? "A trip worth looking forward to";
  const cities =
    shared?.trip.brief.cities.join(" · ") ??
    `Plan your next adventure with ${SITE_NAME}`;
  const days = shared?.days.length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #173b35 0%, #245a4c 52%, #d3a66f 100%)",
          color: "#fffaf1",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 27,
              fontWeight: 700,
              letterSpacing: 4,
              textTransform: "uppercase",
            }}
          >
            {SITE_NAME}
          </div>
          {days !== undefined && (
            <div
              style={{
                display: "flex",
                padding: "12px 20px",
                borderRadius: 24,
                background: "rgba(255, 250, 241, 0.16)",
                fontSize: 22,
                fontWeight: 700,
                letterSpacing: 2,
              }}
            >
              {days} {days === 1 ? "DAY" : "DAYS"}
            </div>
          )}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              display: "flex",
              fontSize: 70,
              fontWeight: 700,
              lineHeight: 1.1,
              maxWidth: 1000,
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              color: "#f4dfc2",
              maxWidth: 1000,
            }}
          >
            {cities}
          </div>
        </div>
      </div>
    ),
    size,
  );
}
