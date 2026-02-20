const shop = {
    skinsStd: [
        {id:'def', i:'🔴', p:0},
        {id:'ck', i:'🍪', p:100}, {id:'bl', i:'🎈', p:100}, {id:'bm', i:'💣', p:100},
        {id:'fb', i:'⚽', p:100}, {id:'bb', i:'🏀', p:100},
        {id:'st', i:'🪨', p:100}, {id:'pz', i:'🍕', p:100},
        {id:'sm', i:'😎', p:100}, {id:'gh', i:'👻', p:100},
        {id:'an', i:'😡', p:100}, {id:'eb', i:'🎱', p:100}, 
        {id:'yy', i:'☯️', p:100}, {id:'sk', i:'💀', p:100}
    ],
    skinsPrem: [
        {id:'ea', i:'🌍', p:500}, {id:'mn', i:'🌑', p:500},
        {id:'ma', i:'🪐', p:500}, {id:'sn', i:'☀️', p:500}, 
        {id:'cm', i:'☄️', p:500}, {id:'rk', i:'🚀', p:500}
    ],
    secret: {id:'sec', i:'🏆', p:0, type:'secret'},
    magnate: {id:'magnate', i:'🎩', p:0, type:'magnate'},
    coinReward: {id:'coins', i:'🪙', p:0, type:'coin'},

    init: function() { this.render(); },
    updateHeader: function() { const el = document.getElementById('shop-coins'); if(el) el.innerText = settings.data.coins; },

    render: function() {
        const list = document.getElementById('shop-list');
        if (!list) return;
        list.innerHTML = '';
        const box = document.createElement('div');
        box.className = 'card mystery-box';
        box.innerHTML = `<div class="mystery-icon">🎁</div><div class="skin-price">250 🪙</div><div style="font-size:10px; font-weight:900; color:var(--gold); margin-top:5px;">ТАЙНЫЙ ЯЩИК</div>`;
        box.onclick = () => this.startSpin();
        list.appendChild(box);
        this.addHeader(list, "ОБЫЧНЫЕ (100)"); this.skinsStd.forEach(s => this.addItem(list, s));
        this.addHeader(list, "ПЛАНЕТАРНЫЕ (500)"); this.skinsPrem.forEach(s => this.addItem(list, s));
        if(settings.data.inventory.includes('sec')) { this.addHeader(list, "СЕКРЕТНЫЙ"); this.addItem(list, this.secret); }
        this.updateHeader();
    },

    addHeader: function(parent, text) { const h = document.createElement('div'); h.className = 'shop-header'; h.innerText = text; parent.appendChild(h); },
    addItem: function(parent, item) {
        const owned = settings.data.inventory.includes(item.id);
        const active = settings.data.skin === item.id;
        const card = document.createElement('div');
        card.className = `card ${active ? 'active' : ''}`;
        if(item.id === 'sec') card.style.borderColor = 'var(--gold)';
        card.innerHTML = `<div class="skin-icon">${item.id === 'def' ? '⭕' : item.i}</div><div class="skin-price">${owned ? '' : item.p + " 🪙"}</div><div style="font-size:10px; font-weight:900; opacity:0.8; margin-top:5px;">${active ? "ГОТОВО" : (owned ? "ВЫБРАТЬ" : "КУПИТЬ")}</div>`;
        card.onclick = () => this.buy(item);
        parent.appendChild(card);
    },

    buy: function(item) {
        if(item.id === 'sec' && !settings.data.inventory.includes('sec')) return;
        if (settings.data.inventory.includes(item.id)) {
            settings.data.skin = item.id; settings.save(); this.render();
        } else if (settings.data.coins >= item.p) {
            settings.data.coins -= item.p; settings.data.inventory.push(item.id); settings.data.skin = item.id;
            if(typeof medals !== 'undefined') {
                const inv = settings.data.inventory;
                const allStd = this.skinsStd.every(s => inv.includes(s.id));
                const allPrem = this.skinsPrem.every(s => inv.includes(s.id));
                if(allStd) medals.unlock('collector');
                if(allPrem) medals.unlock('planet_col');
            }
            settings.save(); this.render(); game.showToast("КУПЛЕНО!");
        } else { game.showToast("НЕ ХВАТАЕТ МОНЕТ!"); }
    },

    startSpin: function() {
        if (settings.data.coins < 250) { game.showToast("НУЖНО 250 🪙"); return; }
        
        // --- УМНАЯ ЛОГИКА ВЫБОРА ---
        const allSkins = [...this.skinsStd, ...this.skinsPrem];
        // Фильтруем: оставляем только те, которых НЕТ в инвентаре
        const unowned = allSkins.filter(s => !settings.data.inventory.includes(s.id));
        const hasSecret = settings.data.inventory.includes('sec');
        
        // Если не осталось скинов (и секрет есть), включаем Магната
        let isMagnateMode = (unowned.length === 0 && hasSecret);
        
        settings.data.coins -= 250; settings.save(); this.updateHeader();
        let winner; const rand = Math.random() * 100;

        if (isMagnateMode) {
            if (rand < 3) winner = this.magnate; else winner = this.coinReward;
        } else {
            // Если секретки нет - шанс на нее 3%
            if (!hasSecret && rand < 3) winner = this.secret;
            else { 
                // Если есть доступные скины - выбираем из них
                if (unowned.length > 0) winner = unowned[Math.floor(Math.random() * unowned.length)]; 
                // Если скинов нет, но секрет не выпал (97%), даем монеты
                else winner = this.coinReward; 
            }
        }
        this.animateSpin(winner, isMagnateMode, unowned);
    },

    animateSpin: function(winner, isMagnateMode, unownedSkins) {
        router.goTo('spin');
        const strip = document.getElementById('spin-strip');
        const resArea = document.getElementById('spin-result-area');
        const btn = document.getElementById('btn-spin-back');
        const status = document.getElementById('spin-status');

        strip.innerHTML = ''; strip.style.transition = 'none'; strip.style.transform = 'translateX(0)';
        resArea.innerHTML = ''; btn.style.display = 'none';
        status.innerText = isMagnateMode ? "РЕЖИМ МАГНАТА..." : "КРУТИМ...";

        const items = [];
        
        // --- ФОРМИРОВАНИЕ ПУЛА ДЛЯ ЛЕНТЫ (VISUALS) ---
        let pool = [];
        if (isMagnateMode) {
            pool = [this.coinReward, this.coinReward, this.coinReward, this.magnate];
        } else {
            // Если есть некупленные скины, показываем их в ленте
            if (unownedSkins && unownedSkins.length > 0) {
                pool = [...unownedSkins];
            } else {
                // Если остался только секрет
                pool = [this.coinReward, this.coinReward, this.secret]; 
            }
            // Добавляем Секрет в ленту для красоты, даже если шанс мал
            if(!settings.data.inventory.includes('sec')) pool.push(this.secret);
        }

        // Заполняем ленту (25 элементов)
        for(let i=0; i<25; i++) { 
            if(i === 20) items.push(winner); 
            else items.push(pool[Math.floor(Math.random() * pool.length)]); 
        }

        items.forEach(item => {
            const div = document.createElement('div');
            let cls = 'spin-item';
            if(item.id === 'sec') cls += ' secret';
            // Проверяем, планета ли это (для темного фона)
            if(this.skinsPrem.some(s => s.id === item.id)) cls += ' premium';
            
            div.className = cls; div.innerText = item.i; strip.appendChild(div);
        });

        setTimeout(() => {
            const offset = -2300 + (Math.random() * 40 - 20);
            strip.style.transition = 'transform 6s cubic-bezier(0.1, 0.9, 0.3, 1)';
            strip.style.transform = `translateX(${offset}px)`;
        }, 50);

        setTimeout(() => { this.finishSpin(winner); }, 6100);
    },

    finishSpin: function(winner) {
        const resArea = document.getElementById('spin-result-area');
        const btn = document.getElementById('btn-spin-back');
        const status = document.getElementById('spin-status');
        const msg = winner.id === 'coins' ? `+200 МОНЕТ` : `ВЫПАЛО: ${winner.i}`;
        status.innerText = msg;
        resArea.innerHTML = `<div class="spin-big-icon">${winner.i}</div>`;
        btn.style.display = 'block';

        if (winner.id === 'coins') settings.data.coins += 200;
        else if (winner.id === 'magnate') { if(typeof medals !== 'undefined') medals.unlock('magnate'); }
        else {
            settings.data.inventory.push(winner.id); settings.data.skin = winner.id;
            if(winner.id === 'sec' && typeof medals !== 'undefined') medals.unlock('secret_god');
            if(typeof medals !== 'undefined') {
                const inv = settings.data.inventory;
                const allStd = this.skinsStd.every(s => inv.includes(s.id));
                const allPrem = this.skinsPrem.every(s => inv.includes(s.id));
                if(allStd) medals.unlock('collector');
                if(allPrem) medals.unlock('planet_col');
            }
        }
        settings.save(); this.render();
    }
};