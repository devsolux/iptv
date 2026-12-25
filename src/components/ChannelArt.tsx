import { type CSSProperties, useState } from 'react';

const HUES = [212, 238, 268, 325, 8, 28, 150, 190];

/** A station's own abbreviation as it is, otherwise initials: "ZDF", "TRT1", "TF". */
function monogram(name: string): string {
  const words = name.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const first = words[0] ?? name.trim();
  const letters = [...first];
  const abbreviation = first === first.toUpperCase() && first !== first.toLowerCase();
  if (letters.length <= 4 && (abbreviation || words.length < 2)) {
    const number = /^\d{1,2}$/.test(words[1] ?? '') ? words[1] : '';
    return first.toUpperCase() + number;
  }
  if (words.length < 2) return letters.slice(0, 2).join('').toUpperCase();
  return words
    .slice(0, 2)
    .map((word) => (/^\d+$/.test(word) ? String(Number(word)) : [...word][0]))
    .join('')
    .slice(0, 5)
    .toUpperCase();
}
/** The same name always gets the same color. */
function hue(name: string): number {
  let hash = 0;
  for (const letter of name) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) >>> 0;
  return HUES[hash % HUES.length] ?? 212;
}
/** Channel artwork from the loopback relay with a monogram fallback; never a remote URL. */
export function ChannelArt({
  name,
  logoUrl,
  compact = false,
}: {
  name: string;
  logoUrl: string | null;
  compact?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const size = compact ? ' compact' : '';
  if (!logoUrl || failed)
    return (
      <span
        className={`channel-tile is-monogram${size}`}
        style={{ '--hue': hue(name) } as CSSProperties}
        aria-hidden="true"
      >
        {monogram(name)}
      </span>
    );
  return (
    <span className={`channel-tile${size}`}>
      <img src={logoUrl} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />
    </span>
  );
}
