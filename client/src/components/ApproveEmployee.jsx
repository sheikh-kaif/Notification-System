import { useState } from "react";
import {
  UserCheck, Search, CheckCircle2, XCircle, Clock, Phone,
  Mail, Building2, Calendar, X,
} from "lucide-react";

// ── Mock pending employee registrations ─────────────────────────────────────
const INITIAL_PENDING = [
  { id: "e1", applicantId: "EMP-2026-0142", designation: "Store Clerk",        store: "AMARPUR RD BLOCK STORE",        phone: "+91 94360 22118", email: "applicant.0142@scms.tr.gov.in", appliedOn: "2026-06-15" },
  { id: "e2", applicantId: "EMP-2026-0141", designation: "Divisional Officer", store: "KHOWAI DIVISIONAL STORE",       phone: "+91 98630 44907", email: "applicant.0141@scms.tr.gov.in", appliedOn: "2026-06-14" },
  { id: "e3", applicantId: "EMP-2026-0140", designation: "Store Clerk",        store: "WEST TRIPURA DIVISIONAL STORE", phone: "+91 87092 31104", email: "applicant.0140@scms.tr.gov.in", appliedOn: "2026-06-14" },
  { id: "e4", applicantId: "EMP-2026-0139", designation: "MIS Analyst",        store: "Head Office",                   phone: "+91 96123 50871", email: "applicant.0139@scms.tr.gov.in", appliedOn: "2026-06-12" },
  { id: "e5", applicantId: "EMP-2026-0138", designation: "Store Clerk",        store: "SABROOM RD BLOCK STORE",        phone: "+91 90854 17730", email: "applicant.0138@scms.tr.gov.in", appliedOn: "2026-06-11" },
];

const REVIEWED_HISTORY = [
  { id: "h1", applicantId: "EMP-2026-0135", designation: "Store Clerk",        store: "TELIAMURA RD BLOCK STORE", decision: "approved", decidedOn: "2026-06-13", decidedBy: "Divisional Officer" },
  { id: "h2", applicantId: "EMP-2026-0131", designation: "Store Clerk",        store: "AMBASSA DIVISIONAL STORE", decision: "rejected", decidedOn: "2026-06-10", decidedBy: "System Administrator" },
  { id: "h3", applicantId: "EMP-2026-0128", designation: "Divisional Officer", store: "DHALAI DIVISIONAL STORE",  decision: "approved", decidedOn: "2026-06-08", decidedBy: "System Administrator" },
];

