import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

/** The share image for social sites (they don't render the SVG covers). */
export const alt = `${siteConfig.name}: discover and book events`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        color: "white",
        background:
          "linear-gradient(135deg, #4f46e5 0%, #7c3aed 55%, #db2777 100%)",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <div
          style={{
            width: 72,
            height: 72,
            borderRadius: 18,
            background: "rgba(255,255,255,0.18)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          {/* Clock icon drawn as SVG: text glyphs would need a font download. */}
          <svg
            width="40"
            height="40"
            viewBox="0 0 24 24"
            fill="none"
            stroke="white"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="12" cy="12" r="10" />
            <path d="M12 6v6l4 2" />
          </svg>
        </div>
        <div style={{ fontSize: 40, fontWeight: 700 }}>{siteConfig.name}</div>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        <div style={{ fontSize: 72, fontWeight: 800, lineHeight: 1.05 }}>
          Find your next event and book in seconds
        </div>
        <div style={{ fontSize: 30, opacity: 0.85 }}>
          Concerts, conferences, workshops and more
        </div>
      </div>
    </div>,
    size,
  );
}
