import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { useSite } from "../../hooks/SiteContext";

export default function FaqSection() {
  const { site } = useSite();
  const [open, setOpen] = useState(0);
  const faqs = site.faqs || [];

  if (!faqs.length) return <p className="muted center">No FAQs added yet.</p>;

  return (
    <div className="faq-list">
      {faqs.map((f, i) => {
        const active = open === i;
        return (
          <div className={"faq-item " + (active ? "open" : "")} key={f.question + i}>
            <button type="button" className="faq-q" onClick={() => setOpen(active ? -1 : i)}>
              <span>{f.question}</span>
              <ChevronDown size={18} className="faq-arrow" />
            </button>
            {active && <div className="faq-a">{f.answer}</div>}
          </div>
        );
      })}
    </div>
  );
}
