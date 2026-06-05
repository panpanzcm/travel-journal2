import express from 'express';
import cors from 'cors';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import authRoutes from './routes/auth';
import notebookRoutes from './routes/notebooks';
import pageRoutes from './routes/pages';
import blockRoutes from './routes/blocks';
import entryRoutes from './routes/entries';
import uploadRoutes from './routes/upload';

const app = express();
const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});
const PORT = parseInt(process.env.PORT || '3001', 10);

const uploadsDir = path.join(__dirname, '..', 'uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

app.use(cors());
app.use(express.json());

app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', authRoutes);
app.use('/api/notebooks', notebookRoutes);
app.use('/api/pages', pageRoutes);
app.use('/api/blocks', blockRoutes);
app.use('/api/entries', entryRoutes);
app.use('/api/upload', uploadRoutes);

io.on('connection', (socket) => {
  socket.on('join-notebook', (notebookId: number) => {
    socket.join(`notebook-${notebookId}`);
  });

  socket.on('leave-notebook', (notebookId: number) => {
    socket.leave(`notebook-${notebookId}`);
  });

  socket.on('join-page', (pageId: number) => {
    socket.join(`page-${pageId}`);
  });

  socket.on('leave-page', (pageId: number) => {
    socket.leave(`page-${pageId}`);
  });

  socket.on('page-editing', (data: { pageId: number; username: string }) => {
    socket.to(`page-${data.pageId}`).emit('user-editing', { username: data.username });
  });

  socket.on('page-updated', (data: { pageId: number; notebookId: number; username: string }) => {
    socket.to(`page-${data.pageId}`).emit('page-refresh', { username: data.username });
    socket.to(`notebook-${data.notebookId}`).emit('notebook-updated', { username: data.username });
  });

  socket.on('notebook-updated', (data: { notebookId: number }) => {
    socket.to(`notebook-${data.notebookId}`).emit('notebook-changed');
  });
});

if (process.env.NODE_ENV === 'production') {
  app.use(express.static(path.join(__dirname, '../../client/dist')));
  app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, '../../client/dist/index.html'));
  });
}

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on http://localhost:${PORT}`);
});

export { io };
