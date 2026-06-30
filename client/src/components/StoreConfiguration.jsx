import React, { useState } from "react";

// ─── shared primitives ────────────────────────────────────────────────────────
const SortIcon = () => (
  <span style={{ marginLeft: 4, color: "#94a3b8", fontSize: 10, userSelect: "none" }}>▲▼</span>
);

const GreenBtn = ({ children, onClick, small, disabled, title }) => (
  <button
    onClick={onClick}
    disabled={disabled}
    title={title}
    type="button"
    style={{
      background: disabled ? "#86c79a" : "#16a34a", color: "#fff", border: "none",
      borderRadius: small ? 4 : 6,
      padding: small ? "3px 10px" : "7px 16px",
      fontSize: small ? 12 : 13, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer",
    }}
  >
    {children}
  </button>
);

const OutlineBtn = ({ children, onClick, title }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    style={{ border: "1px solid #cbd5e1", background: "#fff", padding: "5px 16px", borderRadius: 4, fontSize: 13, cursor: "pointer" }}
  >
    {children}
  </button>
);

const cell = { padding: "9px 12px", border: "1px solid #e2e8f0", fontSize: 13 };
const hCell = { ...cell, fontWeight: 600, color: "#374151", background: "#f8fafc", whiteSpace: "nowrap" };

// ─── Toast (formal status notice) ─────────────────────────────────────────────
const Toast = ({ message, tone = "success" }) => {
  if (!message) return null;
  const palette = tone === "error"
    ? { bg: "#fef2f2", border: "#fecaca", text: "#b91c1c" }
    : { bg: "#f0fdf4", border: "#bbf7d0", text: "#15803d" };
  return (
    <div style={{
      background: palette.bg, border: `1px solid ${palette.border}`, color: palette.text,
      borderRadius: 6, padding: "10px 14px", fontSize: 13, fontWeight: 600, marginBottom: 14,
    }}>
      {message}
    </div>
  );
};

// ─── Modal shell ───────────────────────────────────────────────────────────────
const overlayStyle = {
  position: "fixed", inset: 0, background: "rgba(15,23,42,0.5)",
  display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1000, padding: 16,
};
const modalStyle = {
  background: "#fff", borderRadius: 10, width: "100%", maxWidth: 560,
  maxHeight: "88vh", overflowY: "auto", boxShadow: "0 20px 50px rgba(0,0,0,0.25)",
};
const modalHeaderStyle = {
  padding: "16px 22px", borderBottom: "1px solid #e2e8f0",
  display: "flex", alignItems: "center", justifyContent: "space-between",
};
const modalTitleStyle = { fontSize: 16, fontWeight: 700, color: "#1e293b", margin: 0 };
const modalFooterStyle = {
  padding: "14px 22px", borderTop: "1px solid #e2e8f0",
  display: "flex", justifyContent: "flex-end", gap: 8,
};
const closeBtnStyle = { background: "none", border: "none", fontSize: 18, color: "#94a3b8", cursor: "pointer", lineHeight: 1 };

const fieldLabel = { fontSize: 12.5, fontWeight: 600, color: "#475569", marginBottom: 4, display: "block" };
const fieldInput = {
  width: "100%", border: "1px solid #cbd5e1", borderRadius: 5, padding: "7px 10px",
  fontSize: 13, outline: "none", boxSizing: "border-box", marginBottom: 14, fontFamily: "inherit",
};

const Field = ({ label, value, onChange, type = "text", placeholder }) => (
  <div>
    <label style={fieldLabel}>{label}</label>
    <input
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={e => onChange(e.target.value)}
      style={fieldInput}
    />
  </div>
);

const Modal = ({ open, title, onClose, children, footer }) => {
  if (!open) return null;
  return (
    <div style={overlayStyle} onClick={onClose}>
      <div style={modalStyle} onClick={e => e.stopPropagation()}>
        <div style={modalHeaderStyle}>
          <h3 style={modalTitleStyle}>{title}</h3>
          <button style={closeBtnStyle} onClick={onClose} type="button" aria-label="Close">&#10005;</button>
        </div>
        <div style={{ padding: "18px 22px" }}>{children}</div>
        {footer && <div style={modalFooterStyle}>{footer}</div>}
      </div>
    </div>
  );
};

// ─── CSV export helper (used by every Excel/PDF/Print action) ────────────────
const toCsv = (rows, columns) => {
  const header = columns.map(c => `"${c.label.replace(/"/g, '""')}"`).join(",");
  const lines = rows.map(r => columns.map(c => `"${String(r[c.key] ?? "").replace(/"/g, '""')}"`).join(","));
  return [header, ...lines].join("\r\n");
};

const downloadFile = (filename, content, mime = "text/csv;charset=utf-8;") => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
};

const printRows = (title, rows, columns) => {
  const win = window.open("", "_blank");
  if (!win) return false;
  const tableRows = rows.map(r => `<tr>${columns.map(c => `<td style="border:1px solid #ccc;padding:6px 8px;font-size:12px;">${(r[c.key] ?? "")}</td>`).join("")}</tr>`).join("");
  win.document.write(`
    <html><head><title>${title}</title></head>
    <body style="font-family:sans-serif;padding:24px;">
      <h2 style="margin-bottom:12px;">${title}</h2>
      <table style="border-collapse:collapse;width:100%;">
        <thead><tr>${columns.map(c => `<th style="border:1px solid #ccc;padding:6px 8px;background:#f8fafc;font-size:12px;text-align:left;">${c.label}</th>`).join("")}</tr></thead>
        <tbody>${tableRows}</tbody>
      </table>
    </body></html>
  `);
  win.document.close();
  win.focus();
  win.print();
  return true;
};

