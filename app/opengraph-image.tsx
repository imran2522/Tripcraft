import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

export const alt = `${SITE_NAME} - AI-powered trip planning`;
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px",
          background:
            "linear-gradient(135deg, #173b35 0%, #245a4c 52%, #d3a66f 100%)",
          color: "#fffaf1",
        }}
      >
        <div
          style={{
            display: "flex",
            fontSize: 28,
            fontWeight: 700,
            letterSpacing: 4,
            textTransform: "uppercase",
          }}
        >
          {SITE_NAME}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div
            style={{
              display: "flex",
              fontSize: 76,
              fontWeight: 700,
              lineHeight: 1.1,
              maxWidth: 950,
            }}
          >
            Your next trip starts with a feeling.
          </div>
          <div style={{ display: "flex", fontSize: 30, color: "#f4dfc2" }}>
            Thoughtful, day-by-day trips made for you.
          </div>
        </div>
      </div>
    ),
    size,
  );
}
