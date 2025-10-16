import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import AnnotationTool from './AnnotationTool.jsx';
import { joinRoom, onUserJoined } from '../utils/socket.js';

// Speech synthesis function
const speak = (text) => {
  const utterance = new SpeechSynthesisUtterance(text);
  window.speechSynthesis.speak(utterance);
};

const steps = [
  { title: "Step 1: Positioning and preparation", desc: "Position the patient supine. Prepare the surgical site.", tool: null },
  { title: "Step 2: Incision", desc: "Make a midline incision from xiphoid to pubis.", tool: "scissors" },
  { title: "Step 3: Exploration", desc: "Explore the abdominal cavity carefully.", tool: "bottle" },
  { title: "Step 4: Closure", desc: "Close the incision in layers.", tool: "cup" }
];

function Home() {
  const [roomId, setRoomId] = useState('');
  const [isInstructor, setIsInstructor] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    speak(`${steps[0].title}. ${steps[0].desc}`);
  }, []);

  useEffect(() => {
    const handleUserJoined = (userId) => {
      speak('Another user joined the session');
    };
    onUserJoined(handleUserJoined);

    return () => {
      // Cleanup if needed
    };
  }, []);

  const handleJoinRoom = (instructor) => {
    if (roomId) {
      joinRoom(roomId);
      setIsInstructor(instructor);
      // Could sync initial state here if needed
    }
  };

  return (
    <div className="app">
      <div id="instructions">
        <h1>AR Surgical Training Guide</h1>
        <p>Print the Hiro marker and place it on the mannequin. Allow camera access and point your device at the marker to see procedural steps.</p>
        <div>
          <input 
            type="text" 
            placeholder="Room ID" 
            value={roomId} 
            onChange={(e) => setRoomId(e.target.value)} 
          />
          <button onClick={() => handleJoinRoom(true)}>Join as Instructor</button>
          <button onClick={() => handleJoinRoom(false)}>Join as Trainee</button>
        </div>
        <AnnotationTool roomId={roomId} isInstructor={isInstructor} />
        <div id="step-display">
          <h2>Procedure Steps Overview</h2>
          <div className="steps-grid">
            {steps.map((step, index) => (
              <div key={index} className="step-tab">
                <strong>{step.title}</strong>
                <p>{step.desc}</p>
                {step.tool && <span> (Tool: {step.tool})</span>}
              </div>
            ))}
          </div>
          <p>Start with the Webcam page for tool detection or AR Guide for overlays.</p>
        </div>
        <div className="navigation-buttons">
          <button onClick={() => navigate('/webcam')}>Go to Webcam</button>
          <button onClick={() => navigate('/ar-guide')}>Go to AR Guide</button>
        </div>
      </div>
    </div>
  );
}

export default Home;
