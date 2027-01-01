import { useState } from 'react';
export function Flag({ code }: { code: string }) {
  const [failed, setFailed] = useState(false);
  const safe = /^[a-z]{2}$/i.test(code);
  if (!safe || failed)
    return (
      <span className="country-fallback" aria-hidden="true">
        {code.slice(0, 2) || 'TV'}
      </span>
    );
  const file = code.toLowerCase();
  return (
    <img
      className="flag"
      // iptv-org calls the United Kingdom UK; its flag is filed under the ISO code.
      src={`/flags/${file === 'uk' ? 'gb' : file}.svg`}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}
