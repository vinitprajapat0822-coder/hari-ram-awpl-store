"use client";

/* eslint-disable @next/next/no-img-element -- Static export uses generated local catalogue WebP files. */
import { useEffect, useRef } from "react";
import { useLanguage } from "@/i18n/useLanguage";

const BASE_PATH = "/hari-ram-awpl-store";

const catalogueCuts = [
  {
    src: "/products/awpl-herbal-hairdoc/image-01-1024.webp",
    alt: "AWPL HairDoc Oil catalogue pack image",
    name: "HairDoc Oil",
    pack: "200 ML",
  },
  {
    src: "/products/awpl-oral-dentodoc/image-01-1024.webp",
    alt: "AWPL Dentodoc Cream catalogue pack image",
    name: "Dentodoc Cream",
    pack: "100 GM",
  },
  {
    src: "/products/awpl-jeeveda-rice-bran-oil-2l/image-01-1024.webp",
    alt: "AWPL Jeeveda Rice Bran Oil catalogue pack image",
    name: "Jeeveda Rice Bran Oil",
    pack: "2 LTR",
  },
] as const;

export default function AwplScrollAssembly() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const { lang } = useLanguage();
  const isHindi = lang === "hi";

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let isNearViewport = true;

    const setStaticFrame = () => {
      section.style.setProperty("--assembly-progress", "1");
      section.style.setProperty("--assembly-opacity", "1");
      section.style.setProperty("--assembly-rise", "0px");
    };

    const updateFrame = () => {
      frame = 0;
      if (!isNearViewport || motionPreference.matches) return;
      const rect = section.getBoundingClientRect();
      const viewportHeight = Math.max(1, window.innerHeight);
      const travel = Math.max(1, viewportHeight + rect.height);
      const progress = Math.min(1, Math.max(0, (viewportHeight - rect.top) / travel));
      section.style.setProperty("--assembly-progress", progress.toFixed(3));
      section.style.setProperty("--assembly-opacity", (0.72 + progress * 0.28).toFixed(3));
      section.style.setProperty("--assembly-rise", Math.round((1 - progress) * 22) + "px");
    };

    const scheduleFrame = () => {
      if (!isNearViewport || frame !== 0 || motionPreference.matches) return;
      frame = window.requestAnimationFrame(updateFrame);
    };

    const onMotionPreferenceChange = () => {
      if (motionPreference.matches) {
        if (frame !== 0) window.cancelAnimationFrame(frame);
        frame = 0;
        setStaticFrame();
      } else {
        scheduleFrame();
      }
    };

    const observer = new IntersectionObserver((entries) => {
      isNearViewport = entries.some((entry) => entry.isIntersecting);
      if (isNearViewport) scheduleFrame();
    }, { rootMargin: "160px 0px" });

    observer.observe(section);
    window.addEventListener("scroll", scheduleFrame, { passive: true });
    window.addEventListener("resize", scheduleFrame, { passive: true });
    motionPreference.addEventListener("change", onMotionPreferenceChange);

    if (motionPreference.matches) setStaticFrame();
    else scheduleFrame();

    return () => {
      if (frame !== 0) window.cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll", scheduleFrame);
      window.removeEventListener("resize", scheduleFrame);
      motionPreference.removeEventListener("change", onMotionPreferenceChange);
    };
  }, []);

  const panels = [
    {
      number: "01",
      label: isHindi ? "वेलनेस किट कॉन्सेप्ट" : "Wellness kit concept",
      description: isHindi ? "कैटलॉग पैक को एक साफ़ विज़ुअल लेआउट में देखें।" : "A calm composition built from existing catalogue pack photography.",
      cuts: [catalogueCuts[0], catalogueCuts[1]],
    },
    {
      number: "02",
      label: isHindi ? "डेली रूटीन लेआउट" : "Daily routine layout",
      description: isHindi ? "अलग-अलग उत्पादों की पैक इमेज को साथ में देखें।" : "Compare separate catalogue items without implying a prescribed routine.",
      cuts: [catalogueCuts[1], catalogueCuts[2]],
    },
    {
      number: "03",
      label: isHindi ? "पैक और सील लेयर्स" : "Pack & seal layers",
      description: isHindi ? "प्रोडक्ट पैक की अलग-अलग परतों और प्रस्तुति का विज़ुअल।" : "A layered product-pack presentation using generated WebP cutouts.",
      cuts: [catalogueCuts[0], catalogueCuts[2]],
    },
  ];

  return (
    <section
      ref={sectionRef}
      className="awpl-scroll-assembly"
      data-testid="awpl-scroll-assembly"
      aria-labelledby="awpl-scroll-assembly-title"
    >
      <div className="awpl-scroll-assembly__header">
        <span className="awpl-scroll-assembly__eyebrow">
          {isHindi ? "कैटलॉग विज़ुअल शोकेस" : "CATALOGUE VISUAL SHOWCASE"}
        </span>
        <h2 id="awpl-scroll-assembly-title">
          {isHindi ? "AWPL प्रोडक्ट असेंबली" : "AWPL product assembly"}
        </h2>
        <p>
          {isHindi
            ? "यह केवल विज़ुअल लेआउट है, बिक्री के लिए किट या बंडल नहीं। उत्पाद और पैक विवरण अलग से जाँचें।"
            : "Visual composition only — this is not a purchasable kit or bundle. Confirm each product and pack separately."}
        </p>
      </div>

      <div className="awpl-scroll-assembly__panels">
        {panels.map((panel) => (
          <article className="awpl-scroll-assembly__panel" key={panel.number}>
            <div className="awpl-scroll-assembly__panel-copy">
              <span>{panel.number} / {isHindi ? "असेंबली" : "ASSEMBLY"}</span>
              <h3>{panel.label}</h3>
              <p>{panel.description}</p>
            </div>
            <div className="awpl-scroll-assembly__stage" aria-label={panel.label}>
              {panel.cuts.map((cut, index) => (
                <figure
                  className={"awpl-scroll-assembly__layer awpl-scroll-assembly__layer--" + (index + 1)}
                  key={cut.src}
                >
                  <img
                    src={BASE_PATH + cut.src}
                    alt={cut.alt}
                    width={420}
                    height={420}
                    loading="lazy"
                    decoding="async"
                    fetchPriority="low"
                  />
                  <figcaption>
                    <strong>{cut.name}</strong>
                    <span>{cut.pack}</span>
                  </figcaption>
                </figure>
              ))}
              <span className="awpl-scroll-assembly__stage-glow" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
