import type { MetadataRoute } from "next";

/** Web app manifest: lets teachers install Adaptis to their home screen / Chromebook shelf. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Adaptis",
    short_name: "Adaptis",
    description: "Catch every learning gap the next morning.",
    start_url: "/teacher",
    scope: "/",
    display: "standalone",
    background_color: "#FAFAF7",
    theme_color: "#24632C",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
