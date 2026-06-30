import StoreConfiguration from "./StoreConfiguration";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import socket from "../socket";
import StoreTransactions from "./StoreTransactions";
import Planning from "./Planning";
import MIS from "./MIS";
import GeneralSD from "./GeneralSD";
import RoleConfiguration from "./RoleConfiguration";
import ApproveEmployee from "./ApproveEmployee";
import UserStoreDemo from "./UserStoreDemo";
import UserActiveStatus from "./UserActiveStatus";
import SDRevision from "./SDRevision";
import SCMSFlowSimulator from "./SCMSFlowSimulator";
import {
  Bell, Menu, X, Send, Settings, LogOut, Search, Check,
  AlertTriangle, FileText, CreditCard, Package, Folder,
  FolderOpen, ChevronDown, ChevronRight, Eye, Trash2,
  Copy, FileSpreadsheet, FileDown, Printer, Sparkles,
  Plus, Loader2, ClipboardList, ThumbsUp, RefreshCw, XCircle,
} from "lucide-react";

// ── SCMS Application API (Port 8080, per architecture flow) ───────────────
// Swap this for your real env var, e.g. import.meta.env.VITE_SCMS_API_BASE_URL
// NOTE: "scms" is a Docker service name and only resolves *inside* the Docker network.
// The browser running your React app needs a host it can actually reach —
// use localhost when both apps run on your machine, or your real domain in production.
const SCMS_API_BASE_URL = "http://localhost:5000";

