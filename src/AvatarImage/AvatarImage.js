import React from 'react';

const AvatarImage = ({ src, alt, fallback = 'No avatar set', size = 78 }) => {
  if (!src) {
    return (
      <div style={{ textAlign: 'center', padding: '10px', color: '#b0b8c1' }}>{fallback}</div>
    );
  }
  return (
    <div style={{
      textAlign: 'center',
      marginBottom: '15px',
      padding: '10px',
      backgroundColor: '#12161c',
      borderRadius: '10px',
      border: '2px solid #2b3340'
    }}>
      <img
        src={src}
        alt={alt}
        style={{
          width: size,
          height: size,
          borderRadius: '50%',
          border: '3px solid #007bff',
          boxShadow: '0 4px 10px rgba(0,123,255,0.3)'
        }}
        onError={e => (e.target.style.display = 'none')}
      />
    </div>
  );
};

export default AvatarImage;
