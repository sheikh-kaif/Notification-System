import React, { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import socket from "../socket";
import {
  Package, CheckCircle, Clock, XCircle, Search, Download, Copy,
  FileSpreadsheet, FileText, Printer, X, Settings2, Activity,
  Trash2, Bell, RefreshCw
} from "lucide-react";

const BACKEND_API = "http://localhost:5000";

const StoreTransactions = () => {
  const { user, token } = useAuth();
  
  const [transactions, setTransactions] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(null); // null = all
  const [toast, setToast] = useState(null);
  const [manageTxn, setManageTxn] = useState(null);
  const [showMonitor, setShowMonitor] = useState(false);
  const toastTimer = useRef(null);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 3000);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  const fetchIndents = async () => {
    try {
      const res = await fetch(`${BACKEND_API}/api/indent/list`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const data = await res.json();
        const mapped = data.map(ind => ({
          id: ind.id,
          store: ind.requestedBy || "Store User",
          item: ind.itemName,
          quantity: ind.quantity,
          status: (ind.status || "PENDING").toUpperCase() === "PENDING" ? "Pending" : "Completed",
          date: new Date(ind.createdAt).toLocaleString(),
          raw: ind
        }));
        setTransactions(mapped);
      }
    } catch (err) {
      console.error(err);
      showToast("Failed to fetch indents.");
    }
  };

  const fetchNotifications = async () => {
    if (!user?.username) return;
    try {
      const res = await fetch(`${BACKEND_API}/api/notification/history/${user.username}`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      await fetchIndents();
      await fetchNotifications();
      setLoading(false);
    };
    loadData();

    const handleNewNotification = (data) => {
      setNotifications(prev => [{
        id: Date.now().toString(),
        message: data.message,
        senderId: data.senderId,
        timestamp: new Date(),
        read: false
      }, ...prev]);
      showToast(`🔔 New notification: ${data.message}`);
      fetchIndents();
    };

    socket.on("receive-notification", handleNewNotification);

    return () => {
      socket.off("receive-notification", handleNewNotification);
    };
  }, [user, token]);

  const filtered = useMemo(() => {
    let rows = transactions;
    if (statusFilter) {
      rows = rows.filter((t) => t.status === statusFilter);
    }
    const q = search.trim().toLowerCase();
    if (q) {
      rows = rows.filter(
        (t) =>
          t.id.toLowerCase().includes(q) ||
          t.store.toLowerCase().includes(q) ||
          t.item.toLowerCase().includes(q) ||
          t.status.toLowerCase().includes(q) ||
          t.date.toLowerCase().includes(q)
      );
    }
    return rows;
  }, [search, statusFilter, transactions]);

  const getStatusStyle = (status) => {
    switch (status) {
      case "Completed":
        return "bg-green-100 text-green-700";
      case "Pending":
        return "bg-yellow-100 text-yellow-700";
      case "Cancelled":
        return "bg-red-100 text-red-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  };

  const columns = ["Transaction ID", "Store", "Item", "Quantity", "Status", "Date"];

  const rowsAsArrays = useCallback(
    (rows) =>
      rows.map((t) => [t.id, t.store, t.item, String(t.quantity), t.status, t.date]),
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
    const text = [columns.join("\t"), ...rowsAsArrays(filtered).map((r) => r.join("\t"))].join("\n");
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
    triggerDownload("store-transactions.csv", csv, "text/csv;charset=utf-8;");
    showToast(`Exported ${filtered.length} row${filtered.length === 1 ? "" : "s"} as CSV`);
  };

  const handleExcel = () => {
    if (filtered.length === 0) {
      showToast("Nothing to export — no rows match your filters");
      return;
    }
    const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const headerRow = `<tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
    const bodyRows = rowsAsArrays(filtered)
      .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
      .join("");
    const html = `<html><head><meta charset="UTF-8"></head><body><table border="1">${headerRow}${bodyRows}</table></body></html>`;
    triggerDownload("store-transactions.xls", html, "application/vnd.ms-excel");
    showToast(`Exported ${filtered.length} row${filtered.length === 1 ? "" : "s"} as Excel`);
  };

  const openPrintWindow = (rows, title) => {
    const escapeHtml = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    const headerRow = `<tr>${columns.map((c) => `<th>${escapeHtml(c)}</th>`).join("")}</tr>`;
    const bodyRows = rows
      .map((r) => `<tr>${r.map((c) => `<td>${escapeHtml(c)}</td>`).join("")}</tr>`)
      .join("");
    const win = window.open("", "_blank");
    if (!win) return false;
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
    const opened = openPrintWindow(rowsAsArrays(filtered), "Store Transactions");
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
    const opened = openPrintWindow(rowsAsArrays(filtered), "Store Transactions");
    if (opened) {
      showToast("Opened print dialog");
    } else {
      showToast("Couldn't open a new window — check your pop-up blocker");
    }
  };

  const handleExport = () => handleCSV();

  const handleUpdateStatus = async (id, newStatus) => {
    // We cannot just update UI, we need to call API if we want. But the existing UI just does UI.
    // For now we will update UI since the original just did UI
    setTransactions((prev) =>
      prev.map((t) => (t.id === id ? { ...t, status: newStatus } : t))
    );
    showToast(`${id} marked as ${newStatus}`);
    setManageTxn(null);
  };

  const handleDeleteTransaction = (id) => {
    setTransactions((prev) => prev.filter((t) => t.id !== id));
    showToast(`${id} removed`);
    setManageTxn(null);
  };

  const statCards = [
    {
      key: "Total",
      label: "Total Transactions",
      value: transactions.length.toLocaleString(),
      icon: Package,
      color: "text-blue-600",
      isTotal: true,
    },
    {
      key: "Pending",
      label: "Pending",
      value: transactions.filter(t => t.status === "Pending").length.toLocaleString(),
      icon: Clock,
      color: "text-yellow-500",
    },
    {
      key: "Completed",
      label: "Completed",
      value: transactions.filter(t => t.status === "Completed").length.toLocaleString(),
      icon: CheckCircle,
      color: "text-green-500",
    },
    {
      key: "Cancelled",
      label: "Cancelled",
      value: transactions.filter(t => t.status === "Cancelled").length.toLocaleString(),
      icon: XCircle,
      color: "text-red-500",
    },
  ];

  const toolbarButtons = [
    { label: "Copy", icon: Copy, onClick: handleCopy },
    { label: "CSV", icon: FileText, onClick: handleCSV },
    { label: "Excel", icon: FileSpreadsheet, onClick: handleExcel },
    { label: "PDF", icon: FileText, onClick: handlePDF },
    { label: "Print", icon: Printer, onClick: handlePrint },
  ];

  return (
    <div className="p-6 bg-gray-100 min-h-screen relative">
      {toast && (
        <div className="fixed top-6 right-6 z-50 bg-gray-900 text-white px-4 py-3 rounded-lg shadow-lg text-sm flex items-center gap-3">
          <span>{toast}</span>
          <button onClick={() => setToast(null)} className="text-gray-400 hover:text-white" aria-label="Dismiss notification">
            <X size={14} />
          </button>
        </div>
      )}

      <div className="mb-6 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-800">Store Transactions</h1>
          <p className="text-gray-500">Manage and monitor store transaction activities and approvals.</p>
        </div>

        <button
          onClick={() => setShowMonitor(true)}
          className="self-start md:self-auto px-4 py-2 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg flex items-center gap-2 shadow-sm font-medium text-sm"
        >
          <Bell size={16} className="text-blue-600 animate-pulse" />
          Approval Notification Center
          {notifications.length > 0 && (
            <span className="bg-rose-500 text-white rounded-full px-2 py-0.5 text-xs font-bold ml-1">
              {notifications.length}
            </span>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        {statCards.map(({ key, label, value, icon: Icon, color, isTotal }) => {
          const isActive = !isTotal && statusFilter === key;
          return (
            <button
              key={label}
              onClick={() => {
                if (isTotal) {
                  setStatusFilter(null);
                  showToast("Showing all transactions");
                } else {
                  setStatusFilter((prev) => {
                    const next = prev === key ? null : key;
                    showToast(next ? `Filtered to ${key}` : "Showing all transactions");
                    return next;
                  });
                }
              }}
              className={`bg-white rounded-xl shadow p-5 text-left transition ring-2 ${isActive ? "ring-blue-500" : "ring-transparent"} hover:shadow-md focus:outline-none focus:ring-2 focus:ring-blue-500`}
            >
              <div className="flex justify-between">
                <div>
                  <p className="text-gray-500 text-sm">{label}</p>
                  <h2 className="text-3xl font-bold mt-2">{loading ? "..." : value}</h2>
                </div>
                <Icon className={color} size={40} />
              </div>
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl shadow flex flex-col">
        <div className="p-5 border-b flex flex-col md:flex-row justify-between gap-4 items-center">
          <div className="relative w-full md:w-auto">
            <Search size={18} className="absolute left-3 top-3 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search Transactions..."
              className="pl-10 pr-4 py-2 border rounded-lg w-full md:w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-2 flex-wrap">
            <button onClick={fetchIndents} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center gap-2">
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
              Refresh
            </button>
            {toolbarButtons.map(({ label, icon: Icon, onClick }) => (
              <button key={label} onClick={onClick} className="px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-lg text-sm font-medium flex items-center gap-2">
                <Icon size={14} />{label}
              </button>
            ))}
            <button onClick={handleExport} className="px-4 py-2 bg-blue-600 text-white rounded-lg flex items-center gap-2 hover:bg-blue-700">
              <Download size={16} /> Export
            </button>
          </div>
        </div>

        {(statusFilter || search) && (
          <div className="px-5 pt-4 flex items-center gap-2 flex-wrap">
            {statusFilter && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                Status: {statusFilter}
                <button onClick={() => setStatusFilter(null)} aria-label="Clear status filter"><X size={12} /></button>
              </span>
            )}
            {search && (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-medium">
                Search: "{search}"
                <button onClick={() => setSearch("")} aria-label="Clear search"><X size={12} /></button>
              </span>
            )}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-gray-50 border-b">
              <tr>
                <th className="p-4">Transaction ID</th>
                <th className="p-4">Store</th>
                <th className="p-4">Item</th>
                <th className="p-4">Quantity</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4 text-right">Manage</th>
              </tr>
            </thead>
            <tbody>
              {loading && filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">Loading transactions...</td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">No transactions match your search or filter.</td>
                </tr>
              ) : (
                filtered.map((txn) => (
                  <tr key={txn.id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-medium">{txn.id}</td>
                    <td className="p-4 font-mono text-blue-600">{txn.store}</td>
                    <td className="p-4 font-bold">{txn.item}</td>
                    <td className="p-4 text-gray-600 font-bold">{txn.quantity}</td>
                    <td className="p-4">
                      <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(txn.status)}`}>
                        {txn.status}
                      </span>
                    </td>
                    <td className="p-4 text-xs font-mono">{txn.date}</td>
                    <td className="p-4 text-right">
                      <button onClick={() => setManageTxn(txn)} className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 rounded-lg text-xs font-medium inline-flex items-center gap-1.5">
                        <Settings2 size={13} /> Manage
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {manageTxn && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setManageTxn(null)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-gray-800">Manage Transaction</h3>
                <p className="text-sm font-mono text-gray-500">{manageTxn.id}</p>
              </div>
              <button onClick={() => setManageTxn(null)} className="text-gray-400 hover:text-gray-600" aria-label="Close">
                <X size={20} />
              </button>
            </div>
            <div className="p-5 space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Store</span><span className="font-medium text-gray-800 font-mono">{manageTxn.store}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Item</span><span className="font-medium text-gray-800 font-bold">{manageTxn.item}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Quantity</span><span className="font-medium text-gray-800 font-bold">{manageTxn.quantity}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Date</span><span className="font-medium text-gray-800 font-mono">{manageTxn.date}</span></div>
              <div className="flex justify-between items-center"><span className="text-gray-500">Current Status</span>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${getStatusStyle(manageTxn.status)}`}>{manageTxn.status}</span>
              </div>
            </div>
            <div className="p-5 border-t">
              <p className="text-xs font-medium text-gray-500 mb-2">Update status</p>
              <div className="flex gap-2 mb-4">
                {["Pending", "Completed", "Cancelled"].map((s) => (
                  <button key={s} disabled={manageTxn.status === s} onClick={() => handleUpdateStatus(manageTxn.id, s)}
                    className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium border ${manageTxn.status === s ? "opacity-40 cursor-not-allowed border-gray-200 bg-gray-50" : "border-gray-200 hover:bg-gray-50"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <button onClick={() => handleDeleteTransaction(manageTxn.id)} className="w-full px-3 py-2 rounded-lg text-sm font-medium bg-red-50 text-red-600 hover:bg-red-100 flex items-center justify-center gap-2">
                <Trash2 size={14} /> Delete transaction
              </button>
            </div>
          </div>
        </div>
      )}

      {showMonitor && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4" onClick={() => setShowMonitor(false)}>
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[85vh] overflow-hidden flex flex-col animate-fadeIn" onClick={(e) => e.stopPropagation()}>
            <div className="p-5 border-b bg-gradient-to-r from-blue-700 to-[#111c3a] text-white flex items-center justify-between shrink-0">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Bell size={18} className="text-blue-300 animate-pulse" />
                  Approval Notification Center
                </h3>
                <p className="text-xs text-blue-200 mt-1 font-medium">History of approvals and indent notifications</p>
              </div>
              <button onClick={() => setShowMonitor(false)} className="text-white/70 hover:text-white p-1 hover:bg-white/10 rounded-lg transition" aria-label="Close">
                <X size={20} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 bg-slate-50/50">
              {notifications.length === 0 ? (
                <div className="text-center py-16 text-slate-400">
                  <Bell className="w-12 h-12 text-slate-200 mx-auto mb-3" />
                  <p className="text-sm font-semibold">No notifications available.</p>
                  <p className="text-xs mt-1">When someone approves your indent or sends a notification, it will appear here.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notif) => (
                    <div key={notif.id || Math.random()} className="bg-white p-4 rounded-xl shadow-xs border-l-4 border-blue-500 text-sm">
                      <div className="flex justify-between items-start gap-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-1.5 mb-1.5">
                            <span className="font-bold text-slate-800">From:</span>
                            <span className="font-mono text-blue-700 bg-blue-50 px-2 py-0.5 rounded text-xs">{notif.senderId}</span>
                          </div>
                          <p className="text-slate-700 leading-relaxed font-medium">{notif.message}</p>
                          <span className="text-[10px] text-slate-400 block mt-2 font-mono">
                            {notif.timestamp ? new Date(notif.timestamp).toLocaleString() : "Unknown date"}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="p-4 border-t bg-white flex justify-end shrink-0">
              <button onClick={() => setShowMonitor(false)} className="px-4 py-2 border border-slate-200 hover:bg-slate-50 font-bold text-slate-600 rounded-lg text-sm transition">
                Close Center
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default StoreTransactions;