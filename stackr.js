// Stackr - Falling Block Puzzle Game
// Built with Odin workflow system

const COLS = 10;
const ROWS = 20;
let BLOCK_SIZE = 30;

// Base Tetromino shapes (always available)
const BASE_SHAPES = {
    I: { shape: [[1,1,1,1]], color: '#00d4ff' },
    O: { shape: [[1,1],[1,1]], color: '#ffd000' },
    T: { shape: [[0,1,0],[1,1,1]], color: '#b24bf3' },
    S: { shape: [[0,1,1],[1,1,0]], color: '#00e676' },
    Z: { shape: [[1,1,0],[0,1,1]], color: '#ff5252' },
    J: { shape: [[1,0,0],[1,1,1]], color: '#536dfe' },
    L: { shape: [[0,0,1],[1,1,1]], color: '#ff9100' }
};

// Bonus shapes unlocked at higher levels
const BONUS_SHAPES = {
    // Level 5+: Big L (4 blocks)
    B: { shape: [[1,0],[1,0],[1,1]], color: '#ff69b4', unlocksAt: 5 },
    // Level 10+: Short I (3 blocks)
    R: { shape: [[1,1,1]], color: '#00ffaa', unlocksAt: 10 },
};

// Background themes - 8 Orion-branded CSS themes (sequential progression)
const THEMES = [
    { name: 'Void', className: 'theme-0' },      // Lvl 1-5: Deep midnight blue
    { name: 'Nebula', className: 'theme-1' },    // Lvl 6-10: Purple/pink
    { name: 'Cyber', className: 'theme-2' },     // Lvl 11-15: Teal/green
    { name: 'RedGiant', className: 'theme-3' },  // Lvl 16-20: Orange/red
    { name: 'DeepSea', className: 'theme-4' },   // Lvl 21-25: Bioluminescent blue
    { name: 'Synthwave', className: 'theme-5' }, // Lvl 26-30: Violet/yellow
    { name: 'Monochrome', className: 'theme-6' },// Lvl 31-35: Black/white
    { name: 'Supernova', className: 'theme-7' }, // Lvl 36-40: Gold/white
];

// Milestones
const LEVEL_MILESTONES = [5, 10, 15, 20, 25, 30, 40, 50];
const SCORE_MILESTONES = [10000, 25000, 50000, 100000, 250000, 500000, 1000000];

const MILESTONE_TITLES = {
    5: { title: 'Warming Up!', subtitle: 'Level 5 reached' },
    10: { title: 'Getting Serious!', subtitle: 'Level 10 reached' },
    15: { title: 'Block Master!', subtitle: 'Level 15 reached' },
    20: { title: 'Unstoppable!', subtitle: 'Level 20 reached' },
    25: { title: 'Legend!', subtitle: 'Level 25 reached' },
    30: { title: 'Mythical!', subtitle: 'Level 30 reached' },
    40: { title: 'Godlike!', subtitle: 'Level 40 reached' },
    50: { title: 'IMMORTAL!', subtitle: 'Level 50 reached' },
    10000: { title: '10K Club!', subtitle: '10,000 points scored' },
    25000: { title: 'Score Hunter!', subtitle: '25,000 points scored' },
    50000: { title: 'Half Century!', subtitle: '50,000 points scored' },
    100000: { title: 'Centurion!', subtitle: '100,000 points scored' },
    250000: { title: 'Quarter Million!', subtitle: '250,000 points scored' },
    500000: { title: 'Elite Stacker!', subtitle: '500,000 points scored' },
    1000000: { title: 'MILLIONAIRE!', subtitle: '1,000,000 points scored' },
};

// Confetti system
class Confetti {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.particles = [];
        this.running = false;
    }

    launch(intensity = 100) {
        const colors = ['#ff6b6b', '#4ecdc4', '#ffd000', '#ff9100', '#b24bf3', '#00e676', '#536dfe', '#00d4ff'];

        for (let i = 0; i < intensity; i++) {
            this.particles.push({
                x: Math.random() * this.canvas.width,
                y: -20 - Math.random() * 100,
                w: 8 + Math.random() * 8,
                h: 6 + Math.random() * 6,
                color: colors[Math.floor(Math.random() * colors.length)],
                vx: (Math.random() - 0.5) * 8,
                vy: 2 + Math.random() * 4,
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 15,
                opacity: 1
            });
        }

        if (!this.running) {
            this.running = true;
            this.animate();
        }
    }

    animate() {
        if (this.particles.length === 0) {
            this.running = false;
            return;
        }

        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

        this.particles = this.particles.filter(p => {
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.15; // gravity
            p.rotation += p.rotationSpeed;
            p.opacity -= 0.008;

            if (p.opacity <= 0 || p.y > this.canvas.height + 50) {
                return false;
            }

            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.rotate(p.rotation * Math.PI / 180);
            this.ctx.globalAlpha = p.opacity;
            this.ctx.fillStyle = p.color;
            this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
            this.ctx.restore();

            return true;
        });

        requestAnimationFrame(() => this.animate());
    }
}

