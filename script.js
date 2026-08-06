/**
 * Snake Water Gun — Epic Battle Arena Engine
 */

document.addEventListener('DOMContentLoaded', () => {
    // --- Dictionary & Map Definitions ---
    const CHOICE_MAP = {
        's': { name: 'Snake', emoji: '🐍', theme: 'snake-theme' },
        'w': { name: 'Water', emoji: '🌊', theme: 'water-theme' },
        'g': { name: 'Gun', emoji: '🔫', theme: 'gun-theme' }
    };

    // --- State Variables ---
    let state = {
        userScore: 0,
        compScore: 0,
        ties: 0,
        currentStreak: 0,
        bestStreak: 0,
        totalRounds: 0,
        history: [],
        gameMode: 'endless', // endless, bo3, bo5
        aiBot: 'classic',    // classic, smart, aggressive
        soundEnabled: true,
        isProcessing: false,
        seriesOver: false,
        userMoveHistory: []
    };

    // --- Load Saved Stats from LocalStorage ---
    function loadSavedState() {
        const saved = localStorage.getItem('swg_game_stats');
        if (saved) {
            try {
                const parsed = JSON.parse(saved);
                state.userScore = parsed.userScore || 0;
                state.compScore = parsed.compScore || 0;
                state.ties = parsed.ties || 0;
                state.currentStreak = parsed.currentStreak || 0;
                state.bestStreak = parsed.bestStreak || 0;
                state.totalRounds = parsed.totalRounds || 0;
                state.history = parsed.history || [];
            } catch (e) {
                console.error("Failed to load saved state", e);
            }
        }
    }

    function saveState() {
        localStorage.setItem('swg_game_stats', JSON.stringify({
            userScore: state.userScore,
            compScore: state.compScore,
            ties: state.ties,
            currentStreak: state.currentStreak,
            bestStreak: state.bestStreak,
            totalRounds: state.totalRounds,
            history: state.history.slice(0, 30) // Keep last 30
        }));
    }

    // --- Audio Synthesizer (Web Audio API) ---
    let audioCtx = null;

    function initAudio() {
        if (!audioCtx) {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            if (AudioContext) {
                audioCtx = new AudioContext();
            }
        }
    }

    function playSound(type) {
        if (!state.soundEnabled) return;
        initAudio();
        if (!audioCtx) return;

        try {
            const now = audioCtx.currentTime;

            if (type === 'click') {
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(600, now);
                osc.frequency.exponentialRampToValueAtTime(200, now + 0.08);
                gain.gain.setValueAtTime(0.3, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.08);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.08);
            } else if (type === 's') { // Snake hiss
                const bufferSize = audioCtx.sampleRate * 0.15;
                const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
                const data = buffer.getChannelData(0);
                for (let i = 0; i < bufferSize; i++) {
                    data[i] = Math.random() * 2 - 1;
                }
                const noise = audioCtx.createBufferSource();
                noise.buffer = buffer;
                const filter = audioCtx.createBiquadFilter();
                filter.type = 'highpass';
                filter.frequency.setValueAtTime(3000, now);
                const gain = audioCtx.createGain();
                gain.gain.setValueAtTime(0.2, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.15);
                noise.connect(filter);
                filter.connect(gain);
                gain.connect(audioCtx.destination);
                noise.start(now);
            } else if (type === 'w') { // Water splash
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(300, now);
                osc.frequency.exponentialRampToValueAtTime(80, now + 0.2);
                gain.gain.setValueAtTime(0.4, now);
                gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.2);
            } else if (type === 'g') { // Gun shoot
                const osc = audioCtx.createOscillator();
                const gain = audioCtx.createGain();
                osc.type = 'square';
                osc.frequency.setValueAtTime(150, now);
                osc.frequency.exponentialRampToValueAtTime(40, now + 0.12);
                gain.gain.setValueAtTime(0.5, now);
                gain.gain.exponentialRampToValueAtTime(0.01, now + 0.12);
                osc.connect(gain);
                gain.connect(audioCtx.destination);
                osc.start(now);
                osc.stop(now + 0.12);
            } else if (type === 'win') {
                const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
                notes.forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'triangle';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.09);
                    gain.gain.setValueAtTime(0.3, now + idx * 0.09);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.09 + 0.2);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + idx * 0.09);
                    osc.stop(now + idx * 0.09 + 0.2);
                });
            } else if (type === 'loss') {
                const notes = [392.00, 329.63, 261.63]; // G4, E4, C4
                notes.forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sawtooth';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.12);
                    gain.gain.setValueAtTime(0.25, now + idx * 0.12);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.12 + 0.25);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + idx * 0.12);
                    osc.stop(now + idx * 0.12 + 0.25);
                });
            } else if (type === 'tie') {
                [440, 440].forEach((freq, idx) => {
                    const osc = audioCtx.createOscillator();
                    const gain = audioCtx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(freq, now + idx * 0.1);
                    gain.gain.setValueAtTime(0.2, now + idx * 0.1);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + idx * 0.1 + 0.08);
                    osc.connect(gain);
                    gain.connect(audioCtx.destination);
                    osc.start(now + idx * 0.1);
                    osc.stop(now + idx * 0.1 + 0.08);
                });
            }
        } catch (e) {
            console.error("Audio playback error", e);
        }
    }

    // --- DOM Elements ---
    const userScoreEl = document.getElementById('user-score');
    const compScoreEl = document.getElementById('comp-score');
    const tiesCountEl = document.getElementById('ties-count');
    const playerStreakEl = document.getElementById('player-streak');
    const bestStreakEl = document.getElementById('best-streak');
    const totalRoundsCountEl = document.getElementById('total-rounds-count');
    const historyListEl = document.getElementById('history-list');

    const userBattleCard = document.getElementById('user-battle-card');
    const compBattleCard = document.getElementById('comp-battle-card');
    const userDisplay = document.getElementById('user-display');
    const compDisplay = document.getElementById('comp-display');
    const userChoiceName = document.getElementById('user-choice-name');
    const compChoiceName = document.getElementById('comp-choice-name');
    const statusBanner = document.getElementById('status-banner');
    const matchDetail = document.getElementById('match-detail');

    const choiceBtns = document.querySelectorAll('.choice-btn');
    const soundBtn = document.getElementById('sound-btn');
    const soundIcon = document.getElementById('sound-icon');
    const rulesBtn = document.getElementById('rules-btn');
    const closeRulesBtn = document.getElementById('close-rules-btn');
    const rulesModal = document.getElementById('rules-modal');
    const resetStatsBtn = document.getElementById('reset-stats-btn');

    const gameModeSelect = document.getElementById('game-mode');
    const aiBotSelect = document.getElementById('ai-bot');
    const seriesBanner = document.getElementById('series-banner');
    const seriesText = document.getElementById('series-text');
    const botNameDisplay = document.getElementById('bot-name-display');

    // --- Initialize UI ---
    loadSavedState();
    updateScoreboardUI();
    renderHistoryUI();

    // --- Event Listeners ---
    choiceBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const userChoice = btn.getAttribute('data-choice');
            playRound(userChoice);
        });
    });

    soundBtn.addEventListener('click', () => {
        state.soundEnabled = !state.soundEnabled;
        soundIcon.textContent = state.soundEnabled ? '🔊' : '🔇';
        playSound('click');
    });

    rulesBtn.addEventListener('click', () => {
        playSound('click');
        rulesModal.classList.remove('hidden');
    });

    closeRulesBtn.addEventListener('click', () => {
        playSound('click');
        rulesModal.classList.add('hidden');
    });

    rulesModal.addEventListener('click', (e) => {
        if (e.target === rulesModal) {
            rulesModal.classList.add('hidden');
        }
    });

    resetStatsBtn.addEventListener('click', () => {
        if (confirm("Reset all scores, streaks, and match history?")) {
            playSound('click');
            state.userScore = 0;
            state.compScore = 0;
            state.ties = 0;
            state.currentStreak = 0;
            state.bestStreak = 0;
            state.totalRounds = 0;
            state.history = [];
            state.seriesOver = false;
            saveState();
            updateScoreboardUI();
            renderHistoryUI();
            resetArenaUI();
        }
    });

    gameModeSelect.addEventListener('change', (e) => {
        state.gameMode = e.target.value;
        resetSeriesState();
    });

    aiBotSelect.addEventListener('change', (e) => {
        state.aiBot = e.target.value;
        const botNames = {
            'classic': 'CLASSIC BOT',
            'smart': 'SMART BOT 🧠',
            'aggressive': 'AGGRESSIVE BOT 💥'
        };
        botNameDisplay.textContent = botNames[state.aiBot] || 'COMPUTER';
    });

    // Keyboard Shortcuts
    document.addEventListener('keydown', (e) => {
        if (e.repeat || state.isProcessing) return;
        const key = e.key.toLowerCase();
        if (key === 's') playRound('s');
        else if (key === 'w') playRound('w');
        else if (key === 'g') playRound('g');
        else if (key === 'm') {
            soundBtn.click();
        } else if (key === 'r') {
            resetArenaUI();
        }
    });

    // --- AI Choice Logic ---
    function getComputerChoice() {
        const choices = ['s', 'w', 'g'];

        if (state.aiBot === 'classic') {
            return choices[Math.floor(Math.random() * choices.length)];
        } else if (state.aiBot === 'aggressive') {
            // Aggressive bot prefers Gun (50%), Snake (30%), Water (20%)
            const rand = Math.random();
            if (rand < 0.50) return 'g';
            if (rand < 0.80) return 's';
            return 'w';
        } else if (state.aiBot === 'smart') {
            // Smart Bot: Predicts user's most frequent move and picks the winning counter
            if (state.userMoveHistory.length < 2 || Math.random() < 0.30) {
                return choices[Math.floor(Math.random() * choices.length)];
            }
            // Count move occurrences
            const counts = { 's': 0, 'w': 0, 'g': 0 };
            state.userMoveHistory.forEach(m => counts[m]++);
            let favorite = 's';
            if (counts['w'] > counts[favorite]) favorite = 'w';
            if (counts['g'] > counts[favorite]) favorite = 'g';

            // Counters: Snake is beaten by Gun, Water by Snake, Gun by Water
            const counters = {
                's': 'g', // Gun shoots Snake
                'w': 's', // Snake drinks Water
                'g': 'w'  // Water drowns Gun
            };
            return counters[favorite];
        }
        return choices[Math.floor(Math.random() * choices.length)];
    }

    // --- Core Battle Logic ---
    function playRound(userChoice) {
        if (state.isProcessing) return;
        if (state.seriesOver) {
            alert("This series is over! Reset or change mode to start a new match.");
            return;
        }

        state.isProcessing = true;
        playSound(userChoice);

        // Record user choice for Smart Bot
        state.userMoveHistory.push(userChoice);
        if (state.userMoveHistory.length > 20) state.userMoveHistory.shift();

        // Update User Slot UI immediately
        const userObj = CHOICE_MAP[userChoice];
        userDisplay.textContent = userObj.emoji;
        userChoiceName.textContent = userObj.name;
        userBattleCard.className = `battle-card ${userObj.theme}`;

        // Reset Computer Slot & start suspense animation
        compDisplay.textContent = '🎰';
        compChoiceName.textContent = 'Analyzing...';
        compBattleCard.className = 'battle-card spinning';
        statusBanner.className = 'status-banner';
        statusBanner.textContent = 'Clashing...';
        matchDetail.textContent = 'Computer is making a choice';

        // Disable buttons during roulette spin
        choiceBtns.forEach(btn => btn.disabled = true);

        // Computer Decision Delay (Suspense Effect)
        setTimeout(() => {
            const compChoice = getComputerChoice();
            const compObj = CHOICE_MAP[compChoice];

            compBattleCard.classList.remove('spinning');
            compDisplay.textContent = compObj.emoji;
            compChoiceName.textContent = compObj.name;
            compBattleCard.className = `battle-card ${compObj.theme}`;

            // Determine Winner
            evaluateOutcome(userChoice, compChoice);

            choiceBtns.forEach(btn => btn.disabled = false);
            state.isProcessing = false;
        }, 750);
    }

    // --- Evaluate Round Outcome ---
    function evaluateOutcome(you, comp) {
        let result = ''; // 'win', 'loss', 'tie'
        let detailMsg = '';

        if (you === comp) {
            result = 'tie';
            detailMsg = `Both chose ${CHOICE_MAP[you].name}. It's a draw!`;
            state.ties++;
            state.currentStreak = 0;
            playSound('tie');
        } else if (
            (you === 's' && comp === 'w') || // Snake drinks Water
            (you === 'w' && comp === 'g') || // Water drowns Gun
            (you === 'g' && comp === 's')    // Gun shoots Snake
        ) {
            result = 'win';
            if (you === 's') detailMsg = "Your Snake drank Computer's Water! 🐍🚰";
            else if (you === 'w') detailMsg = "Your Water rusted Computer's Gun! 🌊🔫";
            else if (you === 'g') detailMsg = "Your Gun shot Computer's Snake! 🔫🐍";

            state.userScore++;
            state.currentStreak++;
            if (state.currentStreak > state.bestStreak) {
                state.bestStreak = state.currentStreak;
            }
            playSound('win');
            triggerConfetti();
        } else {
            result = 'loss';
            if (comp === 's') detailMsg = "Computer's Snake drank Your Water! 🐍🌊";
            else if (comp === 'w') detailMsg = "Computer's Water rusted Your Gun! 🌊🔫";
            else if (comp === 'g') detailMsg = "Computer's Gun shot Your Snake! 🔫🐍";

            state.compScore++;
            state.currentStreak = 0;
            playSound('loss');
        }

        state.totalRounds++;

        // Status Banner Update
        if (result === 'win') {
            statusBanner.textContent = '🎉 Victory!';
            statusBanner.className = 'status-banner win';
            userBattleCard.classList.add('winner');
        } else if (result === 'loss') {
            statusBanner.textContent = '💀 Defeat!';
            statusBanner.className = 'status-banner loss';
            compBattleCard.classList.add('winner');
        } else {
            statusBanner.textContent = '🤝 Draw!';
            statusBanner.className = 'status-banner tie';
        }
        matchDetail.textContent = detailMsg;

        // Save round into history
        state.history.unshift({
            round: state.totalRounds,
            user: you,
            comp: comp,
            outcome: result,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
        });

        saveState();
        updateScoreboardUI();
        renderHistoryUI();
        checkSeriesCompletion();
    }

    // --- Series Mode Logic (Bo3 / Bo5) ---
    function checkSeriesCompletion() {
        if (state.gameMode === 'endless') return;

        const targetWins = state.gameMode === 'bo3' ? 2 : 3;

        if (state.userScore >= targetWins) {
            state.seriesOver = true;
            statusBanner.textContent = '🏆 CHAMPION! You won the match!';
            statusBanner.className = 'status-banner win';
            triggerConfetti();
            seriesText.textContent = `Match Series Won! (${state.userScore} - ${state.compScore})`;
        } else if (state.compScore >= targetWins) {
            state.seriesOver = true;
            statusBanner.textContent = '💥 MATCH LOST! AI won the series.';
            statusBanner.className = 'status-banner loss';
            seriesText.textContent = `Match Series Lost! (${state.userScore} - ${state.compScore})`;
        }
    }

    function resetSeriesState() {
        state.userScore = 0;
        state.compScore = 0;
        state.ties = 0;
        state.currentStreak = 0;
        state.seriesOver = false;

        if (state.gameMode === 'endless') {
            seriesBanner.classList.add('hidden');
        } else {
            seriesBanner.classList.remove('hidden');
            const target = state.gameMode === 'bo3' ? 2 : 3;
            seriesText.textContent = `Best of ${state.gameMode === 'bo3' ? 3 : 5}: First to ${target} wins!`;
        }

        saveState();
        updateScoreboardUI();
        resetArenaUI();
    }

    // --- UI Update Helpers ---
    function updateScoreboardUI() {
        userScoreEl.textContent = state.userScore;
        compScoreEl.textContent = state.compScore;
        tiesCountEl.textContent = `Draws: ${state.ties}`;
        playerStreakEl.textContent = `Streak: ${state.currentStreak}`;
        bestStreakEl.textContent = `Best: ${state.bestStreak}`;
        totalRoundsCountEl.textContent = `Total Rounds: ${state.totalRounds}`;
    }

    function renderHistoryUI() {
        if (state.history.length === 0) {
            historyListEl.innerHTML = '<div class="empty-history">No rounds played yet. Make your first move!</div>';
            return;
        }

        historyListEl.innerHTML = state.history.slice(0, 15).map(item => `
            <div class="history-item">
                <span class="history-round">#${item.round}</span>
                <div class="history-moves">
                    <span>You: ${CHOICE_MAP[item.user].emoji} ${CHOICE_MAP[item.user].name}</span>
                    <span>vs</span>
                    <span>AI: ${CHOICE_MAP[item.comp].emoji} ${CHOICE_MAP[item.comp].name}</span>
                </div>
                <span class="history-outcome ${item.outcome}">${item.outcome.toUpperCase()}</span>
            </div>
        `).join('');
    }

    function resetArenaUI() {
        userDisplay.innerHTML = '<span class="placeholder-icon">❓</span>';
        userChoiceName.textContent = 'Choose your move';
        userBattleCard.className = 'battle-card';

        compDisplay.innerHTML = '<span class="placeholder-icon">🤖</span>';
        compChoiceName.textContent = 'Waiting...';
        compBattleCard.className = 'battle-card';

        statusBanner.className = 'status-banner';
        statusBanner.textContent = 'Ready to Clash!';
        matchDetail.textContent = 'Select Snake, Water, or Gun below';
    }

    // --- Canvas Floating Background Particles ---
    const bgCanvas = document.getElementById('bg-canvas');
    const bgCtx = bgCanvas.getContext('2d');
    let particles = [];

    function resizeBgCanvas() {
        bgCanvas.width = window.innerWidth;
        bgCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeBgCanvas);
    resizeBgCanvas();

    class Particle {
        constructor() {
            this.x = Math.random() * bgCanvas.width;
            this.y = Math.random() * bgCanvas.height;
            this.size = Math.random() * 3 + 1;
            this.speedX = Math.random() * 0.6 - 0.3;
            this.speedY = Math.random() * 0.6 - 0.3;
            this.color = ['#10b981', '#06b6d4', '#8b5cf6'][Math.floor(Math.random() * 3)];
            this.opacity = Math.random() * 0.4 + 0.1;
        }
        update() {
            this.x += this.speedX;
            this.y += this.speedY;
            if (this.x < 0) this.x = bgCanvas.width;
            if (this.x > bgCanvas.width) this.x = 0;
            if (this.y < 0) this.y = bgCanvas.height;
            if (this.y > bgCanvas.height) this.y = 0;
        }
        draw() {
            bgCtx.save();
            bgCtx.globalAlpha = this.opacity;
            bgCtx.fillStyle = this.color;
            bgCtx.beginPath();
            bgCtx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
            bgCtx.fill();
            bgCtx.restore();
        }
    }

    for (let i = 0; i < 45; i++) {
        particles.push(new Particle());
    }

    function animateBg() {
        bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
        particles.forEach(p => {
            p.update();
            p.draw();
        });
        requestAnimationFrame(animateBg);
    }
    animateBg();

    // --- Victory Canvas Confetti Engine ---
    const confettiCanvas = document.getElementById('confetti-canvas');
    const confettiCtx = confettiCanvas.getContext('2d');
    let confettiParticles = [];

    function resizeConfettiCanvas() {
        confettiCanvas.width = window.innerWidth;
        confettiCanvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resizeConfettiCanvas);
    resizeConfettiCanvas();

    class ConfettiPiece {
        constructor() {
            this.x = confettiCanvas.width / 2;
            this.y = confettiCanvas.height / 2;
            this.size = Math.random() * 8 + 4;
            this.color = ['#10b981', '#06b6d4', '#8b5cf6', '#f59e0b', '#ec4899', '#3b82f6'][Math.floor(Math.random() * 6)];
            this.vx = (Math.random() - 0.5) * 14;
            this.vy = (Math.random() - 0.7) * 16;
            this.gravity = 0.3;
            this.opacity = 1;
            this.rotation = Math.random() * 360;
            this.rotationSpeed = (Math.random() - 0.5) * 10;
        }
        update() {
            this.x += this.vx;
            this.y += this.vy;
            this.vy += this.gravity;
            this.opacity -= 0.015;
            this.rotation += this.rotationSpeed;
        }
        draw() {
            confettiCtx.save();
            confettiCtx.globalAlpha = Math.max(0, this.opacity);
            confettiCtx.translate(this.x, this.y);
            confettiCtx.rotate((this.rotation * Math.PI) / 180);
            confettiCtx.fillStyle = this.color;
            confettiCtx.fillRect(-this.size / 2, -this.size / 2, this.size, this.size);
            confettiCtx.restore();
        }
    }

    function triggerConfetti() {
        confettiParticles = [];
        for (let i = 0; i < 70; i++) {
            confettiParticles.push(new ConfettiPiece());
        }
        animateConfetti();
    }

    function animateConfetti() {
        confettiCtx.clearRect(0, 0, confettiCanvas.width, confettiCanvas.height);
        confettiParticles = confettiParticles.filter(p => p.opacity > 0);
        confettiParticles.forEach(p => {
            p.update();
            p.draw();
        });
        if (confettiParticles.length > 0) {
            requestAnimationFrame(animateConfetti);
        }
    }
});
