import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import * as tf from '@tensorflow/tfjs';
import * as cocoSsd from '@tensorflow-models/coco-ssd';
import * as Tone from 'tone';
import { initHandLandmarker, detectHands, computeHandAngle } from '../utils/mediapipe.js';
import { joinRoom, onStepUpdate, onAnnotationAdded, onUserJoined } from '../utils/socket.js';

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

const layers = ['skin', 'muscles', 'organs', 'bone'];

function Webcam({ roomId: propRoomId, isInstructor: propIsInstructor }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [zoomScale, setZoomScale] = useState(1);
  const [model, setModel] = useState(null);
  const [detections, setDetections] = useState([]);
  const [correctToolDetected, setCorrectToolDetected] = useState(false);
  const [currentLayer, setCurrentLayer] = useState('skin');
  const [isReady, setIsReady] = useState(false);
  const [roomId, setRoomId] = useState(propRoomId || '');
  const [isInstructor, setIsInstructor] = useState(propIsInstructor || false);
  const [annotations, setAnnotations] = useState([]);
  const [handAngle, setHandAngle] = useState(null);
  const [feedbackMessage, setFeedbackMessage] = useState('');
  
  const currentStepRef = useRef(0);
  const videoRef = useRef();
  const canvasRef = useRef();
  const synth = useRef(null);
  const detectLoopRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    currentStepRef.current = currentStep;
  }, [currentStep]);

  // Start webcam
  useEffect(() => {
    const startWebcam = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
      } catch (err) {
        console.error('Error accessing webcam:', err);
        speak('Webcam access denied. Please allow camera permissions.');
      }
    };
    startWebcam();
  }, []);

  // Load cocoSsd model
  useEffect(() => {
    const loadModel = async () => {
      try {
        await tf.ready();
        const net = await cocoSsd.load();
        setModel(net);
      } catch (err) {
        console.error('Error loading model:', err);
        speak('Failed to load detection model.');
      }
    };
    loadModel();
  }, []);

  // Initialize Mediapipe
  useEffect(() => {
    initHandLandmarker();
  }, []);

  // Initialize Tone.js
  useEffect(() => {
    const initAudio = async () => {
      await Tone.start();
      synth.current = new Tone.Synth().toDestination();
    };
    initAudio();
  }, []);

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
        // Cleanup listeners if needed (implement in utils if possible)
      };
    }
  }, [roomId]);

  // Detection loop
  useEffect(() => {
    if (videoRef.current && model) {
      const startDetectionLoop = () => {
        const detect = async () => {
          if (videoRef.current.readyState === 4) {
            try {
              const predictions = await model.detect(videoRef.current);
              setDetections(predictions);
              const currentTool = steps[currentStep].tool;
              setCorrectToolDetected(!!currentTool && predictions.some(p => p.class === currentTool));

              // Hand detection
              const handLandmarks = await detectHands(videoRef.current);
              if (handLandmarks.length > 0) {
                const angle = computeHandAngle(handLandmarks[0]);
                setHandAngle(angle);

                // Feedback
                let feedback = '';
                if (angle > 45) {
                  feedback = 'Adjust hand posture for better grip.';
                  speak(feedback);
                  if (synth.current) synth.current.triggerAttackRelease('C4', '8n');
                  if (navigator.vibrate) navigator.vibrate(200);
                }
                if (currentTool && !correctToolDetected) {
                  feedback = `Incorrect tool. Use ${currentTool}.`;
                  speak(feedback);
                  if (synth.current) synth.current.triggerAttackRelease('D4', '8n');
                  if (navigator.vibrate) navigator.vibrate(300);
                }
                const toolPred = predictions.find(p => p.class === currentTool);
                if (toolPred && toolPred.bbox[3] > 100) {
                  feedback = 'Incorrect depth — adjust scalpel angle.';
                  speak(feedback);
                  if (synth.current) synth.current.triggerAttackRelease('E4', '8n');
                  if (navigator.vibrate) navigator.vibrate(400);
                }
                setFeedbackMessage(feedback);
              }
            } catch (err) {
              console.error('Detection error:', err);
            }
          }
          detectLoopRef.current = requestAnimationFrame(detect);
        };
        detect();
      };

      const handleLoadedData = () => {
        startDetectionLoop();
        setIsReady(true);
      };

      videoRef.current.addEventListener('loadeddata', handleLoadedData);
      return () => {
        videoRef.current?.removeEventListener('loadeddata', handleLoadedData);
        if (detectLoopRef.current) {
          cancelAnimationFrame(detectLoopRef.current);
        }
      };
    }
  }, [model, currentStep]);

  // Resize canvas
  useEffect(() => {
    const video = videoRef.current;
    if (video) {
      const resizeCanvas = () => {
        const canvas = canvasRef.current;
        if (canvas) {
          canvas.width = video.videoWidth;
          canvas.height = video.videoHeight;
        }
      };
      video.addEventListener('loadedmetadata', resizeCanvas);
      return () => video.removeEventListener('loadedmetadata', resizeCanvas);
    }
  }, []);

  // Draw detections
  const drawDetections = () => {
    const canvas = canvasRef.current;
    if (!canvas || !isReady) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    detections.forEach(prediction => {
      const [x, y, width, height] = prediction.bbox;
      const isCorrect = prediction.class === steps[currentStep].tool;
      ctx.strokeStyle = isCorrect ? 'green' : 'red';
      ctx.lineWidth = 4;
      ctx.strokeRect(x, y, width, height);
      ctx.fillStyle = isCorrect ? 'green' : 'red';
      ctx.font = '18px Arial';
      ctx.fillText(`${prediction.class} ${Math.round(prediction.score * 100)}%`, x, y - 5);
    });
  };

  useEffect(() => {
    drawDetections();
  }, [detections, currentStep, isReady]);

  // Speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
      recognition.continuous = true;
      recognition.interimResults = false;
      recognition.onresult = (event) => {
        const transcript = event.results[event.results.length - 1][0].transcript.toLowerCase();
        const currStep = currentStepRef.current;
        if (transcript.includes('show next step')) {
          nextStep();
        } else if (transcript.includes('repeat step')) {
          const toolText = steps[currStep].tool ? ` Use the ${steps[currStep].tool}.` : '';
          speak(`${steps[currStep].title}. ${steps[currStep].desc}${toolText}`);
        } else if (transcript.includes('zoom in')) {
          setZoomScale(prev => Math.min(prev + 0.5, 3));
        }
      };
      recognition.start();
      return () => recognition.stop();
    }
  }, [currentStep]);

  const updateStep = (newStep) => {
    setCurrentStep(newStep);
    const toolText = steps[newStep].tool ? ` Use the ${steps[newStep].tool}.` : '';
    speak(`${steps[newStep].title}. ${steps[newStep].desc}${toolText}`);
    if (roomId) {
      // Sync to room (implement syncStep in utils if needed)
    }
  };

  const nextStep = () => currentStep < steps.length - 1 && updateStep(currentStep + 1);
  const prevStep = () => currentStep > 0 && updateStep(currentStep - 1);
  const toggleLayer = () => {
    const nextIndex = (layers.indexOf(currentLayer) + 1) % layers.length;
    setCurrentLayer(layers[nextIndex]);
  };

  return (
    <div className="app">
      <div id="webcam-preview">
        <h1>Webcam Detection Page</h1>
        <div className="video-container">
          <video ref={videoRef} autoPlay playsInline muted></video>
          <canvas 
            ref={canvasRef} 
            style={{ position: 'absolute', top: 0, left: 0, pointerEvents: 'none' }}
          ></canvas>
        </div>
        <div id="step-display">
          <h2>Current Step: {currentStep + 1} - {steps[currentStep].title}</h2>
          <p>{steps[currentStep].desc}</p>
          {steps[currentStep].tool && (
            <p>Expected Tool: {steps[currentStep].tool} {correctToolDetected ? '(Detected ✅)' : '(Not detected)'}</p>
          )}
          <p>Current Layer: {currentLayer}</p>
          <p>Hand Angle: {handAngle ? `${handAngle.toFixed(1)}°` : 'Not detected'}</p>
          <p>Feedback: {feedbackMessage || 'Good posture!'}</p>
          <button onClick={toggleLayer}>Toggle Layer</button>
          <button onClick={prevStep} disabled={currentStep === 0}>Previous</button>
          <button onClick={nextStep} disabled={currentStep === steps.length - 1}>Next</button>
        </div>
        <div style={{ marginTop: '20px' }}>
          <button onClick={() => navigate('/')}>Back to Home</button>
          <button onClick={() => navigate('/ar-guide')}>Go to AR Guide</button>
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
    </div>
  );
}

export default Webcam;
