// Tetris Game - Vanilla JS + Canvas
// Built with Odin workflow system

const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

// Tetromino shapes and colors
const SHAPES = {
    I: { shape: [[1,1,1,1]], color: '#00f0f0' },
    O: { shape: [[1,1],[1,1]], color: '#f0f000' },
    T: { shape: [[0,1,0],[1,1,1]], color: '#a000f0' },
    S: { shape: [[0,1,1],[1,1,0]], color: '#00f000' },
    Z: { shape: [[1,1,0],[0,1,1]], color: '#f00000' },
    J: { shape: [[1,0,0],[1,1,1]], color: '#0000f0' },
    L: { shape: [[0,0,1],[1,1,1]], color: '#f0a000' }
};

const SHAPE_NAMES = Object.keys(SHAPES);

class Tetris {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.nextCanvas = document.getElementById('nextCanvas');
        this.nextCtx = this.nextCanvas.getContext('2d');

        this.board = this.createBoard();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.dropInterval = 1000;
        this.lastDrop = 0;

        this.currentPiece = null;
        this.nextPiece = null;

        this.init();
    }

    createBoard() {
        return Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
    }

    init() {
        this.spawnPiece();
        this.setupControls();
        this.gameLoop();
    }

    spawnPiece() {
        if (this.nextPiece) {
            this.currentPiece = this.nextPiece;
        } else {
            this.currentPiece = this.createPiece();
        }
        this.nextPiece = this.createPiece();

        // Center the piece
        this.currentPiece.x = Math.floor((COLS - this.currentPiece.shape[0].length) / 2);
        this.currentPiece.y = 0;

        // Check game over
        if (this.collision()) {
            this.gameOver = true;
            this.showGameOver();
        }

        this.drawNextPiece();
    }

    createPiece() {
        const name = SHAPE_NAMES[Math.floor(Math.random() * SHAPE_NAMES.length)];
        const { shape, color } = SHAPES[name];
        return {
            shape: shape.map(row => [...row]),
            color,
            x: 0,
            y: 0
        };
    }

    collision(offsetX = 0, offsetY = 0, shape = this.currentPiece.shape) {
        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    const newX = this.currentPiece.x + x + offsetX;
                    const newY = this.currentPiece.y + y + offsetY;

                    if (newX < 0 || newX >= COLS || newY >= ROWS) {
                        return true;
                    }
                    if (newY >= 0 && this.board[newY][newX]) {
                        return true;
                    }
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
                y++; // Check same row again
            }
        }

        if (linesCleared > 0) {
            // Scoring: 100, 300, 500, 800 for 1-4 lines
            const points = [0, 100, 300, 500, 800][linesCleared] * this.level;
            this.score += points;
            this.lines += linesCleared;

            // Level up every 10 lines
            const newLevel = Math.floor(this.lines / 10) + 1;
            if (newLevel > this.level) {
                this.level = newLevel;
                this.dropInterval = Math.max(100, 1000 - (this.level - 1) * 100);
            }

            this.updateDisplay();
        }
    }

    moveLeft() {
        if (!this.collision(-1, 0)) {
            this.currentPiece.x--;
        }
    }

    moveRight() {
        if (!this.collision(1, 0)) {
            this.currentPiece.x++;
        }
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

        // Transpose and reverse for clockwise rotation
        const rotated = [];
        for (let x = 0; x < cols; x++) {
            rotated[x] = [];
            for (let y = rows - 1; y >= 0; y--) {
                rotated[x].push(shape[y][x]);
            }
        }

        // Wall kick - try offsets if rotation causes collision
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
        // Clear canvas
        this.ctx.fillStyle = '#0f0f1a';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Draw grid
        this.ctx.strokeStyle = '#1a1a2e';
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

        // Draw ghost piece
        if (this.currentPiece) {
            let ghostY = this.currentPiece.y;
            while (!this.collision(0, ghostY - this.currentPiece.y + 1)) {
                ghostY++;
            }

            this.ctx.globalAlpha = 0.3;
            for (let y = 0; y < this.currentPiece.shape.length; y++) {
                for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                    if (this.currentPiece.shape[y][x]) {
                        this.drawBlock(
                            this.currentPiece.x + x,
                            ghostY + y,
                            this.currentPiece.color
                        );
                    }
                }
            }
            this.ctx.globalAlpha = 1;

            // Draw current piece
            for (let y = 0; y < this.currentPiece.shape.length; y++) {
                for (let x = 0; x < this.currentPiece.shape[y].length; x++) {
                    if (this.currentPiece.shape[y][x]) {
                        this.drawBlock(
                            this.currentPiece.x + x,
                            this.currentPiece.y + y,
                            this.currentPiece.color
                        );
                    }
                }
            }
        }
    }

    drawBlock(x, y, color) {
        const padding = 1;
        this.ctx.fillStyle = color;
        this.ctx.fillRect(
            x * BLOCK_SIZE + padding,
            y * BLOCK_SIZE + padding,
            BLOCK_SIZE - padding * 2,
            BLOCK_SIZE - padding * 2
        );

        // Highlight
        this.ctx.fillStyle = 'rgba(255,255,255,0.3)';
        this.ctx.fillRect(
            x * BLOCK_SIZE + padding,
            y * BLOCK_SIZE + padding,
            BLOCK_SIZE - padding * 2,
            4
        );
    }

    drawNextPiece() {
        this.nextCtx.fillStyle = '#0f0f1a';
        this.nextCtx.fillRect(0, 0, 100, 100);

        if (!this.nextPiece) return;

        const shape = this.nextPiece.shape;
        const blockSize = 20;
        const offsetX = (100 - shape[0].length * blockSize) / 2;
        const offsetY = (100 - shape.length * blockSize) / 2;

        for (let y = 0; y < shape.length; y++) {
            for (let x = 0; x < shape[y].length; x++) {
                if (shape[y][x]) {
                    this.nextCtx.fillStyle = this.nextPiece.color;
                    this.nextCtx.fillRect(
                        offsetX + x * blockSize + 1,
                        offsetY + y * blockSize + 1,
                        blockSize - 2,
                        blockSize - 2
                    );
                }
            }
        }
    }

    updateDisplay() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('level').textContent = this.level;
        document.getElementById('lines').textContent = this.lines;
    }

    showGameOver() {
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('gameOver').classList.remove('hidden');
    }

    restart() {
        this.board = this.createBoard();
        this.score = 0;
        this.level = 1;
        this.lines = 0;
        this.gameOver = false;
        this.paused = false;
        this.dropInterval = 1000;
        this.currentPiece = null;
        this.nextPiece = null;

        document.getElementById('gameOver').classList.add('hidden');
        this.updateDisplay();
        this.spawnPiece();
    }

    togglePause() {
        this.paused = !this.paused;
        document.getElementById('pauseBtn').textContent = this.paused ? 'Resume' : 'Pause';
    }

    setupControls() {
        // Keyboard
        document.addEventListener('keydown', (e) => {
            if (this.gameOver) return;

            switch (e.key) {
                case 'ArrowLeft':
                    if (!this.paused) this.moveLeft();
                    break;
                case 'ArrowRight':
                    if (!this.paused) this.moveRight();
                    break;
                case 'ArrowDown':
                    if (!this.paused) this.moveDown();
                    break;
                case 'ArrowUp':
                    if (!this.paused) this.rotate();
                    break;
                case ' ':
                    if (!this.paused) this.hardDrop();
                    break;
                case 'p':
                case 'P':
                    this.togglePause();
                    break;
            }
        });

        // Touch controls
        document.getElementById('leftBtn').addEventListener('click', () => {
            if (!this.gameOver && !this.paused) this.moveLeft();
        });
        document.getElementById('rightBtn').addEventListener('click', () => {
            if (!this.gameOver && !this.paused) this.moveRight();
        });
        document.getElementById('downBtn').addEventListener('click', () => {
            if (!this.gameOver && !this.paused) this.moveDown();
        });
        document.getElementById('rotateBtn').addEventListener('click', () => {
            if (!this.gameOver && !this.paused) this.rotate();
        });
        document.getElementById('dropBtn').addEventListener('click', () => {
            if (!this.gameOver && !this.paused) this.hardDrop();
        });
        document.getElementById('pauseBtn').addEventListener('click', () => {
            if (!this.gameOver) this.togglePause();
        });
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restart();
        });
    }

    gameLoop(timestamp = 0) {
        if (!this.gameOver) {
            if (!this.paused) {
                if (timestamp - this.lastDrop > this.dropInterval) {
                    if (!this.moveDown()) {
                        this.lockPiece();
                    }
                    this.lastDrop = timestamp;
                }
            }

            this.draw();
        }

        requestAnimationFrame((t) => this.gameLoop(t));
    }
}

// Start game
const game = new Tetris();
