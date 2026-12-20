import { useParams } from "react-router-dom";
import FaqSection from "../../components/common/FaqSection";

const pages = {
  about: ["About The Grand Aurelia Hotel", "The Grand Aurelia Hotel delivers five-star hospitality, royal suites, gourmet dining, and seamless digital reservations."],
  terms: ["Terms of Service", "By booking with The Grand Aurelia Hotel you agree to provide valid identification at check-in and follow our cancellation policies."],
  privacy: ["Privacy Policy", "We store only the details required for your reservations and guest profile. All passwords are securely hashed."],
};

export default function Info() {
  const { page } = useParams();
  if (page === "faq" || !page) {
    return (
      <>
        <div className="panel-head">
          <div>
            <div className="section-subtitle">Help &amp; Information</div>
            <h2>Frequently Asked Questions</h2>
          </div>
        </div>
        <FaqSection />
      </>
    );
  }
  const [title, text] = pages[page] || ["Not Found", "This page does not exist."];
  return (
    <div className="box">
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
