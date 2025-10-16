import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { joinRoom, syncStep, onStepUpdate, onAnnotationAdded, onUserJoined } from '../utils/socket.js';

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

const overlays = [
  // Step 0: Positioning - preparation area
  [<a-box key="prep" position="0 0 0" scale="0.3 0.1 0.3" color="blue" material="transparent: true; opacity: 0.5"></a-box>],
  // Step 1: Incision - midline line
  [<a-entity key="incision" geometry="primitive: line; linePoints: 0 0.3 0 0 -0.3 0" material="color: red"></a-entity>],
  // Step 2: Exploration - organs and tool
  [
    <a-sphere key="liver" position="0.1 0.1 -0.1" radius="0.05" color="yellow" material="transparent: true; opacity: 0.7"></a-sphere>,
    <a-sphere key="stomach" position="-0.1 -0.1 -0.1" radius="0.05" color="green" material="transparent: true; opacity: 0.7"></a-sphere>,
    <a-box key="tool" position="0.2 -0.2 0" scale="0.1 0.1 0.1" color="gray" material="transparent: true; opacity: 0.7"></a-box>
  ],
  // Step 3: Closure - closure line
  [<a-entity key="closure" geometry="primitive: line; linePoints: 0 0.3 0 0 -0.3 0" material="color: green"></a-entity>]
];

const layers = ['skin', 'muscles', 'organs', 'bone'];

const layerOverlays = {
  skin: [
    <a-plane key="skin" position="0 0 0" rotation="-90 0 0" width="0.6" height="0.4" color="#FFB6C1" material="transparent: true; opacity: 0.4"></a-plane>,
  ],
  muscles: [
    <a-box key="muscles1" position="-0.1 0.1 0" scale="0.2 0.3 0.1" color="#FF6347" material="transparent: true; opacity: 0.5"></a-box>,
    <a-box key="muscles2" position="0.1 0.1 0" scale="0.2 0.3 0.1" color="#FF6347" material="transparent: true; opacity: 0.5"></a-box>,
  ],
  organs: [
    <a-sphere key="liver" position="0.1 0 -0.05" radius="0.08" color="#FFD700" material="transparent: true; opacity: 0.6"></a-sphere>,
    <a-sphere key="stomach" position="-0.1 0 -0.05" radius="0.08" color="#90EE90" material="transparent: true; opacity: 0.6"></a-sphere>,
  ],
  bone: [
    <a-box key="spine" position="0 0.2 0" scale="0.05 0.4 0.05" color="white" material="transparent: true; opacity: 0.7"></a-box>,
    <a-box key="pelvis" position="0 -0.2 0" scale="0.15 0.05 0.15" color="white" material="transparent: true; opacity: 0.7"></a-box>,
  ]
};

