const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('score-display');
const livesDisplay = document.getElementById('lives-display');
const levelDisplay = document.getElementById('level-display');
const energyBar = document.getElementById('energy-bar');
const gameOverScreen = document.getElementById('game-over');
const restartBtn = document.getElementById('restart-btn');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');
const gameOverTitle = document.getElementById('game-over-title');

// --- Audio System (Web Audio API) ---
const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioCtx;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playShootSound() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'square';
    osc.frequency.setValueAtTime(880, audioCtx.currentTime); // A5
    osc.frequency.exponentialRampToValueAtTime(110, audioCtx.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.05, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.1);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.1);
}

function playExplosionSound() {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(100, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(10, audioCtx.currentTime + 0.3);
    
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.3);
    
    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    osc.start();
    osc.stop(audioCtx.currentTime + 0.3);
}

// --- Pixel Art Definitions ---
const sprites = {
    player: {
        width: 11, height: 8,
        colors: ['#000', '#0ff', '#00f', '#fff'],
        data: [
            0,0,0,0,0,1,0,0,0,0,0,
            0,0,0,0,0,1,0,0,0,0,0,
            0,0,0,0,1,2,1,0,0,0,0,
            0,0,0,1,2,3,2,1,0,0,0,
            0,0,1,2,3,3,3,2,1,0,0,
            0,1,2,2,3,3,3,2,2,1,0,
            1,2,2,2,2,2,2,2,2,2,1,
            1,0,0,1,0,0,0,1,0,0,1
        ]
    },
    hamburger: {
        width: 11, height: 7,
        colors: ['#000', '#f90', '#630', '#0f0'],
        data: [
            0,0,0,1,1,1,1,1,0,0,0,
            0,1,1,1,1,1,1,1,1,1,0,
            1,1,1,1,1,1,1,1,1,1,1,
            3,3,3,3,3,3,3,3,3,3,3,
            2,2,2,2,2,2,2,2,2,2,2,
            0,1,1,1,1,1,1,1,1,1,0,
            0,0,0,1,1,1,1,1,0,0,0
        ]
    },
    cookie: {
        width: 9, height: 9,
        colors: ['#000', '#d9a05b', '#4a2e00'],
        data: [
            0,0,1,1,1,1,1,0,0,
            0,1,1,2,1,1,1,1,0,
            1,1,1,1,1,2,1,1,1,
            1,2,1,1,1,1,1,2,1,
            1,1,1,2,1,1,1,1,1,
            1,1,1,1,1,2,1,1,1,
            1,2,1,1,1,1,1,2,1,
            0,1,1,1,2,1,1,1,0,
            0,0,1,1,1,1,1,0,0
        ]
    },
    bird: {
        width: 11, height: 7,
        colors: ['#000', '#ff0', '#f00', '#fff'],
        data: [
            1,0,0,0,0,0,0,0,0,0,1,
            0,1,0,0,0,0,0,0,0,1,0,
            0,0,1,0,0,2,0,0,1,0,0,
            0,0,0,1,0,2,0,1,0,0,0,
            0,0,0,0,1,2,1,0,0,0,0,
            0,0,0,0,2,2,2,0,0,0,0,
            0,0,0,0,1,0,1,0,0,0,0
        ]
    },
    bowtie: {
        width: 11, height: 7,
        colors: ['#000', '#f0f', '#fff'],
        data: [
            1,1,0,0,0,0,0,0,0,1,1,
            1,1,1,0,0,0,0,0,1,1,1,
            1,1,1,1,0,2,0,1,1,1,1,
            1,1,1,1,1,2,1,1,1,1,1,
            1,1,1,1,0,2,0,1,1,1,1,
            1,1,1,0,0,0,0,0,1,1,1,
            1,1,0,0,0,0,0,0,0,1,1
        ]
    },
    diamond: {
        width: 9, height: 9,
        colors: ['#000', '#0ff', '#fff'],
        data: [
            0,0,0,0,1,0,0,0,0,
            0,0,0,1,2,1,0,0,0,
            0,0,1,1,2,1,1,0,0,
            0,1,1,1,2,1,1,1,0,
            1,1,1,1,2,1,1,1,1,
            0,1,1,1,1,1,1,1,0,
            0,0,1,1,1,1,1,0,0,
            0,0,0,1,1,1,0,0,0,
            0,0,0,0,1,0,0,0,0
        ]
    }
};

const waveTypes = ['hamburger', 'cookie', 'bird', 'bowtie', 'diamond'];

// --- Game State ---
let gameState = {
    isRunning: false,
    score: 0,
    lives: 3,
    level: 1,
    energy: 100,
    energyDepletionRate: 0.05,
    keys: {}
};

