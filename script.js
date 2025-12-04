// --- 1. DATA KODE MORSE ---
const MORSE_CODE = {
    'A': '.-', 'B': '-...', 'C': '-.-.', 'D': '-..', 'E': '.', 'F': '..-.',
    'G': '--.', 'H': '....', 'I': '..', 'J': '.---', 'K': '-.-', 'L': '.-..',
    'M': '--', 'N': '-.', 'O': '---', 'P': '.--.', 'Q': '--.-', 'R': '.-.',
    'S': '...', 'T': '-', 'U': '..-', 'V': '...-', 'W': '.--', 'X': '-..-',
    'Y': '-.--', 'Z': '--..', 
    '0': '-----', '1': '.----', '2': '..---', '3': '...--', '4': '....-',
    '5': '.....', '6': '-....', '7': '--...', '8': '---..', '9': '----.',
    '.': '.-.-.-', ',': '--..--', '?': '..--..', '/': '-..-.', ' ': '/' 
};

// Balikkan mapping untuk decode
const TEXT_CODE = Object.entries(MORSE_CODE).reduce((acc, [key, value]) => {
    acc[value] = key; return acc;
}, {});

// Konfigurasi Audio
const AUDIO_CONTEXT = new (window.AudioContext || window.webkitAudioContext)();
const WPM = 20;
const DOT_DURATION = 1.2 / WPM;
const FREQUENCY = 700;

let appState = { score: 0, streak: 0, currentQuizChar: null, currentQuizCode: null };

// --- 2. SISTEM NAVIGASI (DIPERBAIKI) ---

function enterApp(mode) {
    playSoundUI('click');
    if (AUDIO_CONTEXT.state === 'suspended') AUDIO_CONTEXT.resume();

    const overlay = document.getElementById('welcome-overlay');
    const mainApp = document.getElementById('main-app');
    
    overlay.style.transform = 'translateY(-100%)';
    
    setTimeout(() => {
        mainApp.classList.add('active'); 
        
        // Panggil switchScreen agar logika inisialisasi berjalan
        if (mode === 'chat') {
            switchScreen('chat-screen');
            // Pesan sambutan hanya jika chat kosong
            const container = document.getElementById('chat-container');
            if(container.children.length === 0) {
                addBotMessage("Sistem MorseVolt Online. Siap menerjemahkan.");
            }
        } else {
            switchScreen('learn-screen');
        }
    }, 500);
}

function switchScreen(id) {
    // 1. Ganti Tampilan Layar
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
    
    // 2. Update Tombol Sidebar
    document.querySelectorAll('.nav-button').forEach(b => b.classList.remove('active'));
    if(id === 'chat-screen') document.getElementById('btn-nav-chat').classList.add('active');
    if(id === 'learn-screen') document.getElementById('btn-nav-learn').classList.add('active');

    // --- PERBAIKAN UTAMA DI SINI ---
    // 3. Cek Logika Game saat Pindah Layar
    if (id === 'learn-screen') {
        // Pastikan Kamus Dimuat
        const dictContainer = document.getElementById('morse-dictionary');
        if (dictContainer.innerHTML === '') {
            loadDictionary();
        }

        // Pastikan Kuis Dimulai (Jika masih tulisan SIAP?)
        const questionEl = document.getElementById('quiz-question');
        if (questionEl.innerText === 'SIAP?' || !appState.currentQuizChar) {
            generateQuiz();
        }
    }
}

// --- 3. LOGIKA KAMUS ---

function loadDictionary() {
    const container = document.getElementById('morse-dictionary');
    if (!container) return;
    container.innerHTML = ''; 

    Object.entries(MORSE_CODE).forEach(([char, code]) => {
        if (!char.match(/[A-Z0-9]/)) return; 
        const type = char.match(/[0-9]/) ? 'number' : 'letter';

        const card = document.createElement('div');
        card.className = `dict-card ${type}`;
        // Visualisasi cantik
        const visualCode = code.replace(/\./g, '●').replace(/-/g, '▬');
        card.innerHTML = `<strong>${char}</strong><span>${visualCode}</span>`;
        
        card.onclick = () => {
            card.classList.add('playing');
            setTimeout(() => card.classList.remove('playing'), 500);
            playFullMorse(code);
        };
        container.appendChild(card);
    });
}

function filterDict(cat, event) {
    document.querySelectorAll('.dict-tab').forEach(b => b.classList.remove('active'));
    if(event) event.target.classList.add('active');
    
    document.querySelectorAll('.dict-card').forEach(card => {
        if (cat === 'all') card.style.display = 'block';
        else if (cat === 'letters' && card.classList.contains('letter')) card.style.display = 'block';
        else if (cat === 'numbers' && card.classList.contains('number')) card.style.display = 'block';
        else card.style.display = 'none';
    });
}

