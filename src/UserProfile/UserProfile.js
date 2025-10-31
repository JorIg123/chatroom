

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PasswordChangeForm from '../PasswordChangeForm/PasswordChangeForm';
import { doc, updateDoc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { ref as storageRef, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import { dbFirestore, authFirebase, storageFirebase } from '../connections/ConnFirestore';
import { ToastContainer, toast } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';


import { useLocation } from 'react-router-dom';

const UserProfile = ({ user: userProp, onChangePassword }) => {
  const location = useLocation();
  const [user, setUser] = useState(userProp || (location.state && location.state.user ? location.state.user : null));
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const navigate = useNavigate();
  const [editName, setEditName] = useState(user?.userName || '');
  const [avatarFile, setAvatarFile] = useState(null);
  const [avatarPreview, setAvatarPreview] = useState(user?.UrlAvatar || '');
  const [loading, setLoading] = useState(false);

  // If there is no user, try to get it from Firebase Auth and Firestore
  React.useEffect(() => {
    if (!user) {
      const { authFirebase, dbFirestore } = require('../connections/ConnFirestore');
      const { collection, doc, getDoc } = require('firebase/firestore');
      if (authFirebase.currentUser?.uid) {
  // Access the subcollection correctly
        const regUsersCollection = collection(dbFirestore, 'chatBasico/Users/regUsers');
        const userDocRef = doc(regUsersCollection, authFirebase.currentUser.uid);
        getDoc(userDocRef).then(userDocSnap => {
          if (userDocSnap.exists()) {
            setUser({ uid: authFirebase.currentUser.uid, ...userDocSnap.data() });
          }
        });
      }
    }
  }, [user]);

  if (!user) {
    return <div style={{ padding: 24 }}>No authenticated user.</div>;
  }

  // Change real name in Firebase Auth and Firestore
  const handleNameChange = async (e) => {
    e.preventDefault();
  if (!editName.trim()) return toast.error('Name cannot be empty');
    setLoading(true);
    try {
      await updateProfile(authFirebase.currentUser, { displayName: editName });
      const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', user.uid);
      await updateDoc(userDocRef, { userName: editName });
  toast.success('Name updated successfully');
    } catch (err) {
  toast.error('Error updating name');
    } finally {
      setLoading(false);
    }
  };

  // Change real avatar in Firebase Storage and Firestore, deleting the previous one if it exists
  const handleAvatarUpload = async (e) => {
    e.preventDefault();
  if (!avatarFile) return toast.error('Select an image');
  if (avatarFile.size > 5 * 1024 * 1024) return toast.error('Image must be less than 5MB');
    setLoading(true);
    try {
  // Delete previous avatar if it exists and is from Storage
      if (user.UrlAvatar && user.UrlAvatar.includes('firebasestorage.googleapis.com')) {
        try {
          // Extract the path of the previous file
          const url = new URL(user.UrlAvatar);
          const pathMatch = url.pathname.match(/\/o\/(.+)$/);
          if (pathMatch && pathMatch[1]) {
            const decodedPath = decodeURIComponent(pathMatch[1]);
            const oldRef = storageRef(storageFirebase, decodedPath);
            await oldRef.delete();
          }
        } catch (delErr) {
          // Do not block the flow if deletion fails
          console.warn('Could not delete previous avatar:', delErr);
        }
      }
      const fileName = `avatars/${user.uid}_${Date.now()}_${avatarFile.name}`;
      const sRef = storageRef(storageFirebase, fileName);
      const uploadTask = uploadBytesResumable(sRef, avatarFile);
      uploadTask.on('state_changed', null, (error) => {
        setLoading(false);
  toast.error('Error uploading avatar');
      }, async () => {
        const downloadURL = await getDownloadURL(uploadTask.snapshot.ref);
        await updateProfile(authFirebase.currentUser, { photoURL: downloadURL });
        const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', user.uid);
        await updateDoc(userDocRef, { UrlAvatar: downloadURL });
        setAvatarPreview(downloadURL);
  toast.success('Avatar updated successfully');
        setLoading(false);
      });
    } catch (err) {
      setLoading(false);
  toast.error('Unexpected error uploading avatar');
    }
  };

  return (
    <div style={{ maxWidth: 400, margin: '40px auto', background: '#1a1f24', color: '#e6e6e6', borderRadius: 12, boxShadow: '0 2px 12px rgba(0,0,0,0.5)', padding: 24 }}>
  <h2 style={{ marginBottom: 16 }}>User Profile</h2>
      <div style={{ textAlign: 'center', marginBottom: 16 }}>
        {avatarPreview ? (
          <img src={avatarPreview} alt="Avatar" style={{ width: 80, height: 80, borderRadius: '50%', border: '3px solid #007bff' }} />
        ) : (
          <div style={{ color: '#aaa', fontSize: 14 }}>No avatar</div>
        )}
      </div>
      <form onSubmit={handleAvatarUpload} style={{ marginBottom: 16 }}>
        <input type="file" accept="image/*" onChange={e => { setAvatarFile(e.target.files[0]); setAvatarPreview(URL.createObjectURL(e.target.files[0])); }} style={{ marginBottom: 8 }} />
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
        >Update avatar</button>
      </form>
      <form onSubmit={handleNameChange} style={{ marginBottom: 16 }}>
        <input type="text" value={editName} onChange={e => setEditName(e.target.value)} style={{ width: '100%', padding: 8, borderRadius: 5, border: '1px solid #2b3340', background: '#11161c', color: '#e6e6e6', marginBottom: 8 }} />
        <button
          type="submit"
          disabled={loading}
          style={{
            backgroundColor: '#17a2b8',
            color: '#fff',
            border: 'none',
            borderRadius: 12,
            padding: '15px 40px',
            fontSize: '16px',
            fontWeight: 600,
            cursor: loading ? 'not-allowed' : 'pointer',
            width: '100%',
            marginBottom: 8,
            boxShadow: '0 4px 15px rgba(23,162,184,0.3)',
            transition: 'all 0.3s ease',
            textTransform: 'none'
          }}
          onMouseOver={e => {
            e.target.style.backgroundColor = '#138496';
            e.target.style.transform = 'translateY(-2px)';
            e.target.style.boxShadow = '0 6px 20px rgba(23,162,184,0.4)';
          }}
          onMouseOut={e => {
            e.target.style.backgroundColor = '#17a2b8';
            e.target.style.transform = 'translateY(0)';
            e.target.style.boxShadow = '0 4px 15px rgba(23,162,184,0.3)';
          }}
        >Update name</button>
      </form>
      <div style={{ marginBottom: 8 }}><strong>Email:</strong> {user.email || 'Sin email'}</div>
      <button
        style={{
          backgroundColor: '#6c757d',
          color: '#fff',
          border: 'none',
          borderRadius: 12,
          padding: '15px 40px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          marginTop: 8,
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
        onClick={() => setShowPasswordForm(!showPasswordForm)}
      >
        {showPasswordForm ? 'Close password change' : 'Change password'}
      </button>
      {showPasswordForm && (
        <PasswordChangeForm onChangePassword={onChangePassword} onCancel={() => setShowPasswordForm(false)} />
      )}
      <button
        style={{
          backgroundColor: '#007bff',
          color: '#fff',
          border: 'none',
          borderRadius: 12,
          padding: '15px 40px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          marginTop: 8,
          width: '100%',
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
        onClick={() => navigate('/')}
      >
        Go to home
      </button>
      <button
        style={{
          backgroundColor: '#ff4444',
          color: '#fff',
          border: 'none',
          borderRadius: 12,
          padding: '15px 40px',
          fontSize: '16px',
          fontWeight: 600,
          cursor: 'pointer',
          marginTop: 8,
          width: '100%',
          boxShadow: '0 4px 15px rgba(220,53,69,0.15)',
          transition: 'all 0.3s ease',
          textTransform: 'none'
        }}
        onMouseOver={e => {
          e.target.style.backgroundColor = '#c82333';
          e.target.style.transform = 'translateY(-2px)';
          e.target.style.boxShadow = '0 6px 20px rgba(220,53,69,0.25)';
        }}
        onMouseOut={e => {
          e.target.style.backgroundColor = '#ff4444';
          e.target.style.transform = 'translateY(0)';
          e.target.style.boxShadow = '0 4px 15px rgba(220,53,69,0.15)';
        }}
        onClick={async () => {
          try {
            // Update status to 'inactive' in Firestore
            if (authFirebase.currentUser?.uid) {
              const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', authFirebase.currentUser.uid);
              await updateDoc(userDocRef, {
                status: 'inactive',
                lastSeen: (await import('firebase/firestore')).serverTimestamp()
              });
            }
            await authFirebase.signOut();
            navigate('/');
          } catch (error) {
            toast.error('Error signing out');
          }
        }}
      >Logout</button>
      <ToastContainer position='top-left' />
    </div>
  );
};

export default UserProfile;
