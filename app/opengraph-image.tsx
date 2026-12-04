import { ImageResponse } from "next/og";

export const alt = "Portal: four unique assistants, paid in naira";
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
          backgroundColor: "#f6f5f1",
          color: "#101b2d",
          padding: "64px 72px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <svg width="44" height="44" viewBox="0 0 32 32" fill="none">
              <circle cx="16" cy="16" r="11" stroke="#101b2d" strokeWidth="5" />
              <circle cx="16" cy="16" r="4" fill="#0e7a55" />
            </svg>
            <span
              style={{
                fontSize: "32px",
                fontWeight: 700,
                letterSpacing: "-0.02em",
                color: "#101b2d",
              }}
            >
              Portal
            </span>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "8px 18px",
              borderRadius: "9999px",
              backgroundColor: "#e3f1ea",
              color: "#0e7a55",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            Paid in naira
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              fontSize: "64px",
              fontWeight: 700,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#101b2d",
            }}
          >
            Four unique assistants. One light, fast app.
          </div>
          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.45,
              color: "#5b6472",
            }}
          >
            Quill.ai, Ledger.ai, Lumen.ai and Echo.ai in one calm workspace.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            borderTop: "1px solid #e3e1d8",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#5b6472",
          }}
        >
          <span>400 free credits every month</span>
          <span>•</span>
          <span>Made in Nigeria</span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
