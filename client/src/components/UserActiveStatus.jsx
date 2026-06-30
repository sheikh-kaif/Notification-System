import { useState } from "react";
import {
  Search, ToggleLeft, ToggleRight, Mail, Calendar, X, AlertTriangle,
} from "lucide-react";

// ── Mock user account data ──────────────────────────────────────────────────
const INITIAL_USERS = [
  { id: "u1", name: "Bikram",  role: "Store Clerk",        email: "b@scms.tr.gov.in", lastLogin: "2026-06-17", active: true  },
  { id: "u2", name: "Sangita",    role: "Divisional Officer", email: "s@scms.tr.gov.in",     lastLogin: "2026-06-18", active: true  },
  { id: "u3", name: "Arindam",     role: "Store Clerk",        email: "a@scms.tr.gov.in",      lastLogin: "2026-06-16", active: true  },
  { id: "u4", name: "Pritom",   role: "MIS Analyst",        email: "p@scms.tr.gov.in",   lastLogin: "2026-06-10", active: true  },
  { id: "u5", name: "Mousumi",  role: "Store Clerk",        email: "m@scms.tr.gov.in",   lastLogin: "2026-05-29", active: false },
  { id: "u6", name: "Subrata",     role: "Store Clerk",        email: "s@scms.tr.gov.in",      lastLogin: "2026-06-15", active: true  },
  { id: "u7", name: "Joydeep ",  role: "Divisional Officer", email: "j@scms.tr.gov.in",   lastLogin: "2026-06-17", active: true  },
  { id: "u8", name: "Liza",      role: "Store Clerk",        email: "l@scms.tr.gov.in",    lastLogin: "2026-04-02", active: false },
  { id: "u9", name: "Tanmoy",     role: "Store Clerk",        email: "t@scms.tr.gov.in",     lastLogin: "2026-06-14", active: true  },
  { id: "u10", name: "Rina",   role: "Store Clerk",        email: "r@scms.tr.gov.in",  lastLogin: "2026-06-13", active: true  },
];

const UserActiveStatus = () => {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [pendingToggle, setPendingToggle] = useState(null); // user object
  const [toast, setToast] = useState("");

  const filtered = users.filter(u => {
    const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "all" || (statusFilter === "active" ? u.active : !u.active);
    return matchesSearch && matchesStatus;
  });

  const activeCount = users.filter(u => u.active).length;

  const confirmToggle = (user) => setPendingToggle(user);

  const applyToggle = () => {
    setUsers(prev => prev.map(u => u.id === pendingToggle.id ? { ...u, active: !u.active } : u));
    setToast(`${pendingToggle.name} is now ${pendingToggle.active ? "deactivated" : "activated"}`);
    setPendingToggle(null);
    setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">User Active Status</h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">Activate or deactivate user accounts to control system access</p>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <ToggleRight className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-semibold">{toast}</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Users</span>
          <h3 className="text-2xl font-black text-slate-800 mt-1">{users.length}</h3>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Active</span>
          <h3 className="text-2xl font-black text-emerald-600 mt-1">{activeCount}</h3>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200/60 p-5 shadow-xs">
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Deactivated</span>
          <h3 className="text-2xl font-black text-rose-500 mt-1">{users.length - activeCount}</h3>
        </div>
      </div>

      <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">User Accounts</h2>
        </div>

        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-center justify-between bg-slate-50/50">
          <div className="flex gap-1.5 text-xs font-bold">
            {[{ key: "all", label: "All" }, { key: "active", label: "Active" }, { key: "inactive", label: "Deactivated" }].map(f => (
              <button key={f.key} onClick={() => setStatusFilter(f.key)}
                className={`px-3.5 py-1.5 rounded-lg transition border ${
                  statusFilter === f.key ? "bg-blue-600 text-white border-blue-600 shadow-sm" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                }`}>
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input type="text" placeholder="Search by name or email..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                <th className="px-6 py-3.5">User</th>
                <th className="px-6 py-3.5">Role</th>
                <th className="px-6 py-3.5">Email</th>
                <th className="px-6 py-3.5">Last Login</th>
                <th className="px-6 py-3.5 text-center">Status</th>
                <th className="px-6 py-3.5 text-center w-28">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {filtered.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium">No users match your filters</td></tr>
              ) : filtered.map(u => (
                <tr key={u.id} className="hover:bg-slate-50/30 transition">
                  <td className="px-6 py-3 border-r border-slate-100">
                    <div className="flex items-center gap-2.5">
                      <img src={`https://api.dicebear.com/7.x/initials/svg?seed=${u.name}&backgroundColor=${u.active ? "3b82f6" : "94a3b8"}`}
                        alt={u.name} className="w-7 h-7 rounded-lg shrink-0" />
                      <span className="font-semibold text-slate-800">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-3 text-slate-500 border-r border-slate-100">{u.role}</td>
                  <td className="px-6 py-3 text-slate-500 font-mono border-r border-slate-100">{u.email}</td>
                  <td className="px-6 py-3 text-slate-500 font-mono border-r border-slate-100">{u.lastLogin}</td>
                  <td className="px-6 py-3 text-center border-r border-slate-100">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      u.active ? "bg-emerald-100 text-emerald-700" : "bg-slate-150 text-slate-500"
                    }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${u.active ? "bg-emerald-500" : "bg-slate-400"}`} />
                      {u.active ? "Active" : "Deactivated"}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-center">
                    <button type="button" onClick={() => confirmToggle(u)} title={u.active ? "Deactivate user" : "Activate user"}
                      className="p-1 rounded-lg hover:bg-slate-100 transition">
                      {u.active
                        ? <ToggleRight className="w-7 h-7 text-emerald-500" />
                        : <ToggleLeft  className="w-7 h-7 text-slate-300" />}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation modal */}
      {pendingToggle && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setPendingToggle(null)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <AlertTriangle className={`w-4.5 h-4.5 ${pendingToggle.active ? "text-rose-500" : "text-emerald-500"}`} />
                {pendingToggle.active ? "Deactivate User" : "Activate User"}
              </h3>
              <button onClick={() => setPendingToggle(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs text-slate-600 leading-relaxed">
              {pendingToggle.active ? (
                <>Deactivating <span className="font-bold text-slate-800">{pendingToggle.name}</span> will immediately revoke their access to the system. They can be reactivated later.</>
              ) : (
                <>Activating <span className="font-bold text-slate-800">{pendingToggle.name}</span> will restore their access to the system using their existing role and store assignments.</>
              )}
            </div>
            <div className="p-5 pt-0 flex gap-2.5">
              <button onClick={() => setPendingToggle(null)} className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold py-2.5 rounded-lg transition">
                Cancel
              </button>
              <button
                onClick={applyToggle}
                className={`flex-1 text-white text-xs font-bold py-2.5 rounded-lg transition shadow-sm ${
                  pendingToggle.active ? "bg-rose-600 hover:bg-rose-700" : "bg-emerald-600 hover:bg-emerald-700"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserActiveStatus;