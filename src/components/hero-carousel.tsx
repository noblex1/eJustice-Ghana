"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const HERO_IMAGES = [
  "/hero/pexels-khezez-34817069.jpg",
  "/hero/pexels-ekaterina-bolovtsova-6077381.jpg",
  "/hero/pexels-ekaterina-bolovtsova-6077326.jpg",
];

export function HeroCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    // Respect prefers-reduced-motion: show one static frame instead of cycling.
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (mql.matches) return;

    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % HERO_IMAGES.length);
    }, 6000); // Change image every 6 seconds (slower, calmer cadence)

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden">
      {HERO_IMAGES.map((image, index) => (
        <div
          key={image}
          aria-hidden={index !== currentIndex}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentIndex ? "opacity-100" : "opacity-0"
          }`}
        >
          <Image
            src={image}
            alt="Legal and justice imagery"
            fill
            priority={index === 0}
            className="object-cover object-center"
            sizes="100vw"
          />
        </div>
      ))}

      {/* Legibility scrim — anchored gradients so copy reads over any frame,
          kept light so the photography stays visible */}
      <div className="absolute inset-0 bg-gradient-to-r from-ink-deep/55 via-ink/20 to-transparent" />
      <div className="absolute inset-0 bg-gradient-to-t from-ink-deep/70 via-transparent to-ink-deep/15" />

      {/* Slide indicators */}
      <div
        role="presentation"
        className="absolute bottom-8 right-5 z-10 flex items-center gap-2 md:right-8 md:bottom-32"
      >
        {HERO_IMAGES.map((image, index) => (
          <span
            key={image}
            className={`h-1 rounded-full transition-all duration-500 ${
              index === currentIndex ? "w-8 bg-gold-bright" : "w-3 bg-white/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
