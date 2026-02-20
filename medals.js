/**
 * МОДУЛЬ МЕДАЛЕЙ (ACHIEVEMENTS)
 */
const medals = {
    defs: [
        { id: 'player',     type: 'badge', style: 'badge-player', icon: 'P',    t: 'ИГРОК', d: 'Звучит гордо. Начало пути.', b_key: 'ИГРОК', req: '' },
        { id: 'gold_std',   type: 'icon',  style: '',             icon: '🥇',   t: 'ЗОЛОТОЙ КУБОК',   d: 'За прохождение Стандарта.',   req: 'STD LVL 50' },
        { id: 'gold_pro',   type: 'icon',  style: '',             icon: '👑',   t: 'КОРОНА PRO',  d: 'За прохождение PRO режима.',  req: 'PRO LVL 50' },
        { id: 'ruby',       type: 'icon',  style: '',             icon: '💎',   t: 'АЛМАЗ',    d: 'Знак истинного Чемпиона (HARD).',    req: 'HARD LVL 50' },
        { id: 'collector',  type: 'badge', style: 'badge-col',    icon: 'C',    t: 'КОЛЛЕКЦИОНЕР', d: 'Собраны все обычные скины.', c_badge: 'КОЛЛЕКЦИЯ', req: 'ВСЕ ОБЫЧНЫЕ' },
        { id: 'planet_col', type: 'badge', style: 'badge-space',  icon: '🪐',   t: 'КОСМОС', d: 'Собраны все космические скины.', pl_badge: 'КОСМОС', req: 'ВЕСЬ КОСМОС' },
        { id: 'secret_god', type: 'icon',  style: '',             icon: '🏆',   t: 'БОГ РАНДОМА', d: 'Выпал шанс 3%!', req: 'СЕКРЕТНЫЙ ДРОП' },
        { id: 'magnate',    type: 'icon',  style: '',             icon: '🎩',   t: 'ТИТУЛ МАГНАТ',d: 'Вся коллекция собрана!',req: 'ВСЕ СКИНЫ' },
        { id: 'champion',   type: 'icon',  style: '',             icon: '🛡️',   t: 'АБСОЛЮТНЫЙ ЧЕМПИОН',d: 'Получены все медали.',req: 'ВСЕ МЕДАЛИ' }
    ],

    init: function() {
        this.render();
        this.updateMenu(); // Рисуем в меню при старте
    },

    // Отрисовка страницы медалей
    render: function() {
        const grid = document.getElementById('medals-grid');
        const countDisplay = document.getElementById('m-count');
        if (!grid) return; grid.innerHTML = '';
        this.checkChampion();

        const myMedals = settings.data.my_medals || [];
        if (countDisplay) countDisplay.innerText = myMedals.length;

        this.defs.forEach(def => {
            const isUnlocked = myMedals.includes(def.id);
            const item = document.createElement('div');
            let className = 'medal-slot';
            if (!isUnlocked) className += ' empty';
            if (def.id === 'secret_god' && !isUnlocked) className += ' secret-locked';
            
            item.className = className;
            let innerHTML = '';
            if (isUnlocked) {
                if (def.type === 'badge') innerHTML = `<div class="custom-badge ${def.style}">${def.b_key || 'BADGE'}</div>`;
                else innerHTML = def.icon;
            } else {
                innerHTML = (def.id === 'secret_god') ? '???' : '🔒';
            }
            item.innerHTML = innerHTML;
            item.onclick = () => this.showInfo(def, isUnlocked);
            grid.appendChild(item);
        });
    },

    // НОВАЯ ФУНКЦИЯ: Показать медали в главном меню
    updateMenu: function() {
        const container = document.getElementById('menu-medals');
        if(!container) return;
        container.innerHTML = '';
        
        const myMedals = settings.data.my_medals || [];
        
        // Рисуем только открытые
        this.defs.forEach(def => {
            if(myMedals.includes(def.id)) {
                const el = document.createElement('div');
                // Уменьшенная копия стилей
                if (def.type === 'badge') {
                    el.innerHTML = `<div class="custom-badge ${def.style}" style="width:20px; height:20px; font-size:4px; box-shadow:none; border:1px solid #fff;">${def.b_key?def.b_key[0]:'B'}</div>`;
                } else {
                    el.style.fontSize = "16px";
                    el.innerText = def.icon;
                }
                container.appendChild(el);
            }
        });
    },

    showInfo: function(def, isUnlocked) {
        const nameEl = document.getElementById('m-name');
        const descEl = document.getElementById('m-desc');
        const reqEl = document.getElementById('m-req');
        if (isUnlocked) {
            nameEl.innerText = def.t; nameEl.style.color = "#fff"; descEl.innerText = def.d; reqEl.innerText = "";
        } else {
            if (def.id === 'secret_god') { nameEl.innerText = "???"; descEl.innerText = "???"; }
            else { nameEl.innerText = def.t; nameEl.style.color = "#888"; descEl.innerText = def.d; reqEl.innerText = "ТРЕБОВАНИЕ: " + def.req; }
        }
    },

    unlock: function(id) {
        if (!settings.data.my_medals.includes(id)) {
            settings.data.my_medals.push(id);
            settings.save();
            if(typeof game !== 'undefined' && game.showToast) game.showToast(`🏆 МЕДАЛЬ: ${id.toUpperCase()}`);
            this.render();
            this.updateMenu(); // Обновляем меню сразу
        }
    },
    
    checkChampion: function() {
        const my = settings.data.my_medals;
        const allExceptChamp = this.defs.filter(d => d.id !== 'champion').map(d => d.id);
        const hasAll = allExceptChamp.every(id => my.includes(id));
        if(hasAll) this.unlock('champion');
    }
};