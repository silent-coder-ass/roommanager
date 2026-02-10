import React, { useState } from 'react';
import { useRoom } from '../context/RoomContext';

export default function AddMoneyModal({ member, onClose }) {
    const { addTransaction } = useRoom();
    const [amount, setAmount] = useState('');
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [paymentMode, setPaymentMode] = useState('CASH'); // Default or whatever
    const [note, setNote] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);

        // "Saved as type Money Added"
        const data = {
            type: 'ADD_MONEY',
            amount: parseFloat(amount) || 0, // Handle empty as 0? Prompt says "Amount (required)" but later "No Mandatory Field Restriction... System must auto-handle".
            date,
            member: member.name,
            paymentMode, // "Payment Mode (optional)"
            note
        };

        await addTransaction(data);
        setIsSubmitting(false);
        alert("Money Added Successfully!");
        onClose();
    };

    return (
        <div className="fixed inset-0 bg-black bg-opacity-70 flex items-center justify-center p-4 z-50">
            <div className="bg-gray-800 rounded-lg w-full max-w-md p-6 border border-gray-700">
                <h3 className="text-xl font-bold text-green-400 mb-4">Add Money for {member.name}</h3>

                <form onSubmit={handleSubmit} className="space-y-4">
                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Amount (₹)</label>
                        <input
                            type="number"
                            value={amount}
                            onChange={e => setAmount(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-green-500 outline-none"
                            placeholder="0"
                            autoFocus
                        />
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Date</label>
                        <input
                            type="date"
                            value={date}
                            onChange={e => setDate(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-green-500 outline-none"
                        />
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Payment Mode (Optional)</label>
                        <select
                            value={paymentMode}
                            onChange={e => setPaymentMode(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-green-500 outline-none"
                        >
                            <option value="CASH">Cash</option>
                            <option value="UPI">UPI</option>
                            <option value="BANK">Bank Transfer</option>
                        </select>
                    </div>

                    <div>
                        <label className="block text-gray-400 text-sm mb-1">Note (Optional)</label>
                        <textarea
                            value={note}
                            onChange={e => setNote(e.target.value)}
                            className="w-full bg-gray-700 text-white p-2 rounded border border-gray-600 focus:border-green-500 outline-none"
                            rows="2"
                            placeholder="Remarks..."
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
                            className="flex-1 py-2 bg-green-600 hover:bg-green-500 text-white rounded font-bold transition-colors"
                        >
                            {isSubmitting ? 'Saving...' : 'Add Money'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
