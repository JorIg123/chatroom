
import React from 'react';

const AuthForm = ({
  isLogin,
  userName,
  setUserName,
  email,
  setEmail,
  password,
  setPassword,
  onSubmit,
  loading,
  error,
  toggleMode
}) => (
  <form onSubmit={onSubmit} style={{ maxWidth: 350, margin: '40px auto', background: '#1a1f24', color: '#e6e6e6', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.5)', padding: 24 }}>
  <h2 style={{ marginBottom: 16 }}>{isLogin ? 'Sign In' : 'Sign Up'}</h2>
    {!isLogin && (
      <div style={{ marginBottom: 12 }}>
        <input
          type="text"
          placeholder="Username"
          value={userName}
          onChange={e => setUserName(e.target.value)}
          style={{ width: '100%', padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6' }}
        />
      </div>
    )}
    <div style={{ marginBottom: 12 }}>
      <input
        type="email"
        placeholder="Email"
        value={email}
        onChange={e => setEmail(e.target.value)}
        style={{ width: '100%', padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6' }}
      />
    </div>
    <div style={{ marginBottom: 12 }}>
      <input
        type="password"
        placeholder="Password"
        value={password}
        onChange={e => setPassword(e.target.value)}
        style={{ width: '100%', padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6' }}
      />
    </div>
    <button
      type="submit"
      disabled={loading}
      style={{
        backgroundColor: '#007bff',
        color: '#fff',
        border: 'none',
        borderRadius: 12,
        padding: '15px 40px',
        fontSize: '16px',
        fontWeight: 600,
        cursor: loading ? 'not-allowed' : 'pointer',
        width: '100%',
        marginBottom: 8,
        boxShadow: '0 4px 15px rgba(0,123,255,0.3)',
        transition: 'all 0.3s ease',
        textTransform: 'none'
      }}
      onMouseOver={e => {
        e.target.style.backgroundColor = '#0056b3';
        e.target.style.transform = 'translateY(-2px)';
        e.target.style.boxShadow = '0 6px 20px rgba(0,123,255,0.4)';
      }}
      onMouseOut={e => {
        e.target.style.backgroundColor = '#007bff';
        e.target.style.transform = 'translateY(0)';
        e.target.style.boxShadow = '0 4px 15px rgba(0,123,255,0.3)';
      }}
    >
  {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Sign Up'}
    </button>
    {error && <div style={{ marginTop: 12, color: 'red' }}>{error}</div>}
    <p style={{ marginTop: 16, textAlign: 'center' }}>
  {isLogin ? "Don't have an account?" : "Already have an account?"}
      <button
        type="button"
        onClick={toggleMode}
        style={{
          backgroundColor: '#6c757d',
          color: '#fff',
          border: 'none',
          borderRadius: 12,
          padding: '15px 40px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          marginLeft: 8,
          boxShadow: '0 4px 15px rgba(108,117,125,0.3)',
          textDecoration: 'none',
          transition: 'all 0.3s ease',
          textTransform: 'none',
          width: 'auto'
        }}
        onMouseOver={e => {
          e.target.style.backgroundColor = '#495057';
          e.target.style.transform = 'translateY(-2px)';
          e.target.style.boxShadow = '0 6px 20px rgba(108,117,125,0.4)';
        }}
        onMouseOut={e => {
          e.target.style.backgroundColor = '#6c757d';
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 4px 15px rgba(108,117,125,0.3)';
        }}
      >
        {isLogin ? 'Sign Up' : 'Sign In'}
      </button>
    </p>
  </form>
);

export default AuthForm;
