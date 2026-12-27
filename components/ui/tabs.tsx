"use client";
// Adapted from Aceternity UI Tabs (ui.aceternity.com/registry/tabs.json).
// Keep the shared motion indicator, but mount only the active patient form.
import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
export function Tabs<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: readonly T[];
  value: T;
  onChange: (value: T) => void;
  label: string;
}) {
  const id = useId();
  const reduced = useReducedMotion();
  return (
    <div role="group" className="tabs" aria-label={label}>
      {items.map((item) => (
        <button
          type="button"
          key={item}
          aria-pressed={value === item}
          onClick={() => onChange(item)}
        >
          {item === value && (
            <motion.div
              className="tab-marker"
              layoutId={id}
              transition={
                reduced
                  ? { duration: 0 }
                  : { type: "spring", bounce: 0.14, duration: 0.24 }
              }
            />
          )}
          <span>{item}</span>
        </button>
      ))}
    </div>
  );
}
