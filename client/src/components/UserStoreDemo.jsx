import { useState } from "react";
import {
  Search, MapPin, Check, Save, Users, Building2, User,
} from "lucide-react";

// ── Mock users and assignable stores ────────────────────────────────────────
const ALL_STORES = [
  "AMARPUR RD BLOCK STORE", "AMARPUR DIVISIONAL STORE", "AMBASSA RD BLOCK STORE", "AMBASSA DIVISIONAL STORE",
  "BISHALGARH RD DIVISIONAL STORE", "KHOWAI RD BLOCK STORE", "KHOWAI DIVISIONAL STORE", "TELIAMURA RD BLOCK STORE",
  "WEST TRIPURA DIVISIONAL STORE", "SOUTH TRIPURA DIVISIONAL STORE", "NORTH TRIPURA DIVISIONAL STORE",
  "DHALAI DIVISIONAL STORE", "GOMATI DIVISIONAL STORE", "SABROOM RD BLOCK STORE", "KAKRABAN RD BLOCK STORE",
];

const INITIAL_USERS = [
  { id: "u1", userId: "USR-0142", role: "Store Clerk",        assigned: ["AMARPUR RD BLOCK STORE"] },
  { id: "u2", userId: "USR-0141", role: "Divisional Officer", assigned: ["KHOWAI DIVISIONAL STORE", "KHOWAI RD BLOCK STORE", "TELIAMURA RD BLOCK STORE"] },
  { id: "u3", userId: "USR-0140", role: "Store Clerk",        assigned: ["WEST TRIPURA DIVISIONAL STORE"] },
  { id: "u4", userId: "USR-0139", role: "MIS Analyst",        assigned: [] },
  { id: "u5", userId: "USR-0138", role: "Store Clerk",        assigned: ["SABROOM RD BLOCK STORE"] },
  { id: "u6", userId: "USR-0137", role: "Store Clerk",        assigned: ["TELIAMURA RD BLOCK STORE"] },
  { id: "u7", userId: "USR-0136", role: "Divisional Officer", assigned: ["DHALAI DIVISIONAL STORE", "AMBASSA DIVISIONAL STORE", "AMBASSA RD BLOCK STORE"] },
];

const UserStoreDemo = () => {
  const [users, setUsers] = useState(INITIAL_USERS);
  const [selectedUserId, setSelectedUserId] = useState(INITIAL_USERS[0].id);
  const [userSearch, setUserSearch] = useState("");
  const [storeSearch, setStoreSearch] = useState("");
  const [dirty, setDirty] = useState(false);
  const [saved, setSaved] = useState(false);

  const selectedUser = users.find(u => u.id === selectedUserId);
  const filteredUsers = users.filter(u => u.userId.toLowerCase().includes(userSearch.toLowerCase()));
  const filteredStores = ALL_STORES.filter(s => s.toLowerCase().includes(storeSearch.toLowerCase()));

  const toggleStore = (store) => {
    setUsers(prev => prev.map(u => {
      if (u.id !== selectedUserId) return u;
      const isAssigned = u.assigned.includes(store);
      return { ...u, assigned: isAssigned ? u.assigned.filter(s => s !== store) : [...u.assigned, store] };
    }));
    setDirty(true);
  };

  const handleSave = () => {
    setDirty(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">User Store Demarcation</h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">Assign which stores each user is permitted to operate on</p>
      </div>

      {saved && (
        <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <Check className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-semibold">Store access updated for {selectedUser.userId}</p>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* User list */}
        <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-4 flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Users</h2>
          </div>
          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="relative">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input type="text" placeholder="Search users..." value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
            </div>
          </div>
          <div className="divide-y divide-slate-100 overflow-y-auto">
            {filteredUsers.map(u => (
              <button
                key={u.id}
                type="button"
                onClick={() => { setSelectedUserId(u.id); setDirty(false); setStoreSearch(""); }}
                className={`w-full text-left px-6 py-3.5 flex items-center justify-between transition ${
                  selectedUserId === u.id ? "bg-blue-50/60 border-r-2 border-blue-600" : "hover:bg-slate-50/50"
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${selectedUserId === u.id ? "bg-blue-600" : "bg-slate-100"}`}>
                    <User className={`w-4 h-4 ${selectedUserId === u.id ? "text-white" : "text-slate-400"}`} />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-bold truncate font-mono ${selectedUserId === u.id ? "text-blue-700" : "text-slate-800"}`}>{u.userId}</p>
                    <p className="text-[10px] text-slate-400 font-semibold mt-0.5">{u.role}</p>
                  </div>
                </div>
                <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full shrink-0">{u.assigned.length}</span>
              </button>
            ))}
          </div>
        </section>

        {/* Store assignment */}
        <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-8 flex flex-col">
          <div className="border-b border-slate-100 px-6 py-4">
            <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Assign Stores</h2>
            <p className="text-[11px] text-slate-400 font-medium mt-0.5">
              Editing access for <span className="font-bold text-slate-600 font-mono">{selectedUser.userId}</span> · {selectedUser.assigned.length} of {ALL_STORES.length} stores assigned
            </p>
          </div>

          <div className="p-4 border-b border-slate-100 bg-slate-50/50">
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
              <input type="text" placeholder="Search stores to assign..." value={storeSearch}
                onChange={(e) => setStoreSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
            </div>
          </div>

          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 overflow-y-auto flex-1">
            {filteredStores.length === 0 ? (
              <div className="col-span-full px-6 py-12 text-center text-slate-400 font-medium text-xs">No stores match your search</div>
            ) : filteredStores.map(store => {
              const isAssigned = selectedUser.assigned.includes(store);
              return (
                <button
                  key={store}
                  type="button"
                  onClick={() => toggleStore(store)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-left transition ${
                    isAssigned
                      ? "bg-blue-50/60 border-blue-200 text-blue-800"
                      : "bg-white border-slate-150 text-slate-600 hover:border-slate-250 hover:bg-slate-50/50"
                  }`}
                >
                  <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${isAssigned ? "bg-blue-600" : "bg-slate-100"}`}>
                    {isAssigned ? <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} /> : <Building2 className="w-3.5 h-3.5 text-slate-400" />}
                  </span>
                  <span className="text-xs font-semibold leading-snug">{store}</span>
                </button>
              );
            })}
          </div>

          <div className="p-4 border-t border-slate-100 bg-slate-50/30 flex items-center justify-between">
            <span className="text-[11px] text-slate-400 font-medium">{dirty ? "Unsaved changes" : "All changes saved"}</span>
            <button
              type="button"
              disabled={!dirty}
              onClick={handleSave}
              className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold px-4 py-2 rounded-lg transition shadow-sm"
            >
              <Save className="w-3.5 h-3.5" />
              Save Assignment
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};

export default UserStoreDemo;