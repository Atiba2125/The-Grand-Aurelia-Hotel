import { Star } from "lucide-react";

export default function Stars({ count = 5, size = 14 }) {
  const n = Math.max(0, Math.round(count));
  return (
    <span className="stars-row" aria-label={`${n} out of 5 stars`}>
      {Array.from({ length: n }).map((_, i) => (
        <Star key={i} size={size} fill="currentColor" strokeWidth={1.5} />
      ))}
    </span>
  );
}
