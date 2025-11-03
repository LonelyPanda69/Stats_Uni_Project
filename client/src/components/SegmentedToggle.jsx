import { useEffect, useId, useRef, useState } from "react";

export default function SegmentedToggle({ value, onChange, options }) {
  const name = useId();
  const containerRef = useRef(null);
  const btnRefs = useRef({});
  const [indicator, setIndicator] = useState({ left: 0, width: 0 });

  const updateIndicator = () => {
    const el = btnRefs.current[value];
    const container = containerRef.current;
    if (!el || !container) return;
    const left = el.offsetLeft; 
    const width = el.offsetWidth;
    setIndicator({ left, width });
  };

  useEffect(() => {
    updateIndicator();
    const onResize = () => updateIndicator();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [value, options]);

  return (
    <div
      ref={containerRef}
      role="tablist"
      aria-label="View"
      style={{
        position: "relative",
        display: "inline-flex",
        background: "#1e1e1e",
        border: "1px solid #2a2a2a",
        borderRadius: 999,
        padding: 4,
        gap: 4,
        overflow: "hidden",
      }}
    >
      {/* Animated indicator */}
      <div
        aria-hidden
        style={{
          position: "absolute",
          top: 4,
          bottom: 4,
          left: indicator.left,
          width: indicator.width,
          background: "#0b5cff",
          borderRadius: 999,
          transition: "left 180ms ease, width 180ms ease",
        }}
      />

      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            ref={(el) => {
              if (el) btnRefs.current[opt.value] = el;
            }}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            style={{
              position: "relative",
              zIndex: 1,
              cursor: "pointer",
              border: "none",
              borderRadius: 999,
              padding: "8px 14px",
              fontWeight: 600,
              background: "transparent",
              color: active ? "#fff" : "#ddd",
              transition: "color 120ms ease",
              userSelect: "none",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
