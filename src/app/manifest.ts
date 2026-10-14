import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Intel IoT Club — Amrita Coimbatore",
    short_name: "Intel IoT",
    description:
      "Official web platform of Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
    start_url: "/",
    display: "standalone",
    background_color: "#0E1117",
    theme_color: "#0E1117",
    icons: [
      {
        src: "/logo.jpeg",
        sizes: "any",
        type: "image/jpeg",
      },
      {
        src: "/logo.jpeg",
        sizes: "192x192",
        type: "image/jpeg",
      },
      {
        src: "/logo.jpeg",
        sizes: "512x512",
        type: "image/jpeg",
      },
    ],
  };
}
