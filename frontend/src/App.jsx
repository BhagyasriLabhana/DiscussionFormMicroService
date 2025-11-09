import React, { useEffect, useState } from 'react'
import axios from 'axios'
import { io } from 'socket.io-client'

const API = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Avatar({ name, size = 48 }){
  const initials = name ? name.split(' ').map(s=>s.charAt(0)).join('').slice(0,2).toUpperCase() : 'U'
  const colors = ['#6366F1','#7C3AED','#06B6D4','#F59E0B','#EF4444','#10B981']
  // simple hash by char codes
  let hash = 0; for (let i=0;i< (name||'').length;i++) hash = ((hash<<5)-hash) + name.charCodeAt(i)
  const color = colors[Math.abs(hash) % colors.length]
  return (
    <div style={{ width: size, height: size, backgroundColor: color }} className="rounded-full flex items-center justify-center text-white font-semibold flex-shrink-0">
      {initials}
    </div>
  )
}

function NewPost({ onCreated }){
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [author, setAuthor] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const submit = async () =>{
    if(!title || !content) return alert('title and content required')
    try{
      setSubmitting(true)
      await axios.post(`${API}/posts`, { title, content, author: author || 'Anonymous' })
      // Clear form and rely on server-sent socket event to update the list (prevents duplicate entries)
      setTitle(''); setContent(''); setAuthor('')
      // close modal if caller supplied onClose
      if (typeof onClose === 'function') onClose()
    }catch(err){
      console.error(err)
      alert('Failed to create post')
    }
    finally{ setSubmitting(false) }
  }
  return (
    <div className="p-4 bg-white rounded-lg shadow-md">
      <h3 className="font-bold text-lg">Create a new discussion</h3>
      <input className="border p-2 w-full mt-3 rounded" placeholder="Your name (optional)" value={author} onChange={e=>setAuthor(e.target.value)} />
      <input className="border p-2 w-full mt-3 rounded" placeholder="Title" value={title} onChange={e=>setTitle(e.target.value)} />
      <textarea className="border p-2 w-full mt-3 rounded h-28" placeholder="Add details to help others answer..." value={content} onChange={e=>setContent(e.target.value)} />
      <div className="flex gap-2 justify-end mt-3">
        <button className="bg-blue-600 hover:bg-blue-700 transition text-white px-4 py-2 rounded" onClick={submit} disabled={submitting}>{submitting ? 'Posting...' : 'Post'}</button>
      </div>
    </div>
  )
}

function PostItem({ p, onView, onUpvote }){
  const sanitizeTitle = (t='') => {
    // remove a leading colon and surrounding spaces if present
    return String(t).replace(/^\s*:\s*/, '')
  }

  function UpvoteButton({ votes, onClick }){
    return (
      <button onClick={onClick} className="flex items-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded">
        <span className="font-semibold">▲</span>
        <span className="font-medium">{votes}</span>
      </button>
    )
  }

  return (
    <div className="p-4 bg-white rounded-lg shadow-sm hover:shadow-md transition flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3">
        <Avatar name={p.author} size={48} />
        <div>
          <h4 className="font-semibold text-lg">{sanitizeTitle(p.title)} {p.answered && <span className="ml-2 text-xs bg-green-100 text-green-800 px-2 py-0.5 rounded">Answered</span>}</h4>
          <p className="text-sm text-gray-600 mt-1">{p.content.slice(0,200)}{p.content.length>200? '...':''}</p>
          <div className="text-xs text-gray-500 mt-2">Votes: <span className="font-medium">{p.votes}</span> | Replies: <span className="font-medium">{p.replies.length}</span> | By: {p.author} | {new Date(p.createdAt).toLocaleString()}</div>
        </div>
      </div>
      <div className="mt-2 md:mt-0 flex gap-2">
        <UpvoteButton votes={p.votes} onClick={()=>onUpvote(p.id)} />
        <button className="bg-indigo-50 hover:bg-indigo-100 px-3 py-1 rounded text-indigo-700" onClick={()=>onView(p.id)}>View</button>
      </div>
    </div>
  )
}