// ─── Export toolbar (Excel/PDF + Search), now functional ─────────────────────
const Toolbar = ({ search, onSearch, rows, columns, exportName }) => {
  const [notice, setNotice] = useState("");

  const flash = (msg) => {
    setNotice(msg);
    setTimeout(() => setNotice(""), 2200);
  };

  const handleExcel = () => {
    downloadFile(`${exportName}.csv`, toCsv(rows, columns));
    flash("Excel export downloaded");
  };
  const handlePdf = () => {
    const ok = printRows(exportName, rows, columns);
    flash(ok ? "Print dialog opened — choose \u201cSave as PDF\u201d" : "Unable to open print window — check your pop-up blocker");
  };

  return (
    <div style={{ marginBottom: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <OutlineBtn onClick={handleExcel} title="Download the current table as a CSV file">Excel</OutlineBtn>
          <OutlineBtn onClick={handlePdf} title="Open a printable view to save as PDF">PDF</OutlineBtn>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <label style={{ fontSize: 14, color: "#374151" }}>Search:</label>
          <input type="text" value={search} onChange={e => onSearch(e.target.value)}
            style={{ border: "1px solid #cbd5e1", borderRadius: 4, padding: "5px 10px", width: 220, fontSize: 13, outline: "none" }} />
        </div>
      </div>
      {notice && <div style={{ fontSize: 12, color: "#15803d", fontWeight: 600, marginBottom: 6 }}>{notice}</div>}
    </div>
  );
};

// ─── Pagination footer ────────────────────────────────────────────────────────
const pageBtn = (p, current, onChange) => (
  <button key={p} onClick={() => onChange(p)} type="button" style={{ background: current === p ? "#fff" : "none", border: current === p ? "1px solid #cbd5e1" : "none", borderRadius: 3, padding: "2px 8px", cursor: "pointer", fontWeight: current === p ? 700 : 400, fontSize: 13, color: "#374151", minWidth: 28 }}>{p}</button>
);

const Footer = ({ current, total, onChange, totalEntries = 70 }) => {
  const pages = [];
  if (total <= 7) {
    for (let i = 1; i <= total; i++) pages.push(i);
  } else {
    pages.push(1, 2, 3, 4, 5, "...", total);
  }
  return (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, fontSize: 13, color: "#374151" }}>
      <span>Showing 1 to {Math.min(10, totalEntries)} of {totalEntries} entries</span>
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        <button type="button" onClick={() => onChange(Math.max(1, current - 1))} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#374151", padding: "2px 6px" }}>Previous</button>
        {pages.map((p, i) =>
          p === "..." ? <span key={"ellipsis" + i} style={{ padding: "2px 4px", fontSize: 13 }}>...</span>
                      : pageBtn(p, current, onChange)
        )}
        <button type="button" onClick={() => onChange(Math.min(total, current + 1))} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 13, color: "#374151", padding: "2px 6px" }}>Next</button>
      </div>
    </div>
  );
};

