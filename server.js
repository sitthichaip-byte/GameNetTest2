// server.js
const path = require('C:\Users\tykun\OneDrive\Desktop\ProjectNet');
const express = require('express');
const http = require('http');
const { Server } = require("socket.io");


const app = express();
app.use(express.static(path.join(__dirname, 'public')));
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: "*", // อนุญาตการเชื่อมต่อจากทุกที่ (สำหรับตอนพัฒนา)
  }
});

const words = ["algorithm", "database", "javascript", "network", "server", "protocol", "firebase"];
let waitingPlayer = null;

io.on('connection', (socket) => {
  console.log('ผู้เล่นเชื่อมต่อเข้ามา:', socket.id);

  if (waitingPlayer) {
    // ถ้ามีคนรออยู่แล้ว ให้เริ่มเกม
    const roomName = `room-${waitingPlayer.id}-${socket.id}`;

    // ให้ทั้งสองคนเข้าห้องเดียวกัน
    waitingPlayer.join(roomName);
    socket.join(roomName);

    // ส่งสัญญาณเริ่มเกมไปให้ทั้งสองคน
    io.to(roomName).emit('gameStart', {
      p1: waitingPlayer.id,
      p2: socket.id
    });

    console.log(`เริ่มเกมในห้อง ${roomName}`);
    sendNewWord(roomName);

    waitingPlayer = null; //เคลียร์คนรอ
  } else {
    // ถ้ายังไม่มีใครรอ ให้รอไปก่อน
    waitingPlayer = socket;
    socket.emit('waiting', 'กำลังรอผู้เล่นอีกคน...');
  }

  // เมื่อผู้เล่นพิมพ์คำเสร็จ
  socket.on('wordTyped', (data) => {
    // data = { room: 'room-xxx-yyy' }
    console.log(`ผู้เล่น ${socket.id} พิมพ์เสร็จแล้ว`);
    socket.to(data.room).emit('opponentFinished'); // บอกผู้เล่นอีกคนว่าคู่แข่งพิมพ์เสร็จแล้ว

    // ส่งคำใหม่ไปให้ทั้งห้อง
    sendNewWord(data.room);
  });

  socket.on('disconnect', () => {
    console.log('ผู้เล่นตัดการเชื่อมต่อ:', socket.id);
    if (waitingPlayer === socket) {
      waitingPlayer = null;
    }
    // ในเกมจริงต้องมีโค้ดจัดการเมื่อมีคนหลุดระหว่างเกมด้วย
  });
});

function sendNewWord(room) {
  const newWord = words[Math.floor(Math.random() * words.length)];
  io.to(room).emit('newWord', newWord);
  console.log(`ส่งคำใหม่ "${newWord}" ไปยังห้อง ${room}`);
}

server.listen(3000, () => {
  console.log('เซิร์ฟเวอร์กำลังรอการเชื่อมต่อที่ Port 3000');
});