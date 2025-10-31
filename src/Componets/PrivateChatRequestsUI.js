import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { dbFirestore } from '../connections/ConnFirestore';
import { collection, query, where, onSnapshot, updateDoc, doc, deleteDoc } from 'firebase/firestore';
import { toast } from 'react-toastify';

function PrivateChatRequestsUI({ currentUser }) {
  const navigate = useNavigate();
  // Notification of response to sent requests (avoids duplicates with localStorage)
  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(
      collection(dbFirestore, 'privateChatRequests'),
      where('fromUserId', '==', currentUser.id),
      where('status', 'in', ['accepted', 'rejected', 'busy', 'postponed'])
    );
    const LS_KEY = `notifiedPrivateChatResponses_${currentUser.id}`;
    let notifiedIds = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const responded = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const newResponses = responded.filter(r => !notifiedIds.includes(r.id));
      for (const r of newResponses) {
  let msg = '';
  if (r.status === 'accepted') msg = `Private chat request accepted by ${r.toUserName}`;
  else if (r.status === 'rejected') msg = `Request rejected by ${r.toUserName}`;
  else if (r.status === 'busy') msg = `${r.toUserName} is busy.`;
  else if (r.status === 'postponed') msg = `${r.toUserName} postponed the request.`;
  toast.info(msg, { position: 'top-right', autoClose: 3500 });
        // Si fue aceptada, abrir la ventana de chat privado para el solicitante
        if (r.status === 'accepted') {
          const chatId = [r.fromUserId, r.toUserId].sort().join('_');
          window.dispatchEvent(new CustomEvent('openPrivateChat', {
            detail: {
              chatId,
              currentUser: { uid: r.fromUserId, userName: r.fromUserName },
              otherUser: { uid: r.toUserId, userName: r.toUserName }
            }
          }));
        }
        // Borrar la solicitud y respuesta de Firestore
        try {
          await import('firebase/firestore').then(({ deleteDoc, doc: fsDoc }) => {
            deleteDoc(fsDoc(dbFirestore, 'privateChatRequests', r.id));
          });
        } catch (err) {
          // Si falla, solo loguea
          console.error('Could not delete the request/response:', r.id, err);
        }
      }
      if (newResponses.length > 0) {
        notifiedIds = Array.from(new Set([...notifiedIds, ...newResponses.map(r => r.id)]));
        localStorage.setItem(LS_KEY, JSON.stringify(notifiedIds));
      }
    });
    return () => unsubscribe();
  }, [currentUser]);
  const [requests, setRequests] = useState([]);

  // Escuchar solicitudes recibidas (evita duplicados con localStorage)
  useEffect(() => {
    if (!currentUser?.id) return;
    const q = query(
      collection(dbFirestore, 'privateChatRequests'),
      where('toUserId', '==', currentUser.id)
    );
    const LS_KEY = `notifiedPrivateChatRequests_${currentUser.id}`;
    let notifiedIds = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const newRequests = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      // Detectar nuevas solicitudes
      const newIds = newRequests.map(r => r.id);
      const added = newIds.filter(id => !notifiedIds.includes(id));
      if (added.length > 0) {
        const addedReqs = newRequests.filter(r => added.includes(r.id));
        addedReqs.forEach(req => {
          toast.info(`New private chat request from ${req.fromUserName}`, { position: 'top-right', autoClose: 3500 });
        });
        notifiedIds = Array.from(new Set([...notifiedIds, ...added]));
        localStorage.setItem(LS_KEY, JSON.stringify(notifiedIds));
      }
      // Si alguna solicitud fue aceptada, abrir la ventana de chat privado para el receptor
      // Ya no se recarga la página, solo se dispara el evento en el receptor mediante respondRequest
      setRequests(newRequests);
    });
    return () => unsubscribe();
  }, [currentUser]);

  // Responder solicitud
  async function respondRequest(requestId, status, responseMessage = '', req = null) {
    try {
      await updateDoc(doc(dbFirestore, 'privateChatRequests', requestId), {
        status,
        responseMessage
      });
      // Si es aceptada, abrir el chat privado para el receptor y eliminar la solicitud tras un pequeño retraso
      if (status === 'accepted' && req) {
        // Abrir chat privado para el receptor usando SIEMPRE el usuario autenticado
        let authUid = null;
        let authUserName = null;
        try {
          const { authFirebase } = await import('../connections/ConnFirestore');
          authUid = authFirebase.currentUser?.uid;
          authUserName = authFirebase.currentUser?.displayName || req.toUserName;
        } catch (e) {
          authUid = req.toUserId;
          authUserName = req.toUserName;
        }
        const chatId = [req.fromUserId, req.toUserId].sort().join('_');
        window.dispatchEvent(new CustomEvent('openPrivateChat', {
          detail: {
            chatId,
            currentUser: { uid: authUid, userName: authUserName },
            otherUser: { uid: req.fromUserId, userName: req.fromUserName }
          }
        }));
        // Esperar 1 segundo antes de eliminar la solicitud para que ambos clientes la detecten
        setTimeout(async () => {
          try {
            await deleteDoc(doc(dbFirestore, 'privateChatRequests', requestId));
          } catch (err) {
            console.error('Could not delete the request/response:', requestId, err);
          }
        }, 1000);
      } else {
        // Si es otro botón, solo eliminar la solicitud
        await deleteDoc(doc(dbFirestore, 'privateChatRequests', requestId));
      }
  toast.success('Response sent');
    } catch (error) {
  toast.error('Error responding to request');
    }
  }

  if (requests.length === 0) return null;

  return (
    <div style={{ position: 'fixed', bottom: 30, right: 30, zIndex: 9999, background: '#1a1f24', color: '#e6e6e6', border: '2px solid #007bff', borderRadius: 12, boxShadow: '0 2px 16px rgba(0,0,0,0.6)', padding: 18, minWidth: 320 }}>
      <h4 style={{ marginBottom: 12, color: '#61a8ff' }}>Private Chat Requests</h4>
      {requests.map(req => (
        <div key={req.id} style={{ marginBottom: 16, padding: 10, background: '#12161c', borderRadius: 8 }}>
          <div style={{ fontWeight: 600, marginBottom: 6 }}>From: {req.fromUserName}</div>
          <div style={{ fontSize: 13, marginBottom: 8 }}>Accept private chat?</div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button style={{ background: '#28a745', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontWeight: 600 }} onClick={() => respondRequest(req.id, 'accepted', '', req)}>Accept</button>
            <button style={{ background: '#dc3545', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontWeight: 600 }} onClick={() => respondRequest(req.id, 'rejected', '', req)}>Reject</button>
            <button style={{ background: '#ffc107', color: '#333', border: 'none', borderRadius: 8, padding: '6px 14px', fontWeight: 600 }} onClick={() => respondRequest(req.id, 'busy', '', req)}>Busy</button>
            <button style={{ background: '#17a2b8', color: '#fff', border: 'none', borderRadius: 8, padding: '6px 14px', fontWeight: 600 }} onClick={() => respondRequest(req.id, 'postponed', '', req)}>Postpone</button>
          </div>
        </div>
      ))}
    </div>
  );
}

export default PrivateChatRequestsUI;
