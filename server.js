
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

io.on("connection", socket => {
  socket.emit("players", getPlayers());

  socket.on("joinGame", data => {
    socket.data.name = String(data.name || "Pemain").slice(0, 12);
    socket.data.x = 0;
    socket.data.y = 0;
    socket.data.z = 8;
    socket.data.yaw = 0;
    socket.data.hp = 100;
    socket.data.k = 0;

    socket.broadcast.emit("playerJoined", {
      id: socket.id,
      ...socket.data
    });

    socket.emit("players", getPlayers());
  });

  socket.on("move", data => {
    for (const key of ["x", "y", "z", "yaw"]) {
      if (Number.isFinite(data[key])) {
        socket.data[key] = data[key];
      }
    }

    socket.broadcast.emit("move", {
      id: socket.id,
      ...socket.data
    });
  });

  socket.on("shoot", data => {
    socket.broadcast.emit("shoot", {
      id: socket.id,
      x: data.x,
      y: data.y,
      z: data.z
    });
  });

  socket.on("disconnect", () => {
    io.emit("playerLeft", socket.id);
  });
});

function getPlayers() {
  return [...io.sockets.sockets.values()]
    .filter(s => s.data.name)
    .map(s => ({ id: s.id, ...s.data }));
}

server.listen(3000, () => {
  console.log("WARZONE Multiplayer: http://localhost:3000");
});
