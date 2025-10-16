import { HandLandmarker, FilesetResolver } from '@mediapipe/tasks-vision';

let handLandmarker = null;

export const initHandLandmarker = async () => {
  if (handLandmarker) return handLandmarker;
  const vision = await FilesetResolver.forVisionTasks("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm");
  handLandmarker = await HandLandmarker.createFromOptions(vision, {
    baseOptions: {
      modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
      delegate: "GPU"
    },
    runningMode: "VIDEO",
    numHands: 2
  });
  return handLandmarker;
};

export const detectHands = async (videoElement) => {
  if (!handLandmarker) return [];
  const results = await handLandmarker.detectForVideo(videoElement, performance.now());
  return results.landmarks || [];
};

// Helper to compute hand angle (e.g., wrist to index finger tip)
export const computeHandAngle = (landmarks) => {
  if (!landmarks || landmarks.length === 0) return null;
  const wrist = landmarks[0]; // Wrist
  const indexTip = landmarks[8]; // Index finger tip
  const angle = Math.atan2(indexTip.y - wrist.y, indexTip.x - wrist.x) * (180 / Math.PI);
  return angle;
};
