import './PrivateChatWindow.css';
import React, { useEffect, useState, useRef } from 'react';
import FileUploader from '../FileUploader/FileUploader';
import ChatMessage from '../ChatMessage/ChatMessage';
import { dbFirestore } from '../connections/ConnFirestore';
import { storageFirebase } from '../connections/ConnFirestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { collection, addDoc, query, where, onSnapshot, serverTimestamp } from 'firebase/firestore';
import { toast } from 'react-toastify';

const MIN_WIDTH = 340;
const MIN_HEIGHT = 260;
const INIT_WIDTH = 400;
const INIT_HEIGHT = 340;

function PrivateChatWindow({ chatId, currentUser, otherUser, onClose }) {
  // Obtener lista de usuarios conectados desde window (la misma que usa ChatManager)
  const [connectedUsers, setConnectedUsers] = useState([]);
  useEffect(() => {
    // Intentar obtener la lista de usuarios conectados desde el contexto global (window)
    // o suscribirse a Firestore si no está disponible
    if (window.__connectedUsers) {
      setConnectedUsers(window.__connectedUsers);
    }
    // Suscribirse a cambios en Firestore para reflejar cambios de avatar en tiempo real
    const unsub = onSnapshot(
      collection(dbFirestore, 'chatBasico', 'Users', 'regUsers'),
      (snapshot) => {
        const users = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setConnectedUsers(users);
        window.__connectedUsers = users; // cache global para otros componentes
      }
    );
    return () => unsub();
  }, []);
  // --- State ---
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [file, setFile] = useState(null);
  const [sending, setSending] = useState(false);
  const [position, setPosition] = useState({ x: 120, y: 120 });
  const [isDragging, setIsDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [resizeDirection, setResizeDirection] = useState(null);
  const [resizeStart, setResizeStart] = useState({ x: 0, y: 0, width: INIT_WIDTH, height: INIT_HEIGHT });
  const [size, setSize] = useState({ width: INIT_WIDTH, height: INIT_HEIGHT });
  const messagesEndRef = useRef(null);
  const dragRef = useRef({ startX: 0, startY: 0, origX: 0, origY: 0 });
  const isDraggingRef = useRef(false);
  // Timestamp local de apertura de ventana
  const openedAt = useRef(Date.now());

  // --- Listen for close events from the other user ---
  useEffect(() => {
    if (!chatId || !currentUser?.uid) return;
    const closeEventsRef = collection(dbFirestore, 'privateChats', chatId, 'closeEvents');
    const unsubscribe = onSnapshot(closeEventsRef, (snapshot) => {
      snapshot.docChanges().forEach(change => {
        const data = change.doc.data();
        // Solo cerrar si el evento es posterior a la apertura de la ventana
        if (
          data.closedBy &&
          data.closedBy !== currentUser.uid &&
          data.timestamp &&
          data.timestamp.toMillis &&
          data.timestamp.toMillis() > openedAt.current
        ) {
          onClose();
        }
      });
    });
    return () => unsubscribe();
  }, [chatId, currentUser?.uid, onClose]);

  // --- Listen for messages ---
  useEffect(() => {
    if (!chatId) return;
    const msgsRef = collection(dbFirestore, 'privateChats', chatId, 'messages');
    const q = query(msgsRef);
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const msgs = [];
      snapshot.forEach(doc => {
        msgs.push({ id: doc.id, ...doc.data() });
      });
      setMessages(msgs.sort((a, b) => a.timestamp?.seconds - b.timestamp?.seconds));
    });
    return () => unsubscribe();
  }, [chatId]);

  // --- Scroll to bottom on new messages ---
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // --- Drag logic ---
  function handleMouseDownDrag(e) {
    setIsDragging(true);
    isDraggingRef.current = true;
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      origX: position.x,
      origY: position.y
    };
    document.addEventListener('mousemove', handleMouseMoveDrag);
    document.addEventListener('mouseup', handleMouseUpDrag);
  }
  function handleMouseMoveDrag(e) {
    if (!isDraggingRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    setPosition({ x: dragRef.current.origX + dx, y: dragRef.current.origY + dy });
  }
  function handleMouseUpDrag() {
    setIsDragging(false);
    isDraggingRef.current = false;
    document.removeEventListener('mousemove', handleMouseMoveDrag);
    document.removeEventListener('mouseup', handleMouseUpDrag);
  }

  // --- Resize logic ---
  function handleResizeStart(direction, e) {
    setResizing(true);
    setResizeDirection(direction);
    setResizeStart({ x: e.clientX, y: e.clientY, width: size.width, height: size.height });
    document.body.style.userSelect = 'none';
    e.stopPropagation();
  }
  function handleMouseMove(e) {
    if (resizing && resizeDirection) {
      const dx = e.clientX - resizeStart.x;
      const dy = e.clientY - resizeStart.y;
      let width = resizeStart.width;
      let height = resizeStart.height;
      switch (resizeDirection) {
        case 'right':
          width = Math.max(MIN_WIDTH, resizeStart.width + dx);
          break;
        case 'bottom':
          height = Math.max(MIN_HEIGHT, resizeStart.height + dy);
          break;
        case 'bottom-right':
          width = Math.max(MIN_WIDTH, resizeStart.width + dx);
          height = Math.max(MIN_HEIGHT, resizeStart.height + dy);
          break;
        default:
          break;
      }
      setSize({ width, height });
    }
  }
  function handleMouseUp() {
    setResizing(false);
    setResizeDirection(null);
    document.body.style.userSelect = '';
  }
  useEffect(() => {
    if (resizing) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing, resizeDirection, resizeStart]);

  // --- Send message ---
  async function sendMessage() {
    if (!input.trim() && !file) return;
    setSending(true);
    try {
      let url = '';
      let fileName = '';
      // Refuerza: obtener avatar actualizado del usuario emisor
      let avatarUrl = currentUser?.UrlAvatar || '';
      if (!avatarUrl && currentUser?.uid) {
        try {
          const { getDoc, doc } = await import('firebase/firestore');
          const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', currentUser.uid);
          const userDocSnap = await getDoc(userDocRef);
          if (userDocSnap.exists()) {
            avatarUrl = userDocSnap.data().UrlAvatar || '';
          }
        } catch (e) {}
      }
      if (file) {
        fileName = file.name;
        const storagePath = `privateChats/${chatId}/files/${Date.now()}_${file.name}`;
        const fileRef = ref(storageFirebase, storagePath);
        await uploadBytes(fileRef, file);
        url = await getDownloadURL(fileRef);
      }
      await addDoc(collection(dbFirestore, 'privateChats', chatId, 'messages'), {
        fromUserId: currentUser.uid,
        fromUserName: currentUser.userName,
        message: input,
        url,
        fileName,
        avatarUrl,
        timestamp: serverTimestamp(),
        UrlAvatar: avatarUrl
      });
      setInput('');
      setFile(null);
    } catch (error) {
  toast.error('Error sending private message');
    }
    setSending(false);
  }

  function handleDownloadFile(msg) {
    if (msg.url) {
      window.open(msg.url, '_blank');
    }
  }

  return (
    <div
      className="private-chat-window private-chat-appear"
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height,
  zIndex: 2147483647, // Always on top
        background: '#1a1f24',
        borderRadius: 10,
        boxShadow: '0 2px 16px rgba(0,0,0,0.6)',
        display: 'flex',
        flexDirection: 'column',
        userSelect: isDragging || resizing ? 'none' : 'auto',
        minWidth: MIN_WIDTH,
        minHeight: MIN_HEIGHT,
      }}
    >
      <div
        style={{
          cursor: isDragging ? 'grabbing' : 'grab',
          background: '#28a745', // verde
          color: '#fff',
          borderTopLeftRadius: 10,
          borderTopRightRadius: 10,
          padding: '10px 16px',
          fontWeight: 600,
          fontSize: 18,
          userSelect: 'none',
          position: 'relative',
        }}
        onMouseDown={handleMouseDownDrag}
      >
  Private Chat with {otherUser.userName}
        <button
          onClick={async (e) => {
            e.stopPropagation();
            try {
              await addDoc(collection(dbFirestore, 'privateChats', chatId, 'closeEvents'), {
                closedBy: currentUser.uid,
                timestamp: serverTimestamp()
              });
            } catch (err) {}
            onClose();
          }}
          style={{
            position: 'absolute',
            top: 8,
            right: 12,
            background: 'transparent',
            color: '#fff',
            border: 'none',
            borderRadius: '50%',
            width: 28,
            height: 28,
            fontSize: 20,
            fontWeight: 700,
            cursor: 'pointer',
            lineHeight: 1,
            padding: 0
          }}
          title="Close chat"
        >X</button>
      </div>
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: '#0f141a', color: '#e6e6e6' }}>
        <ul style={{ padding: 0, margin: 0 }}>
          {messages.length === 0 ? (
            <li style={{ color: '#6c757d', textAlign: 'center', listStyle: 'none' }}>No messages yet.</li>
          ) : (
            messages.map(msg => (
              <ChatMessage
                key={msg.id}
                message={{
                  userName: msg.fromUserName,
                  message: msg.message,
                  url: msg.url,
                  fileName: msg.fileName,
                  userId: msg.fromUserId,
                  timestamp: msg.timestamp,
                  UrlAvatar:
                    (connectedUsers.find(u => u.id === msg.fromUserId || u.uid === msg.fromUserId)?.UrlAvatar)
                    || msg.avatarUrl || msg.UrlAvatar || ''
                }}
                isOwn={msg.fromUserId === currentUser.uid}
                onDownloadFile={handleDownloadFile}
              />
            ))
          )}
        </ul>
        <div ref={messagesEndRef} />
      </div>
      <div className="private-chat-window-bottom-bar">
        <textarea
          rows={3}
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          className="private-chat-window-bottom-bar-textarea"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
          disabled={sending}
        />
        <div className="file-area">
          <FileUploader
            onFileChange={e => setFile(e.target.files[0])}
            id="fileInputPrivateChat"
          />
          {file && (
            <span style={{ fontSize: 13, marginLeft: 6, color: '#007bff', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
          )}
        </div>
        <button
          onClick={sendMessage}
          disabled={sending || (!input.trim() && !file)}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </div>
  {/* Invisible resize areas, same as GeneralChatWindow */}
  {/* Bottom */}
      <div
        style={{ position: 'absolute', bottom: -6, left: 12, right: 12, height: 12, cursor: 'ns-resize', zIndex: 101 }}
        onMouseDown={e => handleResizeStart('bottom', e)}
      />
      {/* Right */}
      <div
        style={{ position: 'absolute', right: -6, top: 12, bottom: 12, width: 12, cursor: 'ew-resize', zIndex: 101 }}
        onMouseDown={e => handleResizeStart('right', e)}
      />
      {/* Bottom-right */}
      <div
        style={{ position: 'absolute', bottom: -6, right: -6, width: 12, height: 12, cursor: 'nwse-resize', zIndex: 102 }}
        onMouseDown={e => handleResizeStart('bottom-right', e)}
      />
    </div>
  );
}

export default PrivateChatWindow;