function PostView({ id, onClose }){
  const [post, setPost] = useState(null)
  const [reply, setReply] = useState('')
  const [replyAuthor, setReplyAuthor] = useState('')
  useEffect(()=>{ if(!id) return; axios.get(`${API}/posts/${id}`).then(r=>setPost(r.data)) },[id])
  const addReply = async () =>{
    if(!reply) return
    await axios.post(`${API}/posts/${id}/reply`, { content: reply, author: replyAuthor || 'Anonymous' })
    setReply('')
    const r = await axios.get(`${API}/posts/${id}`)
    setPost(r.data)
  }
  if(!post) return (
    <div className="p-4 bg-white rounded shadow">Loading...</div>
  )
  return (
    <div className="p-4 bg-white rounded shadow">
      <div className="flex justify-between items-start">
        <div>
          <h3 className="text-xl font-bold">{post.title}</h3>
          <div className="text-xs text-gray-500">By: {post.author} | {new Date(post.createdAt).toLocaleString()}</div>
        </div>
        <div>
          <button className="text-gray-600" onClick={onClose}>Close</button>
        </div>
      </div>
      <div className="mt-4">{post.content}</div>
      <div className="mt-4">
        <h4 className="font-semibold">Replies ({post.replies.length})</h4>
        <div className="space-y-2 mt-2">
          {post.replies.map(r=> (
            <div key={r.id} className="p-2 bg-gray-50 rounded flex items-start gap-3">
              <Avatar name={r.author} size={36} />
              <div>
                <div className="text-sm">{r.content}</div>
                <div className="text-xs text-gray-500">By {r.author} | {new Date(r.createdAt).toLocaleString()}</div>
              </div>
            </div>
          ))}
        </div>
        <div className="mt-3">
          <input className="border p-2 w-full rounded mb-2" placeholder="Your name (optional)" value={replyAuthor} onChange={e=>setReplyAuthor(e.target.value)} />
          <textarea value={reply} onChange={e=>setReply(e.target.value)} className="w-full border p-2" placeholder="Write a reply..."></textarea>
          <div className="flex justify-end mt-2">
            <button className="bg-blue-600 text-white px-3 py-1 rounded" onClick={addReply}>Reply</button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function App(){
  const [posts, setPosts] = useState([])
  const [viewId, setViewId] = useState(null)
  const [sort, setSort] = useState('date')
  const [showCreateModal, setShowCreateModal] = useState(false)

  useEffect(()=>{
    fetchPosts()
    const socket = io(API)
    // Deduplicate incoming events to avoid double-rendering when the creator also updated local state
    socket.on('post:created', (post)=> setPosts(prev=> prev.some(x=> x.id===post.id) ? prev : [post, ...prev]))
    socket.on('post:replied', ({ postId, reply })=> setPosts(prev=> prev.map(p=> p.id===postId? ({...p, replies: p.replies.some(r=> r.id===reply.id) ? p.replies : [...p.replies, reply]}) : p)))
    socket.on('post:upvoted', ({ postId, votes })=> setPosts(prev=> prev.map(p=> p.id===postId? {...p, votes}:p)))
    socket.on('post:answered', ({ postId })=> setPosts(prev=> prev.map(p=> p.id===postId? {...p, answered:true}:p)))
    return ()=> socket.disconnect()
  }, [])

  useEffect(()=>{ fetchPosts() }, [sort])

  async function fetchPosts(){
    const res = await axios.get(`${API}/posts?sort=${sort}`)
    setPosts(res.data)
  }

  const handleCreated = (p)=> {
    // No-op kept for compatibility; we rely on socket events to insert the post and avoid duplicates
    // If you prefer optimistic update, implement dedupe logic here.
  }
  const handleUpvote = async (id)=> await axios.post(`${API}/posts/${id}/upvote`)

  return (
    <div className="min-h-screen bg-transparent p-4">
      <div className="max-w-5xl mx-auto">
        {/* Navbar */}
        <nav className="flex items-center justify-between mb-6 bg-white p-4 rounded-lg shadow-sm">
          <div className="flex items-center gap-3">
            <div className="text-2xl font-bold">Discussion Forum</div>
          </div>
          <div className="flex items-center gap-2">
            <button className="bg-indigo-600 text-white px-4 py-2 rounded hover:bg-indigo-700 transition" onClick={()=>setShowCreateModal(true)}>+ Create Post</button>
          </div>
        </nav>

        <div className="grid gap-4">
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <label className="text-sm">Sort:</label>
                <select value={sort} onChange={e=>setSort(e.target.value)} className="border p-1">
                  <option value="date">Newest</option>
                  <option value="votes">Top</option>
                </select>
              </div>
              <div className="text-sm text-gray-600">{posts.length} posts</div>
            </div>

            <div className="space-y-3">
              {posts.map(p=> (
                <PostItem key={p.id} p={p} onView={setViewId} onUpvote={(id)=>{ handleUpvote(id).then(()=>fetchPosts()) }} />
              ))}
            </div>
            <div className="text-xs text-gray-500 mt-2">Live: New posts and replies broadcasted via WebSocket.</div>
          </div>
        </div>

        <div className="mt-6">
          {viewId && <PostView id={viewId} onClose={()=>setViewId(null)} />}
        </div>
      </div>
      
      {/* Create Post Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-11/12 md:w-2/3 lg:w-1/2 p-4 shadow-lg">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-lg font-bold">Create Post</h3>
              <button className="text-gray-600" onClick={()=>setShowCreateModal(false)}>Close ✕</button>
            </div>
            <NewPost onCreated={handleCreated} onClose={()=>setShowCreateModal(false)} />
          </div>
        </div>
      )}
    </div>
  )
}