// --- 4. LOGIKA KUIS ---

function generateQuiz() {
    const keys = Object.keys(MORSE_CODE).filter(k => k.match(/[A-Z0-9]/));
    const char = keys[Math.floor(Math.random() * keys.length)];
    appState.currentQuizChar = char;
    appState.currentQuizCode = MORSE_CODE[char];

    const qEl = document.getElementById('quiz-question');
    const box = document.querySelector('.quiz-box');
    
    // Reset visual
    box.classList.remove('success-animation', 'shake-animation');
    document.getElementById('quiz-feedback').innerHTML = '';
    document.getElementById('quiz-answer').value = '';
    
    // Tampilkan Soal
    qEl.innerHTML = appState.currentQuizCode.replace(/\./g, '●').replace(/-/g, '▬'); 
    
    // Mainkan suara otomatis
    setTimeout(() => playFullMorse(appState.currentQuizCode), 500); 
}

function checkAnswer() {
    const input = document.getElementById('quiz-answer');
    const ans = input.value.toUpperCase().trim();
    const box = document.querySelector('.quiz-box');

    if (ans === appState.currentQuizChar) {
        playSoundUI('success');
        appState.score += 10 + (appState.streak * 2);
        appState.streak++;
        box.classList.add('success-animation');
        document.getElementById('quiz-feedback').innerHTML = `<span style="color:#00ff9d">BENAR!</span>`;
        spawnConfetti();
        document.getElementById('quiz-submit-btn').innerText = "SELANJUTNYA >>";
        setTimeout(() => {
            generateQuiz();
            document.getElementById('quiz-submit-btn').innerText = "KIRIM JAWABAN";
        }, 1500);
    } else {
        playSoundUI('error');
        appState.streak = 0;
        box.classList.add('shake-animation');
        setTimeout(() => box.classList.remove('shake-animation'), 500);
        document.getElementById('quiz-feedback').innerHTML = `<span style="color:#e94560">SALAH! Itu: ${appState.currentQuizChar}</span>`;
        input.value = '';
    }
    document.getElementById('score-val').innerText = appState.score;
    document.getElementById('streak-val').innerText = '🔥 ' + appState.streak;
}

// --- 5. AUDIO SYSTEM ---

function playSoundUI(type) {
    if (AUDIO_CONTEXT.state === 'suspended') AUDIO_CONTEXT.resume();
    const osc = AUDIO_CONTEXT.createOscillator();
    const gain = AUDIO_CONTEXT.createGain();
    const t = AUDIO_CONTEXT.currentTime;
    osc.connect(gain); gain.connect(AUDIO_CONTEXT.destination);

    if (type === 'click') {
        osc.frequency.setValueAtTime(800, t); osc.frequency.exponentialRampToValueAtTime(300, t+0.1);
        gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0, t+0.1);
        osc.start(t); osc.stop(t+0.1);
    } else if (type === 'success') {
        osc.type='triangle'; osc.frequency.setValueAtTime(600, t); osc.frequency.linearRampToValueAtTime(1200, t+0.3);
        gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0, t+0.3);
        osc.start(t); osc.stop(t+0.3);
    } else if (type === 'error') {
        osc.type='sawtooth'; osc.frequency.setValueAtTime(150, t); osc.frequency.linearRampToValueAtTime(100, t+0.3);
        gain.gain.setValueAtTime(0.1, t); gain.gain.linearRampToValueAtTime(0, t+0.3);
        osc.start(t); osc.stop(t+0.3);
    }
}

function playMorseSound(type) {
    if (AUDIO_CONTEXT.state === 'suspended') AUDIO_CONTEXT.resume();
    const t = AUDIO_CONTEXT.currentTime;
    const osc = AUDIO_CONTEXT.createOscillator();
    const gain = AUDIO_CONTEXT.createGain();
    osc.type = 'sine'; osc.frequency.value = FREQUENCY;
    
    // Support karakter titik/garis lama (.) dan baru (●)
    const duration = (type === '.' || type === '●') ? DOT_DURATION : (3 * DOT_DURATION);
    
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(0.5, t + 0.005);
    gain.gain.setValueAtTime(0.5, t + duration - 0.005);
    gain.gain.linearRampToValueAtTime(0, t + duration);
    
    osc.connect(gain); gain.connect(AUDIO_CONTEXT.destination);
    osc.start(t); osc.stop(t + duration + 0.02);
}

async function playFullMorse(code) {
    const normalizedCode = code.replace(/●/g, '.').replace(/▬/g, '-');
    const words = normalizedCode.split(' / ');
    for (let word of words) {
        for (let char of word.split(' ')) {
            for (let signal of char) {
                if(signal === '.' || signal === '-') {
                    playMorseSound(signal);
                    const duration = (signal === '.') ? DOT_DURATION : (3 * DOT_DURATION);
                    await new Promise(r => setTimeout(r, (duration * 1000) + (DOT_DURATION * 1000)));
                }
            }
            await new Promise(r => setTimeout(r, DOT_DURATION * 2 * 1000));
        }
        await new Promise(r => setTimeout(r, DOT_DURATION * 6 * 1000));
    }
}

