// WebRTC signalling: the server only passes the connection details (offer, answer, ICE)
// from one person to the other. The video itself goes directly browser to browser.
const EVENTS = ['webrtc-offer', 'webrtc-answer', 'webrtc-ice'];

function register(io, socket) {
  EVENTS.forEach((eventName) => {
    socket.on(eventName, (payload) => {
      if (!payload || !payload.sessionId || socket.data.sessionId !== payload.sessionId) return;
      const { sessionId, ...rest } = payload;
      socket.to(sessionId).emit(eventName, rest);
    });
  });
}

module.exports = { register };