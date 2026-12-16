"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";

import { BACK, MOTION } from "@/components/transitions";
import { SITE_NAME } from "@/lib/site";

export function Header() {
  const pathname = usePathname() ?? "/";
  const home = pathname === "/" || pathname === "/index.html";
  if (home) return null;

  // Held still between inner pages; it comes and goes only with the home page.
  return (
    <ViewTransition enter={MOTION} exit={MOTION} default="none">
      <header className="mb-20 text-small sm:mb-24">
        <Link href="/" className="link" transitionTypes={BACK}>
          {SITE_NAME}
        </Link>
      </header>
    </ViewTransition>
  );
}
