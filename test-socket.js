const { io } = require("socket.io-client");

// connect to your backend
const socket = io("http://localhost:5000");

// when connected
socket.on("connect", () => {
  console.log("Connected:", socket.id);

  // join a test room (conversation id = 1)
  socket.emit("joinRoom", 1);

  // send a test message after 2 seconds
  setTimeout(() => {
    socket.emit("sendMessage", {
      conversationId: 1,
      message: "Hello from client 🚀"
    });
  }, 2000);
});

// receive messages
socket.on("receiveMessage", (data) => {
  console.log("New message received:", data);
});