const PIXEL_SIZE = 4;

const player = {
    x: canvas.width / 2,
    y: canvas.height - 80,
    width: sprites.player.width * PIXEL_SIZE,
    height: sprites.player.height * PIXEL_SIZE,
    speed: 6,
    cooldown: 0
};

let bullets = [];
let enemyBullets = [];
let enemies = [];
let particles = [];

// --- Input Handling ---
window.addEventListener('keydown', (e) => {
    gameState.keys[e.code] = true;
    if(e.code === 'Space' && gameState.isRunning) {
        e.preventDefault();
    }
});

window.addEventListener('keyup', (e) => {
    gameState.keys[e.code] = false;
});

// --- Drawing Functions ---
function drawSprite(sprite, x, y, scale = PIXEL_SIZE) {
    for (let i = 0; i < sprite.data.length; i++) {
        const colorIndex = sprite.data[i];
        if (colorIndex !== 0) {
            ctx.fillStyle = sprite.colors[colorIndex];
            const px = x + (i % sprite.width) * scale;
            const py = y + Math.floor(i / sprite.width) * scale;
            ctx.fillRect(px, py, scale, scale);
        }
    }
}

function drawPlayer() {
    drawSprite(sprites.player, player.x - player.width / 2, player.y - player.height / 2);
}

function drawEnemies() {
    for (const enemy of enemies) {
        const sprite = sprites[enemy.type];
        drawSprite(sprite, enemy.x - (sprite.width * PIXEL_SIZE) / 2, enemy.y - (sprite.height * PIXEL_SIZE) / 2);
    }
}

function drawBullets() {
    ctx.fillStyle = '#0f0';
    for (const b of bullets) {
        ctx.fillRect(b.x - 2, b.y - 10, 4, 15);
    }
    
    ctx.fillStyle = '#f00';
    for (const b of enemyBullets) {
        ctx.fillRect(b.x - 2, b.y - 10, 4, 15);
    }
}

function drawParticles() {
    for (const p of particles) {
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, p.size, p.size);
    }
}

// --- Logic Functions ---
function spawnWave() {
    enemies = [];
    const waveIndex = (gameState.level - 1) % waveTypes.length;
    const type = waveTypes[waveIndex];
    
    const rows = 4;
    const cols = 8;
    const paddingX = 60;
    const paddingY = 50;
    const startX = (canvas.width - ((cols - 1) * paddingX)) / 2;
    const startY = 60;
    
    const speedMult = 1 + (gameState.level * 0.15);
    
    for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
            enemies.push({
                type: type,
                x: startX + c * paddingX,
                y: startY + r * paddingY,
                width: sprites[type].width * PIXEL_SIZE,
                height: sprites[type].height * PIXEL_SIZE,
                vx: (r % 2 === 0 ? 1 : -1) * 2 * speedMult, // zig-zag
                vy: 0
            });
        }
    }
}

function updatePlayer() {
    if (gameState.keys['ArrowLeft'] || gameState.keys['KeyA']) {
        player.x -= player.speed;
    }
    if (gameState.keys['ArrowRight'] || gameState.keys['KeyD']) {
        player.x += player.speed;
    }
    
    player.x = Math.max(player.width / 2, Math.min(canvas.width - player.width / 2, player.x));
    
    if (player.cooldown > 0) player.cooldown--;
    if (gameState.keys['Space'] && player.cooldown <= 0) {
        bullets.push({
            x: player.x,
            y: player.y - player.height / 2
        });
        player.cooldown = 12; // taxa de disparo
        playShootSound();
    }
}

function updateBullets() {
    for (let i = bullets.length - 1; i >= 0; i--) {
        bullets[i].y -= 15;
        if (bullets[i].y < -20) {
            bullets.splice(i, 1);
        }
    }
    
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        enemyBullets[i].y += 7;
        if (enemyBullets[i].y > canvas.height + 20) {
            enemyBullets.splice(i, 1);
        }
    }
}

function updateEnemies() {
    let edgeHit = false;
    for (const enemy of enemies) {
        enemy.x += enemy.vx;
        
        if (enemy.x - enemy.width / 2 < 10 || enemy.x + enemy.width / 2 > canvas.width - 10) {
            edgeHit = true;
        }
        
        const shootChance = 0.0015 + (gameState.level * 0.0005);
        if (Math.random() < shootChance) {
            enemyBullets.push({
                x: enemy.x,
                y: enemy.y + enemy.height / 2
            });
        }
    }
    
    if (edgeHit) {
        for (const enemy of enemies) {
            enemy.vx *= -1;
            enemy.y += 15; // Move para baixo
            
            // Corrige posição para não ficar travado na borda
            enemy.x = Math.max(10 + enemy.width / 2, Math.min(canvas.width - 10 - enemy.width / 2, enemy.x));
        }
    }
}

