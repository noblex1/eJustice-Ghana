"use client";

import { useState, useEffect } from "react";
import Image from "next/image";

const HERO_IMAGES = [
  "/hero/pexels-ekaterina-bolovtsova-6077326.jpg",
  "/hero/pexels-ekaterina-bolovtsova-6077381.jpg",
  "/hero/pexels-ekaterina-bolovtsova-6077447.jpg",
  "/hero/pexels-khezez-34816941.jpg",
  "/hero/pexels-khezez-34817069.jpg",
];

export function HeroCarousel() {
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % HERO_IMAGES.length);
    }, 4000); // Change image every 4 seconds

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="absolute inset-0 z-0 overflow-hidden">
      {HERO_IMAGES.map((image, index) => (
        <div
          key={image}
          className={`absolute inset-0 transition-opacity duration-1000 ${
            index === currentIndex ? "opacity-100" : "opacity-0"
          }`}
        >
          <div className="absolute inset-[-10px]">
            <Image
              src={image}
              alt="Legal and justice imagery"
              fill
              priority={index === 0}
              className="scale-110 object-cover object-center blur-[2px]"
              sizes="100vw"
            />
          </div>
        </div>
      ))}
    </div>
  );
}
