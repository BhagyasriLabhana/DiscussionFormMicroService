# Discussion Forum Microservice

Theme: “Empower learning through conversation.”

This repository contains a lightweight Discussion Forum Microservice built for a hackathon MVP:
- Frontend: React + Vite + Tailwind CSS
- Backend: Node.js + Express + Socket.io (in-memory store for quick local demo)
- Real-time updates using Socket.io
- Dockerized services with docker-compose

Features (MVP):
- Create posts (title + content)
- List posts (sorted by votes or date)
- View a single post with replies
- Add replies to posts
- Upvote posts
- Responsive UI
- Live updates across clients

Quick start (development):
1. Start backend:
   - cd backend
   - npm install
   - npm run dev

2. Start frontend:
   - cd frontend
   - npm install
   - npm run dev

Open http://localhost:5173 (frontend) and http://localhost:4000 (backend) by default.

Docker (run both services):
- Ensure Docker is running.
- From repo root run:
  docker-compose up --build

This will expose:
- Frontend: http://localhost:3000
- Backend: http://localhost:4000

Notes and next steps:
- This MVP uses an in-memory store for simplicity. For production, swap to PostgreSQL or MongoDB and persist data.
- Stretch goals: authenticated users, mark-as-answered, AI suggestions, search, analytics.

License: MIT
