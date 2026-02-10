import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';
import AddMoneyModal from './AddMoneyModal';
import AddExpenseModal from './AddExpenseModal';
import TransactionHistory from './TransactionHistory';
import AnalyticsView from './AnalyticsView';

const PlusIcon = () => <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 4v16m8-8H4"></path></svg>;

export default function Dashboard() {
    const {
        totalAdded,
        totalExpense,
        currentBalance,
        memberStats,
        resetData,
        notes,
        addNote,
        deleteNote,
        getCookForDate,
        dataSyncEnabled,
        enableSync,
        disableSync
    } = useRoom();

    const [view, setView] = useState('dashboard');
    const [showAddMoney, setShowAddMoney] = useState(null);
    const [showAddExpense, setShowAddExpense] = useState(false);
    const [noteInputs, setNoteInputs] = useState({});

    const MEMBERS = ['SANUWAR HUSSAIN', 'NOOR ALAM', 'INAMUL HAQUE', 'ASRAFUL ALAM'];

    const handleReset = async () => {
        const code = prompt("Enter Security Code to RESET ALL DATA:");
        if (code) {
            const success = await resetData(code);
            if (success) alert("Data Reset Successfully");
            else alert("Invalid Code");
        }
    };

    // Cooking Logic
    const today = new Date();
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    // Safety checks
    const safeGetCook = (d) => typeof getCookForDate === 'function' ? getCookForDate(d) : '...';
    const todaysCook = safeGetCook(today);
    const tomorrowsCook = safeGetCook(tomorrow);

    const safeTotalExpense = typeof totalExpense === 'number' ? totalExpense : 0;
    const perPersonShare = safeTotalExpense / 4;

    const handleAddNote = async (member) => {
        const text = noteInputs[member];
        if (!text) return;
        const success = await addNote(member, text);
        if (success) {
            setNoteInputs(prev => ({ ...prev, [member]: '' }));
        }
    };

    const handleDeleteNote = async (id) => {
        const code = prompt("Enter Security Code to delete note:");
        if (code) {
            const success = await deleteNote(id, code);
            if (!success) alert("Invalid Code");
        }
    };

    const renderRosterView = () => {
        const days = [];
        for (let i = 0; i < 7; i++) {
            const d = new Date();
            d.setDate(d.getDate() + i);
            days.push({
                date: d.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' }),
                cook: getCookForDate(d),
                isToday: i === 0
            });
        }

        return (
            <div className="min-h-screen bg-gray-50 pb-20">
                <nav className="bg-white border-b border-gray-200 px-4 py-4 flex items-center gap-4 sticky top-0 z-20">
                    <button onClick={() => setView('dashboard')} className="text-gray-500 hover:text-green-600 transition-colors">
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10 19l-7-7m0 0l7-7m-7 7h18"></path></svg>
                    </button>
                    <h2 className="text-xl font-bold text-gray-900">Cooking Schedule</h2>
                </nav>
                <div className="max-w-3xl mx-auto p-4 space-y-3">
                    {days.map((day, idx) => (
                        <div key={idx} className={`p-5 rounded-2xl border flex justify-between items-center ${day.isToday ? 'bg-orange-50 border-orange-200 shadow-sm' : 'bg-white border-gray-100 shadow-sm'}`}>
                            <div>
                                <p className={`text-xs font-bold uppercase tracking-wider ${day.isToday ? 'text-orange-600' : 'text-gray-400'}`}>
                                    {day.date} {day.isToday && '(Today)'}
                                </p>
                                <p className="text-lg font-bold text-gray-800 mt-1">{day.cook}</p>
                            </div>
                            {day.isToday && <span className="text-2xl">👨‍🍳</span>}
                        </div>
                    ))}
                    <div className="mt-6 p-4 bg-blue-50 text-blue-800 rounded-xl text-sm border border-blue-100">
                        <strong>Rule:</strong> Each member cooks for 2 consecutive days. Cycle repeats automatically.
                    </div>
                </div>
            </div>
        );
    };

    if (view === 'history') return <TransactionHistory onBack={() => setView('dashboard')} />;
    if (view === 'analytics') return <AnalyticsView onBack={() => setView('dashboard')} />;
    if (view === 'roster') return renderRosterView();

    return (
        <div className="min-h-screen bg-gray-50 font-sans pb-24 text-gray-900 selection:bg-green-100 selection:text-green-900">
            {/* Navbar */}
            <nav className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 sm:px-6 py-3 flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <span className="text-xl font-extrabold text-transparent bg-clip-text bg-gradient-to-r from-green-600 to-emerald-800">
                        Room Expense Manager
                    </span>
                    {/* Data Sync Toggle */}
                    <button
                        onClick={() => {
                            if (dataSyncEnabled) {
                                // Optional: Allow disabling? Prompt doesn't specify, but safer to allow.
                                if (confirm("Turn OFF Data Sync? local changes won't be saved.")) disableSync();
                            } else {
                                const code = prompt("Enter Code to Enable Sync:");
                                if (enableSync(code)) {
                                    alert("Data Sync ENABLED for this device.");
                                } else if (code !== null) {
                                    alert("Invalid Code");
                                }
                            }
                        }}
                        className={`text-[10px] leading-tight px-2 py-1 rounded border font-bold uppercase tracking-wider transition-all ${dataSyncEnabled
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : 'bg-gray-100 text-gray-500 border-gray-200 hover:bg-gray-200'
                            }`}
                    >
                        {dataSyncEnabled ? '● Data Sync ON' : '○ Data Sync OFF'}
                    </button>
                </div>
                <div className="flex gap-2">
                    <button
                        onClick={handleReset}
                        className="text-xs px-3 py-1.5 rounded-full border border-red-200 text-red-600 hover:bg-red-50 font-medium transition-colors"
                    >
                        Reset
                    </button>
                    <button
                        onClick={() => setView('history')}
                        className="text-xs px-3 py-1.5 rounded-full bg-blue-50 text-blue-600 hover:bg-blue-100 font-bold transition-colors"
                    >
                        History
                    </button>
                    <button
                        onClick={() => setView('analytics')}
                        className="text-xs px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 hover:bg-gray-200 font-bold transition-colors"
                    >
                        Analytics
                    </button>
                    <button
                        onClick={() => setView('roster')}
                        className="text-xs px-3 py-1.5 rounded-full bg-orange-100 text-orange-700 hover:bg-orange-200 font-bold flex items-center gap-1 transition-colors"
                    >
                        🍳 Schedule
                    </button>
                </div>
            </nav>

            <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-6 space-y-8">

                {/* Hero / Overview Section */}
                <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {/* Cooking Card (Hero Highlight) */}
                    <div className="md:col-span-3 bg-gradient-to-r from-orange-500 to-red-500 rounded-3xl p-6 text-white shadow-xl shadow-orange-200 relative overflow-hidden flex flex-col sm:flex-row justify-between items-center">
                        <div className="relative z-10 text-center sm:text-left">
                            <p className="text-orange-100 text-xs font-bold uppercase tracking-widest mb-1">Today's Chef</p>
                            <h2 className="text-3xl font-extrabold mb-1">{todaysCook}</h2>
                            <p className="text-white/80 text-sm">Tomorrow: <span className="font-semibold">{tomorrowsCook}</span></p>
                        </div>
                        <div className="text-6xl sm:text-7xl opacity-90 mt-4 sm:mt-0">👨‍🍳</div>
                    </div>

                    {/* Stats Cards */}
                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between h-32">
                        <div>
                            <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Room Balance</p>
                            <h3 className={`text-3xl font-extrabold mt-1 ${currentBalance < 0 ? 'text-red-500' : 'text-gray-900'}`}>
                                ₹{currentBalance}
                            </h3>
                        </div>
                        {currentBalance < 0 && <span className="text-xs text-red-500 font-semibold bg-red-50 px-2 py-0.5 rounded w-fit">Negative Balance</span>}
                    </div>

                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between h-32">
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Total Expense</p>
                        <h3 className="text-3xl font-extrabold text-gray-900 mt-1">₹{totalExpense}</h3>
                        <p className="text-xs text-gray-400">₹{perPersonShare.toFixed(2)} / person</p>
                    </div>

                    <div className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 flex flex-col justify-between h-32">
                        <p className="text-gray-400 text-xs font-bold uppercase tracking-wider">Total Collected</p>
                        <h3 className="text-3xl font-extrabold text-green-600 mt-1">₹{totalAdded}</h3>
                    </div>
                </section>

                {/* Members Section */}
                <section>
                    <h3 className="text-xl font-bold text-gray-900 mb-4 px-2">Members & Notes</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {MEMBERS.map(member => {
                            const stats = (memberStats && memberStats[member]) || { totalAdded: 0, personalPaid: 0 };
                            const safeNotes = Array.isArray(notes) ? notes : [];
                            const memberNotes = safeNotes.filter(n => n.member === member);

                            return (
                                <div key={member} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 hover:shadow-md transition-shadow">
                                    <div className="flex justify-between items-center mb-4">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center text-lg font-bold text-gray-700">
                                                {member.charAt(0)}
                                            </div>
                                            <div>
                                                <h4 className="font-bold text-gray-900">{member}</h4>
                                                <p className="text-xs text-green-600 font-medium">Added: ₹{stats.totalAdded}</p>
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => setShowAddMoney({ name: member })}
                                            className="bg-green-50 hover:bg-green-100 text-green-700 p-2 rounded-full transition-colors"
                                        >
                                            <PlusIcon />
                                        </button>
                                    </div>

                                    {/* Notes Area */}
                                    <div className="bg-gray-50 rounded-xl p-3 border border-gray-100">
                                        <div className="space-y-2 mb-3 max-h-32 overflow-y-auto custom-scrollbar">
                                            {memberNotes.length === 0 && <p className="text-xs text-gray-400 italic">No notes.</p>}
                                            {memberNotes.map(note => (
                                                <div key={note.id} className="flex justify-between items-start group">
                                                    <p className="text-xs text-gray-600 leading-relaxed">{note.text}</p>
                                                    <button onClick={() => handleDeleteNote(note.id)} className="text-gray-300 hover:text-red-500 opacity-0 group-hover:opacity-100 transition-opacity">
                                                        &times;
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex gap-2">
                                            <input
                                                type="text"
                                                value={noteInputs[member] || ''}
                                                onChange={e => setNoteInputs(prev => ({ ...prev, [member]: e.target.value }))}
                                                placeholder="Add Note..."
                                                className="flex-1 bg-white text-gray-900 text-xs px-3 py-2 rounded-lg border border-gray-200 focus:border-green-500 focus:ring-1 focus:ring-green-500 outline-none transition-all placeholder-gray-400"
                                            />
                                            <button
                                                onClick={() => handleAddNote(member)}
                                                className="text-green-600 hover:text-green-800 text-xs font-bold px-2"
                                            >
                                                ADD
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </section>
            </main>

            {/* Primary Action Button (Bottom Right) */}
            <div className="fixed bottom-8 right-6 z-40">
                <button
                    onClick={() => setShowAddExpense(true)}
                    className="bg-gray-900 hover:bg-black text-white px-6 py-4 rounded-full shadow-2xl flex items-center gap-2 transform transition-transform hover:scale-105 active:scale-95 ring-4 ring-gray-100"
                >
                    <span className="text-2xl font-light leading-none mb-1">+</span>
                    <span className="font-bold tracking-wide">Expense</span>
                </button>
            </div>

            {/* Mobile Bottom Nav */}
            <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 p-3 flex justify-around items-center z-30 md:hidden">
                <button onClick={() => setView('dashboard')} className={`text-sm font-medium ${view === 'dashboard' ? 'text-green-600' : 'text-gray-400'}`}>
                    Home
                </button>
                <button onClick={() => setView('history')} className={`text-sm font-medium ${view === 'history' ? 'text-green-600' : 'text-gray-400'}`}>
                    History
                </button>
            </div>


            {/* Modals - Clean Styling */}
            {showAddMoney && (
                <AddMoneyModal
                    member={showAddMoney}
                    onClose={() => setShowAddMoney(null)}
                />
            )}
            {showAddExpense && (
                <AddExpenseModal onClose={() => setShowAddExpense(false)} />
            )}
        </div>
    );
}
