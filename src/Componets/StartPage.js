
// import AvatarManager from '../AvatarManager/AvatarManager';
import AuthForm from '../AuthForm/AuthForm';
import { React, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbFirestore, authFirebase } from '../connections/ConnFirestore';
import { doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
// import { ref as storageRef, getDownloadURL, uploadBytesResumable, getStorage } from 'firebase/storage';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';



function StartPage({ setUser }) {
    async function handleLogout() {
        try {
            let userId = null;
            if (authFirebase.currentUser?.uid) {
                userId = authFirebase.currentUser.uid;
            }
            if (userId) {
                const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', userId);
                await updateDoc(userDocRef, {
                    status: 'inactive',
                    lastSeen: serverTimestamp()
                });
            }
            await authFirebase.signOut();
            setCurrentUser(null);
            setInscripVerified(false);
            navigate('/');
        } catch (error) {
            alert('Error signing out');
        }
    }

    const [userName, setUserName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [inscripVerified, setInscripVerified] = useState(false);
    const [currentUser, setCurrentUser] = useState(null);



    const [isLogin, setIsLogin] = useState(true); // true para login, false para registro
    const navigate = useNavigate();

    useEffect(() => {
        const unsubscribe = onAuthStateChanged(authFirebase, async (user) => {
            if (user) {
                // Usuario autenticado, obtener datos adicionales de Firestore
                const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', user.uid);
                const userDocSnap = await getDoc(userDocRef);
                
                if (userDocSnap.exists()) {
                    const userData = userDocSnap.data();
                    const userObj = {
                        uid: user.uid,
                        email: user.email,
                        userName: userData.userName || '',
                        UrlAvatar: userData.UrlAvatar || ''
                    };
                    setCurrentUser(userObj);
                    if (setUser) setUser(userObj);
                    // Eliminado: setUrlFileForImg(userData.UrlAvatar || '');
                    setInscripVerified(true);
                    
                    // Solo actualizar estado si realmente cambió
                    if (userData.status !== 'active') {
                        await updateDoc(userDocRef, {
                            status: 'active',
                            lastSeen: serverTimestamp()
                        });
                        console.log('👤 [USER STATUS] User status updated to active');
                    }
                } else {
                    // Si no existe el documento en Firestore, crearlo
                    const defaultUserName = user.email.split('@')[0];
                    await setDoc(userDocRef, {
                        userName: defaultUserName,
                        email: user.email,
                        UrlAvatar: '',
                        status: 'active',
                        lastSeen: serverTimestamp()
                    });
                    const userObj = {
                        uid: user.uid,
                        email: user.email,
                        userName: defaultUserName,
                        UrlAvatar: ''
                    };
                    setCurrentUser(userObj);
                    if (setUser) setUser(userObj);
                    setInscripVerified(true);
                }
            } else {
                // Usuario no autenticado - solo limpiar estado local
                setCurrentUser(null);
                setInscripVerified(false);
                // Eliminado: setUrlFileForImg('');
            }
        });

        return () => unsubscribe();
    }, [setUser]); // Fix dependency warning



    function goToChat() {
        if (currentUser) {
            console.log('[NAVIGATION] Navigating to chat with user data:', {
                uid: currentUser.uid,
                userName: currentUser.userName,
                UrlAvatar: currentUser.UrlAvatar || 'No avatar',
                hasAvatar: !!currentUser.UrlAvatar
            });
            navigate('/chat', { 
                state: { 
                    id: currentUser.uid, 
                    userName: currentUser.userName
                } 
            });
        }
    }

    var Registered = () => {
        return (
            <div style={{
                maxWidth: '600px',
                margin: '0 auto',
                padding: '30px',
                fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
                backgroundColor: '#0f1216',
                color: '#e6e6e6',
                minHeight: '100vh'
            }}>
                {/* Header Section */}
                <div style={{
                    textAlign: 'center',
                    marginBottom: '40px',
                    padding: '30px',
                    backgroundColor: '#1a1f24',
                    color: '#e6e6e6',
                    borderRadius: '15px',
                    boxShadow: '0 4px 15px rgba(0,0,0,0.6)',
                    border: '1px solid #2b3340'
                }}>
                    <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginBottom: '20px'
                    }}>
                        {/* Avatar solo se muestra, no se gestiona aquí */}
                        {currentUser?.UrlAvatar && (
                            <img 
                                src={currentUser.UrlAvatar} 
                                alt="User Avatar" 
                                style={{ 
                                    width: '80px', 
                                    height: '80px', 
                                    borderRadius: '50%', 
                                    marginRight: '20px',
                                    border: '4px solid #007bff',
                                    boxShadow: '0 4px 10px rgba(0,123,255,0.3)'
                                }} 
                            />
                        )}
                        <div style={{ flex: 1 }}>
                            <h1 style={{
                                margin: '0',
                                color: '#e6e6e6',
                                fontSize: '2.2em',
                                fontWeight: '600'
                            }}>
                                Welcome, {currentUser?.userName}! 
                            </h1>
                            <p style={{
                                margin: '10px 0 0 0',
                                color: '#b0b8c1',
                                fontSize: '1.1em'
                            }}>
                                Manage your profile and go to chat
                            </p>
                            <div style={{ display: 'flex', alignItems: 'center', marginTop: '16px', gap: '10px', width: '100%' }}>
                                <button 
                                    onClick={goToChat}
                                    style={{
                                        backgroundColor: '#007bff',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: 12,
                                        padding: '15px 40px',
                                        fontSize: '16px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 15px rgba(0,123,255,0.3)',
                                        transition: 'all 0.3s ease',
                                        textTransform: 'none',
                                        width: 'auto'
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
                                >Go to Chat</button>
                                <button 
                                    onClick={() => navigate('/profile', { state: { user: currentUser } })}
                                    style={{
                                        backgroundColor: '#6c757d',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: 12,
                                        padding: '15px 40px',
                                        fontSize: '16px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 15px rgba(108,117,125,0.3)',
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
                                >Profile</button>
                                <button
                                    onClick={handleLogout}
                                    style={{
                                        backgroundColor: '#ff4444',
                                        color: '#fff',
                                        border: 'none',
                                        borderRadius: 12,
                                        padding: '15px 40px',
                                        fontSize: '16px',
                                        fontWeight: 600,
                                        cursor: 'pointer',
                                        boxShadow: '0 4px 15px rgba(220,53,69,0.15)',
                                        transition: 'all 0.3s ease',
                                        textTransform: 'none',
                                        width: 'auto'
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
                                >Logout</button>
                            </div>
                        </div>
                    </div>
                </div>
                

                
                
                {/* Action Buttons */}
                {/* ...existing code... */}
            </div>
        );
    }


    // State for error and loading
    const [authError, setAuthError] = useState('');
    const [authLoading, setAuthLoading] = useState(false);

    // Refactor handleSubmit to handle loading and error
    async function handleAuthFormSubmit(e) {
        e.preventDefault();
        setAuthError('');
        setAuthLoading(true);
        if (!email || !password || (!isLogin && !userName)) {
            setAuthError('Fill in all required fields.');
            setAuthLoading(false);
            return;
        }
        try {
            if (isLogin) {
                // LOGIN
                const { signInWithEmailAndPassword } = await import('firebase/auth');
                const userCredential = await signInWithEmailAndPassword(authFirebase, email, password);
                const user = userCredential.user;
                const userObj = {
                    uid: user.uid,
                    email: user.email,
                    userName: user.displayName || '',
                    UrlAvatar: ''
                };
                setCurrentUser(userObj);
                if (setUser) setUser(userObj);
                setInscripVerified(true);
            } else {
                // REGISTRO
                const { createUserWithEmailAndPassword, updateProfile } = await import('firebase/auth');
                const userCredential = await createUserWithEmailAndPassword(authFirebase, email, password);
                const user = userCredential.user;
                await updateProfile(user, { displayName: userName });
                // Crear documento en Firestore
                const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', user.uid);
                await setDoc(userDocRef, {
                    userName: userName,
                    email: user.email,
                    UrlAvatar: '',
                    status: 'active',
                    lastSeen: serverTimestamp()
                });
                const userObj = {
                    uid: user.uid,
                    email: user.email,
                    userName: userName,
                    UrlAvatar: ''
                };
                setCurrentUser(userObj);
                if (setUser) setUser(userObj);
                setInscripVerified(true);
            }
        } catch (error) {
            setAuthError('Error: ' + (error.message || error));
        } finally {
            setAuthLoading(false);
        }
    }

    return (
        <div style={{ height: '20px' }}>
            {inscripVerified ? (
                Registered()
            ) : (
                <AuthForm
                    isLogin={isLogin}
                    userName={userName}
                    setUserName={setUserName}
                    email={email}
                    setEmail={setEmail}
                    password={password}
                    setPassword={setPassword}
                    onSubmit={handleAuthFormSubmit}
                    loading={authLoading}
                    error={authError}
                    toggleMode={() => { setIsLogin(!isLogin); setAuthError(''); }}
                />
            )}
            <ToastContainer position='top-left' />
        </div>
    )
}

export default StartPage;