function ARGuide({ roomId: propRoomId, isInstructor: propIsInstructor }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [currentLayer, setCurrentLayer] = useState('skin');
  const [handAngle, setHandAngle] = useState(45); // Mock hand angle in degrees
  const [feedback, setFeedback] = useState('Good'); // Mock feedback
  const [isReady, setIsReady] = useState(true); // Assume ready for AR overlays
  const [roomId, setRoomId] = useState(propRoomId || '');
  const [isInstructor, setIsInstructor] = useState(propIsInstructor || false);
  const [annotations, setAnnotations] = useState([]);
  
  const overlayTextRef = useRef();
  const navigate = useNavigate();

  useEffect(() => {
    speak(`${steps[0].title}. ${steps[0].desc}`);
  }, []);

  useEffect(() => {
    // Mock updates for hand angle and feedback based on step
    setHandAngle(45 + currentStep * 10); // Example: increases with step
    setFeedback(currentStep % 2 === 0 ? 'Good' : 'Adjust'); // Alternate feedback
  }, [currentStep]);

  // Socket.io if roomId provided
  useEffect(() => {
    if (roomId) {
      joinRoom(roomId);
      const handleStepUpdate = (data) => {
        setCurrentStep(data.step || 0);
        setCurrentLayer(data.layer || 'skin');
        setZoomScale(data.zoom || 1);
      };
      const handleAnnotationAdded = (data) => {
        setAnnotations(prev => [...prev, data.annotation]);
      };
      const handleUserJoined = (userId) => {
        speak('Another user joined the session');
      };
      onStepUpdate(handleStepUpdate);
      onAnnotationAdded(handleAnnotationAdded);
      onUserJoined(handleUserJoined);

      return () => {
        // Cleanup listeners
      };
    }
  }, [roomId]);

  useEffect(() => {
    if (overlayTextRef.current) {
      overlayTextRef.current.setAttribute('value', steps[currentStep].title);
    }
  }, [currentStep]);

  const updateStep = (newStep) => {
    setCurrentStep(newStep);
    const toolText = steps[newStep].tool ? ` Use the ${steps[newStep].tool}.` : '';
    speak(`${steps[newStep].title}. ${steps[newStep].desc}${toolText}`);
    if (roomId) {
      syncStep(roomId, { step: newStep, zoom: zoomScale, layer: currentLayer });
    }
  };

  const nextStep = () => {
    if (currentStep < steps.length - 1) {
      updateStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      updateStep(currentStep - 1);
    }
  };

  const toggleLayer = () => {
    const nextIndex = (layers.indexOf(currentLayer) + 1) % layers.length;
    setCurrentLayer(layers[nextIndex]);
    if (roomId) {
      syncStep(roomId, { step: currentStep, zoom: zoomScale, layer: layers[nextIndex] });
    }
  };

  const zoomIn = () => {
    setZoomScale(prev => Math.min(prev + 0.5, 3));
    if (roomId) {
      syncStep(roomId, { step: currentStep, zoom: zoomScale + 0.5, layer: currentLayer });
    }
  };

  const zoomOut = () => {
    setZoomScale(prev => Math.max(prev - 0.5, 0.5));
    if (roomId) {
      syncStep(roomId, { step: currentStep, zoom: zoomScale - 0.5, layer: currentLayer });
    }
  };

  return (
    <div className="app">
      <div id="instructions">
        <h1>AR Guide Page</h1>
        <p>Point your camera at the Hiro marker to view surgical overlays. Use controls below to navigate steps and layers.</p>
        <div id="step-display">
          <div className="horizontal-step-info">
            <div className="step-panel">
              <h2>Current Step: {currentStep + 1} - {steps[currentStep].title}</h2>
              <p>{steps[currentStep].desc}</p>
            </div>
            <div className="step-panel">
              {steps[currentStep].tool && <p>Expected Tool: {steps[currentStep].tool}</p>}
              <p>Current Layer: {currentLayer}</p>
              <p>Zoom: {zoomScale}x</p>
              <p>Hand Angle: {handAngle}°</p>
              <p>Feedback: {feedback}</p>
            </div>
          </div>
          <div className="horizontal-buttons">
            <button onClick={toggleLayer}>Toggle Layer</button>
            <button onClick={zoomIn}>Zoom In</button>
            <button onClick={zoomOut}>Zoom Out</button>
            <button onClick={prevStep} disabled={currentStep === 0}>Previous</button>
            <button onClick={nextStep} disabled={currentStep === steps.length - 1}>Next</button>
          </div>
        </div>
        <div className="navigation-buttons">
          <button onClick={() => navigate('/')}>Back to Home</button>
          <button onClick={() => navigate('/webcam')}>Go to Webcam</button>
        </div>
        {roomId && <p>Connected to Room: {roomId} as {isInstructor ? 'Instructor' : 'Trainee'}</p>}
        {!roomId && (
          <div>
            <input 
              type="text" 
              placeholder="Room ID" 
              value={roomId} 
              onChange={(e) => setRoomId(e.target.value)} 
            />
            <button onClick={() => { joinRoom(roomId); setIsInstructor(false); }}>Join Room as Trainee</button>
          </div>
        )}
        <div>
          Annotations: {annotations.length > 0 ? annotations.map((ann, i) => <p key={i}>{ann.text}</p>) : 'None'}
        </div>
      </div>
      <a-scene embedded arjs="sourceType: webcam; debugUIEnabled: false;">
        <a-marker preset="hiro" id="marker">
          <a-entity scale={`${zoomScale} ${zoomScale} ${zoomScale}`}>
            <a-text ref={overlayTextRef} value={steps[currentStep].title} position="0 0.5 0" color="red" align="center"></a-text>
            {isReady && overlays[currentStep]}
            {isReady && layerOverlays[currentLayer]}
            {isReady && steps[currentStep].tool && (
              <a-text value={`Tool: ${steps[currentStep].tool}`} position="0 -0.2 0" color="green" align="center" scale="0.5 0.5 0.5"></a-text>
            )}
            {annotations.map((ann, i) => (
              <a-text 
                key={i} 
                value={ann.text} 
                position={`${ann.position.x} ${ann.position.y} ${ann.position.z}`} 
                color={ann.color || 'white'} 
                align="center" 
              />
            ))}
          </a-entity>
        </a-marker>
        <a-entity camera></a-entity>
      </a-scene>
    </div>
  );
}

export default ARGuide;
