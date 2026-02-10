import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export default function TransactionHistory({ onBack }) {
    const { transactions, deleteHistory, deleteTransaction, totalAdded, totalExpense, currentBalance, loading } = useRoom();
    const [filterDate, setFilterDate] = useState('');
    const [filterMonth, setFilterMonth] = useState('');
    const [filterMember, setFilterMember] = useState('');
    const [filterCategory, setFilterCategory] = useState('');

    const MEMBERS = ['SANUWAR HUSSAIN', 'NOOR ALAM', 'INAMUL HAQUE', 'ASRAFUL ALAM'];

    // PDF Export Logic
    const handleExportPDF = () => {
        const doc = new jsPDF();

        // Title
        doc.setFontSize(18);
        doc.text("Room Expense Report", 14, 22);
        doc.setFontSize(11);
        doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);

        // Summary Section
        autoTable(doc, {
            startY: 40,
            head: [['Metric', 'Value']],
            body: [
                ['Total Money Added', `Rs. ${totalAdded}`],
                ['Total Expense', `Rs. ${totalExpense}`],
                ['Current Balance', `Rs. ${currentBalance}`],
                ['Per Person Share', `Rs. ${(totalExpense / 4).toFixed(2)}`]
            ],
            theme: 'grid',
            headStyles: { fillColor: [41, 128, 185] },
        });

        // Transactions Table
        const tableBody = transactions.map(tx => [
            tx.date,
            tx.description || tx.type, // Leaving description here for backward compatibility
            tx.type === 'ADD_MONEY' ? 'Added' : 'Expense',
            tx.amount,
            tx.type === 'ADD_MONEY' ? tx.member : tx.paidBy,
            tx.category || '-',
            tx.paymentMode || '-'
        ]);

        autoTable(doc, {
            startY: doc.lastAutoTable.finalY + 10,
            head: [['Date', 'Description', 'Type', 'Amount', 'Person', 'Category', 'Mode']],
            body: tableBody,
            theme: 'striped',
            headStyles: { fillColor: [22, 160, 133] },
            styles: { fontSize: 8 }
        });

        doc.save(`room_expenses_${new Date().toISOString().split('T')[0]}.pdf`);
    };

    const handleDeleteHistory = async () => {
        if (!window.confirm("WARNING: This will permanently delete transaction history. Are you sure?")) return;
        const code = prompt("Enter Security Code to DELETE HISTORY:");
        if (code) {
            const success = await deleteHistory(code);
            if (!success) alert("Invalid Code or Error");
        }
    };

    // Filter Logic
    const filteredTransactions = transactions.filter(tx => {
        if (filterDate && tx.date !== filterDate) return false;
        if (filterMonth && !tx.date.startsWith(filterMonth)) return false;
        if (filterMember) {
            const involvedPerson = tx.member || tx.paidBy;
            if (involvedPerson !== filterMember) return false;
        }
        if (filterCategory && tx.category !== filterCategory) return false;
        return true;
    });

    return (
        <div className="min-h-screen bg-gray-50 pb-20 font-sans selection:bg-green-100 selection:text-green-900">
            {/* Sticky Header */}
            <nav className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b border-gray-200 px-4 py-4 flex items-center justify-between shadow-sm">
                <button
                    onClick={onBack}
                    className="flex items-center gap-2 text-gray-600 hover:text-gray-900 transition-colors bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-full text-sm font-medium"
                >
                    &larr; Back
                </button>
                <h2 className="text-lg font-bold text-gray-900">History</h2>
                <div className="w-16"></div> {/* Spacer balance */}
            </nav>

            <div className="max-w-3xl mx-auto p-4 space-y-4">
                {/* Controls */}
                <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                        <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="bg-gray-50 text-gray-900 p-2.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all" placeholder="Date" />
                        <input type="month" value={filterMonth} onChange={e => setFilterMonth(e.target.value)} className="bg-gray-50 text-gray-900 p-2.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all" />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                        <select value={filterMember} onChange={e => setFilterMember(e.target.value)} className="bg-gray-50 text-gray-900 p-2.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all">
                            <option value="">All Members</option>
                            {MEMBERS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                        <input type="text" value={filterCategory} onChange={e => setFilterCategory(e.target.value)} className="bg-gray-50 text-gray-900 p-2.5 rounded-lg border border-gray-200 text-sm outline-none focus:border-green-500 focus:ring-1 focus:ring-green-500 transition-all" placeholder="Category..." />
                    </div>
                    <div className="flex gap-3 pt-2">
                        <button onClick={handleExportPDF} className="flex-1 bg-gray-900 hover:bg-black text-white py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-gray-200 transition-all transform active:scale-95 flex items-center justify-center gap-2">
                            <span>📄</span> Export PDF
                        </button>
                        <button onClick={handleDeleteHistory} className="flex-1 bg-white hover:bg-red-50 text-red-600 border border-red-100 py-2.5 rounded-xl text-sm font-bold transition-colors">
                            Clear History
                        </button>
                    </div>
                </div>

                {/* List */}
                <div className="space-y-3">
                    {loading ? <p className="text-center text-gray-400 py-8">Loading transactions...</p> :
                        filteredTransactions.length === 0 ?
                            <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 border-dashed">
                                <p className="text-gray-400">No transactions found.</p>
                            </div> :
                            filteredTransactions.map(tx => (
                                <div key={tx.id} className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm flex justify-between items-center hover:shadow-md transition-shadow">
                                    <div className="flex-1 min-w-0 pr-4">
                                        <div className="flex items-center gap-2 mb-1.5">
                                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full tracking-wide ${tx.type === 'ADD_MONEY' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                                                {tx.type === 'ADD_MONEY' ? 'ADDED' : 'EXPENSE'}
                                            </span>
                                            <span className="text-xs text-gray-400 font-medium">{tx.date}</span>
                                        </div>
                                        <p className="text-gray-900 font-bold truncate">{tx.description || tx.type.replace('_', ' ')}</p>
                                        <div className="flex flex-wrap gap-x-3 text-xs text-gray-500 mt-0.5">
                                            <span>{tx.type === 'ADD_MONEY' ? `By: ${tx.member}` : `Paid By: ${tx.paidBy} • ${tx.category}`}</span>
                                        </div>
                                        {tx.paymentMode && (
                                            <p className="text-[10px] text-gray-400 uppercase tracking-wide mt-1">
                                                Via: {tx.paymentMode}
                                            </p>
                                        )}
                                    </div>
                                    <div className="text-right flex flex-col items-end">
                                        <span className={`text-lg font-bold ${tx.type === 'ADD_MONEY' ? 'text-green-600' : 'text-orange-600'}`}>
                                            {tx.type === 'ADD_MONEY' ? '+' : '-'}₹{tx.amount}
                                        </span>
                                        <button
                                            onClick={() => {
                                                if (window.confirm('Delete this transaction?')) {
                                                    const code = prompt("Enter Security Code to delete details:");
                                                    if (code) {
                                                        deleteTransaction(tx.id, code).then(success => {
                                                            if (success) alert("Transaction Deleted Successfully");
                                                            else alert("Invalid Security Code");
                                                        });
                                                    }
                                                }
                                            }}
                                            className="mt-2 text-gray-300 hover:text-red-500 transition-colors p-1"
                                            title="Delete"
                                        >
                                            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                                            </svg>
                                        </button>
                                    </div>
                                </div>
                            ))}
                </div>
            </div>
        </div>
    );
}
