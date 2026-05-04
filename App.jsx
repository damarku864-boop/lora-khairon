import React, { useState, useEffect, useRef } from 'react';
import { initializeApp } from 'firebase/app';
import { 
  getAuth, 
  signInAnonymously, 
  signInWithCustomToken, 
  onAuthStateChanged 
} from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  addDoc, 
  onSnapshot, 
  serverTimestamp,
  query
} from 'firebase/firestore';
import { 
  Send, 
  MessageSquare, 
  Users, 
  Bell, 
  BookOpen,
  Calendar,
  LayoutDashboard,
  ChevronRight,
  Info
} from 'lucide-react';

/**
 * KONFIGURASI FIREBASE
 * Menggunakan variabel global yang disediakan oleh environment
 */
const getFirebaseConfig = () => {
  try {
    return typeof __firebase_config !== 'undefined' ? JSON.parse(__firebase_config) : null;
  } catch (e) {
    return null;
  }
};

const firebaseConfig = getFirebaseConfig();
const appId = typeof __app_id !== 'undefined' ? __app_id : 'santri-hub-default';

let auth, db;
if (firebaseConfig) {
  const app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  db = getFirestore(app);
}

export default function App() {
  const [activeTab, setActiveTab] = useState('jadwal'); // Default ke jadwal sesuai gambar
  const [user, setUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  // Data Jadwal dari Gambar Madrasah Diniyah Arrahman
  const jadwalData = [
    { hari: 'Senin', jam1: 'Hadis Arbain An-Nawawiyah', ustad1: 'Ust. Moh. Sahal Basulem Lora', jam2: '-', ustad2: '' },
    { hari: 'Selasa', jam1: 'Nahwu', ustad1: 'Lora Miqdad', jam2: 'Fiqih Fasolatan', ustad2: 'Lora Miqdad' },
    { hari: 'Rabu', jam1: 'Bahasa Arab', ustad1: 'Ust. Moh. Sahal Basulem Lora', jam2: 'Shorof', ustad2: 'Pengasuh' },
    { hari: 'Kamis', jam1: 'Ke-NU-an', ustad1: 'Pengasuh', jam2: '-', ustad2: '' },
    { hari: 'Jumat', jam1: 'Fiqih III (Mabadi\' Fiqih)', ustad1: 'Ust. Mahfud Zaini', jam2: '-', ustad2: '' },
    { hari: 'Sabtu', jam1: 'Fiqih', ustad1: 'Ust. Moh. Lora Miqdad', jam2: 'Tajwid (Tanzil)', ustad2: 'Ust. Mahfud Zaini' },
    { hari: 'Minggu', jam1: 'Tauhid (Jawahirul Kalamiyah)', ustad1: 'Nyai Anis', jam2: 'Akhlak (Wasoya)', ustad2: 'Nyai Anis' },
  ];

  // Efek Autentikasi
  useEffect(() => {
    if (!firebaseConfig) {
      setError("Konfigurasi database belum siap.");
      setLoading(false);
      return;
    }

    const initAuth = async () => {
      try {
        if (typeof __initial_auth_token !== 'undefined' && __initial_auth_token) {
          await signInWithCustomToken(auth, __initial_auth_token);
        } else {
          await signInAnonymously(auth);
        }
      } catch (err) {
        setError("Gagal menyambungkan ke server.");
      }
    };

    initAuth();
    const unsubscribe = onAuthStateChanged(auth, (u) => {
      setUser(u);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Efek Real-time Chat
  useEffect(() => {
    if (!user || !db) return;

    const chatPath = collection(db, 'artifacts', appId, 'public', 'data', 'messages');
    const unsubscribe = onSnapshot(chatPath, (snapshot) => {
      const docs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      const sorted = docs.sort((a, b) => (a.timestamp?.seconds || 0) - (b.timestamp?.seconds || 0));
      setMessages(sorted);
      scrollRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, (err) => {
      console.error("Firestore error:", err);
    });

    return () => unsubscribe();
  }, [user]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!input.trim() || !user || !db) return;
    try {
      const chatPath = collection(db, 'artifacts', appId, 'public', 'data', 'messages');
      await addDoc(chatPath, {
        text: input,
        uid: user.uid,
        displayName: `Santri_${user.uid.slice(0, 4)}`,
        timestamp: serverTimestamp()
      });
      setInput('');
    } catch (err) { console.error(err); }
  };

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-emerald-900 text-white flex-col gap-4">
        <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin"></div>
        <p className="text-sm font-medium animate-pulse tracking-widest">SANTRI HUB</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto h-screen flex flex-col bg-slate-50 relative overflow-hidden shadow-2xl font-sans">
      {/* Header Ala Aplikasi Islami */}
      <header className="bg-emerald-800 text-white p-5 pb-7 relative">
        <div className="flex justify-between items-start mb-6">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-emerald-700/50 rounded-2xl border border-emerald-600">
              <BookOpen size={24} className="text-emerald-100" />
            </div>
            <div>
              <h1 className="font-bold text-xl tracking-tight">Madrasah Diniyah</h1>
              <p className="text-xs text-emerald-300 font-medium opacity-90">Arrahman • T.A 2026/2027</p>
            </div>
          </div>
          <button className="p-2 bg-emerald-700/50 rounded-full border border-emerald-600 relative">
            <Bell size={20} />
            <span className="absolute top-1 right-1 w-2 h-2 bg-yellow-400 rounded-full border border-emerald-800"></span>
          </button>
        </div>

        {/* Tab Switcher Modern */}
        <div className="flex bg-emerald-950/40 p-1.5 rounded-2xl backdrop-blur-sm">
          <button 
            onClick={() => setActiveTab('jadwal')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${activeTab === 'jadwal' ? 'bg-white text-emerald-900 shadow-lg scale-[1.02]' : 'text-emerald-100/60 hover:text-white'}`}
          >
            <Calendar size={16} /> Jadwal Pelajaran
          </button>
          <button 
            onClick={() => setActiveTab('chat')}
            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-xs font-bold rounded-xl transition-all duration-300 ${activeTab === 'chat' ? 'bg-white text-emerald-900 shadow-lg scale-[1.02]' : 'text-emerald-100/60 hover:text-white'}`}
          >
            <MessageSquare size={16} /> Forum Santri
          </button>
        </div>
      </header>

      {/* Konten Utama */}
      <main className="flex-1 overflow-y-auto relative bg-[#f8fafc]">
        {activeTab === 'jadwal' ? (
          <div className="p-5 space-y-4">
            <div className="bg-gradient-to-r from-emerald-600 to-teal-700 p-4 rounded-2xl text-white shadow-md mb-2 flex items-center gap-4">
              <Info size={24} className="opacity-80 shrink-0" />
              <p className="text-[11px] leading-relaxed font-medium">
                Pelajaran dimulai tepat waktu. Harap membawa kitab masing-masing sesuai jadwal hari ini.
              </p>
            </div>
            
            {jadwalData.map((item, idx) => (
              <div key={idx} className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm hover:border-emerald-200 transition-colors">
                <div className="bg-slate-50 px-5 py-3 border-b border-slate-100 flex justify-between items-center">
                  <span className="font-extrabold text-emerald-900 text-sm tracking-wide">{item.hari.toUpperCase()}</span>
                  <div className="px-2 py-0.5 bg-emerald-100 text-emerald-700 rounded text-[10px] font-bold">AKTIF</div>
                </div>
                <div className="p-5 space-y-4">
                  <div className="flex gap-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-xs font-black text-emerald-700 shrink-0 border border-emerald-100">I</div>
                    <div>
                      <p className="text-sm font-bold text-slate-800 leading-tight mb-1">{item.jam1}</p>
                      <p className="text-[11px] text-slate-500 font-medium italic flex items-center gap-1">
                        <Users size={10} /> {item.ustad1}
                      </p>
                    </div>
                  </div>
                  {item.jam2 !== '-' && (
                    <div className="flex gap-4 pt-4 border-t border-slate-50">
                      <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xs font-black text-slate-400 shrink-0 border border-slate-100">II</div>
                      <div>
                        <p className="text-sm font-bold text-slate-800 leading-tight mb-1">{item.jam2}</p>
                        <p className="text-[11px] text-slate-500 font-medium italic flex items-center gap-1">
                          <Users size={10} /> {item.ustad2}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))}
            <div className="h-10"></div>
          </div>
        ) : (
          <div className="p-4 space-y-4 pb-24">
            {messages.length === 0 && (
              <div className="text-center py-20 opacity-40">
                <MessageSquare size={48} className="mx-auto mb-2 text-slate-300" />
                <p className="text-sm italic">Belum ada obrolan hari ini...</p>
              </div>
            )}
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.uid === user?.uid ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 shadow-sm transition-all ${msg.uid === user?.uid ? 'bg-emerald-700 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-200 rounded-tl-none'}`}>
                  {msg.uid !== user?.uid && <p className="text-[10px] font-black text-emerald-600 mb-1 tracking-wider uppercase">{msg.displayName}</p>}
                  <p className="text-sm leading-relaxed">{msg.text}</p>
                  <p className={`text-[9px] mt-1.5 text-right font-medium ${msg.uid === user?.uid ? 'text-emerald-200' : 'text-slate-400'}`}>
                    {msg.timestamp ? new Date(msg.timestamp.seconds * 1000).toLocaleTimeString([], {hour:'2-digit', minute:'2-digit'}) : '...'}
                  </p>
                </div>
              </div>
            ))}
            <div ref={scrollRef} />
          </div>
        )}
      </main>

      {/* Input Chat */}
      {activeTab === 'chat' && (
        <div className="p-4 bg-white border-t border-slate-200 flex gap-2 items-center shadow-[0_-4px_20px_rgba(0,0,0,0.03)]">
          <div className="flex-1 relative">
            <input 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && sendMessage(e)}
              placeholder="Tulis pesan untuk santri lain..."
              className="w-full bg-slate-100 rounded-2xl pl-5 pr-12 py-3.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 border border-transparent focus:border-emerald-300 transition-all"
            />
            <button 
              onClick={sendMessage}
              disabled={!input.trim()}
              className="absolute right-2 top-2 bg-emerald-700 text-white p-2 rounded-xl disabled:opacity-30 disabled:grayscale transition-all shadow-lg active:scale-95"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}

      {/* Navigasi Bawah */}
      <footer className="bg-white border-t border-slate-100 flex p-2 shadow-inner">
        <button onClick={() => setActiveTab('jadwal')} className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl transition-all ${activeTab === 'jadwal' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-400'}`}>
          <LayoutDashboard size={20} />
          <span className="text-[10px] font-bold">Dashboard</span>
        </button>
        <button onClick={() => setActiveTab('chat')} className={`flex-1 flex flex-col items-center gap-1 py-2 rounded-xl transition-all ${activeTab === 'chat' ? 'text-emerald-700 bg-emerald-50' : 'text-slate-400'}`}>
          <MessageSquare size={20} />
          <span className="text-[10px] font-bold">Forum</span>
        </button>
      </footer>
    </div>
  );
}
