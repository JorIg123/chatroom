import React from 'react';

const ChatMessage = ({ message, isOwn, onDownloadFile }) => {
  const { userName, message: text, url, fileName, UrlAvatar } = message;

  function toMillis(ts) {
    if (!ts) return null;
    if (typeof ts === 'number') return ts;
    if (ts instanceof Date) return ts.getTime();
    if (typeof ts.toMillis === 'function') return ts.toMillis();
    if (typeof ts.seconds === 'number') return ts.seconds * 1000;
    return null;
  }

  function formatRelative(ms) {
    if (!ms) return '';
    const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
    if (diffSec < 45) return 'Just now';
    const min = Math.floor(diffSec / 60);
    if (min < 60) return min === 1 ? '1 minute ago' : `${min} minutes ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return hr === 1 ? '1 hour ago' : `${hr} hours ago`;
    const day = Math.floor(hr / 24);
    return day === 1 ? '1 day ago' : `${day} days ago`;
  }

  const sentAtMs = toMillis(message.timestamp);
  const relative = formatRelative(sentAtMs);

  return (
    <li
      className={`message-item${isOwn ? ' own-message' : ''}`}
      style={{
        listStyle: 'none',
        marginBottom: 10,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
      }}
    >
      {/* User avatar */}
      {UrlAvatar ? (
        <img
          src={UrlAvatar}
          alt={`${userName}'s avatar`}
          className="avatar-img"
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            marginRight: 6,
            display: 'inline-block',
            verticalAlign: 'middle',
            objectFit: 'cover',
            border: isOwn ? '2px solid #007bff' : '2px solid #2b3340',
            background: '#1a1f24',
          }}
          onError={e => (e.target.style.display = 'none')}
        />
      ) : (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            background: '#2b3340',
            marginRight: 6,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#b0b8c1',
            fontSize: 14,
          }}
        >
          <span>?</span>
        </div>
      )}
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ display: 'flex', flexDirection: 'column', minWidth: 120, lineHeight: 1.15 }}>
            <strong>{userName}</strong>
            {relative && (
              <span style={{ fontSize: 12, color: '#b0b8c1', marginTop: 2 }}>{relative}</span>
            )}
          </div>
          <div style={{ flex: 1 }}>
            {text && <div>{text}</div>}
            {url && (
              <div style={{ marginTop: 5 }}>
                {!text && <span> shared a file</span>}
                <button
                  onClick={() => onDownloadFile(message)}
                  className="download-btn"
                  style={{ marginLeft: 10 }}
                >
                  ?? Download: {fileName || 'file'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </li>
  );
};

export default ChatMessage;

