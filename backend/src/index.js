require('dotenv').config();
const http = require('http');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { Server } = require('socket.io');

const pool = require('./config/db');
const initDb = require('./db/initDb');
const registerSocketHandlers = require('./socket');

const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const phoneRoutes = require('./routes/phones');
const auctionRoutes = require('./routes/auctions');
const requestRoutes = require('./routes/requests');
const chatRoutes = require('./routes/chat');
const uploadRoutes = require('./routes/upload');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' },
});

app.set('io', io);
registerSocketHandlers(io);

app.use(cors());
app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', app: 'SalesMart Backend', db: 'connected' });
  } catch (err) {
    res.status(500).json({
      status: 'error',
      app: 'SalesMart Backend',
      db: 'disconnected',
      message: err.message,
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/phones', phoneRoutes);
app.use('/api/auctions', auctionRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/upload', uploadRoutes);

const adminWebDir = path.join(__dirname, '..', 'admin-web');
app.use('/admin', express.static(adminWebDir));
app.get('/admin/*', (_req, res) => {
  res.sendFile(path.join(adminWebDir, 'index.html'));
});

const PORT = process.env.PORT || 5000;

async function startServer() {
  if (process.env.DB_HOST) {
    try {
      await initDb();
    } catch (err) {
      console.warn('MySQL init skipped/failed (check .env):', err.message);
    }
  } else {
    console.log('DB_HOST not set yet — starting server without DB init');
  }

  server.listen(PORT, () => {
    console.log(`SalesMart backend running on http://localhost:${PORT}`);
  });
}

startServer();
