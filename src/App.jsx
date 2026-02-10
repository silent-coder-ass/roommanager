import React from 'react';
import { useRoom } from './context/RoomContext';
import Dashboard from './components/Dashboard';
import LoadingScreen from './components/LoadingScreen';

function App() {
    const { loading } = useRoom();

    if (loading) {
        return <LoadingScreen />;
    }

    return (
        <div className="bg-gray-50 text-gray-900 font-sans">
            <Dashboard />
        </div>
    );
}

export default App;
