// Initialize Socket.io connection
const socket = io();

// DOM elements
const usernameDisplay = document.getElementById('username-display');
const roomNameInput = document.getElementById('room-name-input');
const createRoomBtn = document.getElementById('create-room-btn');
const roomsContainer = document.getElementById('rooms-container');
const chatSection = document.getElementById('chat-section');
const currentRoomName = document.getElementById('current-room-name');
const leaveRoomBtn = document.getElementById('leave-room-btn');
const chatMessages = document.getElementById('chat-messages');
const messageInput = document.getElementById('message-input');
const sendMessageBtn = document.getElementById('send-message-btn');

// Global state
let currentRoom = null;
let username = null;

// Initialize username
function initializeUsername() {
    username = localStorage.getItem('guestName');
    if (!username) {
        const randomDigits = Math.floor(1000 + Math.random() * 9000);
        username = `User-${randomDigits}`;
        localStorage.setItem('guestName', username);
    }
    usernameDisplay.textContent = username;
}

// Load available rooms
async function loadRooms() {
    try {
        const response = await fetch('/rooms');
        const rooms = await response.json();
        displayRooms(rooms);
    } catch (error) {
        console.error('Error loading rooms:', error);
    }
}

// Display rooms in the UI
function displayRooms(rooms) {
    if (rooms.length === 0) {
        roomsContainer.innerHTML = '<p>No rooms available. Create one above!</p>';
        return;
    }

    roomsContainer.innerHTML = '';
    rooms.forEach(roomName => {
        const roomElement = document.createElement('div');
        roomElement.className = 'room-item';
        roomElement.textContent = roomName;
        roomElement.addEventListener('click', () => joinRoom(roomName));
        roomsContainer.appendChild(roomElement);
    });
}

// Create a new room
function createRoom() {
    const roomName = roomNameInput.value.trim();
    if (roomName) {
        socket.emit('createRoom', roomName);
        roomNameInput.value = '';
    }
}

// Join a room
async function joinRoom(roomName) {
    currentRoom = roomName;
    currentRoomName.textContent = roomName;
    
    // Join the socket.io room
    socket.emit('joinRoom', roomName);
    
    // Load chat history
    try {
        const response = await fetch(`/history/${roomName}`);
        const messages = await response.json();
        displayMessages(messages);
    } catch (error) {
        console.error('Error loading chat history:', error);
    }
    
    // Show chat section
    chatSection.style.display = 'block';
    chatSection.scrollIntoView({ behavior: 'smooth' });
}

// Leave current room
function leaveRoom() {
    currentRoom = null;
    chatSection.style.display = 'none';
    chatMessages.innerHTML = '';
}

// Send a message
function sendMessage() {
    const message = messageInput.value.trim();
    if (message && currentRoom) {
        socket.emit('sendMessage', {
            roomName: currentRoom,
            username: username,
            message: message
        });
        messageInput.value = '';
    }
}

// Display messages in chat
function displayMessages(messages) {
    chatMessages.innerHTML = '';
    messages.forEach(msg => {
        addMessageToChat(msg);
    });
    scrollToBottom();
}

// Add a single message to chat
function addMessageToChat(messageData) {
    const messageElement = document.createElement('div');
    messageElement.className = 'message';
    
    messageElement.innerHTML = `
        <div class="message-header">
            ${messageData.username}
            <span class="message-time">${messageData.timestamp}</span>
        </div>
        <div class="message-text">${messageData.message}</div>
    `;
    
    chatMessages.appendChild(messageElement);
    scrollToBottom();
}

// Scroll chat to bottom
function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

// Event listeners
createRoomBtn.addEventListener('click', createRoom);
roomNameInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') createRoom();
});

leaveRoomBtn.addEventListener('click', leaveRoom);

sendMessageBtn.addEventListener('click', sendMessage);
messageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

// Socket.io event listeners
socket.on('roomCreated', (roomName) => {
    loadRooms(); // Refresh room list
});

socket.on('newMessage', (messageData) => {
    if (currentRoom) {
        addMessageToChat(messageData);
    }
});

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    initializeUsername();
    loadRooms();
});
