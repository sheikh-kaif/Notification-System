import { useState } from "react";
import {
  Search, FileText, Copy, FileSpreadsheet, FileDown, Printer,
  ChevronDown, Calendar, CheckCircle2, Clock, XCircle, Eye, X,
} from "lucide-react";

// ── Mock register data ──────────────────────────────────────────────────────
const SD_RECORDS = [
  { id: "SD/2026/0412", store: "AMARPUR RD BLOCK STORE",           division: "Gomati",        raisedOn: "2026-06-14", items: 18, value: 84200,  status: "approved"  },
  { id: "SD/2026/0411", store: "BISHALGARH RD DIVISIONAL STORE",   division: "Sepahijala",    raisedOn: "2026-06-14", items: 42, value: 312500, status: "pending"   },
  { id: "SD/2026/0410", store: "KHOWAI DIVISIONAL STORE",          division: "Khowai",        raisedOn: "2026-06-13", items: 9,  value: 27800,  status: "revised"   },
  { id: "SD/2026/0409", store: "WEST TRIPURA DIVISIONAL STORE",    division: "West Tripura",  raisedOn: "2026-06-13", items: 67, value: 598300, status: "approved"  },
  { id: "SD/2026/0408", store: "AMBASSA DIVISIONAL STORE",         division: "Dhalai",        raisedOn: "2026-06-12", items: 23, value: 145600, status: "rejected"  },
  { id: "SD/2026/0407", store: "SOUTH TRIPURA DIVISIONAL STORE",   division: "South Tripura", raisedOn: "2026-06-12", items: 31, value: 201900, status: "approved"  },
  { id: "SD/2026/0406", store: "KAKRABAN RD BLOCK STORE",          division: "Gomati",        raisedOn: "2026-06-11", items: 6,  value: 18400,  status: "pending"   },
  { id: "SD/2026/0405", store: "NORTH TRIPURA DIVISIONAL STORE",   division: "North Tripura", raisedOn: "2026-06-11", items: 52, value: 387200, status: "approved"  },
  { id: "SD/2026/0404", store: "TELIAMURA RD BLOCK STORE",         division: "Khowai",        raisedOn: "2026-06-10", items: 14, value: 62100,  status: "revised"   },
  { id: "SD/2026/0403", store: "SABROOM RD BLOCK STORE",           division: "South Tripura", raisedOn: "2026-06-10", items: 11, value: 39700,  status: "approved"  },
  { id: "SD/2026/0402", store: "DHALAI DIVISIONAL STORE",          division: "Dhalai",        raisedOn: "2026-06-09", items: 38, value: 276800, status: "pending"   },
  { id: "SD/2026/0401", store: "JIRANIA RD BLOCK STORE",           division: "West Tripura",  raisedOn: "2026-06-09", items: 7,  value: 21300,  status: "approved"  },
];

