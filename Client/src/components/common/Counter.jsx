import { useEffect, useRef, useState } from "react";

// Number that counts up from 0 when visible
export default function Counter({ to, suffix = "" }) {
  const ref = useRef();
  const [value, setValue] = useState(0);

  useEffect(() => {
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now) => {
        const p = Math.min((now - start) / 1500, 1);
        setValue(Math.floor(to * p));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [to]);

  return <span ref={ref}>{value.toLocaleString()}{suffix}</span>;
}
