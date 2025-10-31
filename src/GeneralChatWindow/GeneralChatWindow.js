import React, { useRef, useState, useEffect } from 'react';
import './GeneralChatWindow.css';
import ChatMessage from '../ChatMessage/ChatMessage';
import FileUploader from '../FileUploader/FileUploader';

const MIN_WIDTH = 350;
const MIN_HEIGHT = 320;
const DEFAULT_WIDTH = 420;
const DEFAULT_HEIGHT = 480;


const GeneralChatWindow = ({
  messages,
  onDownloadFile,
  currentUserId,
  onSendMessage,
  onSendFile,
  sending,
}) => {
  const [size, setSize] = useState({ width: DEFAULT_WIDTH, height: DEFAULT_HEIGHT });
  const [position, setPosition] = useState(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : DEFAULT_WIDTH + 40;
    const vh = typeof window !== 'undefined' ? window.innerHeight : DEFAULT_HEIGHT + 40;
    const cx = Math.max(20, Math.round((vw - DEFAULT_WIDTH) / 2));
    const cy = Math.max(20, Math.round((vh - DEFAULT_HEIGHT) / 2));
    return { x: cx, y: cy };
  });
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const windowRef = useRef(null);
  const messagesEndRef = useRef(null);
  const [message, setMessage] = useState("");
  const [file, setFile] = useState(null);

  // Auto-scroll to the last message
  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages]);

  // Drag handlers
  const handleMouseDown = (e) => {
    setDragging(true);
    setOffset({
      x: e.clientX - position.x,
      y: e.clientY - position.y,
    });
    document.body.style.userSelect = 'none';
  };
  useEffect(() => {
    const handleMouseMove = (e) => {
      if (dragging) {
        setPosition({
          x: e.clientX - offset.x,
          y: e.clientY - offset.y,
        });
      }
      if (resizing) {
        const newWidth = Math.max(MIN_WIDTH, e.clientX - position.x);
        const newHeight = Math.max(MIN_HEIGHT, e.clientY - position.y);
        setSize({ width: newWidth, height: newHeight });
      }
    };
    const handleMouseUp = () => {
      setDragging(false);
      setResizing(false);
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, resizing, offset, position.x, position.y]);


  // Resize handlers for each side and corner
  // Save initial size and position when starting to resize
  const handleResizeStart = (direction, e) => {
    setResizing({ direction, startX: e.clientX, startY: e.clientY, startWidth: size.width, startHeight: size.height, startLeft: position.x, startTop: position.y });
    e.stopPropagation();
    document.body.style.userSelect = 'none';
  };

  useEffect(() => {
    const handleMouseMove = (e) => {
      if (dragging) {
        setPosition({
          x: e.clientX - offset.x,
          y: e.clientY - offset.y,
        });
      }
      if (resizing) {
        const { direction, startX, startY, startWidth, startHeight, startLeft, startTop } = resizing;
        let width = startWidth;
        let height = startHeight;
        let x = startLeft;
        let y = startTop;
        const dx = e.clientX - startX;
        const dy = e.clientY - startY;
        switch (direction) {
          case 'right':
            width = Math.max(MIN_WIDTH, startWidth + dx);
            break;
          case 'bottom':
            height = Math.max(MIN_HEIGHT, startHeight + dy);
            break;
          case 'bottom-right':
            width = Math.max(MIN_WIDTH, startWidth + dx);
            height = Math.max(MIN_HEIGHT, startHeight + dy);
            break;
          default:
            break;
        }
        setSize({ width, height });
        setPosition({ x, y });
      }
    };
    const handleMouseUp = () => {
      setDragging(false);
      setResizing(false);
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [dragging, resizing, offset]);

  // Renderizar los 8 resizers
  // Áreas invisibles para redimensionar desde cualquier parte de los lados o esquinas
  const borderSize = 12; // px


  // Handler para enviar mensaje o archivo
  const handleSend = () => {
    if (message.trim() || file) {
      if (onSendMessage) onSendMessage(message, file);
      setMessage("");
      setFile(null);
    }
  };

  return (
    <div
      ref={windowRef}
      className="general-chat-window"
      style={{
        position: 'fixed',
        left: position.x,
        top: position.y,
        width: size.width,
        height: size.height,
        background: '#1a1f24',
        borderRadius: 10,
        boxShadow: '0 2px 16px rgba(0,0,0,0.6)',
        zIndex: 100,
        display: 'flex',
        flexDirection: 'column',
        userSelect: dragging || resizing ? 'none' : 'auto',
        minWidth: MIN_WIDTH,
        minHeight: MIN_HEIGHT,
      }}
    >
      {/* Header dragable */}
      <div
        style={{
          cursor: dragging ? 'grabbing' : 'grab',
          background: '#007bff',
          color: '#fff',
          borderTopLeftRadius: 10,
          borderTopRightRadius: 10,
          padding: '10px 16px',
          fontWeight: 600,
          fontSize: 18,
          userSelect: 'none',
        }}
        onMouseDown={handleMouseDown}
      >
        General Chat
      </div>
      {/* Mensajes con scroll */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16, background: '#0f141a', color: '#e6e6e6' }}>
        <ul style={{ padding: 0, margin: 0 }}>
          {messages.map((msg) => (
            <ChatMessage
              key={msg.id}
              message={msg}
              isOwn={msg.userId === currentUserId}
              onDownloadFile={onDownloadFile}
            />
          ))}
        </ul>
        <div ref={messagesEndRef} />
      </div>
      {/* Barra de envío de mensajes y archivos */}
      <div className="general-chat-window-bottom-bar">
        {/* Mensaje */}
        <textarea
          rows={3}
          value={message}
          onChange={e => setMessage(e.target.value)}
          placeholder="Type a message..."
          className="general-chat-window-textarea"
          onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
          disabled={sending}
        />
        {/* Archivo */}
  <div className="file-area">
          <FileUploader
            onFileChange={e => setFile(e.target.files[0])}
            id="fileInputGeneralChat"
          />
          {file && (
            <span style={{ fontSize: 13, marginLeft: 6, color: '#007bff', maxWidth: 90, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name}</span>
          )}
        </div>
        {/* Botón enviar */}
        <button
          onClick={handleSend}
          disabled={sending || (!message.trim() && !file)}
        >
          {sending ? 'Sending...' : 'Send'}
        </button>
      </div>
      {/* Áreas invisibles para redimensionar desde cualquier parte de los lados o esquinas */}
      {/* Bottom */}
      <div
        style={{ position: 'absolute', bottom: -borderSize/2, left: borderSize, right: borderSize, height: borderSize, cursor: 'ns-resize', zIndex: 101 }}
        onMouseDown={e => handleResizeStart('bottom', e)}
      />
      {/* Right */}
      <div
        style={{ position: 'absolute', right: -borderSize/2, top: borderSize, bottom: borderSize, width: borderSize, cursor: 'ew-resize', zIndex: 101 }}
        onMouseDown={e => handleResizeStart('right', e)}
      />
      {/* Bottom-right */}
      <div
        style={{ position: 'absolute', bottom: -borderSize/2, right: -borderSize/2, width: borderSize, height: borderSize, cursor: 'nwse-resize', zIndex: 102 }}
        onMouseDown={e => handleResizeStart('bottom-right', e)}
      />
    </div>
  );
};

// Características actuales y futuras de la ventana GeneralChatWindow:
// 1. Visualización de mensajes en orden cronológico
// 2. Mostrar nombre y avatar del usuario junto a cada mensaje
// 3. Diferenciar mensajes propios y de otros usuarios
// 4. Soporte para mensajes de texto y archivos adjuntos (descarga)
// 5. Scroll automático al mensaje más reciente
// 6. Diseño responsivo y agradable
// 7. Indicador de carga si aplica
// 8. Mostrar hora de cada mensaje
// 9. Accesibilidad básica
// 10. Dragable (se puede mover)
// 11. Resizable desde las cuatro esquinas y lados
// 12. Header fijo con el título "Chat General"
// 13. (Opcional futuro) Botón cerrar/minimizar, reacciones, edición/eliminación de mensajes

export default GeneralChatWindow;
