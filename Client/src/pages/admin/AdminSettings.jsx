import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import api, { errMsg } from "../../services/api";
import { useSite } from "../../hooks/SiteContext";
import ImageUpload from "../../components/common/ImageUpload";
import PasswordInput from "../../components/common/PasswordInput";

const GALLERY_CATS = ["Exterior", "Rooms", "Restaurant", "Swimming Pool", "Interior"];

export default function AdminSettings() {
  const { refreshSite } = useSite();
  const [tab, setTab] = useState("hotel");
  const [s, setS] = useState(null);
  const [pw, setPw] = useState({ oldPassword: "", newPassword: "" });
  const [newGal, setNewGal] = useState({ title: "", category: "Rooms", image: "" });
  const [newOffer, setNewOffer] = useState({ title: "", code: "", percent: 15, tag: "15% OFF", hotel: "", price: "", oldPrice: "", description: "", image: "", isActive: true });
  const [newFaq, setNewFaq] = useState({ question: "", answer: "" });
  const [newBanner, setNewBanner] = useState({ title: "", subtitle: "", image: "" });
  const [msg, setMsg] = useState({ type: "", text: "" });

  const load = () => api.get("/admin/settings").then((r) => setS(r.data.settings));
  useEffect(() => { load(); }, []);

  const change = (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setS({ ...s, [e.target.name]: val });
  };

  const persist = async (nextState, successText = "Website settings saved & published!") => {
    try {
      const res = await api.put("/admin/settings", nextState);
      setS(res.data.settings);
      refreshSite();
      setMsg({ type: "success", text: successText });
    } catch (err) {
      setMsg({ type: "error", text: errMsg(err) });
    }
  };

  const saveForm = (e) => {
    e.preventDefault();
    persist(s);
  };

  const addItem = (field, item, resetFn, label) => {
    const next = { ...s, [field]: [...(s[field] || []), item] };
    persist(next, `${label} added and published to website!`);
    resetFn();
  };

  const removeItem = (field, idx, label) => {
    const next = { ...s, [field]: (s[field] || []).filter((_, i) => i !== idx) };
    persist(next, `${label} removed from website.`);
  };

  const updateListField = (field, idx, key, val) => {
    const copy = [...(s[field] || [])];
    copy[idx] = { ...copy[idx], [key]: val };
    setS({ ...s, [field]: copy });
  };

  const changePassword = async (e) => {
    e.preventDefault();
    try {
      await api.put("/auth/change-password", pw);
      setPw({ oldPassword: "", newPassword: "" });
      setMsg({ type: "success", text: "Admin password changed successfully" });
    } catch (err) { setMsg({ type: "error", text: errMsg(err) }); }
  };

  const downloadBackup = async () => {
    const res = await api.get("/admin/backup");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(res.data, null, 2)], { type: "application/json" }));
    a.download = `grand-aurelia-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setMsg({ type: "success", text: "Database backup downloaded" });
  };

  if (!s) return <p>Loading website settings...</p>;

  const tabs = [
    ["hotel", "Name, Logo & Contact"],
    ["banners", `Homepage Banner (${(s.banners || []).length})`],
    ["about", "About Us"],
    ["gallery", `Gallery (${(s.gallery || []).length})`],
    ["offers", `Offers & Discounts (${(s.offers || []).length})`],
    ["faqs", `FAQs (${(s.faqs || []).length})`],
    ["policies", "Booking & Policies"],
    ["security", "Password & Backup"],
  ];

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">Live Website Content &amp; Configuration</div>
          <h2>Website &amp; System Settings</h2>
        </div>
      </div>

      {msg.text && <div className={msg.type}>{msg.text}</div>}

      <div className="tabs">
        {tabs.map(([k, label]) => (
          <button key={k} className={"tab " + (tab === k ? "active" : "")} onClick={() => { setTab(k); setMsg({ type: "", text: "" }); }}>{label}</button>
        ))}
      </div>

      {/* 1. Hotel Name, Logo, Address & Contact */}
      {tab === "hotel" && (
        <form className="box" onSubmit={saveForm}>
          <h3>Hotel Name, Logo, Address &amp; Contact Details</h3>
          <div className="row">
            <label style={{ flex: 2 }}>Hotel Name<input name="siteName" required value={s.siteName || ""} onChange={change} /></label>
            <label style={{ flex: 2 }}>Tagline<input name="tagline" value={s.tagline || ""} onChange={change} /></label>
          </div>
          <ImageUpload label="Hotel Logo (appears in Website Navbar & Footer)" value={s.logoUrl || ""} onChange={(url) => setS({ ...s, logoUrl: url })} multiple={false} />
          <div className="row">
            <label style={{ flex: 2 }}>Hotel Address<input name="address" value={s.address || ""} onChange={change} /></label>
            <label style={{ flex: 1 }}>Google Maps Location Query<input name="mapQuery" value={s.mapQuery || ""} onChange={change} placeholder="Gulberg III Lahore Pakistan" /></label>
          </div>
          <div className="row">
            <label style={{ flex: 1 }}>Contact Phone<input name="contactPhone" value={s.contactPhone || ""} onChange={change} /></label>
            <label style={{ flex: 1 }}>Contact Email<input name="contactEmail" value={s.contactEmail || ""} onChange={change} /></label>
            <label style={{ flex: 1 }}>WhatsApp Number (digits only)<input name="whatsappNumber" value={s.whatsappNumber || ""} onChange={change} placeholder="923008554444" /></label>
          </div>
          <button className="btn small" style={{ marginTop: 10 }}>Save &amp; Update Website</button>
        </form>
      )}

      {/* 2. Homepage Banner */}
      {tab === "banners" && (
        <>
          <div className="box">
            <h3>Add New Homepage Banner Slide</h3>
            <div className="row">
              <label style={{ flex: 1 }}>Banner Subtitle<input value={newBanner.subtitle} onChange={(e) => setNewBanner({ ...newBanner, subtitle: e.target.value })} placeholder="Luxury Hotels & Best Resorts" /></label>
              <label style={{ flex: 2 }}>Banner Main Heading<input value={newBanner.title} onChange={(e) => setNewBanner({ ...newBanner, title: e.target.value })} placeholder="Enjoy a Luxury Experience" /></label>
            </div>
            <ImageUpload label="Banner Image" value={newBanner.image} onChange={(img) => setNewBanner({ ...newBanner, image: img })} multiple={false} />
            <button
              type="button"
              className="btn small icon-btn"
              onClick={() => {
                if (!newBanner.title || !newBanner.image) return setMsg({ type: "error", text: "Please enter heading and upload a banner image" });
                addItem("banners", newBanner, () => setNewBanner({ title: "", subtitle: "", image: "" }), "Banner slide");
              }}
            >
              <Plus size={14} /> Add Banner Slide
            </button>
          </div>

          <form className="box" onSubmit={saveForm}>
            <h3>Current Homepage Banners</h3>
            {(s.banners || []).map((b, i) => (
              <div key={i} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 16, marginBottom: 16 }}>
                <div className="row" style={{ alignItems: "center" }}>
                  {b.image && <img src={b.image} alt={b.title} style={{ width: 120, height: 70, objectFit: "cover" }} />}
                  <label style={{ flex: 1 }}>Subtitle<input value={b.subtitle || ""} onChange={(e) => updateListField("banners", i, "subtitle", e.target.value)} /></label>
                  <label style={{ flex: 2 }}>Heading<input value={b.title || ""} onChange={(e) => updateListField("banners", i, "title", e.target.value)} /></label>
                  <button type="button" className="btn small red icon-btn" onClick={() => removeItem("banners", i, "Banner slide")}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            <button className="btn small">Save Banner Changes</button>
          </form>
        </>
      )}

      {/* 3. Hotel Introduction / About Us */}
      {tab === "about" && (
        <form className="box" onSubmit={saveForm}>
          <h3>Hotel Introduction &amp; About Us Content</h3>
          <label>Main Heading<input name="aboutTitle" value={s.aboutTitle || ""} onChange={change} /></label>
          <label>Homepage Short Introduction<textarea name="aboutIntro" rows="3" value={s.aboutIntro || ""} onChange={change} /></label>
          <label>Full Story / History (About Us Page)<textarea name="aboutStory" rows="4" value={s.aboutStory || ""} onChange={change} /></label>
          <div className="row">
            <label style={{ flex: 1 }}>Our Mission<textarea name="aboutMission" rows="3" value={s.aboutMission || ""} onChange={change} /></label>
            <label style={{ flex: 1 }}>Our Vision<textarea name="aboutVision" rows="3" value={s.aboutVision || ""} onChange={change} /></label>
          </div>
          <ImageUpload label="About Section Photos (2 photos recommended)" value={s.aboutImages || []} onChange={(imgs) => setS({ ...s, aboutImages: imgs })} multiple />
          <button className="btn small" style={{ marginTop: 10 }}>Save About Us</button>
        </form>
      )}

      {/* 4. Hotel Gallery */}
      {tab === "gallery" && (
        <>
          <div className="box">
            <h3>Add Photo to Hotel Gallery</h3>
            <div className="row">
              <label style={{ flex: 2 }}>Photo Title<input value={newGal.title} onChange={(e) => setNewGal({ ...newGal, title: e.target.value })} placeholder="e.g. Royal Suite View" /></label>
              <label style={{ flex: 1 }}>Category
                <select value={newGal.category} onChange={(e) => setNewGal({ ...newGal, category: e.target.value })}>
                  {GALLERY_CATS.map((c) => <option key={c}>{c}</option>)}
                </select>
              </label>
            </div>
            <ImageUpload label="Gallery Image" value={newGal.image} onChange={(img) => setNewGal({ ...newGal, image: img })} multiple={false} />
            <button
              type="button"
              className="btn small icon-btn"
              onClick={() => {
                if (!newGal.title || !newGal.image) return setMsg({ type: "error", text: "Please enter photo title and upload an image" });
                addItem("gallery", newGal, () => setNewGal({ title: "", category: "Rooms", image: "" }), "Gallery photo");
              }}
            >
              <Plus size={14} /> Add to Gallery
            </button>
          </div>

          <div className="grid">
            {(s.gallery || []).map((g, i) => (
              <div className="card" key={i}>
                <div className="card-img" style={{ height: 180 }}>
                  <img src={g.image} alt={g.title} />
                  <span className="badge">{g.category}</span>
                </div>
                <div className="card-body row" style={{ padding: 14 }}>
                  <b>{g.title}</b>
                  <button type="button" className="btn small red icon-btn" onClick={() => removeItem("gallery", i, "Gallery photo")}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* 5. Special Offers & Discounts */}
      {tab === "offers" && (
        <>
          <div className="box">
            <h3>Add Special Offer &amp; Discount Coupon</h3>
            <div className="row">
              <label style={{ flex: 2 }}>Offer Title<input value={newOffer.title} onChange={(e) => setNewOffer({ ...newOffer, title: e.target.value })} placeholder="e.g. Eid Luxury Special" /></label>
              <label style={{ flex: 1 }}>Coupon Code<input value={newOffer.code} onChange={(e) => setNewOffer({ ...newOffer, code: e.target.value.toUpperCase() })} placeholder="EID25" /></label>
              <label style={{ flex: 1 }}>Discount (%)<input type="number" min="1" max="90" value={newOffer.percent} onChange={(e) => setNewOffer({ ...newOffer, percent: Number(e.target.value), tag: `${e.target.value}% OFF` })} /></label>
            </div>
            <div className="row">
              <label style={{ flex: 1 }}>Branch / Hotel<input value={newOffer.hotel} onChange={(e) => setNewOffer({ ...newOffer, hotel: e.target.value })} placeholder="The Grand Aurelia — Lahore" /></label>
              <label style={{ flex: 1 }}>Offer Price<input value={newOffer.price} onChange={(e) => setNewOffer({ ...newOffer, price: e.target.value })} placeholder="PKR 18,000" /></label>
              <label style={{ flex: 1 }}>Original Price<input value={newOffer.oldPrice} onChange={(e) => setNewOffer({ ...newOffer, oldPrice: e.target.value })} placeholder="PKR 22,000" /></label>
            </div>
            <label>Description<textarea rows="2" value={newOffer.description} onChange={(e) => setNewOffer({ ...newOffer, description: e.target.value })} /></label>
            <ImageUpload label="Offer Banner Image" value={newOffer.image} onChange={(img) => setNewOffer({ ...newOffer, image: img })} multiple={false} />
            <button
              type="button"
              className="btn small icon-btn"
              onClick={() => {
                if (!newOffer.title || !newOffer.code) return setMsg({ type: "error", text: "Offer title and coupon code are required" });
                addItem("offers", newOffer, () => setNewOffer({ title: "", code: "", percent: 15, tag: "15% OFF", hotel: "", price: "", oldPrice: "", description: "", image: "", isActive: true }), "Offer");
              }}
            >
              <Plus size={14} /> Add Offer &amp; Coupon
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead><tr><th>Offer</th><th>Coupon Code</th><th>Discount</th><th>Price</th><th>Status</th><th>Action</th></tr></thead>
              <tbody>
                {(s.offers || []).map((o, i) => (
                  <tr key={i}>
                    <td><b>{o.title}</b><br /><span className="muted">{o.description}</span></td>
                    <td><code>{o.code}</code></td>
                    <td><span className="tag active">{o.percent}% OFF</span></td>
                    <td>{o.price || "-"}</td>
                    <td>
                      <button
                        type="button"
                        className={"btn small " + (o.isActive !== false ? "green" : "gray")}
                        onClick={() => {
                          const copy = [...(s.offers || [])];
                          copy[i] = { ...copy[i], isActive: o.isActive === false };
                          persist({ ...s, offers: copy }, "Offer status updated");
                        }}
                      >
                        {o.isActive !== false ? "Active" : "Paused"}
                      </button>
                    </td>
                    <td><button type="button" className="btn small red icon-btn" onClick={() => removeItem("offers", i, "Offer")}><Trash2 size={14} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* 6. FAQs */}
      {tab === "faqs" && (
        <>
          <div className="box">
            <h3>Add New FAQ</h3>
            <label>Question<input value={newFaq.question} onChange={(e) => setNewFaq({ ...newFaq, question: e.target.value })} placeholder="e.g. Do you allow pets?" /></label>
            <label>Answer<textarea rows="2" value={newFaq.answer} onChange={(e) => setNewFaq({ ...newFaq, answer: e.target.value })} placeholder="Write clear answer..." /></label>
            <button
              type="button"
              className="btn small icon-btn"
              onClick={() => {
                if (!newFaq.question || !newFaq.answer) return setMsg({ type: "error", text: "Question and answer are required" });
                addItem("faqs", newFaq, () => setNewFaq({ question: "", answer: "" }), "FAQ");
              }}
            >
              <Plus size={14} /> Add FAQ
            </button>
          </div>

          <form className="box" onSubmit={saveForm}>
            <h3>Current Website FAQs</h3>
            {(s.faqs || []).map((f, i) => (
              <div key={i} style={{ borderBottom: "1px solid var(--border)", paddingBottom: 14, marginBottom: 14 }}>
                <div className="row" style={{ alignItems: "flex-start" }}>
                  <div style={{ flex: 1 }}>
                    <label>Question<input value={f.question} onChange={(e) => updateListField("faqs", i, "question", e.target.value)} /></label>
                    <label>Answer<textarea rows="2" value={f.answer} onChange={(e) => updateListField("faqs", i, "answer", e.target.value)} /></label>
                  </div>
                  <button type="button" className="btn small red icon-btn" style={{ marginTop: 26 }} onClick={() => removeItem("faqs", i, "FAQ")}><Trash2 size={14} /></button>
                </div>
              </div>
            ))}
            <button className="btn small">Save FAQ Changes</button>
          </form>
        </>
      )}

      {/* 7. Policies, Room Categories & Booking Information */}
      {tab === "policies" && (
        <form className="box" onSubmit={saveForm}>
          <h3>Room Categories, Booking Information &amp; Hotel Policies</h3>
          <div className="row">
            <label style={{ flex: 1 }}>Check-in Time<input type="time" name="checkInTime" value={s.checkInTime || "14:00"} onChange={change} /></label>
            <label style={{ flex: 1 }}>Check-out Time<input type="time" name="checkOutTime" value={s.checkOutTime || "12:00"} onChange={change} /></label>
            <label style={{ flex: 1 }}>Currency
              <select name="currency" value={s.currency || "PKR"} onChange={change}>
                <option value="PKR">PKR (Pakistani Rupee)</option>
                <option value="USD">USD ($)</option>
                <option value="AED">AED (Dirham)</option>
              </select>
            </label>
            <label style={{ flex: 1 }}>Tax Rate (%)<input type="number" name="taxRate" min="0" max="50" value={s.taxRate ?? 10} onChange={change} /></label>
          </div>
          <label>Room Categories (comma-separated)
            <input
              value={Array.isArray(s.roomCategories) ? s.roomCategories.join(", ") : s.roomCategories || ""}
              onChange={(e) => setS({ ...s, roomCategories: e.target.value })}
              placeholder="Single, Standard, Deluxe, Suite, Villa"
            />
          </label>
          <label>Booking Information (shown on Booking &amp; Room pages)<textarea name="bookingInfo" rows="2" value={s.bookingInfo || ""} onChange={change} /></label>
          <label>Hotel Booking Policies (Check-in / Check-out / ID rules)<textarea name="bookingPolicies" rows="3" value={s.bookingPolicies || ""} onChange={change} /></label>
          <label>Cancellation &amp; Refund Policy<textarea name="cancellationPolicy" rows="3" value={s.cancellationPolicy || ""} onChange={change} /></label>
          <button className="btn small" style={{ marginTop: 10 }}>Save Policies &amp; Booking Info</button>
        </form>
      )}

      {/* 8. Password & Backup */}
      {tab === "security" && (
        <div className="adm-split">
          <form className="box" onSubmit={changePassword}>
            <h3>Change Admin Password</h3>
            <label>Current Password<PasswordInput required value={pw.oldPassword} onChange={(e) => setPw({ ...pw, oldPassword: e.target.value })} /></label>
            <label>New Password (min 6 characters)<PasswordInput required minLength="6" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} /></label>
            <button className="btn small">Update Password</button>
          </form>

          <div className="box">
            <h3>Database Backup &amp; Role Permissions</h3>
            <p className="muted">Download a full JSON backup of {s.siteName || "The Grand Aurelia Hotel"} database.</p>
            <button className="btn small" style={{ marginBottom: 20 }} onClick={downloadBackup}>Download Full Backup (.JSON)</button>
            <table>
              <thead><tr><th>Role</th><th>Allowed Permissions</th></tr></thead>
              <tbody>
                {Object.entries(s.rolePermissions || {}).map(([role, perms]) => (
                  <tr key={role}>
                    <td style={{ textTransform: "capitalize" }}><b>{role}</b></td>
                    <td>{perms.map((p) => <span key={p} className="tag active" style={{ marginRight: 6 }}>{p}</span>)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