const STATUS_META = {
  approved: { label: "Approved", color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  pending:  { label: "Pending",  color: "bg-amber-100 text-amber-700",     icon: Clock        },
  revised:  { label: "Revised",  color: "bg-blue-100 text-blue-700",       icon: FileText      },
  rejected: { label: "Rejected", color: "bg-rose-100 text-rose-700",       icon: XCircle       },
};

const SD_COLUMNS = [
  { key: "id", label: "SD No." }, { key: "store", label: "Store" }, { key: "division", label: "Division" },
  { key: "raisedOn", label: "Raised On" }, { key: "items", label: "Items" }, { key: "value", label: "Value (Rs.)" },
  { key: "status", label: "Status" },
];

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

const copyRowsToClipboard = async (rows, columns) => {
  const text = [columns.map(c => c.label).join("\t"), ...rows.map(r => columns.map(c => r[c.key] ?? "").join("\t"))].join("\n");
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

const GeneralSD = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [divisionFilter, setDivisionFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState("");
  const [viewing, setViewing] = useState(null);
  const pageSize = 8;

  const flash = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2500); };

  const divisions = ["all", ...Array.from(new Set(SD_RECORDS.map(r => r.division)))];

  const filtered = SD_RECORDS.filter(r => {
    const matchesSearch = r.store.toLowerCase().includes(searchTerm.toLowerCase()) || r.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || r.status === statusFilter;
    const matchesDivision = divisionFilter === "all" || r.division === divisionFilter;
    return matchesSearch && matchesStatus && matchesDivision;
  });

  const totalPages = Math.ceil(filtered.length / pageSize);
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const totals = SD_RECORDS.reduce((acc, r) => {
    acc.count += 1;
    acc.value += r.value;
    acc[r.status] = (acc[r.status] || 0) + 1;
    return acc;
  }, { count: 0, value: 0 });

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">General Store Demand Register</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Consolidated view of all Store Demands raised across divisions</p>
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-semibold">{toast}</p>
        </div>
      )}

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Demands</span>
          <h3 className="text-2xl font-black text-slate-800 mt-1">{totals.count}</h3>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Approved</span>
          <h3 className="text-2xl font-black text-emerald-600 mt-1">{totals.approved || 0}</h3>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Pending Review</span>
          <h3 className="text-2xl font-black text-amber-600 mt-1">{totals.pending || 0}</h3>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Value (₹)</span>
          <h3 className="text-2xl font-black text-slate-800 mt-1">{totals.value.toLocaleString("en-IN")}</h3>
        </div>
      </div>

      {/* Register table */}
      <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Demand Records</h2>
        </div>

        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-slate-50/50">
          <div className="flex gap-1.5">
            {["copy", "csv", "excel", "pdf", "print"].map(btn => {
              const handlers = {
                copy: async () => {
                  const ok = await copyRowsToClipboard(filtered, SD_COLUMNS);
                  flash(ok ? `${filtered.length} records copied to clipboard` : "Unable to copy — your browser blocked clipboard access");
                },
                csv: () => { downloadFile("Store_Demand_Register.csv", toCsv(filtered, SD_COLUMNS)); flash("CSV file downloaded"); },
                excel: () => { downloadFile("Store_Demand_Register.csv", toCsv(filtered, SD_COLUMNS)); flash("Excel export downloaded"); },
                pdf: () => { const ok = printRows("Store Demand Register", filtered, SD_COLUMNS); flash(ok ? "Print dialog opened — choose \u201cSave as PDF\u201d" : "Unable to open print window — check your pop-up blocker"); },
                print: () => { const ok = printRows("Store Demand Register", filtered, SD_COLUMNS); flash(ok ? "Print dialog opened" : "Unable to open print window — check your pop-up blocker"); },
              };
              return (
                <button key={btn} type="button" onClick={handlers[btn]} title={`Export ${filtered.length} filtered records`}
                  className="capitalize bg-white border border-slate-200 hover:border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs">
                  {btn === "copy"  && <Copy            className="w-3 h-3" />}
                  {btn === "csv"   && <FileSpreadsheet className="w-3 h-3" />}
                  {btn === "excel" && <FileDown        className="w-3 h-3" />}
                  {btn === "pdf"   && <FileDown        className="w-3 h-3" />}
                  {btn === "print" && <Printer         className="w-3 h-3" />}
                  <span>{btn}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-2.5 items-center">
            <div className="relative">
              <select value={divisionFilter} onChange={e => { setDivisionFilter(e.target.value); setPage(1); }}
                className="text-xs font-semibold border border-slate-200 bg-white rounded-lg pl-3 pr-8 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition cursor-pointer">
                {divisions.map(d => <option key={d} value={d}>{d === "all" ? "All Divisions" : d}</option>)}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>

            <div className="relative">
              <select value={statusFilter} onChange={e => { setStatusFilter(e.target.value); setPage(1); }}
                className="text-xs font-semibold border border-slate-200 bg-white rounded-lg pl-3 pr-8 py-2 appearance-none focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition cursor-pointer">
                <option value="all">All Statuses</option>
                <option value="approved">Approved</option>
                <option value="pending">Pending</option>
                <option value="revised">Revised</option>
                <option value="rejected">Rejected</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input type="text" placeholder="Search by SD No. or Store..." value={searchTerm}
                onChange={(e) => { setSearchTerm(e.target.value); setPage(1); }}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                <th className="px-6 py-3.5">SD No.</th>
                <th className="px-6 py-3.5">Store</th>
                <th className="px-6 py-3.5">Division</th>
                <th className="px-6 py-3.5">Raised On</th>
                <th className="px-6 py-3.5 text-center">Items</th>
                <th className="px-6 py-3.5 text-right">Value (₹)</th>
                <th className="px-6 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-center w-20">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {paginated.length === 0 ? (
                <tr><td colSpan="8" className="px-6 py-12 text-center text-slate-400 font-medium">No Store Demand records match your filters</td></tr>
              ) : paginated.map(row => {
                const meta = STATUS_META[row.status];
                const StatusIcon = meta.icon;
                return (
                  <tr key={row.id} className="hover:bg-slate-50/30 transition">
                    <td className="px-6 py-3 font-mono font-bold text-blue-600 border-r border-slate-100">{row.id}</td>
                    <td className="px-6 py-3 font-semibold text-slate-800 border-r border-slate-100">{row.store}</td>
                    <td className="px-6 py-3 text-slate-500 border-r border-slate-100">{row.division}</td>
                    <td className="px-6 py-3 text-slate-500 font-mono border-r border-slate-100">{row.raisedOn}</td>
                    <td className="px-6 py-3 text-center font-bold text-slate-700 border-r border-slate-100">{row.items}</td>
                    <td className="px-6 py-3 text-right font-bold text-slate-700 border-r border-slate-100">{row.value.toLocaleString("en-IN")}</td>
                    <td className="px-6 py-3 text-center border-r border-slate-100">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${meta.color}`}>
                        <StatusIcon className="w-3 h-3" />
                        {meta.label}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-center">
                      <button type="button" onClick={() => setViewing(row)} className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition" title="View Demand">
                        <Eye className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="p-4 border-t border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/30 text-xs text-slate-400 font-medium">
          <div>
            Showing {filtered.length > 0 ? (page - 1) * pageSize + 1 : 0} to{" "}
            {Math.min(page * pageSize, filtered.length)} of {filtered.length} entries
          </div>
          <div className="flex gap-1.5">
            <button disabled={page === 1} onClick={() => setPage(p => Math.max(p - 1, 1))}
              className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Prev</button>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map(p => (
              <button key={p} onClick={() => setPage(p)}
                className={`border px-3 py-1.5 rounded-lg transition font-bold ${page === p ? "bg-blue-600 text-white border-blue-600 shadow-sm" : "border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"}`}>
                {p}
              </button>
            ))}
            <button disabled={page === totalPages || totalPages === 0} onClick={() => setPage(p => Math.min(p + 1, totalPages))}
              className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Next</button>
          </div>
        </div>
      </section>

      {/* View Demand detail modal */}
      {viewing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setViewing(null)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <FileText className="w-4.5 h-4.5 text-blue-600" />
                Store Demand — <span className="font-mono">{viewing.id}</span>
              </h3>
              <button onClick={() => setViewing(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <table className="w-full text-xs">
                <tbody className="divide-y divide-slate-100">
                  {[
                    ["Store", viewing.store],
                    ["Division", viewing.division],
                    ["Raised On", viewing.raisedOn],
                    ["Item Count", viewing.items],
                    ["Total Value (₹)", viewing.value.toLocaleString("en-IN")],
                  ].map(([k, v]) => (
                    <tr key={k}>
                      <td className="py-2.5 pr-4 text-slate-400 font-bold whitespace-nowrap">{k}</td>
                      <td className="py-2.5 text-slate-800 font-semibold">{v}</td>
                    </tr>
                  ))}
                  <tr>
                    <td className="py-2.5 pr-4 text-slate-400 font-bold whitespace-nowrap">Status</td>
                    <td className="py-2.5">
                      {(() => {
                        const meta = STATUS_META[viewing.status];
                        const StatusIcon = meta.icon;
                        return (
                          <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${meta.color}`}>
                            <StatusIcon className="w-3 h-3" />
                            {meta.label}
                          </span>
                        );
                      })()}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="p-5 pt-0">
              <button onClick={() => setViewing(null)} className="w-full border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold py-2.5 rounded-lg transition">
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneralSD;