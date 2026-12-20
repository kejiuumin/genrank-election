import type { Headline } from '../news';

export default function Ticker({ items }: { items: Headline[] }) {
  if (!items.length) return null;
  const row = items.map((h, i) => (
    <a key={i} href={h.href} className={`tick tag-${h.tag}`}>
      <em>{h.tag}</em>
      {h.text}
    </a>
  ));
  return (
    <div className="ticker" role="region" aria-label="속보 자막 (마우스를 올리거나 초점을 두면 멈춤)">
      <span className="ticker-label">속보</span>
      <div className="ticker-track" style={{ animationDuration: `${Math.max(40, items.length * 7)}s` }}>
        {row}
        <span aria-hidden="true">{row}</span>
      </div>
    </div>
  );
}
