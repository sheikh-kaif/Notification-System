import React, { useState, useEffect, useMemo } from "react";
import { useAuth } from "../context/AuthContext";
import socket from "../socket";
import {
  Server, Database, Send, Cpu, CheckCircle2,
  Loader2, Check, Bell, RefreshCw, ClipboardList, ThumbsUp,
  MapPin, Shield, User, Award, Radio, AlertTriangle
} from "lucide-react";

const BACKEND_API = "http://localhost:5000";

// Default options for Item / Medicine Name Dropdown
const MEDICINE_ITEMS = [
  "Select Item...",
  "Amoxicillin 500mg [Antibiotic]",
  "Paracetamol 650mg",
  "Ibuprofen 400mg",
  "Azithromycin 500mg",
  "Vitamin C 500mg",
  "Amoxicillin 250mg [Antibiotic]"
];

const SCMSFlowSimulator = () => {
  const { user, token } = useAuth();
  const [indents, setIndents] = useState([]);
  const [systemUsers, setSystemUsers] = useState([]);
  const [usersMap, setUsersMap] = useState({});
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [inboundNotifications, setInboundNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  // Form State
  const [form, setForm] = useState({ itemName: "", quantity: "1", approverId: "", priority: "Normal" });
  const [submitting, setSubmitting] = useState(false);
  const [approvingId, setApprovingId] = useState(null);

  // Computed Current Session Details based on logged-in user
  const sessionDetails = useMemo(() => {
    const username = user?.username || "guest";
    if (username === "admin") {
      return { storeId: "1", storeLocation: "Central Store", username: "admin", employeeCode: "1001" };
    } else if (username === "store1") {
      return { storeId: "2", storeLocation: "Khar Store", username: "store1", employeeCode: "1002" };
    } else if (username === "store2") {
      return { storeId: "3", storeLocation: "Mumbai Store", username: "store2", employeeCode: "1003" };
    } else {
      return { storeId: "99", storeLocation: "Remote Store", username, employeeCode: "1099" };
    }
  }, [user]);

  // Fetch online sockets and users
  const fetchOnlineUsers = async () => {
    try {
      const res = await fetch(`${BACKEND_API}/api/notification/users/online`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        const data = await res.json();
        setOnlineUsers(data.map(u => u.userId));
      }
    } catch (err) {
      console.error("Failed to fetch online status", err);
    }
  };

  // Fetch system registered users
  const fetchUsers = async () => {
    try {
      const res = await fetch(`${BACKEND_API}/api/users`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        const data = await res.json();
        setSystemUsers(data);
        const mapping = {};
        data.forEach(u => {
          mapping[u.id] = u.username;
        });
        setUsersMap(mapping);
      }
    } catch (err) {
      console.error("Failed to fetch user list", err);
    }
  };

  // Fetch list of indents
  const fetchIndents = async () => {
    setLoading(true);
    try {
      const res = await fetch(`${BACKEND_API}/api/indent/list`, {
        headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}) }
      });
      if (res.ok) {
        const data = await res.json();
        setIndents(data);
      }
    } catch (err) {
      console.error("Failed to fetch indents list", err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load and socket listeners
  useEffect(() => {
    fetchUsers();
    fetchOnlineUsers();
    fetchIndents();

    // Listen to Socket.io events
    socket.on("users-online", (usersList) => {
      setOnlineUsers(usersList);
    });

    socket.on("receive-notification", (data) => {
      // Add inbound notifications targeted to us or if they are relevant
      if (data.type === "INDENT_CREATED") {
        setInboundNotifications(prev => [data, ...prev]);
        setSuccessMsg(`🔔 New inbound indent notification: ${data.message}`);
        setTimeout(() => setSuccessMsg(""), 6000);
      } else if (data.type === "INDENT_APPROVED") {
        setSuccessMsg(`✅ Approved: ${data.message}`);
        setTimeout(() => setSuccessMsg(""), 6000);
      }
      fetchIndents();
    });

    return () => {
      socket.off("users-online");
      socket.off("receive-notification");
    };
  }, [token]);

  // Set default approver once users are fetched
  useEffect(() => {
    if (systemUsers.length > 0 && !form.approverId) {
      // Filter out ourselves, set first available other user as default
      const defaultApprover = systemUsers.find(u => u.username !== user?.username);
      if (defaultApprover) {
        setForm(f => ({ ...f, approverId: defaultApprover.id }));
      }
    }
  }, [systemUsers, user]);

  const handleSubmitIndent = async (e) => {
    e.preventDefault();
    if (!form.itemName || form.itemName === "Select Item..." || !form.quantity || !form.approverId) {
      setErrorMsg("Please fill out all required fields.");
      return;
    }

    setSubmitting(true);
    setErrorMsg("");
    setSuccessMsg("");

    try {
      const res = await fetch(`${BACKEND_API}/api/indent/create`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          itemName: form.itemName,
          quantity: Number(form.quantity),
          approverId: form.approverId,
          priority: form.priority
        })
      });

      if (res.ok) {
        const data = await res.json();
        const targetUsername = usersMap[form.approverId] || form.approverId;
        setSuccessMsg(`✅ Indent for ${form.quantity}x "${form.itemName}" sent to ${targetUsername}.`);
        setForm(f => ({ ...f, itemName: "", quantity: "1", priority: "Normal" }));
        fetchIndents();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || "Failed to create indent");
      }
    } catch (err) {
      setErrorMsg("Failed to connect to backend api.");
    } finally {
      setSubmitting(false);
      setTimeout(() => setSuccessMsg(""), 6000);
    }
  };

  const handleApproveIndent = async (indentId) => {
    setApprovingId(indentId);
    setErrorMsg("");
    
    try {
      const res = await fetch(`${BACKEND_API}/api/indent/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ indentId })
      });

      if (res.ok) {
        setSuccessMsg("✅ Indent approved successfully!");
        // Update local inbounds list state
        setInboundNotifications(prev => 
          prev.map(item => item.indentId === indentId ? { ...item, status: "APPROVED" } : item)
        );
        fetchIndents();
      } else {
        const errData = await res.json();
        setErrorMsg(errData.message || "Failed to approve indent");
      }
    } catch (err) {
      setErrorMsg("Failed to connect to backend api.");
    } finally {
      setApprovingId(null);
      setTimeout(() => setSuccessMsg(""), 6000);
    }
  };

  return (
    <div className="space-y-6 animate-fadeIn text-slate-800 max-w-7xl mx-auto">
      {/* Dynamic animation keyframes */}
      <style dangerouslySetInnerHTML={{__html: `
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .animate-fadeIn {
          animation: fadeIn 0.4s ease-out forwards;
        }
      `}} />

      {/* Title Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/60 pb-4">
        <div>
          <h2 className="text-2xl font-extrabold text-slate-900 tracking-tight">SCMS Supply Chain Indent Portal</h2>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Connected via durable RabbitMQ queues and Socket.io WebSockets.
          </p>
        </div>
      </div>

      {/* Success/Error Alerts */}
      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-3 animate-fadeIn shadow-xs">
          <Bell className="w-5 h-5 text-emerald-600 shrink-0 animate-bounce" />
          <p className="text-xs text-emerald-800 font-bold leading-normal">{successMsg}</p>
        </div>
      )}

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-3 animate-fadeIn shadow-xs">
          <AlertTriangle className="w-5 h-5 text-rose-500 shrink-0" />
          <p className="text-xs text-rose-700 font-bold leading-normal">{errorMsg}</p>
        </div>
      )}

      {/* Dashboard Two-Column Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* LEFT COLUMN: Configuration & Requisitions */}
        <div className="lg:col-span-5 space-y-6">
          
          {/* 1. Current Session Details */}
          <section className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
            <h3 className="font-extrabold text-xs text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Shield className="w-4 h-4 text-blue-500" />
              Current Session Details
            </h3>
            <div className="space-y-2 text-xs font-semibold">
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Store ID</span>
                <span className="text-slate-800">{sessionDetails.storeId}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Store Location</span>
                <span className="text-slate-800">{sessionDetails.storeLocation}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-50">
                <span className="text-slate-400">Username</span>
                <span className="text-blue-600 font-bold">{sessionDetails.username}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Employee Code</span>
                <span className="text-slate-800">{sessionDetails.employeeCode}</span>
              </div>
            </div>
          </section>

          {/* 2. Raise Stock Requisition Indent */}
          <section className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3 mb-4">
              <Cpu className="w-5 h-5 text-blue-600" />
              <h3 className="font-extrabold text-sm text-slate-900">Raise Stock Requisition Indent</h3>
            </div>

            <form onSubmit={handleSubmitIndent} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Item / Medicine Name</label>
                <select
                  value={form.itemName}
                  onChange={(e) => setForm({ ...form, itemName: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3 py-2.5 text-xs border border-slate-200 bg-white rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
                >
                  {MEDICINE_ITEMS.map((item) => (
                    <option key={item} value={item === "Select Item..." ? "" : item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Quantity</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1.5">Priority Status</label>
                  <select
                    value={form.priority}
                    onChange={(e) => setForm({ ...form, priority: e.target.value })}
                    disabled={submitting}
                    className="w-full px-3 py-2.5 text-xs border border-slate-200 bg-white rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
                  >
                    <option value="Normal">Normal</option>
                    <option value="High">High</option>
                    <option value="Critical">Critical</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1.5">Send to Specific User</label>
                <select
                  value={form.approverId}
                  onChange={(e) => setForm({ ...form, approverId: e.target.value })}
                  disabled={submitting}
                  className="w-full px-3 py-2.5 text-xs border border-slate-200 bg-white rounded-xl text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
                >
                  {systemUsers.map(u => (
                    <option key={u.id} value={u.id}>
                      {u.username} ({u.username === "admin" ? "Central Store Admin" : "Store User"})
                    </option>
                  ))}
                  {systemUsers.length === 0 && <option value="">No registered users found</option>}
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting || !form.itemName}
                className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold py-3 px-4 rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-600/20 cursor-pointer"
              >
                {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                <span>Send Indent Order</span>
              </button>
            </form>
          </section>

          {/* 3. Online Staff / Stores */}
          <section className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
            <h3 className="font-extrabold text-xs text-slate-400 uppercase tracking-wider mb-4 flex items-center gap-1.5">
              <Radio className="w-4 h-4 text-emerald-500 animate-pulse" />
              Online Staff / Stores
            </h3>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {systemUsers.map((u) => {
                const isOnline = onlineUsers.includes(u.id);
                return (
                  <div key={u.id} className="flex items-center justify-between p-2 hover:bg-slate-50/50 rounded-lg text-xs font-semibold transition">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${isOnline ? "bg-emerald-500 animate-pulse" : "bg-slate-300"}`} />
                      <span className="text-slate-800">{u.username} ({u.username === "admin" ? "Central Store Admin" : "Store Operator"})</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">10.183.0.184</span>
                  </div>
                );
              })}
              {systemUsers.length === 0 && <p className="text-slate-400 text-xs italic">No users available.</p>}
            </div>
          </section>

        </div>

        {/* RIGHT COLUMN: Real-Time Notifications & Operations Logs */}
        <div className="lg:col-span-7 space-y-6">
          
          {/* 1. My Inbound Indents (Real-Time Live Feed) */}
          <section className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs flex flex-col min-h-[300px]">
            <div className="border-b border-slate-100 pb-3 mb-4 flex items-center justify-between">
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-1.5">
                <Bell className="w-4 h-4 text-blue-500 animate-pulse" />
                My Inbound Indents (Real-Time)
              </h3>
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">
                Connected
              </span>
            </div>

            <div className="flex-1 space-y-3 max-h-[350px] overflow-y-auto pr-1">
              {inboundNotifications.filter(notif => notif.status !== "APPROVED").length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full py-16 text-slate-400 text-center">
                  <Database className="w-8 h-8 text-slate-200 mb-2" />
                  <p className="text-xs font-semibold">Waiting for real-time indents...</p>
                </div>
              ) : (
                inboundNotifications
                  .filter(notif => notif.status !== "APPROVED")
                  .map((notif) => (
                    <div
                      key={notif.indentId}
                      className="p-4 rounded-xl border border-amber-250 bg-amber-50/40 border-l-4 border-l-amber-500 text-xs animate-fadeIn flex justify-between items-start gap-4"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-extrabold text-slate-900">
                            New Indent from {usersMap[notif.requestedBy] || notif.requestedBy}
                          </span>
                          <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            notif.priority === "Critical" ? "bg-rose-100 text-rose-700" :
                            notif.priority === "High" ? "bg-amber-100 text-amber-700" :
                            "bg-blue-100 text-blue-700"
                          }`}>
                            {notif.priority || "Normal"}
                          </span>
                        </div>
                        <p className="text-slate-650 leading-relaxed font-semibold">
                          Requisition raised for {notif.quantity} units of [{notif.itemName}] (Priority: {notif.priority || "Normal"}).
                        </p>
                        <span className="text-[10px] text-slate-400 block font-mono">{new Date(notif.timestamp).toLocaleTimeString()}</span>
                      </div>
                      
                      <button
                        onClick={() => handleApproveIndent(notif.indentId)}
                        disabled={approvingId === notif.indentId}
                        className="bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3.5 py-2 rounded-xl text-xs font-bold transition shrink-0 shadow-xs flex items-center gap-1 cursor-pointer"
                      >
                        {approvingId === notif.indentId ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ThumbsUp className="w-3.5 h-3.5" />
                        )}
                        <span>Approve</span>
                      </button>
                    </div>
                  ))
              )}
            </div>
          </section>

          {/* 2. Consolidated Indent Operations Log */}
          <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs flex flex-col overflow-hidden">
            <div className="border-b border-slate-100 px-5 py-4 flex items-center justify-between">
              <h3 className="font-extrabold text-sm tracking-wide text-slate-900 flex items-center gap-2">
                <ClipboardList className="w-4 h-4 text-slate-500" />
                Indent Operations Log
              </h3>
              <button
                onClick={fetchIndents}
                disabled={loading}
                className="text-xs font-bold text-slate-500 hover:text-slate-700 transition flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                <span>Sync</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50/70 text-slate-550 text-[10px] uppercase font-bold border-b border-slate-150">
                    <th className="px-5 py-3">Item Name</th>
                    <th className="px-5 py-3 text-center">Qty</th>
                    <th className="px-5 py-3">Requested By</th>
                    <th className="px-5 py-3">Approver</th>
                    <th className="px-5 py-3">Priority</th>
                    <th className="px-5 py-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs text-slate-700 font-semibold">
                  {loading && indents.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-8 text-center text-slate-400">
                        <Loader2 className="w-4 h-4 animate-spin mx-auto mb-2" />
                        Syncing...
                      </td>
                    </tr>
                  ) : indents.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-8 text-center text-slate-400 italic">
                        No records logged.
                      </td>
                    </tr>
                  ) : (
                    indents.map((row) => (
                      <tr key={row.id} className="hover:bg-slate-50/20 transition">
                        <td className="px-5 py-3.5 font-extrabold text-slate-800">{row.itemName}</td>
                        <td className="px-5 py-3.5 text-center font-bold text-slate-750">{row.quantity}</td>
                        <td className="px-5 py-3.5 font-mono text-slate-500">{usersMap[row.requestedBy] || row.requestedBy}</td>
                        <td className="px-5 py-3.5 font-mono text-blue-600 font-bold">{usersMap[row.approverId] || row.approverId}</td>
                        <td className="px-5 py-3.5">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                            row.priority === "Critical" ? "bg-rose-100 text-rose-700" :
                            row.priority === "High" ? "bg-amber-100 text-amber-700" :
                            "bg-blue-100 text-blue-700"
                          }`}>
                            {row.priority || "Normal"}
                          </span>
                        </td>
                        <td className="px-5 py-3.5 text-center">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-wide uppercase ${
                            row.status === "PENDING" ? "bg-amber-100 text-amber-700" : "bg-emerald-100 text-emerald-700"
                          }`}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

        </div>

      </div>
    </div>
  );
};

export default SCMSFlowSimulator;