import { useState } from "react";
import {
  ShieldCheck, Plus, Search, Check, Save, Users, Trash2, X, AlertTriangle,
} from "lucide-react";

// ── Mock role + permission data ─────────────────────────────────────────────
const PERMISSION_MODULES = [
  { key: "storeTransactions", label: "Store Transactions" },
  { key: "planning",          label: "Planning"            },
  { key: "mis",               label: "MIS Reports"         },
  { key: "generalSD",         label: "General S.D."        },
  { key: "sdRevision",        label: "SD Revision"         },
  { key: "userManagement",    label: "User Management"     },
];

const ACTIONS = ["view", "create", "edit", "approve"];

const INITIAL_ROLES = [
  {
    id: "r1", name: "Store Clerk", users: 84,
    permissions: {
      storeTransactions: { view: true, create: true,  edit: false, approve: false },
      planning:          { view: true, create: false, edit: false, approve: false },
      mis:               { view: false, create: false, edit: false, approve: false },
      generalSD:         { view: true, create: true,  edit: true,  approve: false },
      sdRevision:        { view: true, create: true,  edit: false, approve: false },
      userManagement:    { view: false, create: false, edit: false, approve: false },
    },
  },
  {
    id: "r2", name: "Divisional Officer", users: 22,
    permissions: {
      storeTransactions: { view: true, create: true,  edit: true,  approve: true  },
      planning:          { view: true, create: true,  edit: true,  approve: false },
      mis:               { view: true, create: false, edit: false, approve: false },
      generalSD:         { view: true, create: true,  edit: true,  approve: true  },
      sdRevision:        { view: true, create: true,  edit: true,  approve: true  },
      userManagement:    { view: true, create: false, edit: false, approve: false },
    },
  },
  {
    id: "r3", name: "MIS Analyst", users: 6,
    permissions: {
      storeTransactions: { view: true, create: false, edit: false, approve: false },
      planning:          { view: true, create: false, edit: false, approve: false },
      mis:               { view: true, create: true,  edit: true,  approve: false },
      generalSD:         { view: true, create: false, edit: false, approve: false },
      sdRevision:        { view: true, create: false, edit: false, approve: false },
      userManagement:    { view: false, create: false, edit: false, approve: false },
    },
  },
  {
    id: "r4", name: "System Administrator", users: 3,
    permissions: PERMISSION_MODULES.reduce((acc, m) => {
      acc[m.key] = { view: true, create: true, edit: true, approve: true };
      return acc;
    }, {}),
  },
];

const emptyPermissions = () => PERMISSION_MODULES.reduce((acc, m) => {
  acc[m.key] = { view: false, create: false, edit: false, approve: false };
  return acc;
}, {});

