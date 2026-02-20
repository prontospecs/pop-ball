/**
 * ИГРОВОЙ ДВИЖОК - V176 RELEASE CANDIDATE
 */
const game = {
    cvs: null, ctx: null, active: false, balls: [], particles: [], clicks: 0, startTime: 0, boss: false, bossHP: 0,
    bossType: 'normal',
    ballSizes: { 5: 60, 4: 50, 3: 40, 2: 30, 1: 22, 0: 15 },
    clickLimit: 75,

    init: function() {
        this.cvs = document.getElementById('gameCanvas'); this.ctx = this.cvs.getContext('2d', { alpha: false });
        this.resize(); window.addEventListener('resize', () => this.resize());
        
        const handleInput = (e) => {
            if (!document.fullscreenElement) document.documentElement.requestFullscreen().catch(e=>{});
            if (!this.active) return; e.preventDefault();
            const rect = this.cvs.getBoundingClientRect();
            const x = (e.touches ? e.touches[0].clientX : e.clientX) - rect.left;
            const y = (e.touches ? e.touches[0].clientY : e.clientY) - rect.top;
            this.input(x, y);
        };
        this.cvs.addEventListener('mousedown', handleInput); this.cvs.addEventListener('touchstart', handleInput, {passive: false});
        
        document.addEventListener("visibilitychange", () => {
            if (document.hidden && this.active) { this.stop(); router.goTo('menu'); }
        });

        this.renderLevels(); 
        this.updateMenuButton(); // ОБНОВЛЯЕМ КНОПКУ ПРИ СТАРТЕ
        this.loop(); 
    },

    // НОВАЯ ФУНКЦИЯ: Обновляет текст на кнопке в меню
    updateMenuButton: function() {
        const btn = document.getElementById('btn-play');
        const current = settings.data.lvl || 1;
        if(btn) btn.innerText = `ИГРАТЬ (УР. ${current})`;
    },

    resize: function() { this.cvs.width = window.innerWidth; this.cvs.height = window.innerHeight; },
    toggleFS: function() { if (!document.fullscreenElement) document.documentElement.requestFullscreen(); else if (document.exitFullscreen) document.exitFullscreen(); },
    showToast: function(text) { const t = document.getElementById('toast-msg'); t.innerText = text; t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 2000); },
    
    renderLevels: function() {
        const list = document.getElementById('levels-list'); if(!list) return; list.innerHTML = '';
        const max = settings.data.maxLvl || 1; const current = settings.data.lvl || 1;
        for (let i = 1; i <= 50; i++) {
            const item = document.createElement('div');
            const isLocked = i > max; const isMega = i === 50; const isChaos = !isMega && (i % 10 === 0); const isBoss = !isMega && !isChaos && (i % 5 === 0);
            let classes = `card`; if (i === current) classes += ' active'; 
            if (i === 15 || i === 45) classes += ' boss-chaos'; 
            else if (i === 25) classes += ' boss-mega';
            else if (isMega) classes += ' boss-mega'; else if (isChaos) classes += ' boss-chaos'; else if (isBoss) classes += ' boss'; 
            if (isLocked) classes += ' locked';
            let icon = `<b>${i}</b>` + (isBoss||isChaos||isMega||i===15||i===45||i===25 ? '💀' : ''); if (isLocked) icon += '<br>🔒';
            item.className = classes; item.innerHTML = icon;
            if (!isLocked) item.onclick = () => { this.startLevel(i); this.renderLevels(); };
            list.appendChild(item);
        }
    },
    
    startLevel: function(lvl) {
        settings.data.lvl = lvl; settings.save();
        this.updateMenuButton(); // Обновляем кнопку, если уровень сменился через меню уровней
        
        router.goTo('menu'); setTimeout(() => router.goTo('game'), 50); document.getElementById('hud-layer').classList.add('active');
        this.active = true; this.clicks = 0; this.startTime = Date.now(); this.balls = []; this.particles = [];
        this.boss = (lvl % 5 === 0); this.bossType = 'normal';
        this.clickLimit = this.boss ? 50 : 75;
        document.getElementById('v-lim').innerText = this.clickLimit;

        if (this.boss) { 
            this.bossHP = 5; 
            let bossColor = '#ff453a'; let bossIcon = '💀';
            if (lvl === 15 || lvl === 45) { this.bossType = 'dark'; bossColor = '#222'; bossIcon = '👹'; } 
            else if (lvl === 25) { this.bossType = 'ultra'; bossColor = '#0077be'; bossIcon = '🔵'; this.bossHP = 8; } 
            else if (lvl === 50) { this.bossType = 'mega'; }
            this.balls.push(new Ball(this.cvs.width/2, this.cvs.height/3, 90, 6, true, bossColor, bossIcon)); 
        } 
        else { this.balls.push(new Ball(this.cvs.width/2, this.cvs.height/3, 60, 5, false)); }
        this.updateHUD();
    },
    stop: function() { this.active = false; document.getElementById('hud-layer').classList.remove('active'); },
    
    input: function(x, y) {
        if (y > this.cvs.height - 110) return; 
        if (this.clicks >= this.clickLimit) { this.fail("КОНЧИЛИСЬ КЛИКИ"); return; }
        this.clicks++; let hitIdx = -1; const padding = (settings.data.dev === 'mob') ? 20 : 0; 
        for (let i = this.balls.length - 1; i >= 0; i--) { const b = this.balls[i]; if (Math.hypot(x - b.x, y - b.y) < b.r + padding) { hitIdx = i; break; } }
        if (hitIdx !== -1) this.popBall(hitIdx); this.updateHUD();
    },

    popBall: function(idx) { const b = this.balls[idx]; this.destroyBall(b, idx); },

    destroyBall: function(b, idx) {
        this.spawnParticles(b.x, b.y, b.colorDark, 5);
        if (b.isBoss) { 
            this.bossHP--; b.vx = (Math.random()-0.5) * 30; b.vy = (Math.random()-0.5) * 30; 
            if (this.bossHP <= 0) this.win(); return; 
        }
        if (idx === -1) idx = this.balls.indexOf(b);
        if (idx !== -1) this.balls.splice(idx, 1);

        if (b.tier > 0) {
            const newTier = b.tier - 1; const newSize = this.ballSizes[newTier];
            const b1 = new Ball(b.x, b.y, newSize, newTier, false); const b2 = new Ball(b.x, b.y, newSize, newTier, false);
            const speed = 8;
            b1.vx = (Math.random() - 0.5) * speed; b1.vy = (Math.random() - 0.5) * speed; b2.vx = -b1.vx; b2.vy = -b1.vy;
            this.balls.push(b1, b2);
        }
        if (this.balls.length > 30) this.fail("ПЕРЕПОЛНЕНИЕ! (>30)"); if (this.balls.length === 0) this.win();
    },

    checkCollisions: function() {
        const toSplit = []; const now = Date.now(); const SHIELD_TIME = 1500; 
        for (let i = 0; i < this.balls.length; i++) {
            for (let j = i + 1; j < this.balls.length; j++) {
                const b1 = this.balls[i]; const b2 = this.balls[j];
                const dx = b2.x - b1.x; const dy = b2.y - b1.y; const dist = Math.hypot(dx, dy); const minDist = b1.r + b2.r;
                if (dist < minDist) {
                    const angle = Math.atan2(dy, dx); const tx = Math.cos(angle), ty = Math.sin(angle);
                    b1.vx -= tx * 1.5; b1.vy -= ty * 1.5; b2.vx += tx * 1.5; b2.vy += ty * 1.5;
                    const overlap = minDist - dist + 2; b1.x -= overlap/2 * tx; b1.y -= overlap/2 * ty; b2.x += overlap/2 * tx; b2.y += overlap/2 * ty;
                    const b1Ready = !b1.isBoss && b1.tier > 0 && (now - b1.born > SHIELD_TIME);
                    const b2Ready = !b2.isBoss && b2.tier > 0 && (now - b2.born > SHIELD_TIME);
                    if (b1Ready && b2Ready) { if (!toSplit.includes(b1)) toSplit.push(b1); if (!toSplit.includes(b2)) toSplit.push(b2); }
                }
            }
        }
        toSplit.forEach(b => { this.destroyBall(b, -1); });
    },

    loop: function() {
        requestAnimationFrame(() => this.loop()); this.ctx.clearRect(0, 0, this.cvs.width, this.cvs.height);
        if (!this.active) return;
        this.balls.forEach(b => b.update()); this.checkCollisions(); this.balls.forEach(b => b.draw(this.ctx));
        for (let i = this.particles.length - 1; i >= 0; i--) { const p = this.particles[i]; p.update(); p.draw(this.ctx); if (p.life <= 0) this.particles.splice(i, 1); }
        this.updateHUD();
    },
    
    updateHUD: function() {
        const elapsed = (Date.now() - this.startTime) / 1000; const limit = this.boss ? 60 : 100; const remain = Math.max(0, limit - elapsed).toFixed(0);
        document.getElementById('v-time').innerText = remain;
        const clkEl = document.getElementById('v-clk'); if(clkEl) clkEl.innerText = this.clicks;
        const countEl = document.getElementById('v-obj');
        if(this.boss) { countEl.innerText = this.bossHP; document.getElementById('v-max').innerText = 5; } 
        else { countEl.innerText = this.balls.length; document.getElementById('v-max').innerText = 30; countEl.style.color = (this.balls.length > 25) ? '#ff453a' : 'white'; }
        if (remain <= 0) this.fail("ВРЕМЯ ВЫШЛО");
    },
    spawnParticles: function(x, y, color, count) { for(let i=0; i<count; i++) this.particles.push(new Particle(x, y, color)); },
    
    win: function() {
        this.active = false; let reward = 15; if(settings.data.diff === 'pro') reward = 20; if(settings.data.diff === 'hard') reward = 30;
        const curLvl = settings.data.lvl;
        if (this.boss) {
            reward = 50; 
            if (this.bossType === 'dark') reward = 200; if (this.bossType === 'ultra') reward = 250; if (this.bossType === 'mega') reward = 300;
            if (curLvl === 50) {
                if(settings.data.diff === 'std' && !settings.data.unlockedDiffs.includes('pro')) { settings.data.unlockedDiffs.push('pro'); this.showToast("ОТКРЫТА СЛОЖНОСТЬ PRO!"); }
                if(settings.data.diff === 'pro' && !settings.data.unlockedDiffs.includes('hard')) { settings.data.unlockedDiffs.push('hard'); this.showToast("ОТКРЫТА СЛОЖНОСТЬ HARD!"); }
                if(settings.data.diff === 'hard') { medals.unlock('ruby'); }
            }
        }
        if (curLvl === settings.data.maxLvl && settings.data.maxLvl < 50) settings.data.maxLvl++;
        settings.data.coins += reward; settings.save();
        document.getElementById('win-reward').innerText = `+${reward} 🪙`; 
        router.goTo('win'); 
        this.renderLevels();
        this.updateMenuButton(); // ОБНОВЛЯЕМ КНОПКУ ПОСЛЕ ПОБЕДЫ
    },
    
    fail: function(reason) { 
        this.active = false; this.showToast(reason); setTimeout(() => router.goTo('fail'), 1000); 
    }
};

