import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

// How long the longest closing animation runs (assistant-trash-taken).
const CLOSE_MS = 500;

const SPRING = "transition duration-300 ease-[cubic-bezier(.3,1.7,.5,1)] motion-reduce:transition-none";
const OUTER = "M0 120A120 120 0 0 1 240 120Z";

interface TrashZoneProps {
  // The assistant's button is being dragged.
  shown: boolean;
  // The button is over the trash.
  active: boolean;
  // The button was dropped here, not somewhere else.
  taken: boolean;
}

/** Where the assistant's button is dropped to hide it. */
export const TrashZone = ({ shown, active, taken }: TrashZoneProps) => {
  // Stays rendered while it closes, for the animation.
  const [rendered, setRendered] = useState(false);
  useEffect(() => {
    if (shown) {
      setRendered(true);
      return;
    }
    const timer = setTimeout(() => setRendered(false), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [shown]);

  if (!shown && !rendered) return null;
  const swallowing = !shown && taken;
  const large = active || swallowing;

  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-[47]">
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-52 bg-[linear-gradient(to_top,rgba(15,23,42,.14),transparent)]",
          shown ? "assistant-fade-in" : "assistant-fade-out",
        )}
      />
      <div className="absolute bottom-0 left-1/2 -ml-[120px]">
        <svg
          width="240"
          height="120"
          viewBox="0 0 240 120"
          className={cn("block origin-bottom overflow-visible", SPRING, large ? "scale-110" : "scale-[.85]")}
        >
          <defs>
            <linearGradient id="assistant-trash" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#f87171" />
              <stop offset="1" stopColor="#dc2626" />
            </linearGradient>
          </defs>
          {active && (
            <g fill="#ef4444">
              <path d={OUTER} className="assistant-trash-wave origin-bottom" />
              <path d={OUTER} style={{ animationDelay: ".6s" }} className="assistant-trash-wave origin-bottom" />
            </g>
          )}
          {swallowing && <path d={OUTER} fill="#ef4444" className="assistant-trash-burst origin-bottom" />}
          <g className={cn("origin-bottom", !shown && (swallowing ? "assistant-trash-taken" : "assistant-trash-out"))}>
            <g style={{ animationDelay: ".12s" }} className="assistant-trash-in origin-bottom">
              <path d={OUTER} fill="#ef4444" fillOpacity={large ? 0.18 : 0.12} className="assistant-trash-breathe origin-bottom" />
            </g>
            <g style={{ animationDelay: ".06s" }} className="assistant-trash-in origin-bottom">
              <path
                d="M24 120A96 96 0 0 1 216 120Z"
                fill="#ef4444"
                fillOpacity={large ? 0.32 : 0.22}
                style={{ animationDelay: ".25s" }}
                className="assistant-trash-breathe origin-bottom"
              />
            </g>
            <g className="assistant-trash-in origin-bottom">
              <path d="M48 120A72 72 0 0 1 192 120Z" fill="url(#assistant-trash)" />
              <path
                d="M108 73L132 97M132 73L108 97"
                stroke="#fff"
                strokeWidth="3.25"
                strokeLinecap="round"
                className={cn("origin-center [transform-box:fill-box]", SPRING, large && "rotate-180 scale-125")}
              />
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
};
