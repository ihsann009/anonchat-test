const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');

const app = express();
const server = http.createServer(app);
const io = socketIo(server);

// In-memory storage for rooms and messages
const rooms = {
  // roomName: { messages: [ { username, message, timestamp } ] }
};

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// REST endpoints
app.get('/rooms', (req, res) => {
  const roomNames = Object.keys(rooms);
  res.json(roomNames);
});

app.get('/history/:room', (req, res) => {
  const roomName = req.params.room;
  if (rooms[roomName]) {
    res.json(rooms[roomName].messages);
  } else {
    res.json([]);
  }
});

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  // Handle room creation
  socket.on('createRoom', (roomName) => {
    if (!rooms[roomName]) {
      rooms[roomName] = { messages: [] };
      io.emit('roomCreated', roomName);
      console.log(`Room created: ${roomName}`);
    }
  });

  // Handle joining a room
  socket.on('joinRoom', (roomName) => {
    socket.join(roomName);
    console.log(`User ${socket.id} joined room: ${roomName}`);
  });

  // Handle sending messages
  socket.on('sendMessage', (data) => {
    const { roomName, username, message } = data;
    
    if (rooms[roomName]) {
      const messageObj = {
        username,
        message,
        timestamp: new Date().toLocaleTimeString()
      };
      
      rooms[roomName].messages.push(messageObj);
      
      // Send message to all users in the room
      io.to(roomName).emit('newMessage', messageObj);
      console.log(`Message sent in ${roomName} by ${username}: ${message}`);
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