class Ball {
    constructor(x, y, r, tier, isBoss, bossColor, bossIcon) {
        this.x = x; this.y = y; this.r = r; this.tier = tier; this.isBoss = isBoss;
        this.born = Date.now(); // Время рождения
        const speed = isBoss ? 8 : (Math.random() * 4 + 2); const angle = Math.random() * 6.28;
        this.vx = Math.cos(angle) * speed; this.vy = Math.sin(angle) * speed;
        this.icon = ''; this.skinId = 'def';
        const hue = Math.random() * 360;
        this.colorMain = `hsl(${hue}, 90%, 50%)`; this.colorDark = `hsl(${hue}, 90%, 30%)`; 
        this.stars = []; for(let i=0; i<15; i++) { const angle = Math.random() * Math.PI * 2; const dist = Math.sqrt(Math.random()) * (r * 0.7); this.stars.push({ x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, size: Math.random() * 1.5 + 0.5 }); }
        
        if (isBoss) { this.colorMain = bossColor || '#ff453a'; this.colorDark = '#000'; this.icon = bossIcon || '💀'; } 
        else {
            const skinId = settings.data.skin; this.skinId = skinId;
            let skinObj = null; if (typeof shop !== 'undefined') skinObj = shop.skinsStd.find(s=>s.id===skinId) || shop.skinsPrem.find(s=>s.id===skinId);
            if(skinId === 'def') this.icon = ''; else if(skinObj) this.icon = skinObj.i; else if(skinId === 'sec') { this.icon = '🏆'; this.colorMain = '#FFD700'; this.colorDark = '#B8860B'; }
        }
    }
    update() {
        this.x += this.vx; this.y += this.vy; this.vx *= 0.999; this.vy *= 0.999;
        if (Math.abs(this.vx) < 0.5 && Math.abs(this.vy) < 0.5) { const a = Math.random() * 6.28; this.vx = Math.cos(a) * 3; this.vy = Math.sin(a) * 3; }
        const cvs = game.cvs; if(this.x + this.r > cvs.width) { this.x = cvs.width - this.r; this.vx *= -1; } if(this.x - this.r < 0) { this.x = this.r; this.vx *= -1; } if(this.y + this.r > cvs.height - 110) { this.y = cvs.height - 110 - this.r; this.vy *= -1; } if(this.y - this.r < 0) { this.y = this.r; this.vy *= -1; }
    }
    draw(ctx) {
        const cosmicIds = ['ea', 'mn', 'ma', 'sn', 'cm', 'rk']; const isCosmic = cosmicIds.includes(this.skinId);
        const isShielded = !this.isBoss && (Date.now() - this.born < 1500);

        ctx.beginPath(); ctx.arc(this.x, this.y, this.r, 0, Math.PI*2);
        if (isCosmic) { let g = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.r); g.addColorStop(0, this.colorMain); g.addColorStop(1, this.colorDark); ctx.fillStyle = g; } 
        else if (!this.icon) { let g = ctx.createRadialGradient(this.x - this.r/3, this.y - this.r/3, this.r/8, this.x, this.y, this.r); g.addColorStop(0, '#fff'); g.addColorStop(0.3, this.colorMain); g.addColorStop(1, this.colorDark); ctx.fillStyle = g; } 
        else { ctx.fillStyle = 'rgba(0,0,0,0.5)'; }
        ctx.fill();
        