const RoleConfiguration = () => {
  const [roles, setRoles] = useState(INITIAL_ROLES);
  const [selectedRoleId, setSelectedRoleId] = useState(INITIAL_ROLES[0].id);
  const [searchTerm, setSearchTerm] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState("");
  const [showNewRoleModal, setShowNewRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState("");
  const [deleteTarget, setDeleteTarget] = useState(null);

  const selectedRole = roles.find(r => r.id === selectedRoleId);
  const filteredRoles = roles.filter(r => r.name.toLowerCase().includes(searchTerm.toLowerCase()));

  const flashToast = (msg) => { setToast(msg); setTimeout(() => setToast(""), 2800); };

  const togglePermission = (moduleKey, action) => {
    setRoles(prev => prev.map(r => {
      if (r.id !== selectedRoleId) return r;
      return {
        ...r,
        permissions: {
          ...r.permissions,
          [moduleKey]: { ...r.permissions[moduleKey], [action]: !r.permissions[moduleKey][action] },
        },
      };
    }));
    setDirty(true);
  };

  const handleSave = () => {
    setDirty(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const openNewRoleModal = () => { setNewRoleName(""); setShowNewRoleModal(true); };
  const closeNewRoleModal = () => setShowNewRoleModal(false);

  const createRole = () => {
    const trimmed = newRoleName.trim();
    if (!trimmed) return;
    const newRole = {
      id: `r${Date.now()}`,
      name: trimmed,
      users: 0,
      permissions: emptyPermissions(),
    };
    setRoles(prev => [...prev, newRole]);
    setSelectedRoleId(newRole.id);
    setDirty(false);
    setShowNewRoleModal(false);
    flashToast(`Role "${trimmed}" was created. Configure its permissions below.`);
  };

  const requestDelete = () => setDeleteTarget(selectedRole);
  const cancelDelete = () => setDeleteTarget(null);

  const confirmDelete = () => {
    const target = deleteTarget;
    setRoles(prev => {
      const next = prev.filter(r => r.id !== target.id);
      if (selectedRoleId === target.id && next.length > 0) {
        setSelectedRoleId(next[0].id);
      }
      return next;
    });
    setDeleteTarget(null);
    setDirty(false);
    flashToast(`Role "${target.name}" was deleted.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Role Configuration</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Define roles and control which modules and actions each role can access</p>
        </div>
        <button type="button" onClick={openNewRoleModal} className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm">
          <Plus className="w-4 h-4" />
          New Role
        </button>
      </div>

      {toast && (
        <div className="bg-blue-50 border border-blue-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <Check className="w-5 h-5 text-blue-600 shrink-0" />
          <p className="text-sm text-blue-800 font-semibold">{toast}</p>
        </div>
      )}

      {saved && (
        <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-semibold">Permissions updated for {selectedRole.name}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Role list */}
        <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-4 flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Roles</h2>
          </div>
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input type="text" placeholder="Search roles..." value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
            </div>
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto">
            {filteredRoles.map(role => (
              <button
                key={role.id}
                type="button"
                onClick={() => { setSelectedRoleId(role.id); setDirty(false); }}
                className={`w-full text-left px-6 py-3.5 flex items-center justify-between transition ${
                  selectedRoleId === role.id ? "bg-blue-50/60 border-r-2 border-blue-600" : "hover:bg-slate-50/50"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selectedRoleId === role.id ? "bg-blue-600" : "bg-slate-100"}`}>
                    <ShieldCheck className={`w-4 h-4 ${selectedRoleId === role.id ? "text-white" : "text-slate-400"}`} />
                  </div>
                  <div>
                    <p className={`text-xs font-bold ${selectedRoleId === role.id ? "text-blue-700" : "text-slate-800"}`}>{role.name}</p>
                    <div className="flex items-center gap-1 text-[10px] text-slate-400 font-semibold mt-0.5">
                      <Users className="w-3 h-3" />
                      {role.users} users
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Permission matrix */}
        <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-8 flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Permission Matrix</h2>
              <p className="text-[11px] text-slate-400 font-medium mt-0.5">Editing access for <span className="font-bold text-slate-600">{selectedRole.name}</span></p>
            </div>
            {selectedRole.name !== "System Administrator" && (
              <button type="button" onClick={requestDelete} className="inline-flex items-center gap-1.5 text-rose-500 hover:bg-rose-50 px-3 py-1.5 rounded-lg text-xs font-bold transition">
                <Trash2 className="w-3.5 h-3.5" />
                Delete Role
              </button>
            )}
          </div>

          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                  <th className="px-6 py-3.5">Module</th>
                  {ACTIONS.map(action => (
                    <th key={action} className="px-4 py-3.5 text-center capitalize">{action}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                {PERMISSION_MODULES.map(mod => (
                  <tr key={mod.key} className="hover:bg-slate-50/30 transition">
                    <td className="px-6 py-3.5 font-semibold text-slate-800 border-r border-slate-100">{mod.label}</td>
                    {ACTIONS.map(action => {
                      const checked = selectedRole.permissions[mod.key]?.[action] ?? false;
                      const isAdmin = selectedRole.name === "System Administrator";
                      return (
                        <td key={action} className="px-4 py-3.5 text-center">
                          <button
                            type="button"
                            disabled={isAdmin}
                            onClick={() => togglePermission(mod.key, action)}
                            className={`w-5 h-5 rounded-md border-2 inline-flex items-center justify-center transition ${
                              checked
                                ? "bg-blue-600 border-blue-600"
                                : "bg-white border-slate-250 hover:border-slate-350"
                            } ${isAdmin ? "opacity-60 cursor-not-allowed" : "cursor-pointer"}`}
                          >
                            {checked && <Check className="w-3 h-3 text-white" strokeWidth={3} />}
                          </button>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-medium">
              {selectedRole.name === "System Administrator" ? "Administrator permissions cannot be modified" : dirty ? "Unsaved changes" : "All changes saved"}
            </span>
            <button
              type="button"
              disabled={!dirty}
              onClick={handleSave}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2 rounded-lg transition shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              Save Permissions
            </button>
          </div>
        </section>
      </div>

      {/* New Role modal */}
      {showNewRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={closeNewRoleModal} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <ShieldCheck className="w-4.5 h-4.5 text-blue-600" />
                Create New Role
              </h3>
              <button onClick={closeNewRoleModal} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5">
              <label className="text-xs font-bold text-slate-500 mb-1.5 block">Role Name</label>
              <input
                type="text"
                autoFocus
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") createRole(); }}
                placeholder="e.g. Inventory Auditor"
                className="w-full px-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
              />
              <p className="text-[11px] text-slate-400 font-medium mt-2">All permissions start unchecked — assign access after creating the role.</p>
            </div>
            <div className="p-5 pt-0 flex gap-2.5">
              <button onClick={closeNewRoleModal} className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold py-2.5 rounded-lg transition">
                Cancel
              </button>
              <button
                onClick={createRole}
                disabled={!newRoleName.trim()}
                className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold py-2.5 rounded-lg transition shadow-sm"
              >
                Create Role
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Role confirmation modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={cancelDelete} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm flex items-center gap-2">
                <AlertTriangle className="w-4.5 h-4.5 text-rose-500" />
                Delete Role
              </h3>
              <button onClick={cancelDelete} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs text-slate-600 leading-relaxed">
              Deleting <span className="font-bold text-slate-800">{deleteTarget.name}</span> will permanently remove this role and its permission matrix.
              {deleteTarget.users > 0 && (
                <> <span className="font-bold text-rose-600">{deleteTarget.users} user{deleteTarget.users === 1 ? "" : "s"}</span> currently hold this role and will need to be reassigned.</>
              )}
              {" "}This action cannot be undone.
            </div>
            <div className="p-5 pt-0 flex gap-2.5">
              <button onClick={cancelDelete} className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold py-2.5 rounded-lg transition">
                Cancel
              </button>
              <button onClick={confirmDelete} className="flex-1 bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold py-2.5 rounded-lg transition shadow-sm">
                Delete Role
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoleConfiguration;