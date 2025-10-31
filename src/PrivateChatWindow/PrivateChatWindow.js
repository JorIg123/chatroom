
import React, { useState, useRef, useEffect } from 'react';

const PrivateChatWindow = ({ messages, onSendMessage, onDownloadFile, chatState, onClose, onResize, onDrag }) => {
  const [input, setInput] = useState("");
  const [file, setFile] = useState(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Send message or file if input or file is present
  const handleSend = () => {
    if (input.trim() || file) {
      onSendMessage(input, file);
      setInput("");
      setFile(null);
    }
  };

  return (
    <div style={{ background: '#1a1f24', color: '#e6e6e6', borderRadius: 10, boxShadow: '0 2px 12px rgba(0,0,0,0.6)', padding: 16, margin: 16, maxWidth: 500 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
  <h3 style={{ margin: 0 }}>Private chat with {chatState?.user?.userName || 'User'}</h3>
  <button onClick={onClose} style={{ background: '#ff4444', color: '#fff', border: 'none', borderRadius: 5, padding: '4px 10px', cursor: 'pointer' }}>Close</button>
      </div>
      <div style={{ minHeight: 200, maxHeight: 300, overflowY: 'auto', marginBottom: 12, border: '1px solid #2b3340', borderRadius: 8, padding: 8, background: '#0f141a' }}>
        <ul style={{ padding: 0, margin: 0 }}>
          {messages.map((msg, idx) => (
            <li key={msg.id || idx} style={{ listStyle: 'none', marginBottom: 10, textAlign: msg.isOwn ? 'right' : 'left' }}>
              <strong>{msg.userName}:</strong> {msg.text}
              {msg.url && (
                <button onClick={() => onDownloadFile(msg)} style={{ marginLeft: 8 }}>📁 Download</button>
              )}
            </li>
          ))}
        </ul>
        <div ref={messagesEndRef} />
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          placeholder="Type a message..."
          style={{ flex: 1, padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6' }}
          onKeyDown={e => { if (e.key === 'Enter') handleSend(); }}
        />
        <input type="file" onChange={e => setFile(e.target.files[0])} />
  <button onClick={handleSend} style={{ background: '#007bff', color: '#fff', border: 'none', borderRadius: 5, padding: '8px 16px', cursor: 'pointer' }}>Send</button>
      </div>
    </div>
  );
};

export default PrivateChatWindow;