        if(isCosmic) {
            ctx.save();
            const grad = ctx.createLinearGradient(this.x - this.r, this.y - this.r, this.x + this.r, this.y + this.r);
            grad.addColorStop(0, "red"); grad.addColorStop(0.2, "orange"); grad.addColorStop(0.4, "yellow"); grad.addColorStop(0.6, "green"); grad.addColorStop(0.8, "blue"); grad.addColorStop(1, "violet");
            ctx.strokeStyle = grad; ctx.lineWidth = 3; ctx.stroke();
            ctx.clip(); ctx.fillStyle = "white"; this.stars.forEach(s => { ctx.beginPath(); ctx.arc(this.x + s.x, this.y + s.y, s.size, 0, Math.PI*2); ctx.fill(); });
            ctx.restore();
        } else if(!this.icon) { ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2; ctx.stroke(); }
        
        if (isShielded) {
            ctx.beginPath(); ctx.arc(this.x, this.y, this.r + 2, 0, Math.PI*2);
            ctx.strokeStyle = `rgba(255, 255, 255, ${0.3 + Math.abs(Math.sin(Date.now()/100))*0.5})`; ctx.lineWidth = 4; ctx.stroke();
        }

        if(this.icon) { ctx.fillStyle = '#fff'; ctx.font = `${this.r * 1.5}px Arial`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.shadowColor = "black"; ctx.shadowBlur = 5; ctx.fillText(this.icon, this.x, this.y + (this.r * 0.1)); ctx.shadowBlur = 0; }
    }
}

class Particle {
    constructor(x, y, color) { this.x = x; this.y = y; this.color = color; this.life = 1.0; this.vx = (Math.random()-0.5) * 10; this.vy = (Math.random()-0.5) * 10; }
    update() { this.x += this.vx; this.y += this.vy; this.life -= 0.05; }
    draw(ctx) { ctx.globalAlpha = Math.max(0, this.life); ctx.fillStyle = this.color; ctx.beginPath(); ctx.arc(this.x, this.y, 4, 0, Math.PI*2); ctx.fill(); ctx.globalAlpha = 1.0; }
}