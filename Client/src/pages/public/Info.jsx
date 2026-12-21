import { useParams } from "react-router-dom";
import { useSite, formatTime12 } from "../../hooks/SiteContext";
import FaqSection from "../../components/common/FaqSection";

export default function Info() {
  const { page } = useParams();
  const { site } = useSite();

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

  if (page === "terms") {
    return (
      <div className="box">
        <div className="section-subtitle">{site.siteName}</div>
        <h2>Hotel Policies &amp; Booking Terms</h2>
        <div className="line" />
        <p><b>Check-in Time:</b> {formatTime12(site.checkInTime)} &nbsp;|&nbsp; <b>Check-out Time:</b> {formatTime12(site.checkOutTime)}</p>
        <p><b>Booking Information:</b> {site.bookingInfo}</p>
        <p><b>Hotel Policies:</b> {site.bookingPolicies}</p>
        <p><b>Cancellation &amp; Refund Policy:</b> {site.cancellationPolicy}</p>
      </div>
    );
  }

  if (page === "privacy") {
    return (
      <div className="box">
        <div className="section-subtitle">{site.siteName}</div>
        <h2>Privacy Policy</h2>
        <p>We store only the details required for your reservations and guest profile. All passwords are securely hashed and never shared with third parties.</p>
      </div>
    );
  }

  return (
    <div className="box">
      <h2>Not Found</h2>
      <p>This page does not exist.</p>
    </div>
  );
}
