"use client";

import { useRef } from "react";
import {
  LiquidGlassWordmarkFooter,
  type GlassFooterLinkGroup,
} from "./ui/liquid-glass-wordmark-footer";
import "./FooterSection.css";

const FOOTER_LINKS: GlassFooterLinkGroup[] = [
  {
    title: "Explore",
    links: [
      { label: "About", href: "#about" },
      { label: "Work", href: "#work" },
      { label: "Research", href: "#research" },
    ],
  },
  {
    title: "Elsewhere",
    links: [
      { label: "GitHub", href: "https://github.com/Rudy2312" },
      { label: "LinkedIn", href: "https://www.linkedin.com/" },
    ],
  },
  {
    title: "Contact",
    links: [
      { label: "Email", href: "mailto:YOUR_EMAIL@example.com" },
      { label: "Back to top", href: "#home" },
    ],
  },
];

const FOOTER_GLASS = {
  blur: 5,
  opacity: 0.06,
  saturation: 1.15,
  edge: 0.72,
  distortion: 24,
  tint: "#f6ead0",
};

const FOOTER_IMAGE = "/images/footer-galaxy.webp";

export default function FooterSection() {
  const backgroundRef = useRef<HTMLDivElement>(null);

  return (
    <section className="footer-section" aria-label="Rudraksh site footer">
      <div
        ref={backgroundRef}
        className="footer-section__background"
        aria-hidden="true"
      />
      <div className="footer-section__overlay" aria-hidden="true" />
      <div className="footer-section__content">
        <LiquidGlassWordmarkFooter
          wordmark="RUDY"
          brand="Rudraksh"
          brandHref="#home"
          title="Let’s build something that feels alive."
          description="Interactive web experiences, 3D interfaces and products that react instead of just sitting there."
          groups={FOOTER_LINKS}
          copyright="© 2026 Rudraksh"
          theme="dark"
          accent="#9CFF18"
          refractionImage={FOOTER_IMAGE}
          refractionTargetRef={backgroundRef}
          refractionOverlay="rgba(5, 8, 15, 0.5)"
          glass={FOOTER_GLASS}
          depth={0.32}
          motionIntensity={0.85}
          rippleStrength={0.75}
          cursorSize={30}
        />
      </div>
    </section>
  );
}
