const http = require('http');
const { Server } = require('socket.io');

const web = http.createServer((req, res) => res.end('Pool server is running'));
const io = new Server(web, { cors: { origin: '*' } });
const rooms = new Map();

io.on('connection', (socket) => {
  socket.on('create', (reply) => {
    if (typeof reply !== 'function' || socket.data.code) return;
    let code;
    do { code = String(Math.floor(1000 + Math.random() * 9000)); } while (rooms.has(code));
    rooms.set(code, 1);
    socket.data.code = code;
    socket.join(code);
    reply({ code, player: 0 });
  });

  socket.on('join', (code, reply) => {
    if (typeof reply !== 'function' || socket.data.code) return;
    code = String(code);
    if (rooms.get(code) !== 1) return reply({ error: 'Room not found or full' });
    rooms.set(code, 2);
    socket.data.code = code;
    socket.join(code);
    reply({ code, player: 1 });
    io.to(code).emit('start');
  });

  socket.on('game', (data) => {
    if (socket.data.code) socket.to(socket.data.code).emit('game', data);
  });

  socket.on('disconnect', () => {
    const code = socket.data.code;
    if (!code) return;
    socket.to(code).emit('left');
    io.in(code).fetchSockets().then((list) => list.forEach((s) => { s.leave(code); s.data.code = null; }));
    rooms.delete(code);
  });
});

const PORT = process.env.PORT || 3000;
web.listen(PORT, () => console.log('Server running on http://localhost:' + PORT));