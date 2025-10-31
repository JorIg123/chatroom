

import React, { useState } from 'react';

const AvatarManager = ({ currentAvatar, onAvatarChange, uploading, progress }) => {
  const [preview, setPreview] = useState(null);
  const [file, setFile] = useState(null);

  const handleFileChange = e => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
      setPreview(URL.createObjectURL(e.target.files[0]));
    }
  };

  const handleConfirm = () => {
    if (file) {
      onAvatarChange(file);
      setFile(null);
      setPreview(null);
    }
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <div style={{ marginBottom: 16 }}>
        {preview ? (
          <img src={preview} alt="Preview" style={{ width: 80, height: 80, borderRadius: '50%', border: '3px solid #007bff' }} />
        ) : currentAvatar ? (
          <img src={currentAvatar} alt="Avatar actual" style={{ width: 80, height: 80, borderRadius: '50%', border: '3px solid #007bff' }} />
        ) : (
          <div style={{ color: '#aaa', fontSize: 14 }}>Sin avatar</div>
        )}
      </div>
      <input
        type="file"
        accept="image/*"
        disabled={uploading}
        onChange={handleFileChange}
        style={{ marginBottom: 12 }}
      />
      {file && !uploading && (
        <button onClick={handleConfirm} style={{ marginBottom: 12, background: '#007bff', color: '#fff', border: 'none', borderRadius: 5, padding: '8px 16px', cursor: 'pointer' }}>
          Confirmar cambio
        </button>
      )}
      {uploading && (
        <div style={{ margin: '8px 0', color: '#007bff' }}>
          Subiendo... {progress ? progress.toFixed(1) : 0}%
        </div>
      )}
    </div>
  );
};

export default AvatarManager;
