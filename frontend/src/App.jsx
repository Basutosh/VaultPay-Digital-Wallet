import { useState, useEffect } from "react";
import {
  Wallet,
  Send,
  PlusCircle,
  LogOut,
  ArrowUpRight,
  ArrowDownLeft,
  RefreshCw,
  ShieldCheck,
  LayoutDashboard,
  List,
  Copy,
  Check,
  CreditCard,
  Lock,
} from "lucide-react";
import api from "./api";

export default function App() {
  const [token, setToken] = useState(localStorage.getItem("wallet_token") || "");
  const [isRegister, setIsRegister] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");

  // Auth form
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Dashboard data
  const [wallet, setWallet] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  // Action forms
  const [topUpAmount, setTopUpAmount] = useState("");
  const [receiverWalletId, setReceiverWalletId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");

  // Feedback
  const [message, setMessage] = useState({ type: "", text: "" });

  const showNotice = (type, text) => {
    setMessage({ type, text });
    setTimeout(() => setMessage({ type: "", text: "" }), 4000);
  };

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const [walletRes, historyRes] = await Promise.all([
        api.get("/wallets/me"),
        api.get("/wallets/me/history?size=20"),
      ]);
      setWallet(walletRes.data);
      setHistory(historyRes.data.content || []);
    } catch (err) {
      if (err.response?.status === 401 || err.response?.status === 403) {
        handleLogout();
      } else {
        showNotice("error", "Failed to load wallet data.");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchDashboard();
    }
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegister ? "/auth/register" : "/auth/login";
      const payload = isRegister ? { fullName, email, password } : { email, password };
      const res = await api.post(endpoint, payload);
      localStorage.setItem("wallet_token", res.data.token);
      setToken(res.data.token);
      setPassword("");
      showNotice("success", isRegister ? "Account & wallet created!" : "Signed in successfully.");
    } catch (err) {
      showNotice("error", err.response?.data?.message || "Authentication failed.");
    }
  };

  const handleLogout = () => {
    localStorage.removeItem("wallet_token");
    setToken("");
    setWallet(null);
    setHistory([]);
    setActiveTab("overview");
  };

  const handleAddFunds = async (e) => {
    e.preventDefault();
    try {
      await api.post("/wallets/me/add-funds", {
        amount: parseFloat(topUpAmount),
        note: "Dashboard Top-Up",
      });
      setTopUpAmount("");
      showNotice("success", "Funds credited to your wallet.");
      fetchDashboard();
    } catch (err) {
      showNotice("error", err.response?.data?.message || "Could not add funds.");
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    try {
      const idempotencyKey = crypto.randomUUID();
      await api.post(
        "/transfers",
        {
          receiverWalletId: parseInt(receiverWalletId, 10),
          amount: parseFloat(transferAmount),
          note: transferNote || "Wallet Transfer",
        },
        {
          headers: {
            "Idempotency-Key": idempotencyKey,
          },
        }
      );
      setReceiverWalletId("");
      setTransferAmount("");
      setTransferNote("");
      showNotice("success", "Transfer settled with idempotent ledger entry.");
      fetchDashboard();
    } catch (err) {
      showNotice("error", err.response?.data?.message || "Transfer failed.");
    }
  };

  const copyWalletId = () => {
    if (!wallet?.id) return;
    navigator.clipboard.writeText(String(wallet.id));
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const totalCredits = history
    .filter((i) => i.entryType === "CREDIT")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  const totalDebits = history
    .filter((i) => i.entryType === "DEBIT")
    .reduce((sum, i) => sum + Number(i.amount), 0);

  // --- AUTH SCREEN (JUSPAY SPLIT-LAYOUT) ---
  if (!token) {
    return (
      <div className="min-h-screen bg-[#F7F9FC] flex flex-col lg:flex-row font-sans text-[#0B1221]">
        {/* Left Brand Panel */}
        <div className="hidden lg:flex lg:w-1/2 bg-[#0B1221] text-white p-14 flex-col justify-between relative overflow-hidden">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-[#0052FF]/20 rounded-full blur-3xl" />
          <div className="absolute bottom-0 left-0 w-80 h-80 bg-blue-500/10 rounded-full blur-3xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#0052FF] flex items-center justify-center shadow-lg shadow-blue-600/30">
              <Wallet className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-bold tracking-tight">VaultPay</span>
          </div>

          <div className="relative z-10 max-w-md space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/10 text-xs font-medium text-blue-200">
              <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
              Enterprise-grade Ledger Architecture
            </div>
            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Fast, reliable wallet infrastructure for instant transfers.
            </h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              Built with deadlock-free pessimistic locking, idempotency keys, and an append-only
              double-entry ledger so every rupee is accounted for.
            </p>
            <div className="grid grid-cols-2 gap-4 pt-4">
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs text-slate-400">Concurrency</p>
                <p className="text-sm font-semibold mt-1">Pessimistic Write Lock</p>
              </div>
              <div className="p-4 rounded-xl bg-white/5 border border-white/10">
                <p className="text-xs text-slate-400">Settlement</p>
                <p className="text-sm font-semibold mt-1">Double-Entry Ledger</p>
              </div>
            </div>
          </div>

          <p className="relative z-10 text-xs text-slate-500">
            VaultPay Core • Powered by Spring Boot &amp; MySQL
          </p>
        </div>

        {/* Right Form Panel */}
        <div className="flex-1 flex items-center justify-center p-6 sm:p-10">
          <div className="w-full max-w-md bg-white border border-slate-200/80 rounded-2xl p-8 shadow-sm">
            <div className="flex items-center gap-2.5 mb-6 lg:hidden">
              <div className="w-8 h-8 rounded-lg bg-[#0052FF] flex items-center justify-center">
                <Wallet className="w-4 h-4 text-white" />
              </div>
              <span className="text-lg font-bold tracking-tight">VaultPay</span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-[#0B1221]">
              {isRegister ? "Create an account" : "Welcome back"}
            </h2>
            <p className="text-sm text-slate-500 mt-1 mb-6">
              {isRegister
                ? "Set up your VaultPay account and get an INR wallet instantly."
                : "Sign in to manage your wallet, transfers, and ledger."}
            </p>

            {message.text && (
              <div
                className={`mb-5 px-4 py-3 rounded-lg text-sm border ${
                  message.type === "error"
                    ? "bg-red-50 border-red-200 text-red-700"
                    : "bg-emerald-50 border-emerald-200 text-emerald-700"
                }`}
              >
                {message.text}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-4">
              {isRegister && (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Basutosh Singh"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0B1221] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF] transition"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="basu@wallet.com"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0B1221] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF] transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#0B1221] placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF] transition"
                />
              </div>

              <button
                type="submit"
                className="w-full bg-[#0052FF] hover:bg-[#0043CC] text-white font-semibold py-2.5 rounded-lg text-sm shadow-sm transition cursor-pointer mt-2"
              >
                {isRegister ? "Create Wallet" : "Sign In"}
              </button>
            </form>

            <div className="mt-6 pt-5 border-t border-slate-100 text-center">
              <button
                onClick={() => {
                  setIsRegister(!isRegister);
                  setMessage({ type: "", text: "" });
                }}
                className="text-sm font-medium text-[#0052FF] hover:underline cursor-pointer"
              >
                {isRegister
                  ? "Already have an account? Sign in"
                  : "New to VaultPay? Create an account"}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const navItems = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "transfer", label: "Send Money", icon: Send },
    { id: "topup", label: "Add Funds", icon: PlusCircle },
    { id: "ledger", label: "Ledger History", icon: List },
  ];

  // --- DASHBOARD SCREEN (JUSPAY LIGHT CONSOLE) ---
  return (
    <div className="min-h-screen bg-[#F7F9FC] text-[#0B1221] flex font-sans">
      {/* Sidebar */}
      <aside className="hidden md:flex w-64 bg-white border-r border-slate-200 flex-col justify-between shrink-0">
        <div>
          <div className="h-16 px-6 flex items-center gap-2.5 border-b border-slate-100">
            <div className="w-8 h-8 rounded-lg bg-[#0052FF] flex items-center justify-center">
              <Wallet className="w-4 h-4 text-white" />
            </div>
            <span className="font-bold text-base tracking-tight">VaultPay</span>
          </div>

          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-[#EFF4FF] text-[#0052FF]"
                      : "text-slate-600 hover:bg-slate-50 hover:text-[#0B1221]"
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="p-4 border-t border-slate-100 space-y-3">
          <div className="px-3 py-2.5 rounded-lg bg-slate-50 border border-slate-200/70">
            <p className="text-[11px] font-medium text-slate-500">Signed in as</p>
            <p className="text-xs font-semibold text-[#0B1221] truncate mt-0.5">
              {wallet?.ownerName || "User"}
            </p>
            <p className="text-[11px] text-slate-500 truncate">{wallet?.ownerEmail}</p>
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-600 border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="h-16 bg-white border-b border-slate-200 px-6 flex items-center justify-between sticky top-0 z-10">
          <div className="flex items-center gap-3">
            <h1 className="text-lg font-semibold text-[#0B1221]">
              {navItems.find((n) => n.id === activeTab)?.label}
            </h1>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              {wallet?.status || "ACTIVE"}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={copyWalletId}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:bg-slate-100 transition cursor-pointer"
            >
              <span>Wallet ID: #{wallet?.id ?? "—"}</span>
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-emerald-600" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
            <button
              onClick={fetchDashboard}
              className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Sync
            </button>
            <button
              onClick={handleLogout}
              className="md:hidden inline-flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600"
            >
              <LogOut className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="md:hidden flex gap-1 px-4 py-2 bg-white border-b border-slate-200 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                activeTab === item.id
                  ? "bg-[#EFF4FF] text-[#0052FF]"
                  : "text-slate-600"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 space-y-6">
          {message.text && (
            <div
              className={`px-4 py-3 rounded-xl text-sm font-medium border ${
                message.type === "error"
                  ? "bg-red-50 border-red-200 text-red-700"
                  : "bg-emerald-50 border-emerald-200 text-emerald-700"
              }`}
            >
              {message.text}
            </div>
          )}

          {/* KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500">Available Balance</span>
                <CreditCard className="w-4 h-4 text-[#0052FF]" />
              </div>
              <p className="text-3xl font-bold tracking-tight text-[#0B1221]">
                ₹{" "}
                {Number(wallet?.balance || 0).toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-400 mt-1.5">
                Daily limit: ₹{Number(wallet?.dailyLimit || 0).toLocaleString("en-IN")}
              </p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500">Total Credits</span>
                <div className="w-6 h-6 rounded-md bg-emerald-50 flex items-center justify-center text-emerald-600">
                  <ArrowDownLeft className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#0B1221]">
                ₹{" "}
                {totalCredits.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-emerald-600 font-medium mt-1.5">Recent inflow</p>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-medium text-slate-500">Total Debits</span>
                <div className="w-6 h-6 rounded-md bg-red-50 flex items-center justify-center text-red-600">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </div>
              </div>
              <p className="text-2xl font-bold text-[#0B1221]">
                ₹{" "}
                {totalDebits.toLocaleString("en-IN", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </p>
              <p className="text-xs text-slate-500 font-medium mt-1.5">Recent outflow</p>
            </div>
          </div>

          {/* Action Forms */}
          {(activeTab === "overview" || activeTab === "topup" || activeTab === "transfer") && (
            <div className={`grid grid-cols-1 ${activeTab === "overview" ? "lg:grid-cols-2" : "max-w-xl"} gap-6`}>
              {(activeTab === "overview" || activeTab === "topup") && (
                <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                  <div className="flex items-center gap-2.5 mb-1">
                    <PlusCircle className="w-5 h-5 text-[#0052FF]" />
                    <h2 className="font-semibold text-base text-[#0B1221]">Add Funds</h2>
                  </div>
                  <p className="text-xs text-slate-500 mb-5">
                    Instantly credit your wallet with a verified ledger entry.
                  </p>
                  <form onSubmit={handleAddFunds} className="space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Amount (INR)
                      </label>
                      <input
                        type="number"
                        min="1"
                        step="0.01"
                        required
                        value={topUpAmount}
                        onChange={(e) => setTopUpAmount(e.target.value)}
                        placeholder="1000.00"
                        className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-[#0052FF] hover:bg-[#0043CC] text-white font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
                    >
                      Credit Wallet
                    </button>
                  </form>
                </section>
              )}

              {(activeTab === "overview" || activeTab === "transfer") && (
                <section className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center gap-2.5">
                      <Send className="w-5 h-5 text-[#0052FF]" />
                      <h2 className="font-semibold text-base text-[#0B1221]">Send Money</h2>
                    </div>
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                      <Lock className="w-3 h-3" />
                      Idempotent
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mb-5">
                    Transfer atomically to any registered VaultPay Wallet ID.
                  </p>
                  <form onSubmit={handleTransfer} className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Recipient Wallet ID
                        </label>
                        <input
                          type="number"
                          min="1"
                          required
                          value={receiverWalletId}
                          onChange={(e) => setReceiverWalletId(e.target.value)}
                          placeholder="e.g. 2"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF]"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1.5">
                          Amount (INR)
                        </label>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          required
                          value={transferAmount}
                          onChange={(e) => setTransferAmount(e.target.value)}
                          placeholder="500.00"
                          className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1.5">
                        Note (Optional)
                      </label>
                      <input
                        type="text"
                        value={transferNote}
                        onChange={(e) => setTransferNote(e.target.value)}
                        placeholder="Invoice settlement"
                        className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[#0052FF]/20 focus:border-[#0052FF]"
                      />
                    </div>
                    <button
                      type="submit"
                      className="w-full bg-[#0B1221] hover:bg-slate-800 text-white font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
                    >
                      Initiate Transfer
                    </button>
                  </form>
                </section>
              )}
            </div>
          )}

          {/* Ledger Table */}
          {(activeTab === "overview" || activeTab === "ledger") && (
            <section className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
                <div>
                  <h2 className="font-semibold text-base text-[#0B1221]">Ledger Transactions</h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Immutable double-entry audit log
                  </p>
                </div>
                <span className="text-xs font-medium text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md">
                  {history.length} entries
                </span>
              </div>

              {history.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-sm font-medium text-slate-600">No ledger entries yet</p>
                  <p className="text-xs text-slate-400 mt-1">
                    Add funds or send a transfer to see transactions here.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="bg-slate-50 border-b border-slate-200">
                      <tr className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="px-6 py-3">Type</th>
                        <th className="px-6 py-3">Reference ID</th>
                        <th className="px-6 py-3 text-right">Amount</th>
                        <th className="px-6 py-3 text-right">Balance After</th>
                        <th className="px-6 py-3 text-right">Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {history.map((item) => {
                        const isCredit = item.entryType === "CREDIT";
                        return (
                          <tr key={item.id} className="hover:bg-slate-50/80 transition">
                            <td className="px-6 py-4">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium ${
                                  isCredit
                                    ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                    : "bg-red-50 text-red-700 border border-red-200"
                                }`}
                              >
                                {isCredit ? (
                                  <ArrowDownLeft className="w-3 h-3" />
                                ) : (
                                  <ArrowUpRight className="w-3 h-3" />
                                )}
                                {item.entryType}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-mono text-xs text-slate-600">
                              {item.referenceId?.slice(0, 14)}…
                            </td>
                            <td
                              className={`px-6 py-4 text-right font-mono font-semibold ${
                                isCredit ? "text-emerald-600" : "text-red-600"
                              }`}
                            >
                              {isCredit ? "+" : "-"}₹{Number(item.amount).toFixed(2)}
                            </td>
                            <td className="px-6 py-4 text-right font-mono text-slate-700">
                              ₹{Number(item.balanceAfter).toFixed(2)}
                            </td>
                            <td className="px-6 py-4 text-right text-xs text-slate-500">
                              {new Date(item.createdAt).toLocaleString()}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </main>
      </div>
    </div>
  );
}