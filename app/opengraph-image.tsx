import { card } from "@/lib/og";
import { AUTHOR, OG_SIZE, SITE_DESCRIPTION } from "@/lib/site";

export const dynamic = "force-static";
export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = `${AUTHOR}, ${SITE_DESCRIPTION}`;

export default function OGImage() {
  return card({
    title: "Developer and researcher",
    subtitle: "Co-founder and full-stack engineer at Weond.",
  });
}
