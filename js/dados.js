// Conta e dados da pessoa (Firebase). Toda conversa com o Firebase passa por aqui.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail, signOut, deleteUser } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, deleteDoc } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyAzPqWRCsbdAd4oqEYppeyd7dfGZoyWNdU',
  authDomain: 'pace-ai-coach.firebaseapp.com',
  projectId: 'pace-ai-coach',
  storageBucket: 'pace-ai-coach.firebasestorage.app',
  messagingSenderId: '824371498586',
  appId: '1:824371498586:web:d747aecc7b76a2dd97d263'
});
const auth = getAuth(app), db = getFirestore(app);
auth.languageCode = 'pt-BR';
const meu = () => doc(db, 'usuarios', auth.currentUser.uid);

export const aoMudar = (f) => onAuthStateChanged(auth, (u) => f(u && { email: u.email, nome: u.displayName || '', confirmado: u.emailVerified }));
export const entrarGoogle = () => signInWithPopup(auth, new GoogleAuthProvider());
export const entrar = (e, s) => signInWithEmailAndPassword(auth, e, s);
export const criar = async (e, s) => { const c = await createUserWithEmailAndPassword(auth, e, s); await sendEmailVerification(c.user).catch(() => {}); };
export const reenviar = () => sendEmailVerification(auth.currentUser);
export const confirmado = async () => { await auth.currentUser.reload(); await auth.currentUser.getIdToken(true); return auth.currentUser.emailVerified; };
export const novaSenha = (e) => sendPasswordResetEmail(auth, e);
export const sair = () => signOut(auth);
export const chave = () => auth.currentUser.getIdToken();
// 'girun' é o nome antigo do campo: quem já tinha salvo não perde nada.
export const ler = async () => { const d = (await getDoc(meu())).data(); return d?.app || d?.girun || null; };
export const gravar = (app) => setDoc(meu(), { app, atualizadoEm: new Date().toISOString() }, { mergeFields: ['app', 'atualizadoEm'] });
export async function apagarTudo() {
  // O Firebase só deixa apagar a conta logo depois de entrar. Confere antes de apagar os dados.
  if (Date.now() - Date.parse(auth.currentUser.metadata.lastSignInTime) > 4 * 60e3) throw { code: 'auth/requires-recent-login' };
  await deleteDoc(meu());
  await deleteUser(auth.currentUser);
}
