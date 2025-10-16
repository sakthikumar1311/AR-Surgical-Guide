import io from 'socket.io-client';

const socket = io('http://localhost:3001');

export const joinRoom = (roomId) => {
  socket.emit('join-room', roomId);
};

export const syncStep = (roomId, stepData) => {
  socket.emit('sync-step', { roomId, ...stepData });
};

export const addAnnotation = (roomId, annotationData) => {
  socket.emit('add-annotation', { roomId, ...annotationData });
};

export const onStepUpdate = (callback) => {
  socket.on('step-updated', callback);
};

export const offStepUpdate = (callback) => {
  socket.off('step-updated', callback);
};

export const onAnnotationAdded = (callback) => {
  socket.on('annotation-added', callback);
};

export const offAnnotationAdded = (callback) => {
  socket.off('annotation-added', callback);
};

export const onUserJoined = (callback) => {
  socket.on('user-joined', callback);
};

export const offUserJoined = (callback) => {
  socket.off('user-joined', callback);
};

export const disconnect = () => {
  socket.disconnect();
};
