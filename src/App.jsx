import React, { useState, useReducer, useEffect, useMemo, useRef } from "react";
import { 
  LayoutDashboard, Receipt, TrendingUp, Plus, Search, Filter, Download as DownloadIcon, 
  MoreVertical, Edit2, Trash2, ArrowUpRight, ArrowDownRight, Wallet, PiggyBank, 
  ChevronLeft, ChevronRight, Moon, Sun, Bell, Menu, LogOut, Settings, User, 
  Calendar, DollarSign, Activity, BarChart3, PieChart as PieChartIcon, X,
  CheckCircle2, AlertCircle, Lock, Mail, Eye, EyeOff
} from "lucide-react";
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, BarChart, Bar, Legend 
} from "recharts";
import { motion, AnimatePresence } from "framer-motion";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Utilities **/
function cn(...inputs) { return twMerge(clsx(inputs)); }

const CATEGORIES = ["Food", "Transport", "Shopping", "Entertainment", "Health", "Salary", "Freelance", "Utilities", "Rent"];
const COLORS = { Food: "#f87171", Transport: "#60a5fa", Shopping: "#fbbf24", Entertainment: "#c084fc", Health: "#34d399", Salary: "#00d4aa", Freelance: "#f5c842", Utilities: "#94a3b8", Rent: "#f472b6" };

const generateMockTransactions = (userId) => {
  const transactions = [];
  const now = new Date();
  for (let i = 0; i < 35; i++) {
    const isIncome = Math.random() > 0.7;
    const category = isIncome ? (Math.random() > 0.5 ? "Salary" : "Freelance") : CATEGORIES.filter(c => c !== "Salary" && c !== "Freelance")[Math.floor(Math.random() * 7)];
    const date = new Date(now.getFullYear(), now.getMonth() - Math.floor(Math.random() * 6), Math.floor(Math.random() * 28) + 1);
    transactions.push({ id: Math.random().toString(36).substr(2, 9), date: date.toISOString().split("T")[0], description: isIncome ? `Payout from Client ${i}` : `Transaction ${i} for ${category}`, amount: isIncome ? (1500 + Math.random() * 3000) : (10 + Math.random() * 400), category, type: isIncome ? "income" : "expense", userId });
  }
  return transactions.sort((a, b) => new Date(b.date) - new Date(a.date));
};

/** State Management **/
const getInitialState = () => {
  const user = JSON.parse(localStorage.getItem("finflow_user"));
  const allTx = JSON.parse(localStorage.getItem("finflow_tx")) || [];
  const userTx = user ? allTx.filter(tx => tx.userId === user.id) : [];
  if (user && userTx.length === 0) {
    const mocks = generateMockTransactions(user.id);
    const updatedAllTx = [...allTx, ...mocks];
    localStorage.setItem("finflow_tx", JSON.stringify(updatedAllTx));
    return { user, transactions: mocks, role: user.role || "Admin", activeTab: "Dashboard", filters: { search: "", category: "All", type: "All", month: "All" }, sort: { key: "date", direction: "desc" }, toasts: [] };
  }
  return { user, transactions: userTx, role: user?.role || "Admin", activeTab: "Dashboard", filters: { search: "", category: "All", type: "All", month: "All" }, sort: { key: "date", direction: "desc" }, toasts: [] };
};

