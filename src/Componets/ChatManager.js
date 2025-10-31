import GeneralChatWindow from '../GeneralChatWindow/GeneralChatWindow';
import { ref, getDownloadURL, uploadBytesResumable } from 'firebase/storage';
import { toast, ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { useLocation, useNavigate } from 'react-router-dom';
import PrivateChatRequestsUI from './PrivateChatRequestsUI';
import { useEffect, useState } from 'react';
import { dbFirestore, storageFirebase, authFirebase } from '../connections/ConnFirestore';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { doc, query, onSnapshot, orderBy, getDoc, where } from 'firebase/firestore';
import PrivateChatWindow from './PrivateChatWindow';
import { signOut } from 'firebase/auth';





function ChatManager() {
    // Allow opening multiple private chats via custom event
    // Dictionary of open private chats: { [chatId]: { chatId, currentUser, otherUser } }
    const [privateChats, setPrivateChats] = useState({});
    const [currentUserData, setCurrentUserData] = useState(null);
    useEffect(() => {
        function handleOpenPrivateChat(e) {
            const { chatId, currentUser, otherUser } = e.detail;
            setPrivateChats(prev => ({
                ...prev,
                [chatId]: { chatId, currentUser, otherUser }
            }));
        }
        window.addEventListener('openPrivateChat', handleOpenPrivateChat);
        return () => window.removeEventListener('openPrivateChat', handleOpenPrivateChat);
    }, []);

    // Update status to 'active' on enter and 'inactive' on exit/logout
    useEffect(() => {
        let userId = null;
        if (authFirebase.currentUser?.uid) {
            userId = authFirebase.currentUser.uid;
        }
        if (!userId) return;
        const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', userId);
        // Al entrar, marcar como activo
        import('firebase/firestore').then(({ updateDoc, serverTimestamp }) => {
            updateDoc(userDocRef, { status: 'active', lastSeen: serverTimestamp() });
        });
        // Al salir, marcar como inactivo
        const handleBeforeUnload = () => {
            import('firebase/firestore').then(({ updateDoc, serverTimestamp }) => {
                updateDoc(userDocRef, { status: 'inactive', lastSeen: serverTimestamp() });
            });
        };
        window.addEventListener('beforeunload', handleBeforeUnload);
        // Al desmontar el componente
        return () => {
            window.removeEventListener('beforeunload', handleBeforeUnload);
            import('firebase/firestore').then(({ updateDoc, serverTimestamp }) => {
                updateDoc(userDocRef, { status: 'inactive', lastSeen: serverTimestamp() });
            });
        };
    }, []);

    // Update status to 'inactive' on logout
    const handleLogout = async () => {
        try {
            let userId = null;
            if (authFirebase.currentUser?.uid) {
                userId = authFirebase.currentUser.uid;
            }
            if (userId) {
                const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', userId);
                await import('firebase/firestore').then(({ updateDoc, serverTimestamp }) => {
                    updateDoc(userDocRef, { status: 'inactive', lastSeen: serverTimestamp() });
                });
            }
            await signOut(authFirebase);
            navigate('/');
        } catch (error) {
            toast.error('Error signing out');
        }
    };
    // Removed: snapshot of accepted requests. Now the chat only opens via openPrivateChat event.
    // Only close the private chat by explicit action or remote close event
    // Close a specific private chat window
    function handleClosePrivateChat(chatId) {
        setPrivateChats(prev => {
            const updated = { ...prev };
            delete updated[chatId];
            return updated;
        });
    }

    // Protection: Keep the window open even if PrivateChatRequestsUI is unmounted
    // (Nothing else should clear privateChatInfo except handleClosePrivateChat or remote close event)
    async function sendPrivateChatRequest(toUser) {
        try {
            // Use id and userName from location.state, or from currentUserData if not defined
            // ALWAYS use currentUserData to get the current user
            const fromUserId = authFirebase.currentUser?.uid;
            const fromUserName = currentUserData?.userName;
            if (!fromUserId || !fromUserName) {
                console.warn('currentUserData:', currentUserData);
                console.warn('authFirebase.currentUser:', authFirebase.currentUser);
                toast.error('Your user is not loaded yet. Please wait a few seconds and try again.');
                toast.info('Debug: currentUserData=' + JSON.stringify(currentUserData) + ', auth=' + (authFirebase.currentUser ? authFirebase.currentUser.email : 'null'));
                return;
            }
            await addDoc(collection(dbFirestore, 'privateChatRequests'), {
                fromUserId,
                fromUserName,
                toUserId: toUser.id,
                toUserName: toUser.userName,
                timestamp: serverTimestamp(),
                status: 'pending',
                responseMessage: ''
            });
            toast.success('Private chat request sent');
        } catch (error) {
            console.error('Error sending private chat request:', error, {
                fromUserId: id,
                fromUserName: userName,
                toUserId: toUser.id,
                toUserName: toUser.userName
            });
            toast.error('Error sending request: ' + (error?.message || ''));
        }
    }
    const [dataMessages, setDataMessages] = useState([]);
    const [fileToStg, setFileToStg] = useState(null);
    const [connectedUsers, setConnectedUsers] = useState([]);
    const [usersLoaded, setUsersLoaded] = useState(false);

    const location = useLocation();
    const navigate = useNavigate();
    // Definir id y userName desde location.state
    const { id, userName } = location.state || {};
    useEffect(() => {
        async function loadUserData() {
            try {
                let userId = id;
                let userData = null;
                // Si no hay id, buscar por email en authFirebase y connectedUsers
                if (!userId && authFirebase.currentUser?.email && connectedUsers.length > 0) {
                    const found = connectedUsers.find(u => u.email === authFirebase.currentUser.email);
                    if (found) {
                        userId = found.id || found.uid;
                        userData = found;
                    }
                }
                // Si no se encontró en connectedUsers, buscar en Firestore
                if (!userData && userId) {
                    const userDocRef = doc(dbFirestore, 'chatBasico', 'Users', 'regUsers', userId);
                    const userDocSnap = await getDoc(userDocRef);
                    if (userDocSnap.exists()) {
                        userData = userDocSnap.data();
                    }
                }
                if (userData) {
                    setCurrentUserData(userData);
                }
            } catch (error) {
                console.error('❌ [INITIAL LOAD] Error loading user data:', error);
            }
        }
        loadUserData();
    }, [id, connectedUsers]);

    useEffect(() => {
        const refChatBasico = collection(dbFirestore, 'chatBasico');
        const userDoc = doc(refChatBasico, 'Messages');
        const messagesQuery = query(
            collection(userDoc, 'regMessages'),
            orderBy('timestamp', 'asc')
        );
        const unsubscribe = onSnapshot(messagesQuery, (snapshot) => {
            const messages = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
            setDataMessages(messages);
        }, (error) => {
            toast.error('Error loading messages', { position: 'top-left', autoClose: 2000 });
        });
        return () => {
            unsubscribe();
        };
    }, []);

    useEffect(() => {
        const usersQuery = query(
            collection(dbFirestore, 'chatBasico', 'Users', 'regUsers'),
            orderBy('userName', 'asc')
        );
        const unsubscribeUsers = onSnapshot(usersQuery, (snapshot) => {
            if (snapshot.metadata.fromCache) {
                return;
            }
            const users = snapshot.docs.map((doc) => ({
                id: doc.id,
                ...doc.data()
            }));
            setConnectedUsers(users);
            setUsersLoaded(true);
        }, (error) => {
            toast.error('Error loading users list', { position: 'top-left', autoClose: 2000 });
        });
        return () => {
            unsubscribeUsers();
        };
    }, [id]);

    async function handleSendMessage() {
        try {
            const messageValue = document.querySelector('#usermessage').value.trim();
            if (!messageValue && !fileToStg) {
                toast.error('Please enter a message or select a file to upload', { position: 'top-left', autoClose: 2000 });
                return;
            }
            if (!id || !userName) {
                toast.error('User information is missing. Please log in again.', { position: 'top-left', autoClose: 2000 });
                return;
            }
            const refChatBasico = collection(dbFirestore, 'chatBasico');
            const userDoc = doc(refChatBasico, 'Messages');
            const refUsers = collection(userDoc, 'regMessages');
            const messageData = {
                userId: id,
                userName: userName,
                message: messageValue || '',
                timestamp: serverTimestamp()
            };
            if (fileToStg) {
                const downloadURL = await handleUploadFileToStg(fileToStg);
                messageData.url = downloadURL;
                messageData.fileName = fileToStg.name;
            }
            await addDoc(refUsers, messageData);
            if (fileToStg && messageValue) {
                toast.success('Message with file sent!', { position: 'top-left', autoClose: 1500 });
            } else if (fileToStg) {
                toast.success('File sent!', { position: 'top-left', autoClose: 1500 });
            } else {
                toast.success('Message sent!', { position: 'top-left', autoClose: 1500 });
            }
            document.querySelector('#usermessage').value = '';
            if (fileToStg) {
                document.querySelector('#fileInput').value = '';
                setFileToStg(null);
            }
            } catch (error) {
                console.error('Error in handleSendMessage:', error);
                toast.error('Error sending message', { position: 'top-left', autoClose: 2000 });
        }
    }

    function handleUploadFileToStg(fileToBeStg) {
        return new Promise((resolve, reject) => {
            const storageRef = ref(storageFirebase, 'chatFiles/' + fileToBeStg.name);
            const uploadTask = uploadBytesResumable(storageRef, fileToBeStg);
            uploadTask.on('state_changed',
                (snapshot) => {
                    const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
                    toast.info(`Upload is ${progress.toFixed(2)}% done`, { position: 'top-left', autoClose: 1000 });
                },
                (error) => {
                    toast.error('Error uploading file', { position: 'top-left', autoClose: 2000 });
                    reject(error);
                },
                () => {
                    getDownloadURL(uploadTask.snapshot.ref).then((downloadURL) => {
                        toast.success('File uploaded successfully', { position: 'top-left', autoClose: 1500 });
                        resolve(downloadURL);
                    });
                }
            );
        });
    }

    function downloadStorageFile(file) {
        if (!file.url) {
            toast.error('File URL not available', { position: 'top-right', autoClose: 2000 });
            return;
        }
        try {
            const link = document.createElement('a');
            link.href = file.url;
            link.download = file.fileName || 'archivo';
            link.target = '_blank';
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success(`Download started: ${file.fileName || 'file'}`, { position: 'top-right', autoClose: 1500 });
        } catch (error) {
            toast.error('Error starting download', { position: 'top-right', autoClose: 2000 });
        }
    }

    return (
        <div id="mainContainer">
            <div id="userMessageSection" className="user-message-section" style={{ minWidth: 420, maxWidth: 600, margin: '0 18px 0 18px' }}>
                <h1>Welcome to the Chat, {userName ? userName : ''}!</h1>
                {/* Current user avatar */}
                {(() => {
                    const userFromConnectedList = connectedUsers.find(user => user.id === id || user.uid === id);
                    const userAvatar = userFromConnectedList?.UrlAvatar || currentUserData?.UrlAvatar;
                    if (!usersLoaded && !currentUserData) {
                        return (
                            <div style={{ textAlign: 'center', padding: '10px', color: '#6c757d' }}>
                                Loading users...
                            </div>
                        );
                    }
                    if (!userFromConnectedList && !currentUserData) {
                        return (
                            <div style={{ textAlign: 'center', padding: '10px', color: '#dc3545' }}>
                                User not found in database
                            </div>
                        );
                    }
                    if (!userAvatar) {
                        return (
                            <div style={{ textAlign: 'center', padding: '10px', color: '#6c757d' }}>
                                No avatar set
                            </div>
                        );
                    }
                    // Botones debajo del avatar
                    return (
                        <div style={{
                            textAlign: 'center',
                            marginBottom: '15px',
                            padding: '10px',
                            backgroundColor: '#1a1f24',
                            borderRadius: '10px',
                            border: '2px solid #e9ecef'
                        }}>
                            <img
                                src={userAvatar}
                                alt={`${userName}'s Avatar`}
                                style={{
                                    width: '78px',
                                    height: '78px',
                                    borderRadius: '50%',
                                    border: '3px solid #007bff',
                                    boxShadow: '0 4px 10px rgba(0,123,255,0.3)'
                                }}
                                onError={(e) => {
                                    e.target.style.display = 'none';
                                }}
                            />
                            {/* ...existing code... */}
                        </div>
                    );
                })()}
                {/* Lista de usuarios conectados/no conectados */}
                {/* Botones de navegación encima deUsers in Chat */}
                <div style={{
                    display: 'flex',
                    flexDirection: 'row',
                    gap: '10px',
                    justifyContent: 'center',
                    marginBottom: '12px',
                }}>
                    <button
                        onClick={() => {
                            // Buscar datos del usuario actual
                            const userFromConnectedList = connectedUsers.find(user => user.id === id || user.uid === id);
                            const userObj = userFromConnectedList ? {
                                uid: userFromConnectedList.id || userFromConnectedList.uid,
                                userName: userFromConnectedList.userName,
                                email: userFromConnectedList.email,
                                UrlAvatar: userFromConnectedList.UrlAvatar || ''
                            } : null;
                            navigate('/profile', { state: { user: userObj } });
                        }}
                        style={{
                            backgroundColor: '#6c757d',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 12,
                            padding: '10px 24px',
                            fontSize: '15px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(108,117,125,0.2)',
                            transition: 'all 0.3s ease',
                            textTransform: 'none',
                            width: 'auto'
                        }}
                        onMouseOver={e => {
                            e.target.style.backgroundColor = '#495057';
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 4px 12px rgba(108,117,125,0.3)';
                        }}
                        onMouseOut={e => {
                            e.target.style.backgroundColor = '#6c757d';
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = '0 2px 8px rgba(108,117,125,0.2)';
                        }}
                    >Profile</button>
                    <button
                        onClick={() => window.location.href = '/'}
                        style={{
                            backgroundColor: '#007bff',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 12,
                            padding: '10px 24px',
                            fontSize: '15px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(0,123,255,0.2)',
                            transition: 'all 0.3s ease',
                            textTransform: 'none',
                            width: 'auto'
                        }}
                        onMouseOver={e => {
                            e.target.style.backgroundColor = '#0056b3';
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 4px 12px rgba(0,123,255,0.3)';
                        }}
                        onMouseOut={e => {
                            e.target.style.backgroundColor = '#007bff';
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = '0 2px 8px rgba(0,123,255,0.2)';
                        }}
                    >Home</button>
                    <button
                        onClick={async () => {
                            try {
                                await signOut(authFirebase);
                                navigate('/');
                            } catch (error) {
                                toast.error('Error signing out');
                            }
                        }}
                        style={{
                            backgroundColor: '#ff4444',
                            color: '#fff',
                            border: 'none',
                            borderRadius: 12,
                            padding: '10px 24px',
                            fontSize: '15px',
                            fontWeight: 600,
                            cursor: 'pointer',
                            boxShadow: '0 2px 8px rgba(220,53,69,0.15)',
                            transition: 'all 0.3s ease',
                            textTransform: 'none',
                            width: 'auto'
                        }}
                        onMouseOver={e => {
                            e.target.style.backgroundColor = '#c82333';
                            e.target.style.transform = 'translateY(-2px)';
                            e.target.style.boxShadow = '0 4px 12px rgba(220,53,69,0.25)';
                        }}
                        onMouseOut={e => {
                            e.target.style.backgroundColor = '#ff4444';
                            e.target.style.transform = 'translateY(0)';
                            e.target.style.boxShadow = '0 2px 8px rgba(220,53,69,0.15)';
                        }}
                    >Logout</button>
                </div>
                <div style={{
                    marginBottom: '20px',
                    padding: '15px',
                    backgroundColor: '#1a1f24',
                    borderRadius: '10px',
                    border: '2px solid #e9ecef',
                    textAlign: 'left'
                }}>
                    <h3 style={{
                        margin: '0 0 15px 0',
                        fontSize: '16px',
                        color: '#495057',
                        textAlign: 'center'
                    }}>
                        Users in Chat ({connectedUsers.filter((user, index, self) =>
                            index === self.findIndex(u => u.id === user.id)
                        ).length})
                    </h3>
                    <div style={{
                        maxHeight: '150px',
                        overflowY: 'auto',
                        fontSize: '14px'
                    }}>
                        {connectedUsers.length === 0 ? (
                            <p style={{
                                textAlign: 'center',
                                color: '#6c757d',
                                margin: '10px 0',
                                fontStyle: 'italic'
                            }}>
                                Loading users...
                            </p>
                        ) : (
                            connectedUsers
                                .filter((user, index, self) =>
                                    index === self.findIndex(u => u.id === user.id)
                                )
                                .map((user) => (
                                    <div
                                        key={user.id}
                                        style={{
                                            display: 'flex',
                                            alignItems: 'center',
                                            padding: '8px',
                                            marginBottom: '5px',
                                            backgroundColor: user.id === id ? '#0d3b66' : '#1a1f24',
                                            borderRadius: '6px',
                                            border: user.id === id ? '1px solid #2196f3' : '1px solid #e9ecef'
                                        }}
                                    >
                                        {/* Small avatar */}
                                        {user.UrlAvatar && (
                                            <img
                                                src={user.UrlAvatar}
                                                alt={`${user.userName}'s avatar`}
                                                style={{
                                                    width: '24px',
                                                    height: '24px',
                                                    borderRadius: '50%',
                                                    marginRight: '8px',
                                                    border: '1px solid #dee2e6'
                                                }}
                                                onError={(e) => {
                                                    e.target.style.display = 'none';
                                                }}
                                            />
                                        )}
                                        {/* Username */}
                                        <span style={{
                                            flex: 1,
                                            fontWeight: user.id === id ? '600' : 'normal',
                                            color: user.id === id ? '#3a78cc' : '#b8c2cc'
                                        }}>
                                            {user.userName} {user.id === id ? '(You)' : ''}
                                        </span>
                                        {/* Connection status */}
                                        <span style={{
                                            fontSize: '12px',
                                            padding: '2px 8px',
                                            borderRadius: '12px',
                                            backgroundColor: user.status === 'active' ? '#d4edda' : '#f8d7da',
                                            color: user.status === 'active' ? '#155724' : '#721c24',
                                            border: user.status === 'active' ? '1px solid #c3e6cb' : '1px solid #f5c6cb'
                                        }}>
                                            {user.status === 'active' ? 'Online' : 'Offline'}
                                        </span>
                                        {/* Private chat request button */}
                                         {user.id !== id && (
                                             <button
                                                 style={{
                                                     marginLeft: 8,
                                                     backgroundColor: currentUserData && user.status === 'active' ? '#007bff' : '#b0b0b0',
                                                     color: '#fff',
                                                     border: 'none',
                                                     borderRadius: 8,
                                                     padding: '6px 14px',
                                                     fontSize: '13px',
                                                     cursor: currentUserData && user.status === 'active' ? 'pointer' : 'not-allowed',
                                                     fontWeight: 600
                                                 }}
                                                 onClick={() => currentUserData && user.status === 'active' && sendPrivateChatRequest(user)}
                                                 disabled={!currentUserData || user.status !== 'active'}
                                             >Private Chat</button>
                                         )}
                                    </div>
                                ))
                        )}
                    </div>
                </div>
                <label>Your ID: {id}</label>
                <br />
                <label>Your User Name: {userName}</label>
                <br />

            </div>
            <PrivateChatRequestsUI currentUser={{ id, userName }} />
            {Object.values(privateChats).map(chat => (
                <PrivateChatWindow
                    key={chat.chatId}
                    chatId={chat.chatId}
                    currentUser={chat.currentUser}
                    otherUser={chat.otherUser}
                    onClose={() => handleClosePrivateChat(chat.chatId)}
                />
            ))}
            <GeneralChatWindow
                messages={dataMessages.map(msg => ({
                    ...msg,
                    UrlAvatar: (connectedUsers.find(user => user.id === msg.userId || user.uid === msg.userId)?.UrlAvatar) || msg.UrlAvatar || '',
                }))}
                onDownloadFile={downloadStorageFile}
                currentUserId={id}
                onSendMessage={async (message, file) => {
                    // Compose messageData and handle file upload if needed
                    try {
                        if ((!message || !message.trim()) && !file) {
                            toast.error('Please enter a message or select a file to upload', { position: 'top-left', autoClose: 2000 });
                            return;
                        }
                        if (!id || !userName) {
                            toast.error('User information is missing. Please log in again.', { position: 'top-left', autoClose: 2000 });
                            return;
                        }
                        const refChatBasico = collection(dbFirestore, 'chatBasico');
                        const userDoc = doc(refChatBasico, 'Messages');
                        const refUsers = collection(userDoc, 'regMessages');
                        const messageData = {
                            userId: id,
                            userName: userName,
                            message: message || '',
                            timestamp: serverTimestamp()
                        };
                        if (file) {
                            const downloadURL = await handleUploadFileToStg(file);
                            messageData.url = downloadURL;
                            messageData.fileName = file.name;
                        }
                        await addDoc(refUsers, messageData);
                        if (file && message) {
                            toast.success('Message with file sent!', { position: 'top-left', autoClose: 1500 });
                        } else if (file) {
                            toast.success('File sent!', { position: 'top-left', autoClose: 1500 });
                        } else {
                            toast.success('Message sent!', { position: 'top-left', autoClose: 1500 });
                        }
                    } catch (error) {
                        console.error('Error in handleSendMessage:', error);
                        toast.error('Error sending message', { position: 'top-left', autoClose: 2000 });
                    }
                }}
                sending={false}
            />
            <ToastContainer />
        </div>
    );
}

export default ChatManager;






