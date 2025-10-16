import React, { useState } from 'react';
import { addAnnotation } from '../utils/socket.js';

const AnnotationTool = ({ roomId, isInstructor }) => {
  const [annotationText, setAnnotationText] = useState('');

  const handleAddAnnotation = () => {
    if (!annotationText.trim()) return;
    const annotation = {
      text: annotationText,
      position: { x: 0, y: 0.5, z: 0 }, // Example position
      color: 'red'
    };
    addAnnotation(roomId, annotation);
    setAnnotationText('');
  };

  if (!isInstructor) return null;

  return (
    <div style={{ marginTop: '10px' }}>
      <input
        type="text"
        value={annotationText}
        onChange={(e) => setAnnotationText(e.target.value)}
        placeholder="Enter annotation"
      />
      <button onClick={handleAddAnnotation}>Add Annotation</button>
    </div>
  );
};

export default AnnotationTool;
