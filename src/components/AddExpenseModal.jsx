import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';

export default function AddExpenseModal({ onClose }) {
    const { addTransaction, currentBalance } = useRoom();

    const [amount, setAmount] = useState('');
    const [category, setCategory] = useState('Grocery');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [paidBy, setPaidBy] = useState('SANUWAR HUSSAIN');
    const [paymentMode, setPaymentMode] = useState('AUTO'); // AUTO, ROOM_BALANCE, PERSONAL
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const MEMBERS = ['SANUWAR HUSSAIN', 'NOOR ALAM', 'INAMUL HAQUE', 'ASRAFUL ALAM'];
    const CATEGORIES = ['Rent', 'Electricity', 'Grocery', 'Rice', 'Eggs', 'Dal', 'Masala', 'Vegetables', 'Gas', 'Custom'];

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        let finalPaymentMode = paymentMode;
        const expenseAmount = parseFloat(amount) || 0;

        // Auto Logic
        if (paymentMode === 'AUTO') {
            if (currentBalance >= expenseAmount) {
                finalPaymentMode = 'ROOM_BALANCE';
            } else {
                // "If Room balance is insufficient... added to Personal Money Paid"
                // This implies strict switch to PERSONAL.
                // BUT "Negative balance is allowed".
                // The prompt is conflicting. 
                // "If Room Balance selected -> deduct directly (allow negative)".
                // "If Personal Money selected -> add to personal".
                // "Default Auto (System decides)".
                // Let's implement Auto as: If Balance > 0? Or if Balance covers it?
                // Given "Negative balance allowed", maybe Auto PREFERS Room Balance?
                // But Point 5 says "If Room balance insufficient OR... Then Personal Paid".
                // This implies Auto should switch to Personal if insufficient.
                finalPaymentMode = currentBalance >= expenseAmount ? 'ROOM_BALANCE' : 'PERSONAL';
            }
        }

        const data = {
            type: 'EXPENSE',
            amount: expenseAmount,
            date,

            category,
            paidBy,
            paymentMode: finalPaymentMode,
            note
        };

        await addTransaction(data);
        setIsSubmitting(false);
        alert("Expense Added Successfully!");
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-lg w-full max-w-md p-6 border border-gray-700 max-h-[90vh] overflow-y-auto">
                <h3 className="text-xl font-bold text-orange-400 mb-4">Add Expense</h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                    {/* Description field removed as per request */}

                    <div className="grid grid-cols-2 gap-4">
                        <div>
                            <label className="block text-gray-400 text-sm mb-1">Amount (₹)</label>
                            <input
                                type="number"
                                value={amount}
                                onChange={e => setAmount(e.target.value)}
                                className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-orange-500 outline-none"
                                placeholder="0"
                            />
                        </div>
                        <div>
                            <label className="block text-gray-400 text-sm mb-1">Category</label>
                            <select
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                                className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-orange-500 outline-none"
                            >
                                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Date</label>
                        <input
                            type="date"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-orange-500 outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Paid By</label>
                        <select
                            value={paidBy}
                            onChange={e => setPaidBy(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-orange-500 outline-none"
                        >
                            {MEMBERS.map(m => <option key={m} value={m}>{m}</option>)}
                        </select>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Expense Paid Using:</label>
                        <div className="flex bg-gray-700 rounded p-1">
                            <button
                                type="button"
                                onClick={() => setPaymentMode('AUTO')}
                                className={`flex-1 py-1 rounded text-xs font-bold transition-all ${paymentMode === 'AUTO' ? 'bg-blue-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Auto
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMode('ROOM_BALANCE')}
                                className={`flex-1 py-1 rounded text-xs font-bold transition-all ${paymentMode === 'ROOM_BALANCE' ? 'bg-orange-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Room (Debt)
                            </button>
                            <button
                                type="button"
                                onClick={() => setPaymentMode('PERSONAL')}
                                className={`flex-1 py-1 rounded text-xs font-bold transition-all ${paymentMode === 'PERSONAL' ? 'bg-green-600 text-white' : 'text-gray-400 hover:text-white'}`}
                            >
                                Personal
                            </button>
                        </div>
                        {paymentMode === 'AUTO' && (
                            <p className="text-xs text-gray-500 mt-1">System decides based on balance availability.</p>
                        )}
                        {paymentMode === 'ROOM_BALANCE' && (
                            <p className="text-xs text-orange-400 mt-1">Deducts from shared fund. Can go negative.</p>
                        )}
                        {paymentMode === 'PERSONAL' && (
                            <p className="text-xs text-green-400 mt-1">Adds to your "Personal Paid" total.</p>
                        )}
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Note (Optional)</label>
                        <textarea
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-orange-500 outline-none"
                            rows="2"
                        ></textarea>
                    </div>

                    <div className="flex gap-3 mt-6">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 py-2 bg-gray-600 hover:bg-gray-500 text-white rounded transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1 py-2 bg-orange-600 hover:bg-orange-500 text-white rounded font-bold transition-colors"
                        >
                            {isSubmitting ? 'Saving...' : 'Add Expense'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
