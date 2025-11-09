const express = require('express');
const http = require('http');
const cors = require('cors');
const { Server } = require('socket.io');
const uniqid = require('uniqid');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: '*' }
});

app.use(cors());
app.use(express.json());

// In-memory store
let posts = [];

function now() { return new Date().toISOString(); }

// Utility: seed with example data
function seed() {
  posts = [
    {
      id: uniqid(),
      title: 'How do I deploy Node.js on Cloud Run?',
      content: 'Looking for a step-by-step guide to deploy a Node.js app to Cloud Run.',
      votes: 5,
      replies: [
        { id: uniqid(), content: 'Use gcloud CLI with region flag', createdAt: now(), author: 'Rohan' },
        { id: uniqid(), content: 'Enable Cloud Build first!', createdAt: now(), author: 'Anita' }
      ],
      author: 'Rohan',
      createdAt: now(),
      answered: false
    }
  ];
}

seed();

// API
app.post('/posts', (req, res) => {
  const { title, content, author } = req.body;
  if (!title || !content) return res.status(400).json({ error: 'title and content required' });
  const post = { id: uniqid(), title, content, votes: 0, replies: [], author: author || 'Anonymous', createdAt: now(), answered: false };
  posts.unshift(post);
  io.emit('post:created', post);
  res.status(201).json(post);
});

app.get('/posts', (req, res) => {
  const sort = req.query.sort || 'date';
  let out = [...posts];
  if (sort === 'votes') out.sort((a,b)=>b.votes - a.votes);
  else out.sort((a,b)=> new Date(b.createdAt) - new Date(a.createdAt));
  res.json(out);
});

app.get('/posts/:id', (req, res) => {
  const p = posts.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  res.json(p);
});

app.post('/posts/:id/reply', (req, res) => {
  const { content, author } = req.body;
  if (!content) return res.status(400).json({ error: 'content required' });
  const p = posts.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  const reply = { id: uniqid(), content, author: author || 'Anonymous', createdAt: now() };
  p.replies.push(reply);
  io.emit('post:replied', { postId: p.id, reply });
  res.status(201).json(reply);
});

app.post('/posts/:id/upvote', (req, res) => {
  const p = posts.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  p.votes += 1;
  io.emit('post:upvoted', { postId: p.id, votes: p.votes });
  res.json({ votes: p.votes });
});

app.post('/posts/:id/mark-answered', (req, res) => {
  const p = posts.find(x => x.id === req.params.id);
  if (!p) return res.status(404).json({ error: 'not found' });
  p.answered = true;
  io.emit('post:answered', { postId: p.id });
  res.json({ ok: true });
});

// simple health
app.get('/', (req, res) => res.send({ status: 'ok' }));

io.on('connection', (socket) => {
  console.log('socket connected', socket.id);
  socket.on('disconnect', () => console.log('socket disconnected', socket.id));
});

const PORT = process.env.PORT || 4000;
server.listen(PORT, () => console.log(`Backend listening on ${PORT}`));
