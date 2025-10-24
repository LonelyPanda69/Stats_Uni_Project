import { useId } from "react";

export default function SegmentedToggle({ value, onChange, options }) {
  const name = useId();
  return (
    <div
      role="tablist"
      aria-label="View"
      style={{
        display: "inline-flex",
        background: "#1e1e1e",
        border: "1px solid #2a2a2a",
        borderRadius: 999,
        padding: 4,
        gap: 4,
      }}
    >
      {options.map(opt => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            style={{
              cursor: "pointer",
              border: "none",
              borderRadius: 999,
              padding: "8px 14px",
              fontWeight: 600,
              background: active ? "#0b5cff" : "transparent",
              color: active ? "#fff" : "#ddd",
              transition: "background 120ms ease",
            }}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
