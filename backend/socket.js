import { Server as IOServer } from 'socket.io';

let io;

export function initSocket(server, options = {}) {
  io = new IOServer(server, options);
  io.on('connection', (socket) => {
    socket.on('joinSubject', (subjectId) => {
      socket.join(`subject:${subjectId}`);
    });

    socket.on('leaveSubject', (subjectId) => {
      socket.leave(`subject:${subjectId}`);
    });
  });
  return io;
}

export function broadcastSubjectUpdate(subjectId, event, payload) {
  if (!io) return;
  io.to(`subject:${subjectId}`).emit(event, payload);
}
