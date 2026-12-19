import { useEffect, useState } from "react";

const initials = (name: string) => {
  const parts = name.replace(/[^a-zA-Z0-9]+/g, " ").trim().split(" ").filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
};

/** Rounded-square Chess.com avatar with an ink border; falls back to initials when there is no image or it fails. */
export function Avatar({ src, name, size = 40 }: { src?: string; name: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const radius = Math.round(size * 0.24);
  const box = { width: size, height: size, borderRadius: radius };
  if (src && !failed) {
    return (
      <img
        src={src}
        alt={`${name}'s Chess.com avatar`}
        width={size}
        height={size}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="shrink-0 border-[1.5px] border-ink bg-[#dfe5ec] object-cover"
        style={box}
      />
    );
  }
  return (
    <span
      role="img"
      aria-label={`${name}'s initials`}
      className="inline-flex shrink-0 select-none items-center justify-center border-[1.5px] border-ink bg-[#dfe5ec] font-bold text-ink"
      style={{ ...box, fontSize: Math.max(10, Math.round(size * 0.38)) }}
    >
      {initials(name)}
    </span>
  );
}