// --- 6. CHAT & MIC LOGIC ---

function setupSmartInput() {
    const inputField = document.getElementById('chat-input');
    inputField.addEventListener('keydown', (e) => {
        if (e.key === ',') { e.preventDefault(); insertAtCursor(inputField, '.'); playMorseSound('.'); }
        else if (e.key === '.') { e.preventDefault(); insertAtCursor(inputField, '-'); playMorseSound('-'); }
        else if (e.key === 'Enter') { processChat(); }
    });
}

function insertAtCursor(myField, myValue) {
    if (myField.selectionStart || myField.selectionStart == '0') {
        var startPos = myField.selectionStart;
        var endPos = myField.selectionEnd;
        myField.value = myField.value.substring(0, startPos) + myValue + myField.value.substring(endPos, myField.value.length);
        myField.selectionStart = startPos + myValue.length;
        myField.selectionEnd = startPos + myValue.length;
    } else {
        myField.value += myValue;
    }
}

function processChat() {
    const input = document.getElementById('chat-input');
    const txt = input.value.trim();
    if(!txt) return;

    addChatMessage(txt, 'user');
    input.value = '';
    
    setTimeout(() => {
        if(/^[.\-●▬/\s]+$/.test(txt)) {
            const cleanTxt = txt.replace(/●/g, '.').replace(/▬/g, '-');
            const decoded = cleanTxt.split(' ').map(c => TEXT_CODE[c]||'?').join('');
            addBotMessage(`Decoding: "${decoded.toUpperCase()}"`);
        } else {
            const encoded = txt.toUpperCase().split('').map(c => MORSE_CODE[c]||'').join(' ');
            const visualEncoded = encoded.replace(/\./g, '●').replace(/-/g, '▬');
            addBotMessage(`Morse: ${visualEncoded}`);
            playFullMorse(encoded);
        }
    }, 500);
}

function addChatMessage(text, sender) {
    const d = document.createElement('div');
    d.className = `chat-bubble ${sender}`;
    d.innerText = text;
    const c = document.getElementById('chat-container');
    c.appendChild(d);
    c.scrollTop = c.scrollHeight;
}

function addBotMessage(text) { addChatMessage(text, 'bot'); }

// --- 7. INITIALIZER & DIAGNOSTIC MIC ---

document.addEventListener('DOMContentLoaded', () => {
    setupSmartInput();
    
    // Event Listeners
    document.getElementById('send-button').onclick = processChat;
    document.getElementById('quiz-submit-btn').onclick = checkAnswer;
    document.getElementById('quiz-answer').onkeypress = (e) => { if(e.key === 'Enter') checkAnswer(); };

    // Mic Logic
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const micBtn = document.getElementById('mic-button');

    if (SpeechRecognition) {
        recognition = new SpeechRecognition();
        recognition.lang = 'id-ID';
        recognition.continuous = false; 

        recognition.onstart = () => { 
            micBtn.classList.add('listening'); 
            document.getElementById('chat-input').placeholder = "Mendengarkan...";
        };
        recognition.onend = () => { 
            micBtn.classList.remove('listening'); 
            document.getElementById('chat-input').placeholder = "Ketik pesan...";
        };
        
        recognition.onresult = (e) => {
            let txt = e.results[0][0].transcript.toLowerCase();
            txt = txt.replace(/titik|dot/g, '.').replace(/strip|garis|dash/g, '-').replace(/spasi/g, ' / ');
            document.getElementById('chat-input').value = txt;
            setTimeout(processChat, 800);
        };

        recognition.onerror = (e) => {
            micBtn.classList.remove('listening');
            if(e.error === 'not-allowed') alert("Izin Mic Ditolak! Klik icon gembok di URL untuk mengizinkan.");
        };

        micBtn.onclick = () => { try { recognition.start(); } catch(e) { recognition.stop(); } };
    } else {
        micBtn.style.display = 'none';
    }
});

function spawnConfetti() {
    for(let i=0; i<30; i++) {
        const c = document.createElement('div');
        c.className = 'confetti-piece';
        c.style.left = Math.random()*100+'%';
        c.style.backgroundColor = `hsl(${Math.random()*360},100%,50%)`;
        c.style.top = '-10px';
        document.body.appendChild(c);
        setTimeout(() => { c.style.top = '100vh'; c.style.transition='top 1s ease-in'; }, 50);
        setTimeout(() => c.remove(), 1050);
    }
}