// ─── STORE TAB ────────────────────────────────────────────────────────────────
const INITIAL_STORE_DATA = [
  { district: "Dhalai", subdivision: "Longtharai Valley", block: "Manu",            code: "669503", name: "Manu RD Block store",          type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Longtharai Valley", block: "Chawmanu",        code: "669202", name: "Chawmanu RD Block store",       type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Ambassa",           block: "Ganganagar",      code: "669703", name: "Ganganagar RD Block store",     type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Gonda Twisa",       block: "Raishyabari",     code: "668602", name: "Raishyabari RD Block store",    type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Kamalpur",          block: "Durgachowmuhani", code: "668102", name: "Durga Chowmuhani",             type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Kamalpur",          block: "Salema",          code: "668101", name: "Salema RD Block store",         type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Gonda Twisa",       block: "Dumburnagar",     code: "668601", name: "Dumburnagar RD Block store",    type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Ambassa",           block: "Ambassa",         code: "669702", name: "Ambassa RD Block store",        type: "BLOCK"      },
  { district: "Dhalai", subdivision: "Longtharai Valley", block: "Manu",            code: "669501", name: "Manu RD Divisional Store",      type: "DIVISIONAL" },
  { district: "Dhalai", subdivision: "Ambassa",           block: "Ambassa",         code: "669701", name: "Ambassa RD Divisional Store",   type: "DIVISIONAL" },
];
const STORE_COLUMNS = [
  { key: "district", label: "District" }, { key: "subdivision", label: "Sub-Division" },
  { key: "block", label: "Block" }, { key: "code", label: "Store-Code" },
  { key: "name", label: "Store Name" }, { key: "type", label: "Store Type" },
];
const emptyStore = { district: "", subdivision: "", block: "", code: "", name: "", type: "BLOCK" };

const StoreTab = () => {
  const [stores, setStores] = useState(INITIAL_STORE_DATA);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyStore);
  const [viewing, setViewing] = useState(null);
  const [toast, setToast] = useState("");

  const filtered = stores.filter(s =>
    !search || Object.values(s).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  );

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const openAdd = () => { setForm(emptyStore); setModalMode("add"); };
  const openView = (s) => { setViewing(s); setModalMode("view"); };
  const closeModal = () => { setModalMode(null); setViewing(null); };

  const saveStore = () => {
    if (!form.name || !form.code) { flash("Store Name and Store-Code are required."); return; }
    setStores(prev => [{ ...form }, ...prev]);
    closeModal();
    flash(`Store "${form.name}" was added successfully.`);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>Store</h1>
        <GreenBtn onClick={openAdd}>&#43; Add Store</GreenBtn>
      </div>
      <Toast message={toast} />
      <Toolbar search={search} onSearch={setSearch} rows={filtered} columns={STORE_COLUMNS} exportName="Store_Register" />
      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["District", "Sub-Division", "Block", "Store-Code", "Store Name", "Store Type", "Action"].map(col => (
                <th key={col} style={hCell}>{col}{col !== "Action" && <SortIcon />}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={7} style={{ ...cell, textAlign: "center", color: "#94a3b8", padding: 24 }}>No stores match your search</td></tr>
            ) : filtered.map((s, i) => (
              <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                <td style={cell}>{s.district}</td>
                <td style={cell}>{s.subdivision}</td>
                <td style={cell}>{s.block}</td>
                <td style={cell}>{s.code}</td>
                <td style={cell}>{s.name}</td>
                <td style={cell}>{s.type}</td>
                <td style={cell}><GreenBtn small onClick={() => openView(s)}>view</GreenBtn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer current={page} total={7} onChange={setPage} totalEntries={70} />

      <Modal
        open={modalMode === "add"}
        title="Add Store"
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={saveStore}>Save Store</GreenBtn>
        </>}
      >
        <Field label="District" value={form.district} onChange={v => setForm({ ...form, district: v })} />
        <Field label="Sub-Division" value={form.subdivision} onChange={v => setForm({ ...form, subdivision: v })} />
        <Field label="Block" value={form.block} onChange={v => setForm({ ...form, block: v })} />
        <Field label="Store-Code" value={form.code} onChange={v => setForm({ ...form, code: v })} />
        <Field label="Store Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <label style={fieldLabel}>Store Type</label>
        <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} style={fieldInput}>
          <option value="BLOCK">BLOCK</option>
          <option value="DIVISIONAL">DIVISIONAL</option>
        </select>
      </Modal>

      <Modal open={modalMode === "view"} title="Store Details" onClose={closeModal} footer={<OutlineBtn onClick={closeModal}>Close</OutlineBtn>}>
        {viewing && (
          <table style={{ width: "100%", fontSize: 13.5 }}>
            <tbody>
              {[["District", viewing.district], ["Sub-Division", viewing.subdivision], ["Block", viewing.block], ["Store-Code", viewing.code], ["Store Name", viewing.name], ["Store Type", viewing.type]].map(([k, v]) => (
                <tr key={k}>
                  <td style={{ padding: "6px 0", color: "#64748b", fontWeight: 600, width: 150 }}>{k}</td>
                  <td style={{ padding: "6px 0", color: "#1e293b" }}>{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Modal>
    </>
  );
};

// ─── EMPLOYEE TAB ─────────────────────────────────────────────────────────────
const INITIAL_EMPLOYEE_DATA = [
  { district: "Dhalai", subdivision: "Gonda Twisa", block: "Ambassa",        store: "Raishyabari RD Block store",  name: "Anjali Debbarma", designation: "Administrator",               user: "99999"          },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Block store",      name: "Bidyut Roy",      designation: "Executive Engineer",           user: "BLO_AMB_10"     },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Divisional Store", name: "Abhinab Chakma",  designation: "MGNREGA Technical Assitant",  user: "IO_8974356331"  },
  { district: "Dhalai", subdivision: "Kamalpur",    block: "Durgachowmuhani",store: "Durga Chowmuhani",            name: "Abinash Debnath", designation: "Panchayat Secretary",         user: "IO_9362885823"  },
  { district: "Dhalai", subdivision: "Amarpur",     block: "Manu",           store: "Manu RD Block store",         name: "Ajoy Halam",      designation: "Rural Programme Manager",      user: "IO_8837341352"  },
  { district: "Dhalai", subdivision: "Kamalpur",    block: "Durgachowmuhani",store: "Durga Chowmuhani",            name: "Ajoy Sharma",     designation: "MGNREGA Technical Assitant",  user: "IO_8787374376"  },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Divisional Store", name: "Manoj Sharma",    designation: "MGNREGA Technical Assitant",  user: "IO_8787374377"  },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Divisional Store", name: "Amalendu Debbarma",designation: "MGNREGA Technical Assitant", user: "IO_9402363521"  },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Block store",      name: "Subir Debbarma",  designation: "MGNREGA Technical Assitant",  user: "IO_9402363522"  },
  { district: "Dhalai", subdivision: "Ambassa",     block: "Ambassa",        store: "Ambassa RD Block store",      name: "Amarjyoti Tripura",designation: "Rural Programme Manager",      user: "IO_8132807833"  },
];
const EMPLOYEE_COLUMNS = [
  { key: "district", label: "District" }, { key: "subdivision", label: "Sub-Division" },
  { key: "block", label: "Block" }, { key: "store", label: "Store" }, { key: "name", label: "Name" },
  { key: "designation", label: "Designation" }, { key: "user", label: "User" },
];
const emptyEmployee = { district: "", subdivision: "", block: "", store: "", name: "", designation: "", user: "" };

const EmployeeTab = () => {
  const [employees, setEmployees] = useState(INITIAL_EMPLOYEE_DATA);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyEmployee);
  const [active, setActive] = useState(null);
  const [pwd, setPwd] = useState({ password: "", confirm: "" });
  const [toast, setToast] = useState("");

  const filtered = employees.filter(e =>
    !search || Object.values(e).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  );

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };
  const closeModal = () => { setModalMode(null); setActive(null); setPwd({ password: "", confirm: "" }); };

  const openAdd = () => { setForm(emptyEmployee); setModalMode("add"); };
  const openPassword = (e) => { setActive(e); setPwd({ password: "", confirm: "" }); setModalMode("password"); };
  const openUpdate = (e) => { setActive(e); setForm({ ...e }); setModalMode("update"); };

  const saveAdd = () => {
    if (!form.name || !form.user) { flash("Name and User ID are required."); return; }
    setEmployees(prev => [{ ...form }, ...prev]);
    closeModal();
    flash(`Employee "${form.name}" was added successfully.`);
  };

  const saveUpdate = () => {
    setEmployees(prev => prev.map(e => e === active ? { ...form } : e));
    closeModal();
    flash(`Employee "${form.name}" was updated successfully.`);
  };

  const savePassword = () => {
    if (pwd.password.length < 6) { flash("Password must be at least 6 characters."); return; }
    if (pwd.password !== pwd.confirm) { flash("Passwords do not match."); return; }
    closeModal();
    flash(`Password updated for user "${active.user}".`);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>Employee</h1>
        <GreenBtn onClick={openAdd}>&#43; Add Employee</GreenBtn>
      </div>
      <Toast message={toast} />
      <Toolbar search={search} onSearch={setSearch} rows={filtered} columns={EMPLOYEE_COLUMNS} exportName="Employee_Register" />
      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {["District", "Sub-Division", "Block", "Store", "Name", "Designation", "User", "Create User / Change password", "Action"].map(col => (
                <th key={col} style={{ ...hCell, whiteSpace: col === "Create User / Change password" ? "normal" : "nowrap", minWidth: col === "Create User / Change password" ? 140 : undefined }}>
                  {col}{col !== "Action" && col !== "Create User / Change password" && <SortIcon />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} style={{ ...cell, textAlign: "center", color: "#94a3b8", padding: 24 }}>No employees match your search</td></tr>
            ) : filtered.map((e, i) => (
              <tr key={i} onMouseEnter={ev => ev.currentTarget.style.background = "#f8fafc"} onMouseLeave={ev => ev.currentTarget.style.background = "#fff"}>
                <td style={cell}>{e.district}</td>
                <td style={cell}>{e.subdivision}</td>
                <td style={cell}>{e.block}</td>
                <td style={cell}>{e.store}</td>
                <td style={cell}>{e.name}</td>
                <td style={cell}>{e.designation}</td>
                <td style={cell}>{e.user}</td>
                <td style={cell}><GreenBtn small onClick={() => openPassword(e)}>Change password</GreenBtn></td>
                <td style={cell}><GreenBtn small onClick={() => openUpdate(e)}>Update</GreenBtn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer current={page} total={7} onChange={setPage} totalEntries={70} />

      <Modal
        open={modalMode === "add"}
        title="Add Employee"
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={saveAdd}>Save Employee</GreenBtn>
        </>}
      >
        <Field label="District" value={form.district} onChange={v => setForm({ ...form, district: v })} />
        <Field label="Sub-Division" value={form.subdivision} onChange={v => setForm({ ...form, subdivision: v })} />
        <Field label="Block" value={form.block} onChange={v => setForm({ ...form, block: v })} />
        <Field label="Store" value={form.store} onChange={v => setForm({ ...form, store: v })} />
        <Field label="Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <Field label="Designation" value={form.designation} onChange={v => setForm({ ...form, designation: v })} />
        <Field label="User ID" value={form.user} onChange={v => setForm({ ...form, user: v })} />
      </Modal>

      <Modal
        open={modalMode === "update"}
        title="Update Employee"
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={saveUpdate}>Save Changes</GreenBtn>
        </>}
      >
        <Field label="District" value={form.district} onChange={v => setForm({ ...form, district: v })} />
        <Field label="Sub-Division" value={form.subdivision} onChange={v => setForm({ ...form, subdivision: v })} />
        <Field label="Block" value={form.block} onChange={v => setForm({ ...form, block: v })} />
        <Field label="Store" value={form.store} onChange={v => setForm({ ...form, store: v })} />
        <Field label="Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <Field label="Designation" value={form.designation} onChange={v => setForm({ ...form, designation: v })} />
        <Field label="User ID" value={form.user} onChange={v => setForm({ ...form, user: v })} />
      </Modal>

      <Modal
        open={modalMode === "password"}
        title={`Change Password — ${active?.user ?? ""}`}
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={savePassword}>Update Password</GreenBtn>
        </>}
      >
        <Field label="New Password" type="password" value={pwd.password} onChange={v => setPwd({ ...pwd, password: v })} placeholder="At least 6 characters" />
        <Field label="Confirm Password" type="password" value={pwd.confirm} onChange={v => setPwd({ ...pwd, confirm: v })} />
      </Modal>
    </>
  );
};

// ─── MATERIAL TAB ─────────────────────────────────────────────────────────────
const INITIAL_MATERIAL_DATA = [
  { desc: "Construction", subdesc: "BI Pipe",        code: "011060019", matDesc: "Black Iron Pipe (25mm NB)",            bisCode: "IS 1161 : 2014", hsn: "",       unit: "mtr", dblUnit: "NO"  },
  { desc: "Construction", subdesc: "BI Pipe",        code: "011060018", matDesc: "Black Iron Pipe (32mm NB)",            bisCode: "IS 1161 : 2014", hsn: "",       unit: "mtr", dblUnit: "NO"  },
  { desc: "Construction", subdesc: "BI Pipe",        code: "011060017", matDesc: "Black Iron Pipe (40mm NB)",            bisCode: "IS 1161 : 2014", hsn: "",       unit: "mtr", dblUnit: "NO"  },
  { desc: "Construction", subdesc: "BI Pipe",        code: "011060016", matDesc: "Black Iron Pipe 50mm NB",              bisCode: "IS 1161 : 2014", hsn: "",       unit: "mtr", dblUnit: "NO"  },
  { desc: "Construction", subdesc: "BI Pipe",        code: "011060015", matDesc: "Black Iron Pipe (65mm NB)",            bisCode: "IS 1161 : 2014", hsn: "",       unit: "mtr", dblUnit: "NO"  },
  { desc: "Construction", subdesc: "Cement",         code: "011010001", matDesc: "Cement(OPC/PPC/Portland Slag)",        bisCode: "IS: 269 / IS: 1489: Part 1 / IS: 455", hsn: "", unit: "Bag", dblUnit: "MT"  },
  { desc: "Construction", subdesc: "Cement",         code: "011010175", matDesc: "White Cement",                          bisCode: "IS 8042 : 2015", hsn: "2523", unit: "Bag", dblUnit: "MT" },
  { desc: "Construction", subdesc: "Cement",         code: "011010173", matDesc: "Portland Pozzolana Cement",             bisCode: "IS 1489 : 2015", hsn: "2523", unit: "Bag", dblUnit: "MT" },
  { desc: "Construction", subdesc: "Cement",         code: "011010172", matDesc: "Rapid Hardening Cement",                bisCode: "IS 8041 : 1990", hsn: "2523", unit: "Bag", dblUnit: "Bag" },
  { desc: "Construction", subdesc: "Electric cable", code: "011100040", matDesc: "10 sq mm electric cable",               bisCode: "IS: 694",        hsn: "",       unit: "mtr", dblUnit: "NO"  },
];
const MATERIAL_COLUMNS = [
  { key: "desc", label: "Description" }, { key: "subdesc", label: "Subdescription" },
  { key: "code", label: "Material code" }, { key: "matDesc", label: "Material description" },
  { key: "bisCode", label: "BIS code" }, { key: "hsn", label: "HSN code" },
  { key: "unit", label: "Material unit" }, { key: "dblUnit", label: "Double unit" },
];
const emptyMaterial = { desc: "", subdesc: "", code: "", matDesc: "", bisCode: "", hsn: "", unit: "", dblUnit: "" };

const YellowBtn = ({ children, onClick }) => (
  <button type="button" onClick={onClick} style={{ background: "#d97706", color: "#fff", border: "none", borderRadius: 6, padding: "7px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
    {children}
  </button>
);
const TealBtn = ({ children, onClick }) => (
  <button type="button" onClick={onClick} style={{ background: "#0891b2", color: "#fff", border: "none", borderRadius: 6, padding: "7px 16px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
    {children}
  </button>
);

const MaterialTab = () => {
  const [materials, setMaterials] = useState(INITIAL_MATERIAL_DATA);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyMaterial);
  const [simpleValue, setSimpleValue] = useState("");
  const [active, setActive] = useState(null);
  const [toast, setToast] = useState("");

  const filtered = materials.filter(m =>
    !search || Object.values(m).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  );
  const matCols = ["Description", "Subdescription", "Material code", "Material description", "BIS code", "HSN code", "Material unit", "Double unit", "Edit material"];
  const noSort = new Set(["Material code", "Edit material"]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };
  const closeModal = () => { setModalMode(null); setForm(emptyMaterial); setSimpleValue(""); setActive(null); };

  const saveMaterial = () => {
    if (!form.matDesc || !form.code) { flash("Material code and Material description are required."); return; }
    setMaterials(prev => [{ ...form }, ...prev]);
    closeModal();
    flash(`Material "${form.matDesc}" was added successfully.`);
  };

  const saveEdit = () => {
    setMaterials(prev => prev.map(m => m === active ? { ...form } : m));
    closeModal();
    flash(`Material "${form.matDesc}" was updated successfully.`);
  };

  const saveSimple = (kind) => {
    if (!simpleValue.trim()) { flash(`Please enter a ${kind} name.`); return; }
    closeModal();
    flash(`${kind} "${simpleValue}" was added successfully.`);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>Material</h1>
        <div style={{ display: "flex", gap: 8 }}>
          <GreenBtn onClick={() => setModalMode("material")}>&#43; Add Material</GreenBtn>
          <YellowBtn onClick={() => setModalMode("subcategory")}>&#43; Add Sub-Category</YellowBtn>
          <TealBtn onClick={() => setModalMode("category")}>&#43; Add Category</TealBtn>
        </div>
      </div>
      <Toast message={toast} />
      <Toolbar search={search} onSearch={setSearch} rows={filtered} columns={MATERIAL_COLUMNS} exportName="Material_Register" />
      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {matCols.map(col => (
                <th key={col} style={{ ...hCell, whiteSpace: col === "Material description" || col === "BIS code" ? "normal" : "nowrap", minWidth: col === "Material description" ? 200 : col === "BIS code" ? 120 : undefined }}>
                  {col}{!noSort.has(col) && <SortIcon />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={9} style={{ ...cell, textAlign: "center", color: "#94a3b8", padding: 24 }}>No materials match your search</td></tr>
            ) : filtered.map((m, i) => (
              <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                <td style={cell}>{m.desc}</td>
                <td style={cell}>{m.subdesc}</td>
                <td style={cell}>{m.code}</td>
                <td style={{ ...cell, maxWidth: 260, wordBreak: "break-word" }}>{m.matDesc}</td>
                <td style={{ ...cell, maxWidth: 140, wordBreak: "break-word" }}>{m.bisCode}</td>
                <td style={cell}>{m.hsn}</td>
                <td style={cell}>{m.unit}</td>
                <td style={cell}>{m.dblUnit}</td>
                <td style={cell}><GreenBtn small onClick={() => { setActive(m); setForm({ ...m }); setModalMode("edit"); }}>Edit</GreenBtn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer current={page} total={9} onChange={setPage} totalEntries={83} />

      <Modal
        open={modalMode === "material" || modalMode === "edit"}
        title={modalMode === "edit" ? "Edit Material" : "Add Material"}
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={modalMode === "edit" ? saveEdit : saveMaterial}>{modalMode === "edit" ? "Save Changes" : "Save Material"}</GreenBtn>
        </>}
      >
        <Field label="Description" value={form.desc} onChange={v => setForm({ ...form, desc: v })} />
        <Field label="Subdescription" value={form.subdesc} onChange={v => setForm({ ...form, subdesc: v })} />
        <Field label="Material code" value={form.code} onChange={v => setForm({ ...form, code: v })} />
        <Field label="Material description" value={form.matDesc} onChange={v => setForm({ ...form, matDesc: v })} />
        <Field label="BIS code" value={form.bisCode} onChange={v => setForm({ ...form, bisCode: v })} />
        <Field label="HSN code" value={form.hsn} onChange={v => setForm({ ...form, hsn: v })} />
        <Field label="Material unit" value={form.unit} onChange={v => setForm({ ...form, unit: v })} />
        <Field label="Double unit" value={form.dblUnit} onChange={v => setForm({ ...form, dblUnit: v })} />
      </Modal>

      <Modal
        open={modalMode === "subcategory"}
        title="Add Sub-Category"
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <YellowBtn onClick={() => saveSimple("Sub-Category")}>Save Sub-Category</YellowBtn>
        </>}
      >
        <Field label="Sub-Category Name" value={simpleValue} onChange={setSimpleValue} placeholder="e.g. BI Pipe" />
      </Modal>

      <Modal
        open={modalMode === "category"}
        title="Add Category"
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <TealBtn onClick={() => saveSimple("Category")}>Save Category</TealBtn>
        </>}
      >
        <Field label="Category Name" value={simpleValue} onChange={setSimpleValue} placeholder="e.g. Construction" />
      </Modal>
    </>
  );
};

// ─── VENDOR INFO TAB ──────────────────────────────────────────────────────────
const INITIAL_VENDOR_DATA = [
  { name: "AMRIT CEMENT",               desc: "SO-2/C/EE/RDSD/2024-25/I/251554/2024",  address: "OPPOSITE HORSE SHOE BUILDING,LOWER LACHUMIERE,SHILLONG",     contact: "8811034558", email: "agmsales2@amrit.co.in",            licNo: "AUR-FC/2023/00160",              licTill: "2024-12-31" },
  { name: "BALAJI STEEL ROLLING MILLS", desc: "TMT BAR",                                address: "TIDC PLOT,BODHJUNGNAGAR INDUSTRIAL GROWTH CENTER,AGARTALA", contact: "9436121975", email: "agartala2assam@gmail.com",        licNo: "CM/L-5400070594",                licTill: "2024-04-20" },
  { name: "DALMIA CEMENT",              desc: "CEMENT",                                 address: "GUWAHATI-781005",                                            contact: "9862092471", email: "sarma.mridul@dalmiacement.co",    licNo: "12345",                          licTill: "2025-04-30" },
  { name: "Tripura Hardware Supplies",  desc: "Hardware & Fittings",                    address: "Agartala, West Tripura",                                     contact: "9876543210", email: "info@tripurahardware.in",         licNo: "AUR-FC/2024/00211",              licTill: "2025-09-02" },
  { name: "North East Building Supplies", desc: "Cement & Steel",                       address: "Khowai, Tripura",                                            contact: "8765432109", email: "contact@nebs.in",                 licNo: "AUR-FC/2024/00198",              licTill: "2025-08-27" },
  { name: "Manisha Traders",            desc: "TMT Bar",                                address: "Udaipur, Gomati",                                            contact: "8986764523", email: "manisha.traders@gmail.com",       licNo: "",                                licTill: "2025-08-12" },
  { name: "MAX CEMENT",                 desc: "MAX CEMENT",                             address: "Guwahati-781005",                                            contact: "9436130890", email: "infor@greenvalliey.com",          licNo: "12345",                          licTill: "2025-03-28" },
  { name: "NEZONE PIPES & STRUCTURES",  desc: "BLACK IRON PIPE",                        address: "GUWAHATI-781005",                                            contact: "7005629944", email: "netl@nezonesteel.com",            licNo: "12342",                          licTill: "2025-04-30" },
  { name: "Southern Tripura Suppliers", desc: "General Construction Material",          address: "Belonia, South Tripura",                                     contact: "9954321876", email: "sts.suppliers@gmail.com",         licNo: "AUR-FC/2024/00255",              licTill: "2025-09-23" },
  { name: "STAR CEMENT",                desc: "SO-03/C/EE/RDSD/2024-24/I/251565/2024", address: "2ND FLOOR,OPP RAJIB BHAWAN,G.S.ROAD,GUWAHATI-781005,ASSAM.", contact: "9435552322", email: "abhishekjoshi@starcement.co.in", licNo: "AUR-FC/2023/00067 dt,07/10/2023", licTill: "2024-12-31" },
];
const VENDOR_COLUMNS = [
  { key: "name", label: "Vendor / Supplier name" }, { key: "desc", label: "Description" },
  { key: "address", label: "Address" }, { key: "contact", label: "Contact No" },
  { key: "email", label: "Email" }, { key: "licNo", label: "Licence no" }, { key: "licTill", label: "Licence valid Till" },
];
const emptyVendor = { name: "", desc: "", address: "", contact: "", email: "", licNo: "", licTill: "" };

const VendorInfoTab = () => {
  const [vendors, setVendors] = useState(INITIAL_VENDOR_DATA);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyVendor);
  const [active, setActive] = useState(null);
  const [toast, setToast] = useState("");

  const filtered = vendors.filter(v =>
    !search || Object.values(v).some(val => String(val).toLowerCase().includes(search.toLowerCase()))
  );
  const cols = ["Vendor / Supplier name", "Description", "Address", "Contact No", "Email", "Licence no", "Licence valid Till", "Edit"];
  const noSort = new Set(["Edit"]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };
  const closeModal = () => { setModalMode(null); setForm(emptyVendor); setActive(null); };

  const saveAdd = () => {
    if (!form.name) { flash("Vendor / Supplier name is required."); return; }
    setVendors(prev => [{ ...form }, ...prev]);
    closeModal();
    flash(`Supplier "${form.name}" was added successfully.`);
  };

  const saveEdit = () => {
    setVendors(prev => prev.map(v => v === active ? { ...form } : v));
    closeModal();
    flash(`Supplier "${form.name}" was updated successfully.`);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>Supplier</h1>
        <GreenBtn onClick={() => { setForm(emptyVendor); setModalMode("add"); }}>&#43; Add supplier</GreenBtn>
      </div>
      <Toast message={toast} />
      <Toolbar search={search} onSearch={setSearch} rows={filtered} columns={VENDOR_COLUMNS} exportName="Supplier_Register" />
      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {cols.map(col => (
                <th key={col} style={{ ...hCell, whiteSpace: col === "Address" || col === "Licence no" ? "normal" : "nowrap", minWidth: col === "Address" ? 180 : col === "Vendor / Supplier name" ? 130 : undefined }}>
                  {col}{!noSort.has(col) && <SortIcon />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={8} style={{ ...cell, textAlign: "center", color: "#94a3b8", padding: 24 }}>No suppliers match your search</td></tr>
            ) : filtered.map((v, i) => (
              <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                <td style={{ ...cell, wordBreak: "break-word", maxWidth: 140 }}>{v.name}</td>
                <td style={{ ...cell, wordBreak: "break-word", maxWidth: 180 }}>{v.desc}</td>
                <td style={{ ...cell, wordBreak: "break-word", maxWidth: 220 }}>{v.address}</td>
                <td style={cell}>{v.contact}</td>
                <td style={{ ...cell, wordBreak: "break-word", maxWidth: 160 }}>{v.email}</td>
                <td style={{ ...cell, wordBreak: "break-word", maxWidth: 140 }}>{v.licNo}</td>
                <td style={cell}>{v.licTill}</td>
                <td style={cell}><GreenBtn small onClick={() => { setActive(v); setForm({ ...v }); setModalMode("edit"); }}>Edit</GreenBtn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer current={page} total={2} onChange={setPage} totalEntries={17} />

      <Modal
        open={modalMode === "add" || modalMode === "edit"}
        title={modalMode === "edit" ? "Edit Supplier" : "Add Supplier"}
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={modalMode === "edit" ? saveEdit : saveAdd}>{modalMode === "edit" ? "Save Changes" : "Save Supplier"}</GreenBtn>
        </>}
      >
        <Field label="Vendor / Supplier name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <Field label="Description" value={form.desc} onChange={v => setForm({ ...form, desc: v })} />
        <Field label="Address" value={form.address} onChange={v => setForm({ ...form, address: v })} />
        <Field label="Contact No" value={form.contact} onChange={v => setForm({ ...form, contact: v })} />
        <Field label="Email" value={form.email} onChange={v => setForm({ ...form, email: v })} />
        <Field label="Licence no" value={form.licNo} onChange={v => setForm({ ...form, licNo: v })} />
        <Field label="Licence valid Till" type="date" value={form.licTill} onChange={v => setForm({ ...form, licTill: v })} />
      </Modal>
    </>
  );
};

// ─── MANUFACTURER TAB ─────────────────────────────────────────────────────────
const INITIAL_MANUFACTURER_DATA = [
  { name: "Tata Steel Limited",     address: "Jamshedpur, Jharkhand, India",                                  website: "www.tatasteel.com",        contact: "+91 657 243 1111" },
  { name: "UltraTech Cement Ltd",   address: "Mahakali Caves Road, Andheri (E), Mumbai, Maharashtra, India",  website: "www.ultratechcement.com",  contact: "+91 22 6691 7800" },
  { name: "Finolex Cables Limited", address: "Mumbai-Pune Road, Pimpri, Pune, Maharashtra, India",            website: "www.finolex.com",          contact: "+91 20 2740 8200" },
  { name: "Jindal Pipes Limited",   address: "Jindal Nagar, Hapur Road, Ghaziabad, Uttar Pradesh, India",     website: "www.jindalpipes.com",      contact: "+91 120 404 1200" },
  { name: "Star Cement Limited",    address: "Lumshnong, East Jaintia Hills, Meghalaya, India",               website: "www.starcement.co.in",     contact: "+91 365 227 8217" },
];
const MANUFACTURER_COLUMNS = [
  { key: "name", label: "Manufacturer Name" }, { key: "address", label: "Address" },
  { key: "website", label: "Website" }, { key: "contact", label: "Contact" },
];
const emptyManufacturer = { name: "", address: "", website: "", contact: "" };

const ManufacturerTab = () => {
  const [manufacturers, setManufacturers] = useState(INITIAL_MANUFACTURER_DATA);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modalMode, setModalMode] = useState(null);
  const [form, setForm] = useState(emptyManufacturer);
  const [active, setActive] = useState(null);
  const [toast, setToast] = useState("");

  const filtered = manufacturers.filter(m =>
    !search || Object.values(m).some(v => String(v).toLowerCase().includes(search.toLowerCase()))
  );
  const cols = ["Manufacturer Name", "Address", "Website", "Contact", "Action"];
  const noSort = new Set(["Action"]);

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };
  const closeModal = () => { setModalMode(null); setForm(emptyManufacturer); setActive(null); };

  const saveAdd = () => {
    if (!form.name) { flash("Manufacturer Name is required."); return; }
    setManufacturers(prev => [{ ...form }, ...prev]);
    closeModal();
    flash(`Manufacturer "${form.name}" was added successfully.`);
  };

  const saveEdit = () => {
    setManufacturers(prev => prev.map(m => m === active ? { ...form } : m));
    closeModal();
    flash(`Manufacturer "${form.name}" was updated successfully.`);
  };

  return (
    <>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h1 style={{ fontSize: 24, fontWeight: 700, color: "#1e293b", margin: 0 }}>Manufacturer</h1>
        <GreenBtn onClick={() => { setForm(emptyManufacturer); setModalMode("add"); }}>&#43; Add manufacturer</GreenBtn>
      </div>
      <Toast message={toast} />
      <Toolbar search={search} onSearch={setSearch} rows={filtered} columns={MANUFACTURER_COLUMNS} exportName="Manufacturer_Register" />
      <div style={{ overflowX: "auto", border: "1px solid #e2e8f0", borderRadius: 6 }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr>
              {cols.map(col => (
                <th key={col} style={hCell}>
                  {col}{!noSort.has(col) && <SortIcon />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={5} style={{ ...cell, textAlign: "center", color: "#94a3b8", padding: 24 }}>No manufacturers match your search</td></tr>
            ) : filtered.map((m, i) => (
              <tr key={i} onMouseEnter={e => e.currentTarget.style.background = "#f8fafc"} onMouseLeave={e => e.currentTarget.style.background = "#fff"}>
                <td style={cell}>{m.name}</td>
                <td style={cell}>{m.address}</td>
                <td style={cell}>{m.website}</td>
                <td style={cell}>{m.contact}</td>
                <td style={cell}><GreenBtn small onClick={() => { setActive(m); setForm({ ...m }); setModalMode("edit"); }}>Edit</GreenBtn></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Footer current={page} total={1} onChange={setPage} totalEntries={5} />

      <Modal
        open={modalMode === "add" || modalMode === "edit"}
        title={modalMode === "edit" ? "Edit Manufacturer" : "Add Manufacturer"}
        onClose={closeModal}
        footer={<>
          <OutlineBtn onClick={closeModal}>Cancel</OutlineBtn>
          <GreenBtn onClick={modalMode === "edit" ? saveEdit : saveAdd}>{modalMode === "edit" ? "Save Changes" : "Save Manufacturer"}</GreenBtn>
        </>}
      >
        <Field label="Manufacturer Name" value={form.name} onChange={v => setForm({ ...form, name: v })} />
        <Field label="Address" value={form.address} onChange={v => setForm({ ...form, address: v })} />
        <Field label="Website" value={form.website} onChange={v => setForm({ ...form, website: v })} />
        <Field label="Contact" value={form.contact} onChange={v => setForm({ ...form, contact: v })} />
      </Modal>
    </>
  );
};

// ─── ROOT ─────────────────────────────────────────────────────────────────────
const StoreConfiguration = () => {
  const [activeTab, setActiveTab] = useState("Store");
  const tabs = ["Store", "Employee", "Material", "Vendor Info", "Manufacturer"];

  const renderTab = () => {
    switch (activeTab) {
      case "Store":        return <StoreTab />;
      case "Employee":     return <EmployeeTab />;
      case "Material":     return <MaterialTab />;
      case "Vendor Info":  return <VendorInfoTab />;
      case "Manufacturer": return <ManufacturerTab />;
      default:             return null;
    }
  };

  return (
    <div style={{ background: "#fff", borderRadius: 12, padding: "24px 28px", fontFamily: "sans-serif", maxWidth: 1200 }}>
      <div style={{ display: "flex", gap: 28, borderBottom: "1px solid #e2e8f0", marginBottom: 20 }}>
        {tabs.map(tab => (
          <button key={tab} type="button" onClick={() => setActiveTab(tab)} style={{
            background: "none", border: "none",
            borderBottom: activeTab === tab ? "2px solid #0284c7" : "2px solid transparent",
            color: activeTab === tab ? "#0284c7" : "#64748b",
            fontWeight: 500, fontSize: 14, paddingBottom: 10, cursor: "pointer", marginBottom: -1,
          }}>{tab}</button>
        ))}
      </div>

      {renderTab()}
    </div>
  );
};

export default StoreConfiguration;