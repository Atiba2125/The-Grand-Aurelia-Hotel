import { useEffect, useState } from "react";
import api from "../../services/api";

export default function AdminReports() {
  const [r, setR] = useState(null);

  useEffect(() => {
    api.get("/admin/reports").then((res) => setR(res.data));
  }, []);

  const exportExcel = () => {
    const lines = ["--- MONTHLY REVENUE (PKR) ---", "Month,Revenue"];
    r.monthlyRevenue.forEach((m) => lines.push(`${m.month},${m.revenue}`));
    lines.push("", "--- ROOM OCCUPANCY ---", "Hotel,Total Rooms,Booked Units,Occupancy %");
    r.occupancy.forEach((o) => lines.push(`"${o.hotel}",${o.totalRooms},${o.bookingsCount},${o.rate}%`));
    lines.push("", "--- CUSTOMER REPORT ---", "Customer,Email,Bookings,Total Spent (PKR)");
    r.customerReport.forEach((c) => lines.push(`"${c.name}","${c.email}",${c.bookings},${c.spent}`));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = "grand-aurelia-reports.csv";
    a.click();
  };

  if (!r) return <p>Loading analytics...</p>;
  const maxDaily = Math.max(1, ...r.dailyRevenue.map((d) => d.revenue));
  const maxMonthly = Math.max(1, ...r.monthlyRevenue.map((m) => m.revenue));

  return (
    <>
      <div className="panel-head" style={{ background: "#fff" }}>
        <div>
          <div className="section-subtitle">The Grand Aurelia Analytics (PKR)</div>
          <h2>Reports &amp; Analytics</h2>
        </div>
        <div className="no-print" style={{ display: "flex", gap: 10 }}>
          <button className="btn small" onClick={exportExcel}>Export Excel (CSV)</button>
          <button className="btn small primary" onClick={() => window.print()}>Export PDF (Print)</button>
        </div>
      </div>

      <div className="adm-split" style={{ marginBottom: 24 }}>
        <div className="box">
          <h3>Daily Revenue Report</h3>
          {r.dailyRevenue.map((d) => (
            <div className="bar-row" key={d.date}>
              <span style={{ width: 90 }}>{d.date}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(d.revenue / maxDaily) * 100}%` }} /></div>
              <b style={{ width: 95, textAlign: "right" }}>PKR {d.revenue.toLocaleString()}</b>
            </div>
          ))}
        </div>

        <div className="box">
          <h3>Monthly Revenue &amp; Booking Reports</h3>
          {r.monthlyRevenue.map((m) => (
            <div className="bar-row" key={m.month}>
              <span style={{ width: 70 }}>{m.month}</span>
              <div className="bar-track"><div className="bar-fill" style={{ width: `${(m.revenue / maxMonthly) * 100}%` }} /></div>
              <b style={{ width: 95, textAlign: "right" }}>PKR {m.revenue.toLocaleString()}</b>
            </div>
          ))}
          <div className="line" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {Object.entries(r.bookingStats).map(([st, count]) => (
              <span key={st} className={"tag " + st}>{st.replace("_", " ")}: {count}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="box">
        <h3>Room Occupancy Reports</h3>
        <div className="table-wrap">
          <table>
            <thead><tr><th>Property / Wing</th><th>Total Rooms</th><th>Booked Units</th><th>Occupancy Rate</th></tr></thead>
            <tbody>
              {r.occupancy.map((o) => (
                <tr key={o.hotel}>
                  <td><b>{o.hotel}</b></td>
                  <td>{o.totalRooms}</td>
                  <td>{o.bookingsCount}</td>
                  <td style={{ minWidth: 180 }}>
                    <div className="bar-row" style={{ margin: 0 }}>
                      <div className="bar-track"><div className="bar-fill" style={{ width: `${o.rate}%` }} /></div>
                      <b>{o.rate}%</b>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="adm-split">
        <div className="box">
          <h3>Customer Reports</h3>
          <table>
            <thead><tr><th>Customer</th><th>Bookings</th><th>Total Spent</th></tr></thead>
            <tbody>
              {r.customerReport.map((c) => (
                <tr key={c.email || c.name}>
                  <td><b>{c.name}</b><br /><span className="muted">{c.email}</span></td>
                  <td>{c.bookings}</td>
                  <td><b>PKR {c.spent.toLocaleString()}</b></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="box">
          <h3>Staff Performance Reports</h3>
          <table>
            <thead><tr><th>Department</th><th>Total</th><th>Done</th><th>In Progress</th><th>Pending</th></tr></thead>
            <tbody>
              {r.staffReport.map((s) => (
                <tr key={s.role}>
                  <td style={{ textTransform: "capitalize" }}><b>{s.role}</b></td>
                  <td>{s.total}</td>
                  <td><span className="tag done">{s.done}</span></td>
                  <td><span className="tag in_progress">{s.inProgress}</span></td>
                  <td><span className="tag pending">{s.pending}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