function appReducer(state, action) {
  switch (action.type) {
    case "LOGIN":
      localStorage.setItem("finflow_user", JSON.stringify(action.payload));
      const allTx = JSON.parse(localStorage.getItem("finflow_tx")) || [];
      const userTx = allTx.filter(tx => tx.userId === action.payload.id);
      return { ...state, user: action.payload, transactions: userTx };
    case "LOGOUT":
      localStorage.removeItem("finflow_user");
      return { ...state, user: null, transactions: [] };
    case "ADD_TRANSACTION": {
      const newTx = { ...action.payload, userId: state.user.id };
      const updatedTx = [newTx, ...state.transactions];
      const allTransactions = JSON.parse(localStorage.getItem("finflow_tx")) || [];
      localStorage.setItem("finflow_tx", JSON.stringify([...allTransactions, newTx]));
      return { ...state, transactions: updatedTx, toasts: [...state.toasts, { id: Date.now(), title: "Success", message: "Transaction added!", type: "success" }] };
    }
    case "EDIT_TRANSACTION": {
      const updatedTx = state.transactions.map(t => t.id === action.payload.id ? action.payload : t);
      const allTransactions = JSON.parse(localStorage.getItem("finflow_tx")) || [];
      localStorage.setItem("finflow_tx", JSON.stringify(allTransactions.map(t => t.id === action.payload.id ? action.payload : t)));
      return { ...state, transactions: updatedTx, toasts: [...state.toasts, { id: Date.now(), title: "Updated", message: "Transaction details saved.", type: "success" }] };
    }
    case "DELETE_TRANSACTION": {
      const updatedTx = state.transactions.filter(t => t.id !== action.payload);
      const allTransactions = JSON.parse(localStorage.getItem("finflow_tx")) || [];
      localStorage.setItem("finflow_tx", JSON.stringify(allTransactions.filter(t => t.id !== action.payload)));
      return { ...state, transactions: updatedTx, toasts: [...state.toasts, { id: Date.now(), title: "Deleted", message: "Transaction removed.", type: "warning" }] };
    }
    case "SET_ROLE": return { ...state, role: action.payload };
    case "SET_TAB": return { ...state, activeTab: action.payload };
    case "SET_FILTER": return { ...state, filters: { ...state.filters, ...action.payload } };
    case "SET_SORT": return { ...state, sort: action.payload };
    case "REMOVE_TOAST": return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };
    default: return state;
  }
}

/** Components **/
const UI_POLISH = {
  glass: "bg-card/60 backdrop-blur-md border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]",
  input: "w-full bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 outline-none focus:border-accent ring-accent/20 transition-all focus:ring-4 text-sm font-medium",
  btn_primary: "py-2.5 rounded-xl bg-accent text-zinc-900 font-bold hover:shadow-[0_0_20px_rgba(0,212,170,0.4)] transition-all flex items-center justify-center gap-2",
  btn_secondary: "py-2.5 rounded-xl border border-white/10 font-medium hover:bg-white/5 transition-colors text-white/80"
};

const AnimatedCounter = ({ value, prefix = "", suffix = "" }) => {
  const [displayValue, setDisplayValue] = useState(0);
  useEffect(() => {
    let start = 0; const duration = 800;
    const step = (ts) => { if (!start) start = ts; const progress = Math.min((ts - start) / duration, 1); setDisplayValue(progress * value); if (progress < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }, [value]);
  return <span className="font-mono">{prefix}{new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(displayValue)}{suffix}</span>;
};

const Login = ({ onLogin }) => {
  const [email, setEmail] = useState(""); const [pwd, setPwd] = useState("");
  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-6 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-accent/5 rounded-full blur-[120px]" />
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className={cn("relative w-full max-w-md p-8 rounded-3xl", UI_POLISH.glass)}>
        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-accent to-highlight flex items-center justify-center mb-4">
            <Activity className="text-zinc-900" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white">Welcome to FinFlow</h1>
          <p className="text-sm text-white/40 mt-1">Luxury wealth management at your fingertips.</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); onLogin({ id: 'user-1', name: 'Alex Morgan', email, role: 'Admin' }); }} className="space-y-4">
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-white/30 tracking-widest ml-1">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} className={cn(UI_POLISH.input, "pl-11")} placeholder="alex@morgan.com" required />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] uppercase font-bold text-white/30 tracking-widest ml-1">Password</label>
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-white/20" size={16} />
              <input type="password" value={pwd} onChange={e => setPwd(e.target.value)} className={cn(UI_POLISH.input, "pl-11")} placeholder="••••••••" required />
            </div>
          </div>
          <button type="submit" className={cn(UI_POLISH.btn_primary, "w-full mt-4")}>Enter Terminal <ChevronRight size={18} /></button>
        </form>
        <div className="mt-8 pt-6 border-t border-white/5 flex justify-center gap-4">
          <div className="flex -space-x-2">
            {[1,2,3].map(i => <div key={i} className="w-6 h-6 rounded-full border-2 border-zinc-900 bg-white/10" />)}
          </div>
          <p className="text-[10px] font-medium text-white/40 leading-tight">Join 2,400+ elite users<br />tracking their assets today.</p>
        </div>
      </motion.div>
    </div>
  );
};

