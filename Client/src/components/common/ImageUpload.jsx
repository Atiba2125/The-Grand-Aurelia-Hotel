import { useState } from "react";
import { Upload, X } from "lucide-react";
import api, { errMsg } from "../../services/api";

// File-based image uploader (uploads to POST /api/v1/upload -> /uploads/...)
export default function ImageUpload({ label = "Upload Images", value = [], onChange, multiple = true }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const list = Array.isArray(value) ? value.filter(Boolean) : value ? [value] : [];

  const handleFiles = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    setError("");
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("images", f));
      const res = await api.post("/upload", fd, { headers: { "Content-Type": "multipart/form-data" } });
      const urls = res.data.urls || [];
      onChange(multiple ? [...list, ...urls] : urls[0] || "");
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const removeAt = (idx) => {
    if (!multiple) return onChange("");
    onChange(list.filter((_, i) => i !== idx));
  };

  return (
    <div style={{ marginBottom: 14 }}>
      <span style={{ display: "block", fontFamily: "Barlow Condensed", fontSize: 13, letterSpacing: 2, textTransform: "uppercase", marginBottom: 8, color: "var(--dark)" }}>
        {label}
      </span>
      <label className="upload-drop">
        <Upload size={16} />
        <span>{uploading ? "Uploading..." : multiple ? "Choose Image Files (JPG, PNG, WEBP)" : "Choose Image File"}</span>
        <input type="file" accept="image/*" multiple={multiple} style={{ display: "none" }} onChange={handleFiles} disabled={uploading} />
      </label>
      {error && <div className="error" style={{ marginTop: 8 }}>{error}</div>}
      {list.length > 0 && (
        <div className="upload-grid">
          {list.map((src, i) => (
            <div className="upload-thumb" key={`${src}-${i}`}>
              <img src={src} alt={`Upload ${i + 1}`} />
              <button type="button" onClick={() => removeAt(i)} aria-label="Remove image"><X size={13} /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