const Dashboard = () => {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();

  // ── FIX: separate view state from pagination ───────────────────────────────
  const [currentView, setCurrentView] = useState("dashboard"); // "dashboard" | "storeConfiguration"
  // Set true right before navigating to scmsFlow after a successful create,
  // so SCMSFlowSimulator knows to show its own one-time confirmation banner
  // (the dashboard's own success toast is skipped on this path).
  const [justCreatedIndent, setJustCreatedIndent] = useState(false);

  // Sidebar state
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [adminMenuExpanded, setAdminMenuExpanded] = useState(true);

  // Notification Drawer state
  const [notificationDrawerOpen, setNotificationDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState("inbox");
  const [filterType, setFilterType] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  // Socket & Notifications state
  const [userId, setUserId] = useState("");
  const [notifications, setNotifications] = useState([]);
  const [sentNotifications, setSentNotifications] = useState([]);
  const [socketConnected, setSocketConnected] = useState(false);
  const [targetUserId, setTargetUserId] = useState("");
  const [messageText, setMessageText] = useState("");

  // ── Indent module state (List / Approve — SCMS flow) ───────────
  const [indents, setIndents] = useState([]);
  const [indentListLoading, setIndentListLoading] = useState(false);
  const [indentListError, setIndentListError] = useState("");
  const [indentSearchTerm, setIndentSearchTerm] = useState("");
  const [indentStatusFilter, setIndentStatusFilter] = useState("all");

  const [approvingId, setApprovingId] = useState(null);

  // Inactive store detail modal + edit mode
  const [selectedStore, setSelectedStore] = useState(null);
  const [storeEditMode, setStoreEditMode] = useState(false);
  const [storeEditForm, setStoreEditForm] = useState({ store: "", status: "Inactive" });
  const [storeEditSaving, setStoreEditSaving] = useState(false);


  // Store table states — activePage is a NUMBER only now
  const [activeSearchTerm, setActiveSearchTerm] = useState("");
  const [inactiveSearchTerm, setInactiveSearchTerm] = useState("");
  const [activePage, setActivePage] = useState(1);
  const [inactivePage, setInactivePage] = useState(1);
  const [activeSortKey, setActiveSortKey] = useState("store");
  const [activeSortDirection, setActiveSortDirection] = useState("asc");

  const [activeStores] = useState([
    { id: 1,  store: "AMARPUR RD BLOCK STORE",               indent: 61,   issue: 26,  gatepass: 25,  receive: 51  },
    { id: 2,  store: "AMARPUR DIVISIONAL STORE",             indent: 760,  issue: 482, gatepass: 518, receive: 72  },
    { id: 3,  store: "AMBASSA RD BLOCK STORE",               indent: 33,   issue: 10,  gatepass: 18,  receive: 22  },
    { id: 4,  store: "AMBASSA DIVISIONAL STORE",             indent: 512,  issue: 344, gatepass: 384, receive: 95  },
    { id: 5,  store: "BELONIA RD BLOCK STORE",               indent: 1,    issue: 0,   gatepass: 0,   receive: 3   },
    { id: 6,  store: "BHARAT CHANDRA NAGAR RD BLOCK STORE",  indent: 0,    issue: 0,   gatepass: 0,   receive: 17  },
    { id: 7,  store: "BISHALGARH RD DIVISIONAL STORE",       indent: 1150, issue: 830, gatepass: 544, receive: 68  },
    { id: 8,  store: "BOKAFA RD BLOCK STORE",                indent: 30,   issue: 0,   gatepass: 0,   receive: 32  },
    { id: 9,  store: "BOSANAGAR RD BLOCK STORE",             indent: 114,  issue: 84,  gatepass: 95,  receive: 95  },
    { id: 10, store: "CHANDIPUR RD BLOCK STORE",             indent: 275,  issue: 229, gatepass: 218, receive: 67  },
    { id: 11, store: "CHAWMANU DIVISIONAL STORE",            indent: 204,  issue: 115, gatepass: 98,  receive: 43  },
    { id: 12, store: "DHALAI DIVISIONAL STORE",              indent: 405,  issue: 310, gatepass: 295, receive: 80  },
    { id: 13, store: "DUMBUR NAGAR DIVISIONAL STORE",        indent: 180,  issue: 95,  gatepass: 82,  receive: 35  },
    { id: 14, store: "GANDACHERRA DIVISIONAL STORE",         indent: 98,   issue: 45,  gatepass: 41,  receive: 19  },
    { id: 15, store: "GOMATI DIVISIONAL STORE",              indent: 550,  issue: 410, gatepass: 395, receive: 88  },
    { id: 16, store: "JIRANIA RD BLOCK STORE",               indent: 195,  issue: 110, gatepass: 92,  receive: 75  },
    { id: 17, store: "JUMPUI HILLS RD BLOCK STORE",          indent: 42,   issue: 15,  gatepass: 12,  receive: 28  },
    { id: 18, store: "KADAMTALA RD BLOCK STORE",             indent: 135,  issue: 72,  gatepass: 68,  receive: 54  },
    { id: 19, store: "KAKRABAN RD BLOCK STORE",              indent: 89,   issue: 54,  gatepass: 48,  receive: 62  },
    { id: 20, store: "KALYANPUR RD BLOCK STORE",             indent: 110,  issue: 65,  gatepass: 59,  receive: 70  },
    { id: 21, store: "KARBOOK RD BLOCK STORE",               indent: 56,   issue: 22,  gatepass: 19,  receive: 31  },
    { id: 22, store: "KATHALIA RD BLOCK STORE",              indent: 125,  issue: 88,  gatepass: 82,  receive: 94  },
    { id: 23, store: "KHOWAI RD BLOCK STORE",                indent: 230,  issue: 145, gatepass: 132, receive: 85  },
    { id: 24, store: "KHOWAI DIVISIONAL STORE",              indent: 602,  issue: 415, gatepass: 390, receive: 74  },
    { id: 25, store: "KILLA RD BLOCK STORE",                 indent: 38,   issue: 12,  gatepass: 10,  receive: 22  },
    { id: 26, store: "MATABARI RD BLOCK STORE",              indent: 142,  issue: 95,  gatepass: 90,  receive: 115 },
    { id: 27, store: "MUNGIAKAMI DIVISIONAL STORE",          indent: 80,   issue: 35,  gatepass: 30,  receive: 15  },
    { id: 28, store: "NORTH TRIPURA DIVISIONAL STORE",       indent: 890,  issue: 620, gatepass: 590, receive: 110 },
    { id: 29, store: "PADMAPUR RD BLOCK STORE",              indent: 74,   issue: 38,  gatepass: 33,  receive: 48  },
    { id: 30, store: "PANISAGAR RD BLOCK STORE",             indent: 165,  issue: 92,  gatepass: 88,  receive: 76  },
    { id: 31, store: "PENCHARTAL RD BLOCK STORE",            indent: 53,   issue: 20,  gatepass: 18,  receive: 34  },
    { id: 32, store: "POANG BARI RD BLOCK STORE",            indent: 47,   issue: 18,  gatepass: 15,  receive: 29  },
    { id: 33, store: "RAJNAGAR RD BLOCK STORE",              indent: 112,  issue: 70,  gatepass: 64,  receive: 82  },
    { id: 34, store: "RUPAICHARI RD BLOCK STORE",            indent: 68,   issue: 34,  gatepass: 30,  receive: 40  },
    { id: 35, store: "SALGARA RD BLOCK STORE",               indent: 82,   issue: 48,  gatepass: 45,  receive: 53  },
    { id: 36, store: "SATCHAND RD BLOCK STORE",              indent: 120,  issue: 78,  gatepass: 72,  receive: 95  },
    { id: 37, store: "SEPAHIJALA DIVISIONAL STORE",          indent: 710,  issue: 495, gatepass: 470, receive: 98  },
    { id: 38, store: "SILACHARI RD BLOCK STORE",             indent: 35,   issue: 12,  gatepass: 10,  receive: 20  },
    { id: 39, store: "SOUTH TRIPURA DIVISIONAL STORE",       indent: 805,  issue: 580, gatepass: 550, receive: 104 },
    { id: 40, store: "TELIAMURA RD BLOCK STORE",             indent: 215,  issue: 130, gatepass: 122, receive: 88  },
    { id: 41, store: "UNACUTI DIVISIONAL STORE",             indent: 490,  issue: 350, gatepass: 330, receive: 65  },
    { id: 42, store: "WEST TRIPURA DIVISIONAL STORE",        indent: 1340, issue: 980, gatepass: 950, receive: 155 },
    { id: 43, store: "BAGMA RD BLOCK STORE",                 indent: 92,   issue: 46,  gatepass: 42,  receive: 58  },
    { id: 44, store: "BOXANAGAR RD BLOCK STORE",             indent: 115,  issue: 72,  gatepass: 68,  receive: 80  },
    { id: 45, store: "CHARILAM RD BLOCK STORE",              indent: 140,  issue: 90,  gatepass: 85,  receive: 102 },
    { id: 46, store: "GOURNAGAR RD BLOCK STORE",             indent: 85,   issue: 50,  gatepass: 45,  receive: 60  },
    { id: 47, store: "JOLEYBARY RD BLOCK STORE",             indent: 102,  issue: 58,  gatepass: 52,  receive: 74  },
    { id: 48, store: "KANCHANPUR RD BLOCK STORE",            indent: 155,  issue: 95,  gatepass: 90,  receive: 112 },
    { id: 49, store: "MAHARANI RD BLOCK STORE",              indent: 78,   issue: 42,  gatepass: 38,  receive: 49  },
    { id: 50, store: "NUTANBAZAR RD BLOCK STORE",            indent: 64,   issue: 30,  gatepass: 28,  receive: 36  },
    { id: 51, store: "SABROOM RD BLOCK STORE",               indent: 118,  issue: 68,  gatepass: 62,  receive: 78  },
    { id: 52, store: "SILACHHARI RD BLOCK STORE",            indent: 40,   issue: 15,  gatepass: 12,  receive: 25  },
    { id: 53, store: "YUBARAJNAGAR RD BLOCK STORE",          indent: 130,  issue: 80,  gatepass: 75,  receive: 92  },
    { id: 54, store: "HEZAMARA RD DIVISIONAL STORE",         indent: 320,  issue: 210, gatepass: 190, receive: 45  },
    { id: 55, store: "MOHANPUR RD DIVISIONAL STORE",         indent: 450,  issue: 320, gatepass: 300, receive: 58  },
    { id: 56, store: "JIRANIA DIVISIONAL STORE",             indent: 290,  issue: 180, gatepass: 165, receive: 40  },
    { id: 57, store: "NALCHAR DIVISIONAL STORE",             indent: 210,  issue: 130, gatepass: 120, receive: 32  },
    { id: 58, store: "BAMUTIA DIVISIONAL STORE",             indent: 180,  issue: 110, gatepass: 95,  receive: 28  },
  ]);

  const [inactiveStores, setInactiveStores] = useState([
    { id: 101, store: "BAMUTIA RD BLOCK STORE"      },
    { id: 102, store: "BISHALGARH RD BLOCK STORE"   },
    { id: 103, store: "CHAWMANU RD BLOCK STORE"     },
    { id: 104, store: "DUMBUR NAGAR RD BLOCK STORE" },
    { id: 105, store: "DUT"                          },
    { id: 106, store: "GANDACHERRA RD BLOCK STORE"  },
    { id: 107, store: "HEZAMARA RD BLOCK STORE"     },
    { id: 108, store: "LEFUNGA RD BLOCK STORE"      },
    { id: 109, store: "MANDWI RD BLOCK STORE"       },
    { id: 110, store: "MOHANPUR RD BLOCK STORE"     },
    { id: 111, store: "MUNGIAKAMI RD BLOCK STORE"   },
    { id: 112, store: "NALCHAR RD BLOCK STORE"      },
  ]);

  useEffect(() => {
    if (user?.username) setUserId(user.username);
  }, [user]);

  useEffect(() => {
    if (token) {
      socket.auth = { token };
      socket.connect();
      socket.on("connect", () => {
        setSocketConnected(true);
        if (userId) socket.emit("register-user", userId);
      });
      socket.on("receive-notification", (data) => {
        setNotifications((prev) => [{ id: Date.now(), ...data, read: false, timestamp: new Date() }, ...prev]);
        setNotificationDrawerOpen(true);
      });
      socket.on("disconnect", () => setSocketConnected(false));
      return () => {
        socket.off("connect");
        socket.off("receive-notification");
        socket.off("disconnect");
      };
    }
  }, [token, userId]);

  useEffect(() => {
    if (userId && socketConnected) socket.emit("register-user", userId);
  }, [userId, socketConnected]);

  // ── Indent API helpers (matches SCMS APIs from architecture chart) ──────
  // GET /api/indent/list
  const fetchIndents = async () => {
    setIndentListLoading(true);
    setIndentListError("");
    try {
      const res = await fetch(`${SCMS_API_BASE_URL}/api/indent/list`, {
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) throw new Error(`Server responded with ${res.status}`);
      const data = await res.json();
      setIndents(Array.isArray(data) ? data : data.items || []);
    } catch (err) {
      setIndentListError(
        err.message?.includes("fetch")
          ? "Can't reach the SCMS API. Check that the backend is running and reachable."
          : err.message || "Failed to load indents."
      );
    } finally {
      setIndentListLoading(false);
    }
  };

  useEffect(() => {
    if (currentView === "dashboard") fetchIndents();
    if (currentView !== "scmsFlow") setJustCreatedIndent(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView]);

  // POST /api/indent/approve
  const handleApproveIndent = async (indentId) => {
    setApprovingId(indentId);
    setIndentListError("");
    try {
      const res = await fetch(`${SCMS_API_BASE_URL}/api/indent/approve`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ indentId, approvedBy: userId || user?.username }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => null);
        throw new Error(errBody?.message || `Server responded with ${res.status}`);
      }
      setIndents((prev) =>
        prev.map((i) => (i.id === indentId ? { ...i, status: "APPROVED" } : i))
      );
      setSuccessMessage("✅ Indent approved!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } catch (err) {
      setIndentListError(
        err.message?.includes("fetch")
          ? "Can't reach the SCMS API. Check that the backend is running and reachable."
          : err.message || "Failed to approve indent."
      );
    } finally {
      setApprovingId(null);
    }
  };

  const filteredIndents = indents.filter((ind) => {
    const matchesSearch = (ind.itemName || "").toLowerCase().includes(indentSearchTerm.toLowerCase());
    const status = (ind.status || "PENDING").toUpperCase();
    if (indentStatusFilter === "all") return matchesSearch;
    return matchesSearch && status === indentStatusFilter;
  });


  const handleSendNotification = () => {
    if (!targetUserId.trim() || !messageText.trim()) return;
    socket.emit("send-notification", { senderId: userId, targetUserId, message: messageText });
    setSentNotifications((prev) => [{ id: Date.now(), targetUserId, message: messageText, timestamp: new Date(), status: "sent" }, ...prev]);
    setMessageText("");
    setTargetUserId("");
    setSuccessMessage("✅ Notification sent successfully!");
    setTimeout(() => setSuccessMessage(""), 3000);
  };

  const handleMarkAsRead = (id) =>
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));

  const handleDeleteNotification = (id) =>
    setNotifications((prev) => prev.filter((n) => n.id !== id));

  const filteredNotifications = notifications.filter((notif) => {
    const matchesSearch =
      notif.senderId?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      notif.message?.toLowerCase().includes(searchTerm.toLowerCase());
    if (filterType === "unread") return !notif.read && matchesSearch;
    if (filterType === "read")   return  notif.read && matchesSearch;
    return matchesSearch;
  });

  const unreadCount = notifications.filter((n) => !n.read).length;

  const totalIndent   = activeStores.reduce((acc, curr) => acc + curr.indent,   0);
  const totalIssue    = activeStores.reduce((acc, curr) => acc + curr.issue,    0);
  const totalGatepass = activeStores.reduce((acc, curr) => acc + curr.gatepass, 0);
  const totalReceive  = activeStores.reduce((acc, curr) => acc + curr.receive,  0);

  const handleActiveSort = (key) => {
    if (activeSortKey === key) setActiveSortDirection(activeSortDirection === "asc" ? "desc" : "asc");
    else { setActiveSortKey(key); setActiveSortDirection("asc"); }
  };

  const searchedActiveStores = activeStores.filter(item =>
    item.store.toLowerCase().includes(activeSearchTerm.toLowerCase())
  );
  const sortedActiveStores = [...searchedActiveStores].sort((a, b) => {
    const aVal = a[activeSortKey], bVal = b[activeSortKey];
    if (typeof aVal === "string") return activeSortDirection === "asc" ? aVal.localeCompare(bVal) : bVal.localeCompare(aVal);
    return activeSortDirection === "asc" ? aVal - bVal : bVal - aVal;
  });
  const activePageSize      = 10;
  const totalActivePages    = Math.ceil(sortedActiveStores.length / activePageSize);
  const paginatedActiveStores = sortedActiveStores.slice((activePage - 1) * activePageSize, activePage * activePageSize);

  const searchedInactiveStores = inactiveStores.filter(item =>
    item.store.toLowerCase().includes(inactiveSearchTerm.toLowerCase())
  );
  const inactivePageSize     = 10;
  const totalInactivePages   = Math.ceil(searchedInactiveStores.length / inactivePageSize);
  const paginatedInactiveStores = searchedInactiveStores.slice((inactivePage - 1) * inactivePageSize, inactivePage * inactivePageSize);

  const triggerExport = (format, is_active) => {
    const data = is_active ? activeStores : inactiveStores;
    if (format === "copy") {
      const text = data.map(row => is_active
        ? `${row.store}\t${row.indent}\t${row.issue}\t${row.gatepass}\t${row.receive}`
        : row.store).join("\n");
      navigator.clipboard.writeText(text);
      setSuccessMessage("📋 Copied to clipboard successfully!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } else if (format === "csv" || format === "excel") {
      const csvContent = "data:text/csv;charset=utf-8,"
        + (is_active ? "Store,Indent,Issue,Gatepass,Receive\n" : "Store\n")
        + data.map(row => is_active
            ? `"${row.store}",${row.indent},${row.issue},${row.gatepass},${row.receive}`
            : `"${row.store}"`).join("\n");
      const link = document.createElement("a");
      link.setAttribute("href", encodeURI(csvContent));
      link.setAttribute("download", `${is_active ? "active_stores" : "inactive_stores"}.${format === "csv" ? "csv" : "xlsx"}`);
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setSuccessMessage(`💾 Downloaded ${format.toUpperCase()} file!`);
      setTimeout(() => setSuccessMessage(""), 3000);
    } else if (format === "pdf") {
      const headers = is_active
        ? "<tr><th>Store</th><th>Indent</th><th>Issue</th><th>Gatepass</th><th>Receive</th></tr>"
        : "<tr><th>Store</th></tr>";
      const rows = is_active
        ? data.map(r => `<tr><td>${r.store}</td><td>${r.indent}</td><td>${r.issue}</td><td>${r.gatepass}</td><td>${r.receive}</td></tr>`).join("")
        : data.map(r => `<tr><td>${r.store}</td></tr>`).join("");
      const html = `<!DOCTYPE html><html><head><title>${is_active ? "Active" : "Inactive"} Stores</title>
        <style>body{font-family:sans-serif;padding:24px}h2{margin-bottom:16px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #cbd5e1;padding:8px 12px;text-align:left}th{background:#f1f5f9;font-weight:700}tr:nth-child(even){background:#f8fafc}</style>
        </head><body><h2>${is_active ? "Active" : "Inactive"} Store Report</h2><table>${headers}${rows}</table></body></html>`;
      const blob = new Blob([html], { type: "text/html" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = `${is_active ? "active_stores" : "inactive_stores"}.html`;
      document.body.appendChild(link); link.click(); document.body.removeChild(link);
      setSuccessMessage("📄 PDF report downloaded!");
      setTimeout(() => setSuccessMessage(""), 3000);
    } else if (format === "print") {
      const headers = is_active
        ? "<tr><th>Store</th><th>Indent</th><th>Issue</th><th>Gatepass</th><th>Receive</th></tr>"
        : "<tr><th>Store</th></tr>";
      const rows = is_active
        ? data.map(r => `<tr><td>${r.store}</td><td>${r.indent}</td><td>${r.issue}</td><td>${r.gatepass}</td><td>${r.receive}</td></tr>`).join("")
        : data.map(r => `<tr><td>${r.store}</td></tr>`).join("");
      const printWin = window.open("", "_blank");
      printWin.document.write(`<!DOCTYPE html><html><head><title>Print</title>
        <style>body{font-family:sans-serif;padding:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:8px 12px}th{background:#f1f5f9;font-weight:700}</style>
        </head><body><h2>${is_active ? "Active" : "Inactive"} Store Report</h2><table>${headers}${rows}</table></body></html>`);
      printWin.document.close();
      printWin.focus();
      printWin.print();
      printWin.close();
    }
  };

  // ── Sidebar admin sub-items with their view keys ───────────────────────────
  const adminSubItems = [
  { name: "Store Configuration", view: "storeConfiguration" },
  { name: "General S.D.", view: "generalSD" },
  { name: "Role Configuration", view: "roleConfiguration" },
  { name: "Approve Employee", view: "approveEmployee" },
  { name: "User Store Demo", view: "userStoreDemo" },
  { name: "User Active Status", view: "userActiveStatus" },
  { name: "SD Revision", view: "sdRevision" },
  { name: "SCMS Flow Simulator", view: "scmsFlow" },
];

const mainMenuItems = [
  {
    name: "Store Transactions",
    view: "storeTransactions",
  },
  {
    name: "Planning",
    view: "planning",
  },
  {
    name: "MIS",
    view: "mis",
  },
];

// ── Breadcrumb labels for the header, keyed by the same view strings used above ──
const breadcrumbLabel = {
  storeConfiguration: "Store Configuration",
  generalSD: "General S.D.",
  roleConfiguration: "Role Configuration",
  approveEmployee: "Approve Employee",
  userStoreDemo: "User Store Demo",
  userActiveStatus: "User Active Status",
  sdRevision: "SD Revision",
  scmsFlow: "SCMS Flow Simulator",
  storeTransactions: "Store Transactions",
  planning: "Planning",
  mis: "MIS",
};
  return (
    <div className="flex h-screen bg-[#f8fafc] overflow-hidden font-sans text-slate-800">

      {/* ── SIDEBAR ── */}
      <aside className={`${sidebarOpen ? "w-72" : "w-20"} bg-gradient-to-b from-[#0f172a] via-[#111c3a] to-[#0b0f19] text-slate-200 flex flex-col shadow-2xl z-20 transition-all duration-300 relative`}>
        <div className="h-16 px-6 border-b border-slate-800/80 flex items-center">
          <span className="font-extrabold text-xl tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-white via-slate-100 to-blue-400">
            {sidebarOpen ? "SCMS" : "S"}
          </span>
        </div>

        <nav className="flex-1 py-6 px-4 space-y-1.5 overflow-y-auto">
          <div>
            <button
              onClick={() => setCurrentView("storeTransactions")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-800/50 hover:text-white transition duration-150 group ${currentView === "storeTransactions" ? "bg-slate-800/60 text-white" : ""}`}
            >
              <div className="flex items-center gap-3">
                <Folder className={`w-5 h-5 transition ${currentView === "storeTransactions" ? "text-blue-300" : "text-blue-400 group-hover:text-blue-300"}`} />
                {sidebarOpen && <span className="text-sm font-medium">Store Transactions</span>}
              </div>
              {sidebarOpen && <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />}
            </button>
          </div>

          <div>
            <button
              onClick={() => setCurrentView("planning")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-800/50 hover:text-white transition duration-150 group ${currentView === "planning" ? "bg-slate-800/60 text-white" : ""}`}
            >
              <div className="flex items-center gap-3">
                <Folder className={`w-5 h-5 transition ${currentView === "planning" ? "text-indigo-300" : "text-indigo-400 group-hover:text-indigo-300"}`} />
                {sidebarOpen && <span className="text-sm font-medium">Planning</span>}
              </div>
              {sidebarOpen && <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />}
            </button>
          </div>

          <div className="space-y-1">
            <button
              onClick={() => sidebarOpen && setAdminMenuExpanded(!adminMenuExpanded)}
              className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-slate-800/40 text-white hover:bg-slate-800/70 transition duration-150 group"
            >
              <div className="flex items-center gap-3">
                {adminMenuExpanded && sidebarOpen
                  ? <FolderOpen className="w-5 h-5 text-amber-400 group-hover:text-amber-300 transition" />
                  : <Folder     className="w-5 h-5 text-amber-400 group-hover:text-amber-300 transition" />}
                {sidebarOpen && <span className="text-sm font-bold tracking-wide">Admin</span>}
              </div>
              {sidebarOpen && (adminMenuExpanded
                ? <ChevronDown  className="w-4 h-4 text-slate-400" />
                : <ChevronRight className="w-4 h-4 text-slate-400" />)}
            </button>

            {adminMenuExpanded && sidebarOpen && (
              <div className="pl-6 space-y-1 py-1.5 border-l border-slate-800 ml-6">
                {adminSubItems.map((subItem) => {
                  const isActive = subItem.view && currentView === subItem.view;
                  return (
                    <button
                      key={subItem.name}
                      onClick={() => subItem.view && setCurrentView(subItem.view)}
                      className={`w-full text-left px-4 py-2 rounded-lg text-xs transition flex items-center gap-2.5 ${
                        isActive
                          ? "text-blue-400 font-bold bg-blue-500/10 border-r-2 border-blue-500"
                          : "text-slate-400 hover:text-white hover:bg-slate-800/30"
                      }`}
                    >
                      <span className={`w-1.5 h-1.5 rounded-full ${isActive ? "bg-blue-400" : "bg-slate-600"}`} />
                      {subItem.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div>
            <button
              onClick={() => setCurrentView("mis")}
              className={`w-full flex items-center justify-between px-4 py-3 rounded-xl hover:bg-slate-800/50 hover:text-white transition duration-150 group ${currentView === "mis" ? "bg-slate-800/60 text-white" : ""}`}
            >
              <div className="flex items-center gap-3">
                <Folder className={`w-5 h-5 transition ${currentView === "mis" ? "text-emerald-300" : "text-emerald-400 group-hover:text-emerald-300"}`} />
                {sidebarOpen && <span className="text-sm font-medium">MIS</span>}
              </div>
              {sidebarOpen && <ChevronRight className="w-4 h-4 text-slate-500 group-hover:text-slate-300" />}
            </button>
          </div>
        </nav>

        {sidebarOpen && (
          <div className="p-5 border-t border-slate-800 bg-slate-950/40 text-xs text-slate-400 flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full border border-slate-800 ${socketConnected ? "bg-green-400" : "bg-red-400 animate-pulse"}`} />
              <span className="font-semibold">{socketConnected ? "Live Connection" : "Offline"}</span>
            </div>
            <div className="font-mono text-[10px] text-slate-500 break-all select-all">{userId || "Guest"}</div>
          </div>
        )}
      </aside>

      {/* ── MAIN LAYOUT ── */}
      <div className="flex-1 flex flex-col overflow-hidden">

        <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/60 h-16 px-8 flex items-center justify-between z-10 shrink-0">
          <div className="flex items-center gap-4">
            <button onClick={() => setSidebarOpen(!sidebarOpen)} className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl transition">
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-base font-extrabold text-slate-900 tracking-tight hidden sm:block">
              {currentView !== "dashboard" && breadcrumbLabel[currentView] ? (
                <>
                  <button onClick={() => setCurrentView("dashboard")} className="text-slate-400 hover:text-slate-700 font-medium transition">
                    Supply Chain Management System
                  </button>
                  <span className="mx-2 text-slate-300">/</span>
                  <span>{breadcrumbLabel[currentView]}</span>
                </>
              ) : "Supply Chain Management System"}
            </h1>
          </div>

          <div className="flex items-center gap-5">
            <div className="flex items-center gap-3 text-right">
              <div className="hidden md:block">
                <span className="text-sm font-bold text-slate-800">{user?.username}</span>
              </div>
              <img
                src={`https://api.dicebear.com/7.x/initials/svg?seed=${user?.username || "User"}&backgroundColor=3b82f6`}
                alt="Avatar"
                className="w-9 h-9 rounded-xl shadow border border-slate-200"
              />
            </div>
            <button onClick={() => setNotificationDrawerOpen(true)} className="relative p-2.5 text-slate-600 hover:bg-slate-100 rounded-xl transition focus:outline-none focus:ring-2 focus:ring-blue-500">
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-rose-500 text-white text-[9px] font-black rounded-full w-4.5 h-4.5 flex items-center justify-center animate-bounce">
                  {unreadCount}
                </span>
              )}
            </button>
            <button onClick={logout} className="flex items-center gap-1.5 bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-xs font-bold px-4 py-2 rounded-xl transition cursor-pointer">
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">LOGOUT</span>
            </button>
          </div>
        </header>

        {/* ── PAGE CONTENT switches on currentView ── */}
        <main className="flex-1 overflow-y-auto bg-[#f8fafc]">

          {/* STORE CONFIGURATION VIEW */}
          {currentView === "storeConfiguration" && (
            <div className="p-6">
              <StoreConfiguration />
            </div>
          )}
          {/* GENERAL SD */}
{currentView === "generalSD" && (
  <div className="p-6">
    <GeneralSD />
  </div>
)}

{/* ROLE CONFIGURATION */}
{currentView === "roleConfiguration" && (
  <div className="p-6">
    <RoleConfiguration />
  </div>
)}

{/* APPROVE EMPLOYEE */}
{currentView === "approveEmployee" && (
  <div className="p-6">
    <ApproveEmployee />
  </div>
)}

{/* USER STORE DEMO */}
{currentView === "userStoreDemo" && (
  <div className="p-6">
    <UserStoreDemo />
  </div>
)}

{/* USER ACTIVE STATUS */}
{currentView === "userActiveStatus" && (
  <div className="p-6">
    <UserActiveStatus />
  </div>
)}

{/* SD REVISION */}
{currentView === "sdRevision" && (
  <div className="p-6">
    <SDRevision />
  </div>
)}

{/* SCMS FLOW SIMULATOR */}
{currentView === "scmsFlow" && (
  <div className="p-8">
    <SCMSFlowSimulator
      key={justCreatedIndent ? "just-created" : "normal"}
      justCreated={justCreatedIndent}
    />
  </div>
)}

{/* STORE TRANSACTIONS VIEW */}
{currentView === "storeTransactions" && (
  <div className="p-6">
    <StoreTransactions />
  </div>
)}

{/* PLANNING VIEW */}
{currentView === "planning" && (
  <div className="p-6">
    <Planning />
  </div>
)}

{/* MIS VIEW */}
{currentView === "mis" && (
  <div className="p-6">
    <MIS />
  </div>
)}

          {/* DASHBOARD VIEW */}
          {currentView === "dashboard" && (
            <div className="p-8 space-y-8">

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">Overview</h2>
                  <p className="text-xs text-slate-400 font-medium mt-0.5">Stores, indents, and live activity at a glance</p>
                </div>
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setCurrentView("scmsFlow")}
                    className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition shadow-sm cursor-pointer"
                    title="Create Supply Chain Indent — tracks through SCMS Flow"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Indent</span>
                  </button>
                </div>
              </div>

              {successMessage && (
                <div className="bg-emerald-50 border border-emerald-200/80 p-4 rounded-xl shadow-sm flex items-center gap-3 animate-fadeIn">
                  <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                  <p className="text-sm text-emerald-800 font-semibold">{successMessage}</p>
                </div>
              )}


              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Indents</span>
                    <h3 className="text-3xl font-black text-slate-800 mt-1">{totalIndent.toLocaleString()}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-amber-500" />
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Total Issues</span>
                    <h3 className="text-3xl font-black text-slate-800 mt-1">{totalIssue.toLocaleString()}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                    <AlertTriangle className="w-6 h-6 text-rose-500" />
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Gate Passes</span>
                    <h3 className="text-3xl font-black text-slate-800 mt-1">{totalGatepass.toLocaleString()}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-blue-500" />
                  </div>
                </div>
                <div className="bg-white rounded-2xl border border-slate-200/60 p-6 shadow-xs hover:-translate-y-1 hover:shadow-md transition-all duration-200 flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Received Items</span>
                    <h3 className="text-3xl font-black text-slate-800 mt-1">{totalReceive.toLocaleString()}</h3>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                    <Package className="w-6 h-6 text-indigo-500" />
                  </div>
                </div>
              </div>

              {/* ── INDENT LIST (GET /api/indent/list, POST /api/indent/approve) ── */}
              <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden flex flex-col">
                <div className="border-b border-slate-100 px-6 py-4 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <ClipboardList className="w-4 h-4 text-blue-500" />
                    <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Indents</h2>
                  </div>
                  <button
                    onClick={fetchIndents}
                    disabled={indentListLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-slate-700 disabled:opacity-50 transition"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${indentListLoading ? "animate-spin" : ""}`} />
                    <span>Refresh</span>
                  </button>
                </div>

                <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/50">
                  <div className="flex gap-1.5">
                    {[
                      { id: "all", label: "All" },
                      { id: "PENDING", label: "Pending" },
                      { id: "APPROVED", label: "Approved" },
                    ].map((f) => (
                      <button
                        key={f.id}
                        onClick={() => setIndentStatusFilter(f.id)}
                        className={`px-3.5 py-1.5 text-xs font-bold rounded-lg border transition ${
                          indentStatusFilter === f.id
                            ? "bg-blue-600 text-white border-blue-600 shadow-sm"
                            : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full sm:w-56">
                    <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search by item name..."
                      value={indentSearchTerm}
                      onChange={(e) => setIndentSearchTerm(e.target.value)}
                      className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition"
                    />
                  </div>
                </div>

                {indentListError && (
                  <div className="px-6 py-3 bg-rose-50 border-b border-rose-200/70 flex items-center gap-2.5 text-rose-700 text-xs font-semibold">
                    <XCircle className="w-4 h-4 shrink-0" />
                    <span>{indentListError}</span>
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                        <th className="px-6 py-3.5">Item Name</th>
                        <th className="px-6 py-3.5 text-center">Quantity</th>
                        <th className="px-6 py-3.5">Approver</th>
                        <th className="px-6 py-3.5">Status</th>
                        <th className="px-6 py-3.5 text-center w-36">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                      {indentListLoading ? (
                        <tr>
                          <td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-medium">
                            <Loader2 className="w-5 h-5 animate-spin mx-auto mb-2" />
                            Loading indents…
                          </td>
                        </tr>
                      ) : filteredIndents.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-medium">
                            No indents found. Click "Create Indent" to raise one.
                          </td>
                        </tr>
                      ) : (
                        filteredIndents.map((ind) => {
                          const status = (ind.status || "PENDING").toUpperCase();
                          const isPending = status === "PENDING";
                          return (
                            <tr key={ind.id} className="hover:bg-slate-50/30 transition">
                              <td className="px-6 py-3 font-semibold text-slate-800 border-r border-slate-100">{ind.itemName}</td>
                              <td className="px-6 py-3 text-center font-bold text-slate-700 border-r border-slate-100">{ind.quantity}</td>
                              <td className="px-6 py-3 border-r border-slate-100 font-mono text-slate-600">
                                {ind.approverName || `User ${ind.approverId ?? "—"}`}
                              </td>
                              <td className="px-6 py-3 border-r border-slate-100">
                                <span
                                  className={`inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wide ${
                                    isPending
                                      ? "bg-amber-100 text-amber-700"
                                      : "bg-emerald-100 text-emerald-700"
                                  }`}
                                >
                                  {status}
                                </span>
                              </td>
                              <td className="px-6 py-3 text-center">
                                {isPending ? (
                                  <button
                                    onClick={() => handleApproveIndent(ind.id)}
                                    disabled={approvingId === ind.id}
                                    className="inline-flex items-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow-xs"
                                  >
                                    {approvingId === ind.id ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                    ) : (
                                      <ThumbsUp className="w-3.5 h-3.5" />
                                    )}
                                    <span>Approve</span>
                                  </button>
                                ) : (
                                  <span className="text-slate-300 font-bold">—</span>
                                )}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

                {/* Active Stores */}
                <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-7 flex flex-col">
                  <div className="border-b border-slate-100 px-6 py-4">
                    <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">Active Store Transactions</h2>
                  </div>
                  <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/50">
                    <div className="flex gap-1.5">
                      {["copy", "csv", "excel", "pdf", "print"].map(btn => (
                        <button key={btn} onClick={() => triggerExport(btn, true)}
                          className="capitalize bg-white border border-slate-200 hover:border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs">
                          {btn === "copy"  && <Copy            className="w-3 h-3" />}
                          {btn === "csv"   && <FileSpreadsheet className="w-3 h-3" />}
                          {btn === "excel" && <FileDown        className="w-3 h-3" />}
                          {btn === "pdf"   && <FileDown        className="w-3 h-3" />}
                          {btn === "print" && <Printer         className="w-3 h-3" />}
                          <span>{btn}</span>
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-56">
                      <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                      <input type="text" placeholder="Search active stores..." value={activeSearchTerm}
                        onChange={(e) => { setActiveSearchTerm(e.target.value); setActivePage(1); }}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                          {[{label:"Store",key:"store"},{label:"Indent",key:"indent"},{label:"Issue",key:"issue"},{label:"Gatepass",key:"gatepass"},{label:"Receive",key:"receive"}].map(col => (
                            <th key={col.key} onClick={() => handleActiveSort(col.key)} className="px-6 py-3.5 cursor-pointer hover:bg-slate-100 transition select-none">
                              <div className="flex items-center gap-1.5">
                                <span>{col.label}</span>
                                <span className="text-[10px] text-slate-400">
                                  {activeSortKey === col.key ? (activeSortDirection === "asc" ? "▲" : "▼") : "⇅"}
                                </span>
                              </div>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                        {paginatedActiveStores.length === 0 ? (
                          <tr><td colSpan="5" className="px-6 py-12 text-center text-slate-400 font-medium">No active store records found</td></tr>
                        ) : paginatedActiveStores.map(row => (
                          <tr key={row.id} className="hover:bg-slate-50/30 transition">
                            <td className="px-6 py-3 font-semibold text-slate-800 border-r border-slate-100">{row.store}</td>
                            <td className="px-6 py-3 text-center font-bold text-slate-700 border-r border-slate-100">{row.indent}</td>
                            <td className="px-6 py-3 text-center font-bold text-slate-700 border-r border-slate-100">{row.issue}</td>
                            <td className="px-6 py-3 text-center font-bold text-slate-700 border-r border-slate-100">{row.gatepass}</td>
                            <td className="px-6 py-3 text-center font-bold text-slate-700">{row.receive}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="p-4 border-t border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/30 mt-auto text-xs text-slate-400 font-medium">
                    <div>
                      Showing {searchedActiveStores.length > 0 ? (activePage - 1) * activePageSize + 1 : 0} to{" "}
                      {Math.min(activePage * activePageSize, searchedActiveStores.length)} of {searchedActiveStores.length} entries
                    </div>
                    <div className="flex gap-1.5">
                      <button disabled={activePage === 1} onClick={() => setActivePage(prev => Math.max(prev - 1, 1))}
                        className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Prev</button>
                      {Array.from({ length: totalActivePages }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setActivePage(p)}
                          className={`border px-3 py-1.5 rounded-lg transition font-bold ${activePage === p ? "bg-blue-600 text-white border-blue-600 shadow-sm" : "border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"}`}>
                          {p}
                        </button>
                      ))}
                      <button disabled={activePage === totalActivePages || totalActivePages === 0} onClick={() => setActivePage(prev => Math.min(prev + 1, totalActivePages))}
                        className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Next</button>
                    </div>
                  </div>
                </section>

                {/* Inactive Stores */}
                <section className="bg-white rounded-2xl border border-slate-200/60 shadow-xs overflow-hidden lg:col-span-5 flex flex-col">
                  <div className="border-b border-slate-100 px-6 py-4">
                    <h2 className="font-extrabold text-slate-900 text-sm tracking-wide">In-Active Store</h2>
                  </div>
                  <div className="p-4 border-b border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/50">
                    <div className="flex gap-1.5">
                      {["copy", "csv", "excel", "pdf", "print"].map(btn => (
                        <button key={btn} onClick={() => triggerExport(btn, false)}
                          className="capitalize bg-white border border-slate-200 hover:border-slate-300 px-3.5 py-1.5 text-xs font-bold text-slate-600 rounded-lg hover:bg-slate-50 transition flex items-center gap-1.5 shadow-2xs">
                          {btn === "copy"  && <Copy            className="w-3 h-3" />}
                          {btn === "csv"   && <FileSpreadsheet className="w-3 h-3" />}
                          {btn === "excel" && <FileDown        className="w-3 h-3" />}
                          {btn === "pdf"   && <FileDown        className="w-3 h-3" />}
                          {btn === "print" && <Printer         className="w-3 h-3" />}
                          <span>{btn}</span>
                        </button>
                      ))}
                    </div>
                    <div className="relative w-full sm:w-44">
                      <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-slate-400" />
                      <input type="text" placeholder="Search inactive..." value={inactiveSearchTerm}
                        onChange={(e) => { setInactiveSearchTerm(e.target.value); setInactivePage(1); }}
                        className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 bg-white rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/10 focus:border-blue-500 transition" />
                    </div>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-slate-50/70 text-slate-600 text-xs font-bold border-b border-slate-150">
                          <th className="px-6 py-3.5">Store</th>
                          <th className="px-6 py-3.5 text-center w-40">Details</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-xs text-slate-700">
                        {paginatedInactiveStores.length === 0 ? (
                          <tr><td colSpan="2" className="px-6 py-12 text-center text-slate-400 font-medium">No inactive records found</td></tr>
                        ) : paginatedInactiveStores.map(row => (
                          <tr key={row.id} className="hover:bg-slate-50/30 transition">
                            <td className="px-6 py-3 font-semibold text-slate-800 border-r border-slate-100">{row.store}</td>
                            <td className="px-6 py-3 text-center">
                              <button type="button" onClick={() => setSelectedStore(row)} className="inline-flex items-center gap-1.5 bg-rose-500 hover:bg-rose-600 text-white px-3 py-1.5 rounded-lg text-[11px] font-bold transition shadow-xs cursor-pointer">
                                <Eye className="w-3.5 h-3.5" />
                                <span>View Office Details</span>
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="p-4 border-t border-slate-100 flex flex-wrap gap-4 items-center justify-between bg-slate-50/30 mt-auto text-xs text-slate-400 font-medium">
                    <div>
                      Showing {searchedInactiveStores.length > 0 ? (inactivePage - 1) * inactivePageSize + 1 : 0} to{" "}
                      {Math.min(inactivePage * inactivePageSize, searchedInactiveStores.length)} of {searchedInactiveStores.length} entries
                    </div>
                    <div className="flex gap-1.5">
                      <button disabled={inactivePage === 1} onClick={() => setInactivePage(prev => Math.max(prev - 1, 1))}
                        className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Prev</button>
                      {Array.from({ length: totalInactivePages }, (_, i) => i + 1).map(p => (
                        <button key={p} onClick={() => setInactivePage(p)}
                          className={`border px-3 py-1.5 rounded-lg transition font-bold ${inactivePage === p ? "bg-blue-600 text-white border-blue-600 shadow-sm" : "border-slate-200 hover:bg-slate-50 text-slate-600 bg-white"}`}>
                          {p}
                        </button>
                      ))}
                      <button disabled={inactivePage === totalInactivePages || totalInactivePages === 0} onClick={() => setInactivePage(prev => Math.min(prev + 1, totalInactivePages))}
                        className="border border-slate-200 px-3 py-1.5 rounded-lg bg-white text-slate-600 disabled:opacity-40 hover:bg-slate-50 transition font-bold">Next</button>
                    </div>
                  </div>
                </section>

              </div>
            </div>
          )}
        </main>
      </div>

      {/* ── INACTIVE STORE DETAILS / EDIT MODAL ── */}
      {selectedStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div onClick={() => { if (!storeEditSaving) { setSelectedStore(null); setStoreEditMode(false); } }} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs" />
          <div className="relative bg-white rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden animate-fadeIn">

            {/* Header */}
            <div className={`text-white px-6 py-5 flex items-center justify-between ${storeEditMode ? "bg-gradient-to-r from-blue-700 to-[#111c3a]" : "bg-gradient-to-r from-rose-600 to-rose-800"}`}>
              <div className="flex items-center gap-2">
                {storeEditMode
                  ? <FileText className="w-5 h-5 text-blue-200" />
                  : <Eye className="w-5 h-5 text-rose-200" />}
                <span className="font-extrabold tracking-wide text-base">
                  {storeEditMode ? "Edit Office Details" : "Office Details"}
                </span>
              </div>
              <button
                onClick={() => { if (!storeEditSaving) { setSelectedStore(null); setStoreEditMode(false); } }}
                className="text-white/70 hover:text-white p-1 hover:bg-white/10 rounded-lg transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Body */}
            <div className="p-6 space-y-3">
              {/* Store Name */}
              <div className={`rounded-xl p-4 border ${storeEditMode ? "bg-white border-slate-200" : "bg-slate-50 border-slate-200"}`}>
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1.5">Store Name</p>
                {storeEditMode ? (
                  <input
                    type="text"
                    value={storeEditForm.store}
                    onChange={(e) => setStoreEditForm((f) => ({ ...f, store: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-semibold border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  />
                ) : (
                  <p className="font-bold text-slate-800 leading-snug">{selectedStore.store}</p>
                )}
              </div>

              {/* Status */}
              <div className={`rounded-xl p-4 border ${storeEditMode ? "bg-white border-slate-200" : "bg-rose-50 border-rose-100"}`}>
                <p className={`text-[10px] font-bold uppercase tracking-wider mb-1.5 ${storeEditMode ? "text-slate-400" : "text-rose-400"}`}>Status</p>
                {storeEditMode ? (
                  <select
                    value={storeEditForm.status}
                    onChange={(e) => setStoreEditForm((f) => ({ ...f, status: e.target.value }))}
                    className="w-full px-3 py-2 text-sm font-semibold border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 transition"
                  >
                    <option value="Inactive">Inactive</option>
                    <option value="Active">Active</option>
                    <option value="Suspended">Suspended</option>
                    <option value="Under Review">Under Review</option>
                  </select>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500" />
                    <p className="font-bold text-rose-700">Inactive</p>
                  </div>
                )}
              </div>

              {/* Store ID — always read-only */}
              <div className="bg-slate-50 rounded-xl p-4 border border-slate-200">
                <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-1">Store ID</p>
                <p className="font-mono font-bold text-slate-700">#{selectedStore.id}</p>
              </div>
            </div>

            {/* Footer buttons */}
            <div className="px-6 pb-6 flex gap-2.5">
              {storeEditMode ? (
                <>
                  <button
                    onClick={() => { setStoreEditMode(false); }}
                    disabled={storeEditSaving}
                    className="flex-1 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-sm transition disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    disabled={storeEditSaving || !storeEditForm.store.trim()}
                    onClick={async () => {
                      if (!storeEditForm.store.trim()) return;
                      setStoreEditSaving(true);
                      // Simulate save / replace with real API call e.g.:
                      // await fetch(`${SCMS_API_BASE_URL}/api/store/${selectedStore.id}`, { method:"PUT", ... })
                      await new Promise((r) => setTimeout(r, 600));
                      setInactiveStores((prev) =>
                        prev.map((s) =>
                          s.id === selectedStore.id ? { ...s, store: storeEditForm.store.trim() } : s
                        )
                      );
                      setSelectedStore((s) => ({ ...s, store: storeEditForm.store.trim() }));
                      setStoreEditSaving(false);
                      setStoreEditMode(false);
                      setSuccessMessage("✅ Store details updated successfully!");
                      setTimeout(() => setSuccessMessage(""), 3000);
                    }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2"
                  >
                    {storeEditSaving ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /><span>Saving…</span></>
                    ) : (
                      <><Check className="w-4 h-4" /><span>Save Changes</span></>
                    )}
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => setSelectedStore(null)}
                    className="flex-1 border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold py-2.5 rounded-xl text-sm transition"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => { setStoreEditForm({ store: selectedStore.store, status: "Inactive" }); setStoreEditMode(true); }}
                    className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-bold py-2.5 rounded-xl text-sm transition flex items-center justify-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    <span>Edit Details</span>
                  </button>
                </>
              )}
            </div>

          </div>
        </div>
      )}


      {notificationDrawerOpen && (
        <div className="fixed inset-0 z-40 overflow-hidden">
          <div onClick={() => setNotificationDrawerOpen(false)} className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs transition-opacity duration-300" />
          <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
            <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col animate-slideLeft">
              <div className="bg-gradient-to-r from-blue-700 to-[#111c3a] text-white p-5 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2">
                  <Bell className="w-5 h-5 text-blue-300 animate-pulse" />
                  <span className="font-extrabold tracking-wide text-base">Notification Center</span>
                </div>
                <button onClick={() => setNotificationDrawerOpen(false)} className="text-slate-200 hover:text-white p-1 hover:bg-white/10 rounded-lg transition">
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex bg-slate-50 border-b border-slate-200 shrink-0">
                {[{id:"inbox",label:"Inbox",count:unreadCount},{id:"sent",label:"Sent",count:0},{id:"compose",label:"Compose",count:0},{id:"settings",label:"Settings",count:0}].map(tab => (
                  <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                    className={`flex-1 text-center py-3 text-xs font-bold transition-all relative border-b-2 ${activeTab === tab.id ? "text-blue-600 border-blue-600 bg-white" : "text-slate-500 border-transparent hover:text-slate-700 hover:bg-slate-100/50"}`}>
                    <span>{tab.label}</span>
                    {tab.count > 0 && <span className="ml-1.5 bg-rose-500 text-white text-[9px] font-bold px-1.5 py-0.5 rounded-full">{tab.count}</span>}
                  </button>
                ))}
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {activeTab === "inbox" && (
                  <div className="space-y-4">
                    <div className="flex gap-2">
                      <div className="flex-1 relative">
                        <Search className="absolute left-2.5 top-2.5 w-4 h-4 text-slate-400" />
                        <input type="text" placeholder="Search notifications..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)}
                          className="w-full pl-9 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500" />
                      </div>
                      <select value={filterType} onChange={e => setFilterType(e.target.value)} className="text-xs bg-white border border-slate-300 rounded-lg px-2.5 focus:ring-1 focus:ring-blue-500">
                        <option value="all">All</option><option value="unread">Unread</option><option value="read">Read</option>
                      </select>
                    </div>
                    {filteredNotifications.length === 0 ? (
                      <div className="text-center py-16 text-slate-400">
                        <Bell className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                        <p className="text-xs font-semibold">No notifications in inbox</p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {filteredNotifications.map(notif => (
                          <div key={notif.id} className={`p-4 rounded-xl border-l-4 text-xs transition ${notif.read ? "bg-slate-50 border-slate-300 text-slate-600" : "bg-blue-50/50 border-blue-600 text-slate-800 shadow-2xs"}`}>
                            <div className="flex justify-between items-start gap-3">
                              <div className="flex-1">
                                <div className="flex items-center gap-1.5 mb-1.5">
                                  <span className="font-bold text-slate-900">From:</span>
                                  <span className="font-mono text-blue-600 bg-blue-50 px-2 py-0.5 rounded text-[10px]">{notif.senderId}</span>
                                  {!notif.read && <span className="w-1.5 h-1.5 bg-blue-600 rounded-full" />}
                                </div>
                                <p className="leading-relaxed">{notif.message}</p>
                                <span className="text-[10px] text-slate-400 block mt-2.5 font-mono">{new Date(notif.timestamp).toLocaleTimeString()}</span>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                {!notif.read && (
                                  <button onClick={() => handleMarkAsRead(notif.id)} className="p-1 hover:bg-blue-100 text-blue-600 rounded transition" title="Mark as Read">
                                    <Check className="w-4 h-4" />
                                  </button>
                                )}
                                <button onClick={() => handleDeleteNotification(notif.id)} className="p-1 hover:bg-rose-50 text-rose-600 rounded transition" title="Delete">
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "sent" && (
                  <div className="space-y-3">
                    {sentNotifications.length === 0 ? (
                      <div className="text-center py-16 text-slate-400">
                        <Send className="w-10 h-10 text-slate-200 mx-auto mb-2" />
                        <p className="text-xs font-semibold">No sent notifications</p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {sentNotifications.map(notif => (
                          <div key={notif.id} className="p-4 bg-indigo-50/30 border-l-4 border-indigo-500 rounded-xl text-xs">
                            <div className="flex justify-between items-start gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1.5">
                                  <span className="font-bold text-slate-900">To:</span>
                                  <span className="font-mono text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded text-[10px]">{notif.targetUserId}</span>
                                </div>
                                <p className="leading-relaxed">{notif.message}</p>
                                <span className="text-[10px] text-slate-400 block mt-2.5 font-mono">{new Date(notif.timestamp).toLocaleTimeString()}</span>
                              </div>
                              <span className="bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full text-[9px] font-bold shrink-0">Sent ✓</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "compose" && (
                  <div className="space-y-4">
                    <div className="bg-slate-50 rounded-xl p-4 border border-slate-250/60">
                      <label className="block text-xs font-bold text-slate-700 mb-1.5">🔑 Unique Connection Identifier</label>
                      <input type="text" value={userId} onChange={e => setUserId(e.target.value)} placeholder="Set custom socket ID..."
                        className="w-full px-3 py-2 text-xs bg-white border border-slate-250 rounded-lg focus:ring-2 focus:ring-blue-500/10 focus:outline-none" />
                      <p className="text-[10px] text-slate-400 mt-2 leading-relaxed">
                        Currently identified as: <span className="font-bold font-mono text-blue-600">{userId || "Guest"}</span>
                      </p>
                    </div>
                    <div className="space-y-3.5">
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Recipient User ID</label>
                        <input type="text" value={targetUserId} onChange={e => setTargetUserId(e.target.value)} placeholder="Type recipient identifier..."
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/10 focus:outline-none" />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-slate-700 mb-1.5">Notification Message</label>
                        <textarea value={messageText} onChange={e => setMessageText(e.target.value)} placeholder="Compose message..." rows="4"
                          className="w-full px-3 py-2.5 text-xs border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500/10 focus:outline-none resize-none" />
                      </div>
                      <button onClick={handleSendNotification} disabled={!targetUserId.trim() || !messageText.trim()}
                        className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold py-2.5 px-4 rounded-lg text-xs transition shadow-sm">
                        Send Notification
                      </button>
                    </div>
                  </div>
                )}

                {activeTab === "settings" && (
                  <div className="bg-slate-50 rounded-xl p-5 border border-slate-200 space-y-4.5 text-xs">
                    <h4 className="font-bold text-slate-900 text-sm border-b border-slate-200 pb-2 flex items-center gap-1.5">
                      <Settings className="w-4 h-4 text-slate-500" />
                      <span>Configuration Status</span>
                    </h4>
                    <div className="space-y-3 font-medium">
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-400">Username:</span>
                        <span className="text-slate-800 font-extrabold">{user?.username}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-400">Email:</span>
                        <span className="text-slate-800 font-mono">{user?.email}</span>
                      </div>
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-400">Registered ID:</span>
                        <span className="text-blue-600 font-bold font-mono">{userId}</span>
                      </div>
                      <div className="flex justify-between py-1">
                        <span className="text-slate-400">Socket.io Service:</span>
                        <span className={`font-bold flex items-center gap-1.5 ${socketConnected ? "text-emerald-500" : "text-rose-500"}`}>
                          <span className={`w-2 h-2 rounded-full ${socketConnected ? "bg-emerald-500 animate-pulse" : "bg-rose-500"}`} />
                          <span>{socketConnected ? "Online" : "Disconnected"}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="p-4 bg-slate-50 border-t border-slate-200 shrink-0 text-center text-[10px] text-slate-400 flex items-center justify-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                <span>SCMS Notification Hub &copy; 2026</span>
              </div>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Dashboard;