export default function App() {
  const [state, dispatch] = useReducer(appReducer, null, getInitialState);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { const t = setTimeout(() => setIsLoading(false), 1200); return () => clearTimeout(t); }, []);

  const summary = useMemo(() => {
    const totalBalance = state?.transactions.reduce((acc, t) => acc + (t.type === "income" ? t.amount : -t.amount), 0) || 0;
    const now = new Date();
    const currentMonthTx = state?.transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }) || [];
    const monthlyIncome = currentMonthTx.filter(t => t.type === "income").reduce((acc, t) => acc + t.amount, 0);
    const monthlyExpense = currentMonthTx.filter(t => t.type === "expense").reduce((acc, t) => acc + t.amount, 0);
    const savingsRate = monthlyIncome > 0 ? ((monthlyIncome - monthlyExpense) / monthlyIncome) * 100 : 0;
    return { totalBalance, monthlyIncome, monthlyExpense, savingsRate };
  }, [state?.transactions]);

  const filteredTransactions = useMemo(() => {
    if (!state) return [];
    let res = state.transactions.filter(t => {
      const matchS = t.description.toLowerCase().includes(state.filters.search.toLowerCase());
      const matchC = state.filters.category === "All" || t.category === state.filters.category;
      const matchT = state.filters.type === "All" || t.type === state.filters.type;
      const matchM = state.filters.month === "All" || new Date(t.date).getMonth() === parseInt(state.filters.month);
      return matchS && matchC && matchT && matchM;
    });
    return res.sort((a, b) => {
      const aV = state.sort.key === "amount" ? a.amount : new Date(a.date);
      const bV = state.sort.key === "amount" ? b.amount : new Date(b.date);
      return state.sort.direction === "asc" ? (aV > bV ? 1 : -1) : (aV < bV ? 1 : -1);
    });
  }, [state?.transactions, state?.filters, state?.sort]);

  const trendData = useMemo(() => {
    if (!state) return [];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const res = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mLabel = months[d.getMonth()];
      const mTransactions = state.transactions.filter(t => { const td = new Date(t.date); return td.getMonth() === d.getMonth() && td.getFullYear() === d.getFullYear(); });
      const income = mTransactions.filter(t => t.type === "income").reduce((acc, t) => acc + t.amount, 0);
      const expense = mTransactions.filter(t => t.type === "expense").reduce((acc, t) => acc + t.amount, 0);
      res.push({ name: mLabel, balance: income - expense, income, expense });
    }
    return res;
  }, [state?.transactions]);

  if (!state?.user) return <Login onLogin={(user) => dispatch({ type: "LOGIN", payload: user })} />;

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background font-sans text-zinc-100 overflow-x-hidden selection:bg-accent/30">
      <style>{`@import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&display=swap'); body { background-color: #0a0a0f; background-image: radial-gradient(circle at 2px 2px, rgba(255,255,255,0.03) 1px, transparent 0); background-size: 32px 32px; }`}</style>
      
      {/* Toast Overlay */}
      <div className="fixed top-6 right-6 z-[100] space-y-3">
        <AnimatePresence>
          {state.toasts.map(t => (
            <motion.div key={t.id} initial={{ x: 300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 300, opacity: 0 }} className={cn("p-4 rounded-2xl glass border-l-4 flex items-center gap-3 w-80", t.type === 'success' ? 'border-accent' : 'border-highlight')}>
              <div className={cn("p-2 rounded-full", t.type === 'success' ? 'bg-accent/20 text-accent' : 'bg-highlight/20 text-highlight')}>{t.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}</div>
              <div className="flex-1"><p className="text-xs font-bold">{t.title}</p><p className="text-[10px] text-white/40">{t.message}</p></div>
              <button onClick={() => dispatch({ type: "REMOVE_TOAST", payload: t.id })} className="text-white/20 hover:text-white"><X size={14} /></button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Sidebar */}
      <aside className={cn("hidden md:flex flex-col border-r border-white/5 glass transition-all duration-500 h-screen sticky top-0", isSidebarOpen ? "w-64" : "w-20")}>
        <div className="p-6 flex items-center justify-between">
          <div className={cn("flex items-center gap-3 transition-opacity", isSidebarOpen ? "opacity-100" : "opacity-0 w-0 overflow-hidden")}>
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-accent to-highlight flex items-center justify-center"><Activity size={18} className="text-zinc-900" /></div>
            <span className="font-bold text-xl tracking-tight">FinFlow</span>
          </div>
          <button onClick={() => setIsSidebarOpen(!isSidebarOpen)} className="p-2 hover:bg-white/5 rounded-lg transition-colors">{isSidebarOpen ? <ChevronLeft size={18} /> : <ChevronRight size={18} />}</button>
        </div>
        <nav className="flex-1 px-4 space-y-2 mt-8">
          {[
            { id: "Dashboard", icon: LayoutDashboard },
            { id: "Transactions", icon: Receipt },
            { id: "Insights", icon: TrendingUp },
          ].map(item => (
            <button key={item.id} onClick={() => dispatch({ type: "SET_TAB", payload: item.id })} className={cn("w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all", state.activeTab === item.id ? "bg-accent/10 text-accent border border-accent/20" : "text-white/40 hover:text-white hover:bg-white/5")}>
              <item.icon size={20} />
              {isSidebarOpen && <span className="text-sm font-bold">{item.id}</span>}
            </button>
          ))}
        </nav>
        <div className="p-4 border-t border-white/5">
          <div className={cn("flex items-center gap-3 p-2 rounded-xl bg-white/5 overflow-hidden", !isSidebarOpen && "justify-center px-0")}>
            <div className="w-10 h-10 rounded-full border-2 border-accent/20 p-0.5"><div className="w-full h-full rounded-full bg-zinc-800 flex items-center justify-center text-white/60"><User size={20} /></div></div>
            {isSidebarOpen && <div className="flex-1 overflow-hidden"><p className="text-xs font-bold truncate">{state.user.name}</p><p className="text-[10px] text-accent font-bold uppercase">{state.role}</p></div>}
            {isSidebarOpen && <button onClick={() => dispatch({ type: "LOGOUT" })} className="p-1.5 hover:text-red-400 transition-colors"><LogOut size={16} /></button>}
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto pb-24 md:pb-8">
        <header className="sticky top-0 z-40 glass border-b border-white/5 px-6 py-4 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-4">
            <div className="md:hidden w-8 h-8 rounded-lg bg-accent flex items-center justify-center"><Activity className="text-zinc-900" size={18} /></div>
            <div><h1 className="text-xl font-bold">{state.activeTab}</h1><p className="text-xs text-white/40 font-medium">Identity: {state.user.email} • {new Date().toLocaleDateString(undefined, { month: 'long', day: 'numeric', year: 'numeric' })}</p></div>
          </div>
          <div className="flex items-center gap-3">
            <select value={state.role} onChange={e => dispatch({ type: "SET_ROLE", payload: e.target.value })} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2 text-xs font-bold outline-none cursor-pointer hover:bg-white/10 ring-accent/20 focus:ring-4 transition-all uppercase tracking-wider">
              <option value="Admin">Admin</option>
              <option value="Viewer">Viewer</option>
            </select>
            <button className="p-2.5 rounded-xl border border-white/10 bg-white/5 hover:text-white transition-all"><Bell size={18} /></button>
          </div>
        </header>

        <div className="p-6">
          <AnimatePresence mode="wait">
            <motion.div key={state.activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} className="space-y-8">
              {state.activeTab === "Dashboard" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {[
                      { l: "Total Balance", v: summary.totalBalance, i: Wallet, c: "text-accent", p: "+12.5%", t: "up" },
                      { l: "Monthly Income", v: summary.monthlyIncome, i: ArrowUpRight, c: "text-accent", p: "+8.2%", t: "up" },
                      { l: "Monthly Expenses", v: summary.monthlyExpense, i: ArrowDownRight, c: "text-red-400", p: "-2.4%", t: "down" },
                      { l: "Savings Rate", v: summary.savingsRate, i: PiggyBank, c: "text-highlight", p: "+4.1%", t: "up", s: "%" },
                    ].map((card, idx) => (
                      <div key={idx} className="glass p-6 rounded-3xl group hover:border-accent/30 transition-all relative overflow-hidden">
                        <div className="absolute -right-4 -top-4 w-24 h-24 bg-white/5 rounded-full blur-2xl group-hover:bg-accent/10 transition-colors" />
                        <div className="flex justify-between items-start mb-4">
                          <div className={cn("p-2.5 rounded-xl bg-white/5 border border-white/10", card.c)}><card.i size={20} /></div>
                          <div className={cn("px-2 py-0.5 rounded-lg text-[9px] font-bold flex items-center gap-1", card.t === 'up' ? 'bg-accent/20 text-accent' : 'bg-red-400/20 text-red-400')}>
                            {card.t === 'up' ? <ArrowUpRight size={10} /> : <ArrowDownRight size={10} />} {card.p}
                          </div>
                        </div>
                        <p className="text-[10px] font-bold uppercase tracking-widest text-white/40">{card.l}</p>
                        <div className="text-2xl font-bold mt-1 text-white"><AnimatedCounter value={card.v} prefix={card.s ? "" : "$"} suffix={card.s || ""} /></div>
                      </div>
                    ))}
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 glass p-6 rounded-3xl">
                      <div className="flex items-center justify-between mb-8">
                        <div><h3 className="text-lg font-bold">Balance Trend</h3><p className="text-xs text-white/40">Equity evolution over the last 6 months</p></div>
                        <div className="flex gap-1.5"><button className="px-3 py-1 rounded-full bg-accent text-zinc-900 text-[10px] font-extrabold uppercase">6M</button><button className="px-3 py-1 rounded-full bg-white/5 text-white/40 text-[10px] font-extrabold uppercase hover:bg-white/10">1Y</button></div>
                      </div>
                      <div className="h-[300px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <AreaChart data={trendData}>
                            <defs><linearGradient id="colorB" x1="0" y1="0" x2="0" y2="1"><stop offset="5%" stopColor="#00d4aa" stopOpacity={0.3}/><stop offset="95%" stopColor="#00d4aa" stopOpacity={0}/></linearGradient></defs>
                            <XAxis dataKey="name" stroke="#ffffff10" fontSize={10} dy={10} axisLine={false} tickLine={false} />
                            <YAxis stroke="#ffffff10" fontSize={10} axisLine={false} tickLine={false} tickFormatter={v => `$${v}`} />
                            <Tooltip contentStyle={{ backgroundColor: "#0f1520", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "16px", boxShadow: "0 20px 40px rgba(0,0,0,0.5)" }} />
                            <Area type="monotone" dataKey="balance" stroke="#00d4aa" strokeWidth={3} fill="url(#colorB)" />
                          </AreaChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    <div className="glass p-6 rounded-3xl flex flex-col items-center justify-center text-center space-y-4">
                      <div className="w-20 h-20 rounded-full bg-accent/10 flex items-center justify-center relative">
                        <div className="absolute inset-0 border-4 border-accent border-t-transparent rounded-full animate-spin" />
                        <PieChartIcon size={32} className="text-accent" />
                      </div>
                      <div>
                        <h3 className="text-xl font-bold">Goal Tracker</h3>
                        <p className="text-xs text-white/40 max-w-[180px] mt-2 leading-relaxed">You are currently <span className="text-accent font-bold">78%</span> closer to your monthly savings objective.</p>
                      </div>
                      <button className={cn(UI_POLISH.btn_secondary, "w-full text-xs")}>View Details</button>
                    </div>
                  </div>

                  <div className="glass rounded-3xl overflow-hidden">
                    <div className="p-6 border-b border-white/5 flex justify-between items-center"><h3 className="font-bold">Latest Activities</h3><button onClick={() => dispatch({ type: "SET_TAB", payload: "Transactions" })} className="text-[10px] font-bold text-accent uppercase tracking-wider hover:underline">View Ledger</button></div>
                    <div className="overflow-x-auto"><table className="w-full text-left">
                      <tbody className="divide-y divide-white/5">{state.transactions.slice(0, 5).map(tx => (
                        <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors group">
                          <td className="px-6 py-4"><div className="flex items-center gap-3"><div className="p-2 rounded-xl bg-white/5 text-white/40 group-hover:text-white transition-colors">{tx.type === 'income' ? <ArrowUpRight className="text-accent" size={16} /> : <ArrowDownRight size={16} />}</div><div className="max-w-[200px] truncate"><p className="text-sm font-bold">{tx.description}</p><p className="text-[10px] text-white/30 uppercase">{tx.category}</p></div></div></td>
                          <td className="px-6 py-4 text-right"><span className={cn("text-sm font-mono font-bold", tx.type === 'income' ? 'text-accent' : 'text-white')}>{tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}</span><p className="text-[10px] text-white/20">{tx.date}</p></td>
                        </tr>
                      ))}</tbody>
                    </table></div>
                  </div>
                </>
              )}

              {state.activeTab === "Transactions" && (
                <div className="space-y-6">
                  <div className={cn("p-4 rounded-2xl flex flex-col lg:flex-row gap-4 items-stretch lg:items-center", UI_POLISH.glass)}>
                    <div className="relative flex-1"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/20" size={18} /><input type="text" placeholder="Search entries..." value={state.filters.search} onChange={e => dispatch({ type: "SET_FILTER", payload: { search: e.target.value } })} className={cn(UI_POLISH.input, "pl-10")} /></div>
                    <div className="flex flex-wrap gap-2">
                      <select value={state.filters.category} onChange={e => dispatch({ type: "SET_FILTER", payload: { category: e.target.value } })} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-[10px] font-extrabold uppercase outline-none cursor-pointer hover:bg-white/10">{['All', ...CATEGORIES].map(c => <option key={c} value={c}>{c}</option>)}</select>
                      <select value={state.filters.type} onChange={e => dispatch({ type: "SET_FILTER", payload: { type: e.target.value } })} className="bg-white/5 border border-white/10 rounded-xl px-4 py-2.5 text-[10px] font-extrabold uppercase outline-none cursor-pointer hover:bg-white/10"><option value="All">All Types</option><option value="income">Income</option><option value="expense">Expense</option></select>
                    </div>
                    {state.role === "Admin" && <button onClick={() => { setEditingTx(null); setIsModalOpen(true); }} className={cn(UI_POLISH.btn_primary, "px-6")}><Plus size={18} /> New Activity</button>}
                  </div>
                  <div className="glass rounded-3xl overflow-hidden overflow-x-auto"><table className="w-full text-left">
                    <thead><tr className="bg-white/[0.02] border-b border-white/5">{['Date', 'Description', 'Category', 'Amount', state.role === "Admin" ? 'Actions' : ''].filter(Boolean).map(h => <th key={h} className={cn("px-6 py-5 text-[10px] font-bold text-white/30 uppercase tracking-widest", h === 'Amount' || h === 'Actions' ? 'text-right' : '')}>{h}</th>)}</tr></thead>
                    <tbody className="divide-y divide-white/5">{filteredTransactions.length > 0 ? filteredTransactions.map(tx => (
                      <tr key={tx.id} className="hover:bg-white/[0.01] transition-colors group">
                        <td className="px-6 py-5 text-xs text-white/60">{new Date(tx.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                        <td className="px-6 py-5 font-bold text-sm tracking-tight">{tx.description}</td>
                        <td className="px-6 py-5"><span className="px-3 py-1 rounded-full text-[9px] font-bold border border-white/5 bg-white/5" style={{ color: COLORS[tx.category] }}>{tx.category}</span></td>
                        <td className="px-6 py-5 text-right font-mono font-bold" style={{ color: tx.type === 'income' ? '#00d4aa' : '#fff' }}>{tx.type === 'income' ? '+' : '-'}${tx.amount.toFixed(2)}</td>
                        {state.role === "Admin" && <td className="px-6 py-5 text-right"><div className="flex justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity"><button onClick={() => { setEditingTx(tx); setIsModalOpen(true); }} className="p-2 hover:bg-white/10 rounded-lg text-white/30 hover:text-white"><Edit2 size={14} /></button><button onClick={() => dispatch({ type: "DELETE_TRANSACTION", payload: tx.id })} className="p-2 hover:bg-white/10 rounded-lg text-white/30 hover:text-red-400"><Trash2 size={14} /></button></div></td>}
                      </tr>
                    )) : <tr><td colSpan={5} className="py-20 text-center text-white/20 italic text-sm">No ledger entries found matching current view.</td></tr>}</tbody>
                  </table></div>
                </div>
              )}

              {state.activeTab === "Insights" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
                  <div className="glass p-8 rounded-[40px] relative overflow-hidden bg-gradient-to-br from-card to-zinc-950 border border-white/5">
                    <div className="absolute top-0 right-0 p-12 opacity-5 scale-150 rotate-12"><PiggyBank size={120} className="text-highlight" /></div>
                    <div className="relative z-10">
                      <div className="px-3 py-1 inline-block bg-highlight/20 border border-highlight/30 rounded-lg mb-6"><span className="text-[10px] font-extrabold text-highlight uppercase tracking-[0.2em]">Asset Growth Analysis</span></div>
                      <h2 className="text-4xl font-bold leading-tight mb-4">You're projected to grow <span className="text-highlight">18%</span> faster.</h2>
                      <p className="text-white/50 text-sm leading-relaxed mb-8 max-w-sm">Based on your recent <span className="text-white">Freelance</span> payouts and lowering <span className="text-white">Shopping</span> expenses, your liquidity will peak in early August.</p>
                      <button className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-white/5 border border-white/10 font-bold hover:bg-white/10 transition-all">Reveal Strategy <ChevronRight size={18} /></button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 w-full">
                    {[
                      { l: "Top Outlet", v: "Starbucks", s: "$2,400/yr", c: "border-accent" },
                      { l: "Month Peak", v: "March", s: "+42% Income", c: "border-highlight" },
                      { l: "Tax Reserve", v: "$12,450", s: "86% Complete", c: "border-white/20" },
                      { l: "Risk Score", v: "Low", s: "Market Neutral", c: "border-blue-400" },
                    ].map((i, idx) => (
                      <div key={idx} className={cn("glass p-6 rounded-3xl border-l-[3px]", i.c)}>
                        <p className="text-[9px] font-bold text-white/30 uppercase tracking-widest mb-1">{i.l}</p>
                        <h4 className="text-xl font-bold">{i.v}</h4>
                        <p className="text-[10px] text-white/40 mt-1">{i.s}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>

      {/* Admin Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setIsModalOpen(false)} className="absolute inset-0 bg-black/80 backdrop-blur-sm" />
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className={cn("relative w-full max-w-md p-8 rounded-3xl", UI_POLISH.glass)}>
              <div className="flex justify-between items-center mb-6"><h3 className="text-xl font-bold">{editingTx ? 'Update Entry' : 'New Ledger Entry'}</h3><button onClick={() => setIsModalOpen(false)} className="text-white/40 hover:text-white"><X size={20} /></button></div>
              <form onSubmit={e => {
                e.preventDefault();
                const fd = new FormData(e.target);
                const data = { description: fd.get('d'), amount: parseFloat(fd.get('a')), category: fd.get('c'), type: fd.get('t'), date: fd.get('dt'), id: editingTx?.id || Math.random().toString(36).substr(2,9) };
                dispatch({ type: editingTx ? "EDIT_TRANSACTION" : "ADD_TRANSACTION", payload: data });
                setIsModalOpen(false);
              }} className="space-y-4">
                <div><label className="text-[10px] uppercase font-bold text-white/40 ml-1">Title</label><input name="d" defaultValue={editingTx?.description} placeholder="e.g. AWS Invoice" className={UI_POLISH.input} required /></div>
                <div className="grid grid-cols-2 gap-4">
                  <div><label className="text-[10px] uppercase font-bold text-white/40 ml-1">Value ($)</label><input name="a" type="number" step="0.01" defaultValue={editingTx?.amount} className={UI_POLISH.input} required /></div>
                  <div><label className="text-[10px] uppercase font-bold text-white/40 ml-1">Type</label><select name="t" defaultValue={editingTx?.type || "expense"} className={UI_POLISH.input}><option value="expense">Expense</option><option value="income">Income</option></select></div>
                </div>
                <div><label className="text-[10px] uppercase font-bold text-white/40 ml-1">Classification</label><select name="c" defaultValue={editingTx?.category || "Utilities"} className={UI_POLISH.input}>{CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}</select></div>
                <div><label className="text-[10px] uppercase font-bold text-white/40 ml-1">Date</label><input name="dt" type="date" defaultValue={editingTx?.date || new Date().toISOString().split('T')[0]} className={UI_POLISH.input} required /></div>
                <div className="flex gap-4 pt-4"><button type="button" onClick={() => setIsModalOpen(false)} className={cn(UI_POLISH.btn_secondary, "flex-1")}>Cancel</button><button type="submit" className={cn(UI_POLISH.btn_primary, "flex-1")}>{editingTx ? 'Save' : 'Post'}</button></div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <AnimatePresence>{isLoading && <motion.div exit={{ opacity: 0 }} className="fixed inset-0 z-[100] bg-background flex flex-col items-center justify-center space-y-4"><div className="w-16 h-16 rounded-2xl bg-accent flex items-center justify-center animate-bounce shadow-[0_0_40px_rgba(0,212,170,0.4)]"><Activity className="text-zinc-900" size={32} /></div><p className="text-[10px] font-bold tracking-[0.4em] text-accent uppercase">Synchronizing Assets</p></motion.div>}</AnimatePresence>
    </div>
  );
}
