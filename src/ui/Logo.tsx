/** The Chess Lens mark: the cburnett knight wearing a gold monocle, on a navy tile. */
export function LogoMark({ size = 32, tile = true, className = "" }: { size?: number; tile?: boolean; className?: string }) {
  const body = tile ? "#ffffff" : "#11263c";
  const mane = tile ? "#dbeafe" : "#f6f5f1";
  return (
    <svg width={size} height={size} viewBox="0 0 45 45" className={className} aria-hidden="true">
      {tile && <rect width="45" height="45" rx="10" fill="#11263c" />}
      <g transform={tile ? "translate(4.2 3.4) scale(.84)" : "translate(.6 -.4)"} strokeLinecap="round" strokeLinejoin="round">
        <path fill={body} stroke="#11263c" strokeWidth="1.5" d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" />
        <path
          fill={body}
          stroke="#11263c"
          strokeWidth="1.5"
          d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.04-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-1-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-2 2.5-3c1 0 1 3 1 3"
        />
        <path fill={mane} d="m24.55 10.4-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34s-5.79-6.64-9.19-7.16z" />
        <circle cx="9" cy="25.5" r=".7" fill={mane} />
        {/* monocle: chain, rim, lens, glint */}
        <path d="M19.2 19.6c1.6 3.2 1.2 6.4-.6 9.2-1.4 2.2-1.2 4.6.4 6.6" fill="none" stroke="#f5c542" strokeWidth="1.1" />
        <circle cx="19.6" cy="35.6" r="1.1" fill="#f5c542" />
        <circle cx="15.2" cy="15.6" r="5.2" fill="rgba(219,234,254,.8)" stroke="#f5c542" strokeWidth="2.1" />
        <circle cx="15.2" cy="15.6" r="1.1" fill="#11263c" />
        <path d="M12.3 13.8a3.4 3.4 0 0 1 2.3-1.6" fill="none" stroke="#ffffff" strokeWidth="1.1" />
      </g>
    </svg>
  );
}
