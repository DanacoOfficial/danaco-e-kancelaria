import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 180,
          height: 180,
          borderRadius: 34,
          background: "#0F3D2E",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          position: "relative",
        }}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 64 64"
          width="180"
          height="180"
          style={{ position: "absolute", top: 0, left: 0 }}
        >
          <path
            d="M 32 9 L 52 16 L 52 35 Q 52 49 32 57 Q 12 49 12 35 L 12 16 Z"
            fill="#AE8A38"
          />
          <text
            x="32"
            y="42"
            fontFamily="Georgia, serif"
            fontSize="29"
            fill="#0F3D2E"
            textAnchor="middle"
          >
            §
          </text>
        </svg>
      </div>
    ),
    { ...size }
  );
}