function createExplosion(x, y, color) {
    for (let i = 0; i < 20; i++) {
        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 20 + Math.random() * 20,
            size: Math.random() * 4 + 2,
            color: color
        });
    }
}

function updateParticles() {
    for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life--;
        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}

function checkCollisions() {
    // Tiros do jogador vs Inimigos
    for (let i = bullets.length - 1; i >= 0; i--) {
        let hit = false;
        const b = bullets[i];
        for (let j = enemies.length - 1; j >= 0; j--) {
            const e = enemies[j];
            if (Math.abs(b.x - e.x) < e.width / 2 && Math.abs(b.y - e.y) < e.height / 2) {
                createExplosion(e.x, e.y, sprites[e.type].colors[1]);
                enemies.splice(j, 1);
                hit = true;
                gameState.score += 10;
                playExplosionSound();
                break;
            }
        }
        if (hit) {
            bullets.splice(i, 1);
        }
    }
    
    // Tiros inimigos vs Jogador
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
        const b = enemyBullets[i];
        if (Math.abs(b.x - player.x) < player.width / 2 && Math.abs(b.y - player.y) < player.height / 2) {
            playerHit();
            enemyBullets.splice(i, 1);
            break;
        }
    }
    
    // Inimigos vs Jogador
    for (let i = enemies.length - 1; i >= 0; i--) {
        const e = enemies[i];
        if (Math.abs(e.x - player.x) < (player.width + e.width) / 2 * 0.8 && 
            Math.abs(e.y - player.y) < (player.height + e.height) / 2 * 0.8) {
            playerHit();
            break;
        }
    }
}

function playerHit() {
    createExplosion(player.x, player.y, '#0ff');
    playExplosionSound();
    gameState.lives--;
    if (gameState.lives <= 0) {
        gameOver();
    } else {
        player.x = canvas.width / 2;
        bullets = [];
        enemyBullets = [];
    }
    updateUI();
}

function updateEnergy() {
    gameState.energy -= gameState.energyDepletionRate;
    if (gameState.energy <= 0) {
        gameState.energy = 100;
        playerHit();
    }
}

function nextLevel() {
    gameState.level++;
    gameState.energy = 100;
    gameState.energyDepletionRate += 0.01;
    bullets = [];
    enemyBullets = [];
    spawnWave();
    updateUI();
}

function updateUI() {
    scoreDisplay.innerText = `SCORE: ${gameState.score}`;
    livesDisplay.innerText = `VIDAS: ${gameState.lives}`;
    levelDisplay.innerText = `ONDA: ${gameState.level}`;
    
    energyBar.style.width = `${Math.max(0, gameState.energy)}%`;
    if (gameState.energy < 25) {
        energyBar.style.backgroundColor = '#f00';
    } else if (gameState.energy < 50) {
        energyBar.style.backgroundColor = '#ff0';
    } else {
        energyBar.style.backgroundColor = '#0f0';
    }
}

function gameOver() {
    gameState.isRunning = false;
    gameOverTitle.innerText = 'GAME OVER';
    gameOverScreen.style.display = 'block';
}

function resetGame() {
    initAudio();
    gameState = {
        isRunning: true,
        score: 0,
        lives: 3,
        level: 1,
        energy: 100,
        energyDepletionRate: 0.05,
        keys: {}
    };
    player.x = canvas.width / 2;
    bullets = [];
    enemyBullets = [];
    particles = [];
    gameOverScreen.style.display = 'none';
    startScreen.style.display = 'none';
    spawnWave();
    updateUI();
}

startBtn.addEventListener('click', resetGame);
restartBtn.addEventListener('click', resetGame);

// --- Main Loop ---
function gameLoop() {
    if (gameState.isRunning) {
        // Clear
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Update
        updatePlayer();
        updateBullets();
        updateEnemies();
        updateParticles();
        checkCollisions();
        updateEnergy();
        updateUI();
        
        // Check for level completion
        if (enemies.length === 0) {
            nextLevel();
        }
        
        // Draw
        drawPlayer();
        drawEnemies();
        drawBullets();
        drawParticles();
    }
    
    requestAnimationFrame(gameLoop);
}

// Initial draw (Background)
ctx.fillStyle = '#000';
ctx.fillRect(0, 0, canvas.width, canvas.height);

// Start loop
requestAnimationFrame(gameLoop);