// Swipe detection
class SwipeDetector {
    constructor(element, callbacks) {
        this.element = element;
        this.callbacks = callbacks;
        this.startX = 0;
        this.startY = 0;
        this.startTime = 0;
        this.threshold = 30;
        this.timeout = 300;

        element.addEventListener('touchstart', (e) => this.onStart(e), { passive: true });
        element.addEventListener('touchend', (e) => this.onEnd(e), { passive: true });
    }

    onStart(e) {
        const touch = e.touches[0];
        this.startX = touch.clientX;
        this.startY = touch.clientY;
        this.startTime = Date.now();
    }

    onEnd(e) {
        const elapsed = Date.now() - this.startTime;
        if (elapsed > this.timeout) return;

        const touch = e.changedTouches[0];
        const dx = touch.clientX - this.startX;
        const dy = touch.clientY - this.startY;
        const absDx = Math.abs(dx);
        const absDy = Math.abs(dy);

        if (absDx < this.threshold && absDy < this.threshold) {
            this.callbacks.tap?.();
        } else if (absDx > absDy && absDx > this.threshold) {
            dx > 0 ? this.callbacks.right?.() : this.callbacks.left?.();
        } else if (absDy > this.threshold) {
            dy > 0 ? this.callbacks.down?.() : this.callbacks.up?.();
        }
    }
}

class BagRandomizer {
    constructor() {
        this.bag = [];
        this.level = 1;
    }

    setLevel(level) {
        this.level = level;
    }

    getAvailableShapes() {
        const shapes = { ...BASE_SHAPES };
        for (const [key, shape] of Object.entries(BONUS_SHAPES)) {
            if (this.level >= shape.unlocksAt) {
                shapes[key] = shape;
            }
        }
        return shapes;
    }

    // Better random using crypto API when available
    getRandomInt(max) {
        if (window.crypto && window.crypto.getRandomValues) {
            const array = new Uint32Array(1);
            window.crypto.getRandomValues(array);
            return array[0] % max;
        }
        return Math.floor(Math.random() * max);
    }

    shuffle(array) {
        // Fisher-Yates with crypto random
        for (let i = array.length - 1; i > 0; i--) {
            const j = this.getRandomInt(i + 1);
            [array[i], array[j]] = [array[j], array[i]];
        }
        return array;
    }

    next() {
        if (this.bag.length === 0) {
            this.bag = Object.keys(this.getAvailableShapes());
            this.shuffle(this.bag);
        }
        // Pick from random position instead of always end
        const idx = this.getRandomInt(this.bag.length);
        const piece = this.bag[idx];
        this.bag.splice(idx, 1);
        return piece;
    }

    reset() {
        this.bag = [];
        this.level = 1;
    }
}

// localStorage keys
const STORAGE_KEYS = {
    name: 'stackr_name',
    highScore: 'stackr_highScore',
    highLevel: 'stackr_highLevel',
    totalGames: 'stackr_totalGames',
    badges: 'stackr_badges'
};

const API_BASE = 'https://orionforge.dev';

class Stackr {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');

        // Create confetti canvas
        this.confettiCanvas = document.createElement('canvas');
        this.confettiCanvas.id = 'confettiCanvas';
        this.confettiCanvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:1000;';
        document.body.appendChild(this.confettiCanvas);
        this.confetti = new Confetti(this.confettiCanvas);

        this.board = this.createBoard();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = true;
        this.gameStarted = false;
        this.dropInterval = 1000;
        this.lastDrop = 0;
        this.gameStartTime = 0;

        this.currentPiece = null;
        this.nextPiece = null;
        this.randomizer = new BagRandomizer();

        this.currentTheme = THEMES[0];
        this.themeIndex = 0;

        this.achievedMilestones = new Set();
        this.lastScoreMilestone = 0;

        // Load saved data
        this.playerName = localStorage.getItem(STORAGE_KEYS.name) || '';
        this.highScore = parseInt(localStorage.getItem(STORAGE_KEYS.highScore)) || 0;
        this.highLevel = parseInt(localStorage.getItem(STORAGE_KEYS.highLevel)) || 0;
        this.totalGames = parseInt(localStorage.getItem(STORAGE_KEYS.totalGames)) || 0;
        this.earnedBadges = JSON.parse(localStorage.getItem(STORAGE_KEYS.badges) || '[]');

