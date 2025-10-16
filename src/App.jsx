import { useState } from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import './App.css';
import Home from './components/Home.jsx';
import Webcam from './components/Webcam.jsx';
import ARGuide from './components/ARGuide.jsx';

function App() {
  const [roomId, setRoomId] = useState('');
  const [isInstructor, setIsInstructor] = useState(false);

  const updateRoomInfo = (newRoomId, instructor) => {
    setRoomId(newRoomId);
    setIsInstructor(instructor);
  };

  return (
    <div className="app">
      <nav style={{ 
        position: 'fixed', 
        top: 0, 
        width: '100%', 
        background: 'rgba(255, 255, 255, 0.9)', 
        padding: '10px', 
        zIndex: 1000,
        display: 'flex',
        justifyContent: 'center',
        gap: '20px'
      }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#333', fontWeight: 'bold' }}>Home</Link>
        <Link to="/webcam" style={{ textDecoration: 'none', color: '#333', fontWeight: 'bold' }}>Webcam</Link>
        <Link to="/ar-guide" style={{ textDecoration: 'none', color: '#333', fontWeight: 'bold' }}>AR Guide</Link>
        {roomId && (
          <span style={{ color: '#333', fontWeight: 'bold' }}>
            Room: {roomId} ({isInstructor ? 'Instructor' : 'Trainee'})
          </span>
        )}
      </nav>
      <div style={{ paddingTop: '60px' }}>
        <Routes>
          <Route path="/" element={<Home roomId={roomId} isInstructor={isInstructor} updateRoomInfo={updateRoomInfo} />} />
          <Route path="/webcam" element={<Webcam roomId={roomId} isInstructor={isInstructor} updateRoomInfo={updateRoomInfo} />} />
          <Route path="/ar-guide" element={<ARGuide roomId={roomId} isInstructor={isInstructor} updateRoomInfo={updateRoomInfo} />} />
        </Routes>
      </div>
    </div>
  );
}

export default App;
