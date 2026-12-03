import { ImageResponse } from "next/og";
import guideSteps from "@/data/guideSteps.json";

export const alt = "BuildMaster Academy — Learn to build your PC";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Feeds often show this card at ~400 px wide (1/3 scale). Every line stays at
// >= 36 px here so it is still >= 12 px there (tests/opengraphImage.test.ts).
// The bundled OG font has a single regular weight, so size carries the hierarchy.
export default function Image() {
  return new ImageResponse(<div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 80, background: "#0b1120", color: "#fff", fontFamily: "sans-serif" }}><div style={{ color: "#68e4bd", fontSize: 40 }}>BUILDMASTER ACADEMY</div><div style={{ fontSize: 84, marginTop: 28 }}>Build your first PC.</div><div style={{ fontSize: 40, marginTop: 28 }}>{`${guideSteps.length} guided steps · Compatibility · Budgets · Quiz`}</div></div>, size);
}
