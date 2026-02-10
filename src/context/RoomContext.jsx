import React, { createContext, useState, useEffect, useContext, useMemo } from 'react';
import { db } from '../firebase';
import { collection, addDoc, query, orderBy, onSnapshot, serverTimestamp, getDocs, deleteDoc, doc, writeBatch } from 'firebase/firestore';

const RoomContext = createContext();

export const useRoom = () => useContext(RoomContext);

const MEMBERS = ['SANUWAR HUSSAIN', 'NOOR ALAM', 'INAMUL HAQUE', 'ASRAFUL ALAM'];

export const RoomProvider = ({ children }) => {
    // Sync State
    const [dataSyncEnabled, setDataSyncEnabled] = useState(() => {
        return localStorage.getItem('dataSyncEnabled') === 'true';
    });

    // Data State
    const [remoteTransactions, setRemoteTransactions] = useState([]);
    const [localTransactions, setLocalTransactions] = useState([]);
    const [localDeletedIds, setLocalDeletedIds] = useState(new Set()); // IDs of remote docs deleted locally

    // Notes State
    const [remoteNotes, setRemoteNotes] = useState([]);
    const [localNotes, setLocalNotes] = useState([]);
    const [localDeletedNoteIds, setLocalDeletedNoteIds] = useState(new Set());

    const [loading, setLoading] = useState(true);

    // Enable Sync Function
    const enableSync = (code) => {
        if (code === '6000040312') {
            localStorage.setItem('dataSyncEnabled', 'true');
            setDataSyncEnabled(true);
            return true;
        }
        return false;
    };

    const disableSync = () => {
        localStorage.removeItem('dataSyncEnabled');
        setDataSyncEnabled(false);
    };

    // Firebase Listeners (Always Active - Read Access)
    useEffect(() => {
        setLoading(true);
        // Transactions Listener
        const qTx = query(collection(db, 'transactions'), orderBy('date', 'desc'));
        const unsubTx = onSnapshot(qTx, (snapshot) => {
            const data = snapshot.docs.map(doc => {
                const d = doc.data();
                return {
                    id: doc.id,
                    ...d,
                    date: d.date?.toDate ? d.date.toDate().toISOString().split('T')[0] : d.date
                };
            });
            setRemoteTransactions(data);
            setLoading(false);
        }, (error) => {
            console.error("Error fetching transactions:", error);
            setLoading(false);
        });

        // Notes Listener
        const qNotes = query(collection(db, 'notes'), orderBy('createdAt', 'desc'));
        const unsubNotes = onSnapshot(qNotes, (snapshot) => {
            const data = snapshot.docs.map(doc => ({
                id: doc.id,
                ...doc.data()
            }));
            setRemoteNotes(data);
        });

        return () => {
            unsubTx();
            unsubNotes();
        };
    }, []);

    // Safety Timeout for Loading
    useEffect(() => {
        const timer = setTimeout(() => {
            setLoading(false);
        }, 2000); // Force load after 2 seconds even if offline/slow
        return () => clearTimeout(timer);
    }, []);

    // Derived State (Merge Remote + Local - Deleted)
    const transactions = useMemo(() => {
        const activeRemote = remoteTransactions.filter(tx => !localDeletedIds.has(tx.id));
        const all = [...localTransactions, ...activeRemote];
        // Sort by date desc
        return all.sort((a, b) => new Date(b.date) - new Date(a.date));
    }, [remoteTransactions, localTransactions, localDeletedIds]);

    const notes = useMemo(() => {
        const activeRemote = remoteNotes.filter(n => !localDeletedNoteIds.has(n.id));
        return [...localNotes, ...activeRemote];
    }, [remoteNotes, localNotes, localDeletedNoteIds]);

    // Computed Stats
    const [totalAdded, setTotalAdded] = useState(0);
    const [totalExpense, setTotalExpense] = useState(0);
    const [currentBalance, setCurrentBalance] = useState(0);
    const [memberStats, setMemberStats] = useState(() => {
        return MEMBERS.reduce((acc, m) => {
            acc[m] = { totalAdded: 0, personalPaid: 0 };
            return acc;
        }, {});
    });

    useEffect(() => {
        calculateStats(transactions);
    }, [transactions]);

    const calculateStats = (txs) => {
        let tAdded = 0;
        let tExpense = 0;
        const mStats = MEMBERS.reduce((acc, m) => {
            acc[m] = { totalAdded: 0, personalPaid: 0 };
            return acc;
        }, {});

        txs.forEach(tx => {
            if (tx.type === 'ADD_MONEY') {
                tAdded += Number(tx.amount);
                if (mStats[tx.member]) {
                    mStats[tx.member].totalAdded += Number(tx.amount);
                }
            } else if (tx.type === 'EXPENSE') {
                tExpense += Number(tx.amount);
                if (tx.paymentMode === 'PERSONAL' && mStats[tx.paidBy]) {
                    mStats[tx.paidBy].personalPaid += Number(tx.amount);
                }
            }
        });

        setTotalAdded(tAdded);
        setTotalExpense(tExpense);

        let roomExpense = 0;
        txs.forEach(tx => {
            if (tx.type === 'EXPENSE' && tx.paymentMode === 'ROOM_BALANCE') {
                roomExpense += Number(tx.amount);
            }
        });

        setCurrentBalance(tAdded - roomExpense);
        setMemberStats(mStats);
    };

    // Actions
    const addTransaction = async (data) => {
        if (dataSyncEnabled) {
            try {
                await addDoc(collection(db, 'transactions'), {
                    ...data,
                    date: data.date ? new Date(data.date) : serverTimestamp(),
                    createdAt: serverTimestamp()
                });
                return true;
            } catch (e) {
                console.error("Error adding document: ", e);
                return false;
            }
        } else {
            // Local Add
            const newTx = {
                id: `local_${Date.now()}`,
                ...data,
                createdAt: new Date()
            };
            setLocalTransactions(prev => [newTx, ...prev]);
            return true;
        }
    };

    const deleteTransaction = async (id, code) => {
        if (code && code !== '6000040312') return false;

        if (dataSyncEnabled) {
            if (id.startsWith('local_')) {
                setLocalTransactions(prev => prev.filter(t => t.id !== id));
                return true;
            }
            try {
                await deleteDoc(doc(db, "transactions", id));
                return true;
            } catch (e) {
                console.error("Error deleting transaction: ", e);
                return false;
            }
        } else {
            // Local Delete
            if (id.startsWith('local_')) {
                setLocalTransactions(prev => prev.filter(t => t.id !== id));
            } else {
                setLocalDeletedIds(prev => new Set(prev).add(id));
            }
            return true;
        }
    };

    const resetData = async (code) => {
        if (code !== 'HUSSAIN456') return false;

        if (dataSyncEnabled) {
            try {
                const querySnapshot = await getDocs(collection(db, "transactions"));
                const batch = writeBatch(db);
                querySnapshot.forEach((doc) => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
                return true;
            } catch (e) {
                console.error("Error resetting data: ", e);
                return false;
            }
        } else {
            setLocalTransactions([]);
            const allRemoteIds = remoteTransactions.map(t => t.id);
            setLocalDeletedIds(new Set(allRemoteIds));
            return true;
        }
    };

    const deleteHistory = async (code) => {
        if (code !== '6000040312') return false;

        if (dataSyncEnabled) {
            try {
                const querySnapshot = await getDocs(collection(db, "transactions"));
                const batch = writeBatch(db);
                querySnapshot.forEach((doc) => {
                    batch.delete(doc.ref);
                });
                await batch.commit();
                return true;
            } catch (e) {
                console.error(e);
                return false;
            }
        } else {
            setLocalTransactions([]);
            const allRemoteIds = remoteTransactions.map(t => t.id);
            setLocalDeletedIds(new Set(allRemoteIds));
            return true;
        }
    };

    const addNote = async (member, text) => {
        if (!text.trim()) return;

        if (dataSyncEnabled) {
            try {
                await addDoc(collection(db, 'notes'), {
                    member,
                    text,
                    createdAt: serverTimestamp()
                });
                return true;
            } catch (e) {
                console.error("Error adding note:", e);
                return false;
            }
        } else {
            const newNote = {
                id: `local_note_${Date.now()}`,
                member,
                text,
                createdAt: new Date()
            };
            setLocalNotes(prev => [newNote, ...prev]);
            return true;
        }
    };

    const deleteNote = async (id, code) => {
        if (code !== '6000040312') return false;

        if (dataSyncEnabled) {
            if (id.startsWith('local_')) {
                setLocalNotes(prev => prev.filter(n => n.id !== id));
                return true;
            }
            try {
                await deleteDoc(doc(db, "notes", id));
                return true;
            } catch (e) {
                console.error("Error deleting note:", e);
                return false;
            }
        } else {
            if (id.startsWith('local_')) {
                setLocalNotes(prev => prev.filter(n => n.id !== id));
            } else {
                setLocalDeletedNoteIds(prev => new Set(prev).add(id));
            }
            return true;
        }
    };

    // Cooking Roster (Same as before)
    const COOKING_MEMBERS = ['INAMUL HAQUE', 'SANUWAR HUSSAIN', 'NOOR ALAM', 'ASRAFUL ALAM'];
    const REF_DATE = new Date('2025-01-05T00:00:00');
    const getCookForDate = (dateObj) => {
        const target = new Date(dateObj);
        target.setHours(0, 0, 0, 0);
        const diffTime = target - REF_DATE;
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        let cycleIndex = Math.floor(diffDays / 2) % 4;
        if (cycleIndex < 0) cycleIndex += 4;
        return COOKING_MEMBERS[cycleIndex];
    };

    return (
        <RoomContext.Provider value={{
            dataSyncEnabled,
            enableSync,
            disableSync,

            transactions,
            loading,
            totalAdded,
            totalExpense,
            currentBalance,
            memberStats,
            addTransaction,
            deleteTransaction,
            resetData,

            deleteHistory,
            notes,
            addNote,
            deleteNote,
            getCookForDate
        }}>
            {children}
        </RoomContext.Provider>
    );
};
