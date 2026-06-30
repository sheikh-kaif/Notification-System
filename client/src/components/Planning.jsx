import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import {
  ClipboardList,
  CheckCircle,
  Clock,
  XCircle,
  Search,
  Calendar,
  Copy,
  FileSpreadsheet,
  FileText,
  Printer,
  X,
  User,
  FileEdit,
} from "lucide-react";

const Planning = () => {
  const plans = [
    {
      id: "PLN001",
      department: "Store Operations",
      budget: "₹12,50,000",
      duration: "12 Months",
      status: "Approved",
    },
    {
      id: "PLN002",
      department: "Warehouse",
      budget: "₹8,75,000",
      duration: "6 Months",
      status: "Pending",
    },
    {
      id: "PLN003",
      department: "Logistics",
      budget: "₹5,20,000",
      duration: "3 Months",
      status: "Rejected",
    },
  ];

  const upcomingPlans = [
    {
      title: "Store Expansion",
      summary: "Opening three new retail outlets across Tripura over the next two quarters.",
      department: "Store Operations",
      targetDate: "Sep 2026",
      owner: "Retail Growth Team",
      notes:
        "Site surveys completed for Agartala and Udaipur. Dharmanagar location pending lease approval.",
    },
    {
      title: "Warehouse Upgrade",
      summary: "Modernizing storage racks and adding cold-chain capacity at the central warehouse.",
      department: "Warehouse",
      targetDate: "Aug 2026",
      owner: "Warehouse Infrastructure",
      notes: "Vendor quotes received. Installation expected to take 3 weeks with no downtime.",
    },
    {
      title: "Fleet Optimization",
      summary: "Re-routing delivery fleet and adding two vehicles to reduce average delivery time.",
      department: "Logistics",
      targetDate: "Jul 2026",
      owner: "Logistics Planning",
      notes: "Route simulation shows a 15% reduction in delivery time across the affected zones.",
    },
    {
      title: "Inventory Audit",
      summary: "Full stock reconciliation across all store and warehouse locations.",
      department: "Operations",
      targetDate: "Jul 2026",
      owner: "Internal Audit",
      notes: "Audit teams assigned to each location. Results expected within 10 business days.",
    },
  ];

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(null); // null = all
  const [toast, setToast] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState(null); // upcoming plan shown in-page
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 2200);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const filtered = useMemo(() => {
    let rows = plans;

    if (statusFilter) {
      rows = rows.filter((p) => p.status === statusFilter);
    }

    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (p) =>
          p.id.toLowerCase().includes(q) ||
          p.department.toLowerCase().includes(q) ||
          p.budget.toLowerCase().includes(q) ||
          p.duration.toLowerCase().includes(q) ||
          p.status.toLowerCase().includes(q)
      );
    }

    return rows;
  }, [search, statusFilter, plans]);

  const getStatusStyle = (status) => {
    switch (status) {
      case "Approved":
        return "bg-green-100 text-green-700";
      case "Pending":
        return "bg-yellow-100 text-yellow-700";
      case "Rejected":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const columns = ["Plan ID", "Department", "Budget", "Duration", "Status"];

  const rowsAsArrays = useCallback(
    (rows) => rows.map((p) => [p.id, p.department, p.budget, p.duration, p.status]),
    []
  );

  const triggerDownload = (filename, content, mime) => {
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

  const toCSV = (rows) => {
    const escape = (val) => {
      const s = String(val);
      return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    const lines = [columns, ...rows].map((r) => r.map(escape).join(","));
    return lines.join("\n");
  };

  const handleCopy = async () => {
    if (filtered.length === 0) {
      showToast("Nothing to copy — no rows match your filters");
      return;
    }
    const text = [columns.join("\t"), ...rowsAsArrays(filtered).map((r) => r.join("\t"))].join(
      "\n"
    );
    try {
      await navigator.clipboard.writeText(text);
      showToast(`Copied ${filtered.length} row${filtered.length === 1 ? "" : "s"} to clipboard`);
    } catch {
      showToast("Couldn't access the clipboard in this browser");
    }
  };

  const handleCSV = () => {
    if (filtered.length === 0) {
      showToast("Nothing to export — no rows match your filters");
      return;
    }
    const csv = toCSV(rowsAsArrays(filtered));
    triggerDownload("planning.csv", csv, "text/csv;charset=utf-8;");
    showToast(`Exported ${filtered.length} row${filtered.length === 1 ? "" : "s"} as CSV`);
  };

  const handleExcel = () => {
    if (filtered.length === 0) {
      showToast("Nothing to export — no rows match your filters");
      return;
    }
    const escapeHtml = (s) =>
      String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const headerRow = `<tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
    const bodyRows = rowsAsArrays(filtered)
      .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
      .join("");
    const html = `<html><head><meta charset="UTF-8"></head><body><table border="1">${headerRow}${bodyRows}</table></body></html>`;
    triggerDownload("planning.xls", html, "application/vnd.ms-excel");
    showToast(`Exported ${filtered.length} row${filtered.length === 1 ? "" : "s"} as Excel`);
  };

  const openPrintWindow = (rows, title) => {
    const escapeHtml = (s) =>
      String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const headerRow = `<tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
    const bodyRows = rows
      .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
      .join("");
    const win = window.open("", "_blank");
    if (!win) {
      return false;
    }
    win.document.write(`
      <html>
        <head>
          <title>${escapeHtml(title)}</title>
          <style>
            body { font-family: Arial, sans-serif; padding: 24px; color: #1f2937; }
            h1 { font-size: 20px; margin-bottom: 4px; }
            p { color: #6b7280; margin-top: 0; margin-bottom: 20px; font-size: 13px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #e5e7eb; padding: 8px 12px; text-align: left; font-size: 13px; }
            th { background: #f9fafb; }
          </style>
        </head>
        <body>
          <h1>${escapeHtml(title)}</h1>
          <p>${rows.length} record${rows.length === 1 ? "" : "s"} &middot; generated ${new Date().toLocaleString()}</p>
          <table>${headerRow}${bodyRows}</table>
        </body>
      </html>
    `);
    win.document.close();
    win.focus();
    return true;
  };

  const handlePDF = () => {
    if (filtered.length === 0) {
      showToast("Nothing to export — no rows match your filters");
      return;
    }
    const opened = openPrintWindow(rowsAsArrays(filtered), "Planning Management");
    if (opened) {
      showToast("Opened print dialog — choose \u201cSave as PDF\u201d");
    } else {
      showToast("Couldn't open a new window — check your pop-up blocker");
    }
  };

  const handlePrint = () => {
    if (filtered.length === 0) {
      showToast("Nothing to print — no rows match your filters");
      return;
    }
    const opened = openPrintWindow(rowsAsArrays(filtered), "Planning Management");
    if (opened) {
      showToast("Opened print dialog");
    } else {
      showToast("Couldn't open a new window — check your pop-up blocker");
    }
  };

  const toolbarButtons = [
    { label: "Copy", icon: Copy, onClick: handleCopy },
    { label: "CSV", icon: FileText, onClick: handleCSV },
    { label: "Excel", icon: FileSpreadsheet, onClick: handleExcel },
    { label: "PDF", icon: FileText, onClick: handlePDF },
    { label: "Print", icon: Printer, onClick: handlePrint },
  ];

  const statCards = [
    {
      key: "Approved",
      label: "Total Plans",
      value: "125",
      icon: ClipboardList,
      color: "text-blue-600",
      isTotal: true,
    },
    {
      key: "Approved",
      label: "Approved",
      value: "92",
      icon: CheckCircle,
      color: "text-green-600",
    },
    {
      key: "Pending",
      label: "Pending",
      value: "24",
      icon: Clock,
      color: "text-yellow-500",
    },
    {
      key: "Rejected",
      label: "Rejected",
      value: "9",
      icon: XCircle,
      color: "text-red-500",
    },
  ];

  return (
    <div className="p-6 bg-gray-100 min-h-screen relative">
      {/* Toast */}
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm flex items-center gap-3">
          <span>{toast}</span>
          <button
            onClick={() => setToast(null)}
            className="text-gray-400 hover:text-white"
            aria-label="Dismiss notification"
          >
            <X size={14} />
          </button>
        </div>
      )}

      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-800">
          Planning Management
        </h1>
        <p className="text-gray-500">
          Manage planning, budgeting and resource allocation.
        </p>
      </div>

      {/* Statistics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {statCards.map(({ key, label, value, icon: Icon, color, isTotal }) => {
          const isActive = !isTotal && statusFilter === key;
          return (
            <button
              key={label}
              onClick={() => {
                if (isTotal) {
                  setStatusFilter(null);
                  showToast("Showing all plans");
                } else {
                  setStatusFilter((prev) => {
                    const next = prev === key ? null : key;
                    showToast(next ? `Filtered to ${key}` : "Showing all plans");
                    return next;
                  });
                }
              }}
              className={`bg-white rounded-xl shadow p-5 text-left transition ring-2 ${
                isActive ? "ring-blue-500" : "ring-transparent"
              } hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <div className="flex justify-between">
                <div>
                  <p className="text-gray-500 text-sm">{label}</p>
                  <h2 className="text-3xl font-bold">{value}</h2>
                </div>
                <Icon className={color} size={40} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Main Table */}
        <div className="lg:col-span-3 bg-white rounded-xl shadow">
          <div className="p-5 border-b flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div className="relative">
              <Search
                size={18}
                className="absolute left-3 top-3 text-gray-400"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Plans..."
                className="pl-10 pr-4 py-2 border rounded-lg w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-2 flex-wrap">
              {toolbarButtons.map(({ label, icon: Icon, onClick }) => (
                <button
                  key={label}
                  onClick={onClick}
                  className="px-3 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm flex items-center gap-1.5"
                >
                  <Icon size={14} />
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Active filter chip */}
          {(statusFilter || search) && (
            <div className="px-5 pt-4 flex items-center gap-2 flex-wrap">
              {statusFilter && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                  Status: {statusFilter}
                  <button onClick={() => setStatusFilter(null)} aria-label="Clear status filter">
                    <X size={12} />
                  </button>
                </span>
              )}
              {search && (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                  Search: "{search}"
                  <button onClick={() => setSearch("")} aria-label="Clear search">
                    <X size={12} />
                  </button>
                </span>
              )}
            </div>
          )}

          <table className="w-full">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4 text-left">Plan ID</th>
                <th className="p-4 text-left">Department</th>
                <th className="p-4 text-left">Budget</th>
                <th className="p-4 text-left">Duration</th>
                <th className="p-4 text-left">Status</th>
              </tr>
            </thead>

            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-gray-400">
                    No plans match your search or filter.
                  </td>
                </tr>
              ) : (
                filtered.map((plan) => (
                  <tr key={plan.id} className="border-b hover:bg-gray-50">
                    <td className="p-4">{plan.id}</td>
                    <td className="p-4">{plan.department}</td>
                    <td className="p-4">{plan.budget}</td>
                    <td className="p-4">{plan.duration}</td>
                    <td className="p-4">
                      <span
                        className={`px-3 py-1 rounded-full text-sm ${getStatusStyle(
                          plan.status
                        )}`}
                      >
                        {plan.status}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Upcoming Plans */}
        <div className="bg-white rounded-xl shadow p-5">
          <h2 className="font-bold text-lg mb-4">
            Upcoming Plans
          </h2>

          {upcomingPlans.map((plan) => (
            <button
              key={plan.title}
              onClick={() => setSelectedPlan(plan)}
              className="w-full text-left border rounded-lg p-3 mb-3 hover:bg-gray-50 hover:border-blue-300 transition flex items-center justify-between gap-2 group"
            >
              <div className="flex items-center gap-2">
                <Calendar size={16} className="text-gray-500 flex-shrink-0" />
                <span>{plan.title}</span>
              </div>
              <FileEdit
                size={15}
                className="text-gray-300 group-hover:text-blue-500 flex-shrink-0"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Upcoming Plan Detail — opens in-page, same screen */}
      {selectedPlan && (
        <div
          className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4"
          onClick={() => setSelectedPlan(null)}
        >
          <div
            className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[85vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="p-5 border-b flex items-start justify-between sticky top-0 bg-white">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-blue-600 mb-1">
                  Upcoming Plan
                </p>
                <h3 className="text-xl font-bold text-gray-800">{selectedPlan.title}</h3>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <p className="text-sm text-gray-600 leading-relaxed">{selectedPlan.summary}</p>

              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-start gap-2">
                  <ClipboardList size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400">Department</p>
                    <p className="text-sm font-semibold text-gray-800">
                      {selectedPlan.department}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2">
                  <Calendar size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400">Target Date</p>
                    <p className="text-sm font-semibold text-gray-800">
                      {selectedPlan.targetDate}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-2 col-span-2">
                  <User size={16} className="text-gray-400 mt-0.5" />
                  <div>
                    <p className="text-xs text-gray-400">Owner</p>
                    <p className="text-sm font-semibold text-gray-800">{selectedPlan.owner}</p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                  Notes
                </p>
                <p className="text-sm text-gray-700 leading-relaxed">{selectedPlan.notes}</p>
              </div>
            </div>

            <div className="p-5 border-t">
              <button
                onClick={() => setSelectedPlan(null)}
                className="w-full px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Planning;