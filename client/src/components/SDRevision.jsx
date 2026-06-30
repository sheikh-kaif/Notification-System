import { useState } from "react";
import {
  Search, ChevronDown, ChevronUp, GitBranch, ArrowRight,
  CheckCircle2, Clock, FileEdit, User,
} from "lucide-react";

// ── Mock revision data ──────────────────────────────────────────────────────
const REVISION_RECORDS = [
  {
    id: "SD/2026/0410", store: "KHOWAI DIVISIONAL STORE", currentVersion: 3, status: "under-review",
    history: [
      { version: 1, date: "2026-06-08", actor: "Store Clerk, Khowai",     change: "Initial demand submitted",            itemsBefore: null, itemsAfter: 7  },
      { version: 2, date: "2026-06-10", actor: "Divisional Officer",      change: "Quantity revised on 3 line items",    itemsBefore: 7,    itemsAfter: 9  },
      { version: 3, date: "2026-06-13", actor: "Store Clerk, Khowai",     change: "Added 2 new line items per shortage", itemsBefore: 9,    itemsAfter: 9  },
    ],
  },
  {
    id: "SD/2026/0404", store: "TELIAMURA RD BLOCK STORE", currentVersion: 2, status: "approved",
    history: [
      { version: 1, date: "2026-06-05", actor: "Store Clerk, Teliamura",  change: "Initial demand submitted",            itemsBefore: null, itemsAfter: 12 },
      { version: 2, date: "2026-06-09", actor: "Divisional Officer",      change: "Removed 1 discontinued item",         itemsBefore: 12,   itemsAfter: 14 },
    ],
  },
  {
    id: "SD/2026/0396", store: "AMBASSA RD BLOCK STORE", currentVersion: 4, status: "approved",
    history: [
      { version: 1, date: "2026-05-28", actor: "Store Clerk, Ambassa",    change: "Initial demand submitted",            itemsBefore: null, itemsAfter: 5  },
      { version: 2, date: "2026-05-30", actor: "Divisional Officer",      change: "Quantity revised on 2 line items",    itemsBefore: 5,    itemsAfter: 5  },
      { version: 3, date: "2026-06-02", actor: "Store Clerk, Ambassa",    change: "Added 1 line item",                   itemsBefore: 5,    itemsAfter: 6  },
      { version: 4, date: "2026-06-04", actor: "Divisional Officer",      change: "Final value correction",              itemsBefore: 6,    itemsAfter: 6  },
    ],
  },
  {
    id: "SD/2026/0388", store: "SABROOM RD BLOCK STORE", currentVersion: 2, status: "rejected",
    history: [
      { version: 1, date: "2026-05-20", actor: "Store Clerk, Sabroom",    change: "Initial demand submitted",            itemsBefore: null, itemsAfter: 21 },
      { version: 2, date: "2026-05-24", actor: "Store Clerk, Sabroom",    change: "Resubmitted after rejection notes",   itemsBefore: 21,   itemsAfter: 18 },
    ],
  },
];

const STATUS_META = {
  "under-review": { label: "Under Review", color: "bg-amber-100 text-amber-700",   icon: Clock        },
  approved:        { label: "Approved",     color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  rejected:        { label: "Rejected",     color: "bg-rose-100 text-rose-700",     icon: FileEdit      },
};

const SDRevision = () => {
  const [searchTerm, setSearchTerm] = useState("");
  const [expandedId, setExpandedId] = useState(REVISION_RECORDS[0].id);

  const filtered = REVISION_RECORDS.filter(r =>
    r.store.toLowerCase().includes(searchTerm.toLowerCase()) || r.id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">SD Revision History</h1>
        <p className="text-xs text-slate-500 mt-1 font-medium">Track every amendment made to a Store Demand after its initial submission</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input type="text" placeholder="Search by SD No. or Store..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filtered.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400 font-medium text-xs">No revision records match your search</div>
          ) : filtered.map(record => {
            const meta = STATUS_META[record.status];
            const StatusIcon = meta.icon;
            const isOpen = expandedId === record.id;
            return (
              <div key={record.id}>
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : record.id)}
                  className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50/40 transition text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center shrink-0">
                      <GitBranch className="w-4.5 h-4.5 text-blue-500" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="font-mono font-bold text-blue-600 text-xs">{record.id}</span>
                        <span className="text-[10px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">v{record.currentVersion}</span>
                      </div>
                      <p className="text-xs font-semibold text-slate-700 mt-0.5">{record.store}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${meta.color}`}>
                      <StatusIcon className="w-3 h-3" />
                      {meta.label}
                    </span>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-6 pb-6 pt-1">
                    <div className="ml-4 pl-8 border-l-2 border-slate-150 space-y-5">
                      {record.history.map((h, idx) => (
                        <div key={h.version} className="relative">
                          <span className={`absolute -left-[2.55rem] top-0.5 w-4 h-4 rounded-full border-2 ${idx === record.history.length - 1 ? "bg-blue-600 border-blue-600" : "bg-white border-slate-300"}`} />
                          <div className="bg-slate-50/60 rounded-xl border border-slate-100 p-4">
                            <div className="flex items-center justify-between flex-wrap gap-2">
                              <div className="flex items-center gap-2.5">
                                <span className="text-xs font-extrabold text-slate-800">Version {h.version}</span>
                                <span className="text-[10px] text-slate-400 font-mono">{h.date}</span>
                              </div>
                              <div className="flex items-center gap-1.5 text-[10px] text-slate-500 font-semibold">
                                <User className="w-3 h-3" />
                                {h.actor}
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 mt-2 leading-relaxed">{h.change}</p>
                            {h.itemsBefore !== null && (
                              <div className="flex items-center gap-2 mt-2.5 text-[11px] font-bold">
                                <span className="text-slate-400">{h.itemsBefore} items</span>
                                <ArrowRight className="w-3 h-3 text-slate-300" />
                                <span className="text-slate-700">{h.itemsAfter} items</span>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SDRevision;