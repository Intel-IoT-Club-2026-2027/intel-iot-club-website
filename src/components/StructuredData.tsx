import React from "react";

export interface OrganizationSchema {
  "@type": "Organization";
  name: string;
  url: string;
  logo: string;
  description: string;
  sameAs: string[];
}

export interface WebSiteSchema {
  "@type": "WebSite";
  name: string;
  url: string;
}

export interface StructuredDataGraph {
  "@context": "https://schema.org";
  "@graph": [OrganizationSchema, WebSiteSchema];
}

export const organizationSchema: OrganizationSchema = {
  "@type": "Organization",
  name: "Intel IoT Club",
  url: "https://intel-iot-club.vercel.app",
  logo: "https://intel-iot-club.vercel.app/club-logo.jpg",
  description:
    "An engineering club at Amrita Vishwa Vidyapeetham, Coimbatore, working at the edge of AI and physical systems.",
  sameAs: ["https://github.com/Intel-IoT-Club-2026-2027"],
};

export const webSiteSchema: WebSiteSchema = {
  "@type": "WebSite",
  name: "Intel IoT Club",
  url: "https://intel-iot-club.vercel.app",
};

export const defaultStructuredData: StructuredDataGraph = {
  "@context": "https://schema.org",
  "@graph": [organizationSchema, webSiteSchema],
};

export type JsonLdObject =
  | StructuredDataGraph
  | OrganizationSchema
  | WebSiteSchema
  | Record<string, unknown>
  | Array<unknown>;

interface StructuredDataProps {
  data?: JsonLdObject;
}

/**
 * StructuredData — injects Schema.org JSON-LD structured schemas
 * (Organization and WebSite) for rich search results and indexing.
 */
export function StructuredData({
  data = defaultStructuredData,
}: StructuredDataProps) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