        this.init();
    }

    shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    createBoard() {
        return Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
    }

    init() {
        this.resizeConfetti();
        this.resize();
        this.setupControls();
        this.showStartScreen();
        this.gameLoop();

        window.addEventListener('resize', () => {
            this.resize();
            this.resizeConfetti();
        });
    }

    resizeConfetti() {
        this.confettiCanvas.width = window.innerWidth;
        this.confettiCanvas.height = window.innerHeight;
    }

    resize() {
        const wrapper = document.querySelector('.canvas-wrapper');
        if (!wrapper) return;

        const wrapperRect = wrapper.getBoundingClientRect();
        const availableWidth = wrapperRect.width - 6;
        const availableHeight = wrapperRect.height - 6;

        const blockFromWidth = Math.floor(availableWidth / COLS);
        const blockFromHeight = Math.floor(availableHeight / ROWS);
        BLOCK_SIZE = Math.min(blockFromWidth, blockFromHeight, 40);
        BLOCK_SIZE = Math.max(BLOCK_SIZE, 12);

        this.canvas.width = COLS * BLOCK_SIZE;
        this.canvas.height = ROWS * BLOCK_SIZE;

        this.draw();
    }

    applyTheme(theme) {
        this.currentTheme = theme;
        // Remove all theme classes
        document.body.classList.remove('theme-0','theme-1','theme-2','theme-3','theme-4','theme-5','theme-6','theme-7');
        // Add new theme class
        document.body.classList.add(theme.className);
    }

    checkLevelTheme() {
        // Change theme every 5 levels, sequential progression (wraps after 8)
        const themeIndex = Math.floor((this.level - 1) / 5) % THEMES.length;
        if (themeIndex !== this.themeIndex) {
            this.themeIndex = themeIndex;
            this.applyTheme(THEMES[themeIndex]);
        }
    }

    showStartScreen() {
        document.getElementById('startHighScore').textContent = this.highScore.toLocaleString();
        document.getElementById('startGamesPlayed').textContent = this.totalGames;

        const nameInputs = [
            document.getElementById('playerName'),
            document.getElementById('quitPlayerName')
        ];
        nameInputs.forEach(input => {
            if (input) input.value = this.playerName;
        });

        document.getElementById('startScreen').classList.remove('hidden');
    }

    startGame() {
        document.getElementById('startScreen').classList.add('hidden');

        this.board = this.createBoard();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.gameStarted = true;
        this.dropInterval = 1000;
        this.currentPiece = null;
        this.nextPiece = null;
        this.randomizer.reset();
        this.gameStartTime = Date.now();

        this.achievedMilestones = new Set();
        this.lastScoreMilestone = 0;
        // Sequential themes starting from 0
        this.themeIndex = 0;
        this.applyTheme(THEMES[0]);

        this.updateDisplay();
        this.spawnPiece();
    }

    spawnPiece() {
        if (this.nextPiece) {
            this.currentPiece = this.nextPiece;
        } else {
            this.currentPiece = this.createPiece();
        }
        this.nextPiece = this.createPiece();

        this.currentPiece.x = Math.floor((COLS - this.currentPiece.shape[0].length) / 2);
        this.currentPiece.y = 0;

        if (this.collision()) {
            this.gameOver = true;
            this.showGameOver();
        }

        this.drawNextPiece();
    }

    createPiece() {
        const name = this.randomizer.next();
        const shapes = this.randomizer.getAvailableShapes();
        const { shape, color } = shapes[name];
        return {
            shape: shape.map(row => [...row]),
            color,
            x: 0,
            y: 0
        };
    }

    collision(offsetX = 0, offsetY = 0, shape = this.currentPiece?.shape) {
        if (!shape) return false;
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    const newX = this.currentPiece.x + x + offsetX;
                    const newY = this.currentPiece.y + y + offsetY;

                    if (newX < 0 || newX >= COLS || newY >= ROWS) return true;
                    if (newY >= 0 && this.board[newY][newX]) return true;
                }
            }
        }
        return false;
    }

    merge() {
        for (let y = 0; y < this.currentPiece.shape.length; y++) {
            for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                if (this.currentPiece.shape[y][x]) {
                    const boardY = this.currentPiece.y + y;
                    const boardX = this.currentPiece.x + x;
                    if (boardY >= 0) {
                        this.board[boardY][boardX] = this.currentPiece.color;
                    }
                }
            }
        }
    }

    clearLines() {
        let linesCleared = 0;

        for (let y = ROWS - 1; y >= 0; y--) {
            if (this.board[y].every(cell => cell !== 0)) {
                this.board.splice(y, 1);
                this.board.unshift(Array(COLS).fill(0));
                linesCleared++;
                y++;
            }
        }

        if (linesCleared > 0) {
            const oldScore = this.score;
            const points = [0, 100, 300, 500, 800][linesCleared] * this.level;
            this.score += points;
            this.lines += linesCleared;

            const oldLevel = this.level;
            const newLevel = Math.floor(this.lines / 10) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
                this.randomizer.setLevel(this.level);
                this.checkLevelMilestone(newLevel);
                this.checkLevelTheme();
            }

            this.checkScoreMilestone(oldScore, this.score);
            this.updateDisplay();
        }
    }

    checkLevelMilestone(level) {
        if (LEVEL_MILESTONES.includes(level) && !this.achievedMilestones.has(`L${level}`)) {
            this.achievedMilestones.add(`L${level}`);
            this.celebrate(level);
        }
    }

    checkScoreMilestone(oldScore, newScore) {
        for (const milestone of SCORE_MILESTONES) {
            if (oldScore < milestone && newScore >= milestone && !this.achievedMilestones.has(`S${milestone}`)) {
                this.achievedMilestones.add(`S${milestone}`);
                this.celebrate(milestone);
                break;
            }
        }
    }

    celebrate(milestone) {
        const data = MILESTONE_TITLES[milestone];
        if (!data) return;

        // Launch confetti
        this.confetti.launch(150);

        // Show achievement popup
        this.showAchievement(data.title, data.subtitle, milestone);

        // Save badge
        if (!this.earnedBadges.includes(milestone)) {
            this.earnedBadges.push(milestone);
            localStorage.setItem(STORAGE_KEYS.badges, JSON.stringify(this.earnedBadges));
        }
    }

    showAchievement(title, subtitle, milestone) {
        // Remove existing achievement if any
        const existing = document.getElementById('achievementPopup');
        if (existing) existing.remove();

        const popup = document.createElement('div');
        popup.id = 'achievementPopup';
        popup.innerHTML = `
            <div class="achievement-content">
                <div class="achievement-icon">${milestone >= 10000 ? '💰' : '⭐'}</div>
                <div class="achievement-text">
                    <div class="achievement-title">${title}</div>
                    <div class="achievement-subtitle">${subtitle}</div>
                </div>
                <button class="share-btn" onclick="game.shareBadge(${milestone})">Share</button>
            </div>
        `;
        document.body.appendChild(popup);

        // Animate in
        setTimeout(() => popup.classList.add('show'), 10);

        // Auto-remove after 4 seconds
        setTimeout(() => {
            popup.classList.remove('show');
            setTimeout(() => popup.remove(), 300);
        }, 4000);
    }

    async shareBadge(milestone) {
        const data = MILESTONE_TITLES[milestone];
        if (!data) return;

        // Pause game while sharing
        const wasPaused = this.paused;
        if (!wasPaused) this.paused = true;

        // Create badge canvas
        const badgeCanvas = document.createElement('canvas');
        badgeCanvas.width = 600;
        badgeCanvas.height = 400;
        const ctx = badgeCanvas.getContext('2d');

        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, 600, 400);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f0f1a');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 600, 400);

        // Border
        ctx.strokeStyle = '#4ecdc4';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, 580, 380);

        // Inner glow border
        ctx.strokeStyle = 'rgba(78, 205, 196, 0.3)';
        ctx.lineWidth = 8;
        ctx.strokeRect(20, 20, 560, 360);

        // Icon
        ctx.font = '80px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(milestone >= 10000 ? '💰' : '⭐', 300, 120);

        // Title
        ctx.font = 'bold 48px Arial';
        ctx.fillStyle = '#4ecdc4';
        ctx.fillText(data.title, 300, 200);

        // Subtitle
        ctx.font = '24px Arial';
        ctx.fillStyle = '#888';
        ctx.fillText(data.subtitle, 300, 250);

        // Player name
        ctx.font = 'bold 28px Arial';
        ctx.fillStyle = '#fff';
        ctx.fillText(this.playerName || 'Player', 300, 310);

        // Game branding
        ctx.font = 'bold 20px Arial';
        ctx.fillStyle = '#4ecdc4';
        ctx.fillText('STACKR', 300, 370);

        // Convert to blob and share/download
        badgeCanvas.toBlob(async (blob) => {
            const file = new File([blob], `stackr-badge-${milestone}.png`, { type: 'image/png' });

            // Try native share with image (works on mobile)
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        title: `Stackr - ${data.title}`,
                        text: `I just reached ${data.subtitle} in Stackr! 🎮`,
                        files: [file]
                    });
                } catch (err) {
                    // User cancelled or error - download as fallback
                    if (err.name !== 'AbortError') {
                        this.downloadBadge(badgeCanvas, milestone);
                    }
                }
            } else {
                // No share API - just download
                this.downloadBadge(badgeCanvas, milestone);
            }

            // Restore pause state
            if (!wasPaused) this.paused = false;
        });
    }

    downloadBadge(canvas, milestone) {
        const link = document.createElement('a');
        link.download = `stackr-badge-${milestone}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    async shareRank(rank, score) {
        // Create rank badge canvas
        const badgeCanvas = document.createElement('canvas');
        badgeCanvas.width = 600;
        badgeCanvas.height = 400;
        const ctx = badgeCanvas.getContext('2d');

        // Background gradient
        const gradient = ctx.createLinearGradient(0, 0, 600, 400);
        gradient.addColorStop(0, '#1a1a2e');
        gradient.addColorStop(0.5, '#16213e');
        gradient.addColorStop(1, '#0f0f1a');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, 600, 400);

        // Border
        ctx.strokeStyle = '#4ecdc4';
        ctx.lineWidth = 4;
        ctx.strokeRect(10, 10, 580, 380);

        // Rank medal
        const medalColors = { 1: '#ffd700', 2: '#c0c0c0', 3: '#cd7f32' };
        ctx.font = '80px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(rank <= 3 ? '🏆' : '🎮', 300, 100);

        // Rank
        ctx.font = 'bold 60px Arial';
        ctx.fillStyle = medalColors[rank] || '#4ecdc4';
        ctx.fillText(`#${rank}`, 300, 180);

        // Score
        ctx.font = 'bold 36px Arial';
        ctx.fillStyle = '#fff';
        ctx.fillText(`${score.toLocaleString()} points`, 300, 240);

        // Player name
        ctx.font = 'bold 28px Arial';
        ctx.fillStyle = '#aaa';
        ctx.fillText(this.playerName || 'Player', 300, 310);

        // Game branding
        ctx.font = 'bold 20px Arial';
        ctx.fillStyle = '#4ecdc4';
        ctx.fillText('STACKR LEADERBOARD', 300, 370);

        // Convert to blob and share/download
        badgeCanvas.toBlob(async (blob) => {
            const file = new File([blob], `stackr-rank-${rank}.png`, { type: 'image/png' });

            // Try native share with image (works on mobile)
            if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
                try {
                    await navigator.share({
                        title: `Stackr - Rank #${rank}`,
                        text: `I'm ranked #${rank} with ${score.toLocaleString()} points in Stackr! 🎮`,
                        files: [file]
                    });
                } catch (err) {
                    if (err.name !== 'AbortError') {
                        this.downloadRankBadge(badgeCanvas, rank);
                    }
                }
            } else {
                this.downloadRankBadge(badgeCanvas, rank);
            }
        });
    }

    downloadRankBadge(canvas, rank) {
        const link = document.createElement('a');
        link.download = `stackr-rank-${rank}.png`;
        link.href = canvas.toDataURL('image/png');
        link.click();
    }

    moveLeft() {
        if (!this.collision(-1, 0)) this.currentPiece.x--;
    }

    moveRight() {
        if (!this.collision(1, 0)) this.currentPiece.x++;
    }

    moveDown() {
        if (!this.collision(0, 1)) {
            this.currentPiece.y++;
            return true;
        }
        return false;
    }

    hardDrop() {
        while (this.moveDown()) {}
        this.lockPiece();
    }

    rotate() {
        const shape = this.currentPiece.shape;
        const rows = shape.length;
        const cols = shape[0].length;

        const rotated = [];
        for (let x = 0; x < cols; x++) {
            rotated[x] = [];
            for (let y = rows - 1; y >= 0; y--) {
                rotated[x].push(shape[y][x]);
            }
        }

        const kicks = [0, -1, 1, -2, 2];
        for (const kick of kicks) {
            if (!this.collision(kick, 0, rotated)) {
                this.currentPiece.shape = rotated;
                this.currentPiece.x += kick;
                return;
            }
        }
    }

    lockPiece() {
        this.merge();
        this.clearLines();
        this.spawnPiece();
    }

    draw() {
        this.ctx.fillStyle = '#0f0f1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid with theme color
        this.ctx.strokeStyle = this.currentTheme.grid;
        this.ctx.lineWidth = 0.5;
        for (let x = 0; x <= COLS; x++) {
            this.ctx.beginPath();
            this.ctx.moveTo(x * BLOCK_SIZE, 0);
            this.ctx.lineTo(x * BLOCK_SIZE, ROWS * BLOCK_SIZE);
            this.ctx.stroke();
        }
        for (let y = 0; y <= ROWS; y++) {
            this.ctx.beginPath();
            this.ctx.moveTo(0, y * BLOCK_SIZE);
            this.ctx.lineTo(COLS * BLOCK_SIZE, y * BLOCK_SIZE);
            this.ctx.stroke();
        }

        // Draw board
        for (let y = 0; y < ROWS; y++) {
            for (let x = 0; x < COLS; x++) {
                if (this.board[y][x]) {
                    this.drawBlock(x, y, this.board[y][x]);
                }
            }
        }

        // Draw ghost and current piece
        if (this.currentPiece && this.gameStarted && !this.gameOver) {
            let ghostY = this.currentPiece.y;
            while (!this.collision(0, ghostY - this.currentPiece.y + 1)) {
                ghostY++;
            }

            this.ctx.globalAlpha = 0.25;
            for (let y = 0; y < this.currentPiece.shape.length; y++) {
                for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                    if (this.currentPiece.shape[y][x]) {
                        this.drawBlock(this.currentPiece.x + x, ghostY + y, this.currentPiece.color);
                    }
                }
            }
            this.ctx.globalAlpha = 1;

            for (let y = 0; y < this.currentPiece.shape.length; y++) {
                for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                    if (this.currentPiece.shape[y][x]) {
                        this.drawBlock(this.currentPiece.x + x, this.currentPiece.y + y, this.currentPiece.color);
                    }
                }
            }
        }
    }

    drawBlock(x, y, color) {
        const padding = 1;
        const px = x * BLOCK_SIZE + padding;
        const py = y * BLOCK_SIZE + padding;
        const size = BLOCK_SIZE - padding * 2;

        const gradient = this.ctx.createLinearGradient(px, py, px + size, py + size);
        gradient.addColorStop(0, this.lightenColor(color, 30));
        gradient.addColorStop(0.5, color);
        gradient.addColorStop(1, this.darkenColor(color, 30));

        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(px, py, size, size);

        const innerPad = Math.max(2, size * 0.12);

        this.ctx.fillStyle = 'rgba(255,255,255,0.35)';
        this.ctx.fillRect(px + innerPad, py + innerPad, size - innerPad * 2, 2);
        this.ctx.fillRect(px + innerPad, py + innerPad, 2, size - innerPad * 2);

        this.ctx.fillStyle = 'rgba(0,0,0,0.25)';
        this.ctx.fillRect(px + innerPad, py + size - innerPad - 2, size - innerPad * 2, 2);
        this.ctx.fillRect(px + size - innerPad - 2, py + innerPad, 2, size - innerPad * 2);

        this.ctx.strokeStyle = this.darkenColor(color, 50);
        this.ctx.lineWidth = 1;
        this.ctx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
    }

    lightenColor(color, percent) {
        const num = parseInt(color.slice(1), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.min(255, (num >> 16) + amt);
        const G = Math.min(255, ((num >> 8) & 0x00FF) + amt);
        const B = Math.min(255, (num & 0x0000FF) + amt);
        return `#${(1 << 24 | R << 16 | G << 8 | B).toString(16).slice(1)}`;
    }

    darkenColor(color, percent) {
        const num = parseInt(color.slice(1), 16);
        const amt = Math.round(2.55 * percent);
        const R = Math.max(0, (num >> 16) - amt);
        const G = Math.max(0, ((num >> 8) & 0x00FF) - amt);
        const B = Math.max(0, (num & 0x0000FF) - amt);
        return `#${(1 << 24 | R << 16 | G << 8 | B).toString(16).slice(1)}`;
    }

    drawNextPiece() {
        this.nextCtx.fillStyle = '#0f0f1a';
        this.nextCtx.fillRect(0, 0, 100, 100);

        if (!this.nextPiece) return;

        const shape = this.nextPiece.shape;
        const blockSize = 18;
        const offsetX = (100 - shape[0].length * blockSize) / 2;
        const offsetY = (100 - shape.length * blockSize) / 2;

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    this.drawNextBlock(offsetX + x * blockSize, offsetY + y * blockSize, blockSize, this.nextPiece.color);
                }
            }
        }
    }

    drawNextBlock(px, py, size, color) {
        const padding = 1;
        px += padding;
        py += padding;
        size -= padding * 2;

        const gradient = this.nextCtx.createLinearGradient(px, py, px + size, py + size);
        gradient.addColorStop(0, this.lightenColor(color, 30));
        gradient.addColorStop(0.5, color);
        gradient.addColorStop(1, this.darkenColor(color, 30));

        this.nextCtx.fillStyle = gradient;
        this.nextCtx.fillRect(px, py, size, size);

        this.nextCtx.fillStyle = 'rgba(255,255,255,0.35)';
        this.nextCtx.fillRect(px + 2, py + 2, size - 4, 2);

        this.nextCtx.strokeStyle = this.darkenColor(color, 50);
        this.nextCtx.lineWidth = 1;
        this.nextCtx.strokeRect(px + 0.5, py + 0.5, size - 1, size - 1);
    }

    updateDisplay() {
        document.getElementById('score').textContent = this.score.toLocaleString();
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }

    showQuitConfirm() {
        this.paused = true;
        // Hide other overlays first
        document.getElementById('pausedOverlay').classList.add('hidden');
        document.getElementById('gameMenu').classList.add('hidden');
        document.getElementById('quitScore').textContent = this.score.toLocaleString();
        document.getElementById('quitPlayerName').value = this.playerName;
        document.getElementById('quitConfirm').classList.remove('hidden');
    }

    hideQuitConfirm() {
        document.getElementById('quitConfirm').classList.add('hidden');
        this.paused = false;
    }

    pause() {
        if (!this.gameStarted || this.gameOver) return;
        this.paused = true;
        document.getElementById('pausedScore').textContent = this.score.toLocaleString();
        document.getElementById('pausedOverlay').classList.remove('hidden');
    }

    resume() {
        document.getElementById('pausedOverlay').classList.add('hidden');
        document.getElementById('gameMenu').classList.add('hidden');
        this.paused = false;
    }

    togglePause() {
        if (this.paused) {
            this.resume();
        } else {
            this.pause();
        }
    }

    showGameMenu() {
        this.paused = true;
        document.getElementById('gameMenu').classList.remove('hidden');
    }

    hideGameMenu() {
        document.getElementById('gameMenu').classList.add('hidden');
        this.paused = false;
    }

    async quitAndSave() {
        const nameInput = document.getElementById('quitPlayerName');
        const name = nameInput.value.trim();

        if (!name) {
            nameInput.focus();
            nameInput.style.borderColor = '#ff6b6b';
            setTimeout(() => nameInput.style.borderColor = '', 1000);
            return;
        }

        this.playerName = name;
        localStorage.setItem(STORAGE_KEYS.name, name);

        this.gameDuration = Math.floor((Date.now() - this.gameStartTime) / 1000);

        if (this.gameDuration >= 30 && this.score > 0) {
            await this.submitToServer({
                name, score: this.score, level: this.level, lines: this.lines, duration: this.gameDuration
            });
        }

        this.quitToMenu();
    }

    quitWithoutSave() {
        this.quitToMenu();
    }

    quitToMenu() {
        document.getElementById('quitConfirm').classList.add('hidden');
        this.gameOver = true;
        this.gameStarted = false;
        this.paused = true;

        this.totalGames++;
        localStorage.setItem(STORAGE_KEYS.totalGames, this.totalGames);

        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem(STORAGE_KEYS.highScore, this.highScore);
        }
        if (this.level > this.highLevel) {
            this.highLevel = this.level;
            localStorage.setItem(STORAGE_KEYS.highLevel, this.highLevel);
        }

        // Reset theme
        this.applyTheme(THEMES[0]);
        this.showStartScreen();
    }

    showGameOver() {
        this.gameDuration = Math.floor((Date.now() - this.gameStartTime) / 1000);

        this.totalGames++;
        localStorage.setItem(STORAGE_KEYS.totalGames, this.totalGames);

        const isNewHighScore = this.score > this.highScore;
        if (isNewHighScore) {
            this.highScore = this.score;
            localStorage.setItem(STORAGE_KEYS.highScore, this.highScore);
            this.confetti.launch(200);
        }

        if (this.level > this.highLevel) {
            this.highLevel = this.level;
            localStorage.setItem(STORAGE_KEYS.highLevel, this.highLevel);
        }

        document.getElementById('finalScore').textContent = this.score.toLocaleString();
        document.getElementById('finalLevel').textContent = this.level;
        document.getElementById('finalLines').textContent = this.lines;

        const banner = document.getElementById('newHighScore');
        if (isNewHighScore && this.score > 0) {
            banner.classList.remove('hidden');
        } else {
            banner.classList.add('hidden');
        }

        document.getElementById('playerName').value = this.playerName;
        document.getElementById('gameOver').classList.remove('hidden');
    }

    submitScore() {
        const nameInput = document.getElementById('playerName');
        const name = nameInput.value.trim();

        if (!name) {
            nameInput.focus();
            nameInput.style.borderColor = '#ff6b6b';
            setTimeout(() => nameInput.style.borderColor = '', 1000);
            return;
        }

        this.playerName = name;
        localStorage.setItem(STORAGE_KEYS.name, name);

        if (API_BASE) {
            this.submitToServer({
                name, score: this.score, level: this.level, lines: this.lines, duration: this.gameDuration
            });
        } else {
            this.showSubmitSuccess(null);
        }
    }

    async submitToServer(submission) {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.disabled = true;
            submitBtn.textContent = 'Submitting...';
        }

        try {
            const response = await fetch(`${API_BASE}/stackr/scores`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(submission)
            });

            const data = await response.json();
            if (data.success) {
                this.showSubmitSuccess(data.rank);
            } else {
                this.showSubmitError(data.message || 'Failed');
            }
        } catch (error) {
            this.showSubmitError('Network error');
        } finally {
            if (submitBtn) {
                submitBtn.disabled = false;
                submitBtn.textContent = 'Submit Score';
            }
        }
    }

    showSubmitSuccess(rank) {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.textContent = rank ? `Submitted! #${rank}` : 'Saved!';
            submitBtn.disabled = true;
            submitBtn.classList.remove('primary');
            submitBtn.style.background = '#2a5a4a';
        }
    }

    showSubmitError(message) {
        const submitBtn = document.getElementById('submitBtn');
        if (submitBtn) {
            submitBtn.textContent = message;
            setTimeout(() => submitBtn.textContent = 'Submit Score', 2000);
        }
    }

    showLeaderboard() {
        document.getElementById('leaderboard').classList.remove('hidden');
        this.loadLeaderboard('all_time');
    }

    hideLeaderboard() {
        document.getElementById('leaderboard').classList.add('hidden');
    }

    async loadLeaderboard(period) {
        const list = document.getElementById('leaderboardList');
        list.innerHTML = '<p class="loading">Loading...</p>';

        document.getElementById('allTimeBtn').classList.toggle('active', period === 'all_time');
        document.getElementById('weeklyBtn').classList.toggle('active', period === 'week');

        if (!API_BASE) {
            list.innerHTML = `<div class="no-scores"><p>Leaderboard not available</p></div>`;
            return;
        }

        try {
            const url = period === 'week' ? `${API_BASE}/stackr/leaderboard?period=week` : `${API_BASE}/stackr/leaderboard`;
            const response = await fetch(url);
            const data = await response.json();

            if (data.scores?.length > 0) {
                list.innerHTML = data.scores.map((entry, i) => {
                    const rankClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : '';
                    const isMe = entry.name === this.playerName;
                    return `
                        <div class="leaderboard-entry ${isMe ? 'highlight' : ''}">
                            <span class="rank ${rankClass}">${entry.rank}</span>
                            <span class="entry-name">${this.escapeHtml(entry.name)}</span>
                            <span class="entry-score">${entry.score.toLocaleString()}</span>
                            ${isMe ? `<button class="share-rank-btn" onclick="game.shareRank(${entry.rank}, ${entry.score})">📤</button>` : ''}
                        </div>
                    `;
                }).join('');
            } else {
                list.innerHTML = '<div class="no-scores">No scores yet!</div>';
            }
        } catch (error) {
            list.innerHTML = '<div class="no-scores">Failed to load</div>';
        }
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    restart() {
        document.getElementById('gameOver').classList.add('hidden');
        document.getElementById('leaderboard').classList.add('hidden');

        const submitBtn = document.getElementById('submitBtn');
        submitBtn.textContent = 'Submit Score';
        submitBtn.disabled = false;
        submitBtn.classList.add('primary');
        submitBtn.style.background = '';

        this.startGame();
    }

    setupControls() {
        document.addEventListener('keydown', (e) => {
            if (!this.gameStarted || this.gameOver || this.paused) return;

            switch (e.key) {
                case 'ArrowLeft': this.moveLeft(); break;
                case 'ArrowRight': this.moveRight(); break;
                case 'ArrowDown': this.moveDown(); break;
                case 'ArrowUp': this.rotate(); break;
                case ' ': this.hardDrop(); break;
                case 'Escape': this.showQuitConfirm(); break;
            }
        });

        // Touch controls
        document.getElementById('leftBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver && !this.paused) this.moveLeft();
        });
        document.getElementById('rightBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver && !this.paused) this.moveRight();
        });
        document.getElementById('downBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver && !this.paused) this.moveDown();
        });
        document.getElementById('rotateBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver && !this.paused) this.rotate();
        });
        document.getElementById('dropBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver && !this.paused) this.hardDrop();
        });

        // Menu button
        document.getElementById('menuBtn').addEventListener('click', () => {
            if (this.gameStarted && !this.gameOver) this.showGameMenu();
        });

        // Double-tap on canvas to pause
        let lastTap = 0;
        this.canvas.addEventListener('touchend', (e) => {
            const now = Date.now();
            if (now - lastTap < 300) {
                // Double tap detected
                if (this.gameStarted && !this.gameOver) {
                    e.preventDefault();
                    this.togglePause();
                }
            }
            lastTap = now;
        }, { passive: false });

        // Start screen
        document.getElementById('startBtn').addEventListener('click', () => this.startGame());
        document.getElementById('startLeaderboardBtn').addEventListener('click', () => this.showLeaderboard());

        // Paused overlay
        document.getElementById('resumeBtn').addEventListener('click', () => this.resume());
        document.getElementById('pausedQuitBtn').addEventListener('click', () => this.showQuitConfirm());

        // Game menu
        document.getElementById('menuResumeBtn').addEventListener('click', () => this.hideGameMenu());
        document.getElementById('menuQuitBtn').addEventListener('click', () => this.showQuitConfirm());

        // Quit confirmation
        document.getElementById('quitSaveBtn').addEventListener('click', () => this.quitAndSave());
        document.getElementById('quitNoSaveBtn').addEventListener('click', () => this.quitWithoutSave());
        document.getElementById('quitCancelBtn').addEventListener('click', () => this.hideQuitConfirm());

        // Auto-pause when switching tabs/apps
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.gameStarted && !this.gameOver && !this.paused) {
                this.pause();
            }
        });

        // Game over
        document.getElementById('submitBtn').addEventListener('click', () => this.submitScore());
        document.getElementById('restartBtn').addEventListener('click', () => this.restart());
        document.getElementById('leaderboardBtn').addEventListener('click', () => this.showLeaderboard());

        // Leaderboard
        document.getElementById('closeLeaderboardBtn').addEventListener('click', () => this.hideLeaderboard());
        document.getElementById('allTimeBtn').addEventListener('click', () => this.loadLeaderboard('all_time'));
        document.getElementById('weeklyBtn').addEventListener('click', () => this.loadLeaderboard('week'));

        // Swipe controls
        new SwipeDetector(this.canvas, {
            left: () => { if (this.gameStarted && !this.gameOver && !this.paused) this.moveLeft(); },
            right: () => { if (this.gameStarted && !this.gameOver && !this.paused) this.moveRight(); },
            down: () => { if (this.gameStarted && !this.gameOver && !this.paused) this.hardDrop(); },
            up: () => { if (this.gameStarted && !this.gameOver && !this.paused) this.rotate(); },
            tap: () => { if (this.gameStarted && !this.gameOver && !this.paused) this.rotate(); }
        });
    }

    gameLoop(timestamp = 0) {
        if (this.gameStarted && !this.gameOver) {
            if (!this.paused) {
                if (timestamp - this.lastDrop > this.dropInterval) {
                    if (!this.moveDown()) this.lockPiece();
                    this.lastDrop = timestamp;
                }
            }
            this.draw();
        }

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}

const game = new Stackr();
