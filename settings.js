const settings = {
    data: {
        coins: 0,
        rubies: 0,
        skin: 'def',
        inventory: ['def'],
        my_medals: ['player'],
        diff: 'std',
        dev: 'mob',
        lang: 'ru',
        unlockedDiffs: ['std'],
        maxLvl: 1
    },

    load: function() {
        const raw = localStorage.getItem('popball_save');
        if (raw) {
            try { this.data = { ...this.data, ...JSON.parse(raw) }; } catch(e){}
        } else {
            const isTouch = ('ontouchstart' in window);
            this.data.dev = isTouch ? 'mob' : 'pc';
        }
        this.updateUI();
    },

    save: function() {
        localStorage.setItem('popball_save', JSON.stringify(this.data));
        this.updateUI();
    },

    setDiff: function(val) {
        if (this.data.unlockedDiffs.includes(val)) { this.data.diff = val; this.save(); } 
        else { game.showToast("СЛОЖНОСТЬ ЗАКРЫТА 🔒"); }
    },
    setDev: function(val) { this.data.dev = val; this.save(); },
    
    // Новая функция смены языка
    setLang: function(val) {
        this.data.lang = val;
        this.save();
    },
    
    cheat: function() { this.data.coins += 1000; this.save(); game.showToast("ЧИТ-КОД: +1000 🪙"); },

    resetProgress: function() {
        if(confirm("Удалить весь прогресс?")) {
            localStorage.removeItem('popball_save');
            location.reload();
        }
    },

    updateUI: function() {
        const els = { 'menu-coins': this.data.coins, 'shop-coins': this.data.coins, 'v-rubies': this.data.rubies };
        for (let id in els) { const el = document.getElementById(id); if(el) el.innerText = els[id]; }
        
        ['std', 'pro', 'hard'].forEach(d => {
            const btn = document.getElementById('diff-' + d);
            if(btn) {
                const isUnlocked = this.data.unlockedDiffs.includes(d);
                btn.className = `opt-btn ${this.data.diff === d ? 'active' : ''} ${!isUnlocked ? 'opt-locked' : ''}`;
                btn.innerText = d.toUpperCase() + (isUnlocked ? '' : ' 🔒');
            }
        });
        
        ['pc', 'mob'].forEach(d => { document.getElementById('dev-'+d).className = `opt-btn ${this.data.dev === d ? 'active' : ''}`; });
        
        // Подсветка всех языков
        ['ru', 'en', 'es', 'zh', 'fr', 'de', 'pt'].forEach(l => {
            const btn = document.getElementById('lang-'+l);
            if(btn) btn.className = `opt-btn ${this.data.lang === l ? 'active' : ''}`;
        });

        if(typeof shop !== 'undefined') shop.updateHeader();
    }
};