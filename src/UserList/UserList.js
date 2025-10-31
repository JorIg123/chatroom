
import React from 'react';

const UserList = ({ users, currentUserId, onSelectUser }) => {
  return (
    <div style={{ background: '#1a1f24', color: '#e6e6e6', borderRadius: 10, boxShadow: '0 2px 12px rgba(0,0,0,0.6)', padding: 16, margin: 16 }}>
  <h3 style={{ marginBottom: 12 }}>Connected users</h3>
      <ul style={{ padding: 0 }}>
        {/* Render all users except the current user */}
        {users.filter(u => u.uid !== currentUserId).map(user => (
          <li key={user.uid} style={{ listStyle: 'none', marginBottom: 10, display: 'flex', alignItems: 'center' }}>
            {user.UrlAvatar && (
              <img src={user.UrlAvatar} alt="avatar" style={{ width: 30, height: 30, borderRadius: '50%', marginRight: 8 }} />
            )}
            <span style={{ flex: 1 }}>{user.userName || user.email}</span>
            <button onClick={() => onSelectUser(user)} style={{ background: '#007bff', color: '#fff', border: 'none', borderRadius: 5, padding: '4px 10px', cursor: 'pointer' }}>
              Private chat
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default UserList;