const ApproveEmployee = () => {
  const [pending, setPending] = useState(INITIAL_PENDING);
  const [history, setHistory] = useState(REVIEWED_HISTORY);
  const [searchTerm, setSearchTerm] = useState("");
  const [confirmAction, setConfirmAction] = useState(null); // { employee, action }
  const [toast, setToast] = useState("");

  const filteredPending = pending.filter(e =>
    e.applicantId.toLowerCase().includes(searchTerm.toLowerCase()) || e.store.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDecision = (employee, action) => {
    setPending(prev => prev.filter(e => e.id !== employee.id));
    setHistory(prev => [{
      id: employee.id, applicantId: employee.applicantId, designation: employee.designation, store: employee.store,
      decision: action, decidedOn: new Date().toISOString().slice(0, 10), decidedBy: "You",
    }, ...prev]);
    setConfirmAction(null);
    setToast(action === "approved" ? `${employee.applicantId} has been approved` : `${employee.applicantId} has been rejected`);
    setTimeout(() => setToast(""), 3000);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">Approve Employee</h1>
          <p className="text-xs text-slate-500 mt-1 font-medium">Review and decide on pending employee registration requests</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 px-4 py-2 rounded-xl flex items-center gap-2">
          <Clock className="w-4 h-4 text-amber-600" />
          <span className="text-xs font-bold text-amber-700">{pending.length} awaiting review</span>
        </div>
      </div>

      {toast && (
        <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <p className="text-sm text-emerald-800 font-semibold">{toast}</p>
        </div>
      )}

      {/* Pending queue */}
      <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
          <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Pending Requests</h2>
        </div>
        <div className="p-4 border-b border-slate-100 bg-slate-50/50">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
            <input type="text" placeholder="Search by Applicant ID or store..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
          </div>
        </div>

        <div className="divide-y divide-slate-100">
          {filteredPending.length === 0 ? (
            <div className="px-6 py-12 text-center text-slate-400 font-medium text-xs">
              {pending.length === 0 ? "No pending requests — the queue is clear" : "No requests match your search"}
            </div>
          ) : filteredPending.map(emp => (
            <div key={emp.id} className="px-6 py-4 flex items-center justify-between flex-wrap gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-10 h-10 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0">
                  <UserCheck className="w-5 h-5 text-slate-400" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-sm font-bold text-slate-800 font-mono">{emp.applicantId}</span>
                    <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-full">{emp.designation}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1.5 text-[11px] text-slate-500 font-medium flex-wrap">
                    <span className="flex items-center gap-1"><Building2 className="w-3 h-3" />{emp.store}</span>
                    <span className="flex items-center gap-1"><Mail className="w-3 h-3" />{emp.email}</span>
                    <span className="flex items-center gap-1"><Phone className="w-3 h-3" />{emp.phone}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />Applied {emp.appliedOn}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setConfirmAction({ employee: emp, action: "rejected" })}
                  className="inline-flex items-center gap-1.5 bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 text-xs font-bold px-3.5 py-2 rounded-lg transition"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Reject
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction({ employee: emp, action: "approved" })}
                  className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3.5 py-2 rounded-lg transition shadow-sm"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Approve
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Reviewed history */}
      <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden">
        <div className="border-b border-slate-100 px-6 py-4">
          <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Recently Reviewed</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                <th className="px-6 py-3.5">Applicant ID</th>
                <th className="px-6 py-3.5">Designation</th>
                <th className="px-6 py-3.5">Store</th>
                <th className="px-6 py-3.5">Decision</th>
                <th className="px-6 py-3.5">Decided By</th>
                <th className="px-6 py-3.5">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
              {history.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-12 text-center text-slate-400 font-medium">No review history yet</td></tr>
              ) : history.map(h => (
                <tr key={h.id} className="hover:bg-slate-50/30 transition">
                  <td className="px-6 py-3 font-semibold text-slate-800 font-mono border-r border-slate-100">{h.applicantId}</td>
                  <td className="px-6 py-3 text-slate-500 border-r border-slate-100">{h.designation}</td>
                  <td className="px-6 py-3 text-slate-500 border-r border-slate-100">{h.store}</td>
                  <td className="px-6 py-3 border-r border-slate-100">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                      h.decision === "approved" ? "bg-emerald-100 text-emerald-700" : "bg-rose-100 text-rose-700"
                    }`}>
                      {h.decision === "approved" ? <CheckCircle2 className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                      {h.decision === "approved" ? "Approved" : "Rejected"}
                    </span>
                  </td>
                  <td className="px-6 py-3 text-slate-500 border-r border-slate-100">{h.decidedBy}</td>
                  <td className="px-6 py-3 text-slate-500 font-mono">{h.decidedOn}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirmation modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => setConfirmAction(null)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
            <div className="p-5 flex items-center justify-between border-b border-slate-100">
              <h3 className="font-extrabold text-slate-900 text-sm">
                {confirmAction.action === "approved" ? "Approve Employee" : "Reject Employee"}
              </h3>
              <button onClick={() => setConfirmAction(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100 transition">
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 text-xs text-slate-600 leading-relaxed">
              {confirmAction.action === "approved" ? (
                <>Confirm approval for applicant <span className="font-bold text-slate-800 font-mono">{confirmAction.employee.applicantId}</span> as <span className="font-bold text-slate-800">{confirmAction.employee.designation}</span> at {confirmAction.employee.store}. Access will be granted immediately upon confirmation.</>
              ) : (
                <>Confirm rejection of registration request <span className="font-bold text-slate-800 font-mono">{confirmAction.employee.applicantId}</span>. This action cannot be undone.</>
              )}
            </div>
            <div className="p-5 pt-0 flex gap-2.5">
              <button onClick={() => setConfirmAction(null)} className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-bold py-2.5 rounded-lg transition">
                Cancel
              </button>
              <button
                onClick={() => handleDecision(confirmAction.employee, confirmAction.action)}
                className={`flex-1 text-white text-xs font-bold py-2.5 rounded-lg transition shadow-sm ${
                  confirmAction.action === "approved" ? "bg-emerald-600 hover:bg-emerald-700" : "bg-rose-600 hover:bg-rose-700"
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

export default ApproveEmployee;