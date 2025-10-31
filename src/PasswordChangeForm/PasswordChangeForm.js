
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

const PasswordChangeForm = ({ onChangePassword, onCancel }) => {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = e => {
    e.preventDefault();
    setMsg("");
    // Check if both fields are filled
    if (!password || !confirm) {
  setMsg("Fill in both fields.");
      return;
    }
    // Check if passwords match
    if (password !== confirm) {
  setMsg("Passwords do not match.");
      return;
    }
    setLoading(true);
    Promise.resolve(onChangePassword(password))
      .then(() => {
        // Password changed successfully
  toast.success("Password changed successfully.", { position: 'top-left', autoClose: 2000 });
        setTimeout(() => {
          navigate('/');
        }, 2200);
      })
  .catch(() => setMsg("Error changing password."))
      .finally(() => setLoading(false));
  };

  return (
    <>
      <form onSubmit={handleSubmit} style={{ maxWidth: 350, margin: '40px auto', background: '#1a1f24', color: '#e6e6e6', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.5)', padding: 24 }}>
  <h2 style={{ marginBottom: 16 }}>Change password</h2>
        <div style={{ marginBottom: 12 }}>
          <input
            type="password"
            placeholder="New password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            style={{ width: '100%', padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6', marginBottom: 8 }}
          />
          <input
            type="password"
            placeholder="Confirm password"
            value={confirm}
            onChange={e => setConfirm(e.target.value)}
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
          {loading ? 'Changing...' : 'Change password'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          style={{
            backgroundColor: '#6c757d',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '15px 40px',
            fontSize: '16px',
            fontWeight: 600,
            cursor: 'pointer',
            width: '100%',
            boxShadow: '0 4px 15px rgba(108,117,125,0.3)',
            transition: 'all 0.3s ease',
            textTransform: 'none'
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
          Cancel
        </button>
        {msg && !msg.includes('correctamente') && (
          <div style={{ marginTop: 12, color: 'red' }}>{msg}</div>
        )}
      </form>
      <ToastContainer position='top-left' />
    </>
  );
};

export default PasswordChangeForm;
