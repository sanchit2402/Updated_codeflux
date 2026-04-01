require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');

// ROUTES
const aiRoutes = require('./src/routes/ai.routes.js');
const codeRoutes = require('./src/routes/code.routes.js');

// MODEL
const UserModel = require('./src/models/user.js');

const app = express();

// MIDDLEWARE
app.use(cors());
app.use(express.json());

// ROUTES
app.use('/ai', aiRoutes);
app.use('/code', codeRoutes);

// DEFAULT ROUTE
app.get('/', (req, res) => {
    res.send('Backend is running 🚀');
});

// REGISTER
app.post('/', (req, res) => {
    UserModel.create(req.body)
        .then(data => res.json(data))
        .catch(err => res.json(err));
});

// LOGIN
app.post('/login', (req, res) => {
    const { email, password } = req.body;

    UserModel.findOne({ email })
        .then(user => {
            if (user) {
                if (user.password === password) {
                    res.json("Success");
                } else {
                    res.json("Password is incorrect");
                }
            } else {
                res.json("User not found");
            }
        })
        .catch(err => res.json(err));
});

// SERVER
const server = http.createServer(app);

// SOCKET
const io = new Server(server, {
    cors: {
        origin: "http://localhost:5000",
        methods: ["GET", "POST"],
        credentials: true
    }
});

// LOAD ACTIONS + SOCKET LOGIC
import('./src/Action.js').then(({ default: ACTIONS }) => {

    const userSocketMap = {};

    const getAllConnectedClients = (roomId) => {
        return Array.from(io.sockets.adapter.rooms.get(roomId) || []).map((socketId) => ({
            socketId,
            userName: userSocketMap[socketId],
        }));
    };

    io.on("connection", (socket) => {

        socket.on(ACTIONS.JOIN, ({ roomId, userName }) => {
            userSocketMap[socket.id] = userName;

            socket.join(roomId);

            const clients = getAllConnectedClients(roomId);

            clients.forEach(({ socketId }) => {
                io.to(socketId).emit(ACTIONS.JOINED, {
                    allClients: clients,
                    userName,
                    socketId: socket.id,
                });
            });
        });

        socket.on(ACTIONS.CODE_CHANGE, ({ roomId, code }) => {
            socket.to(roomId).emit(ACTIONS.CODE_CHANGE, { code });
        });

        socket.on(ACTIONS.SYNC_CODE, ({ socketId, code }) => {
            io.to(socketId).emit(ACTIONS.CODE_CHANGE, { code });
        });

        socket.on("disconnecting", () => {
            const rooms = [...socket.rooms];

            rooms.forEach((roomId) => {
                socket.to(roomId).emit(ACTIONS.DISCONNECTED, {
                    socketId: socket.id,
                    userName: userSocketMap[socket.id],
                });
            });

            delete userSocketMap[socket.id];
        });
    });

});

// CONNECT DB + START SERVER
mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log("MongoDB Connected ✅");

    const port = process.env.PORT || 5001;

    server.listen(port, () => {
        console.log(`Server listening on port ${port} ❤️`);
    });

})
.catch((err) => {
    console.error("MongoDB Connection Error ❌", err);
});