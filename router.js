const router = {
    goTo: function(pageId) {
        // Скрываем все страницы
        document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
        
        // Показываем нужную
        const target = document.getElementById(pageId + '-page');
        if (target) target.classList.add('active');

        // Управление HUD (показываем только если страница пустая, т.е. игра идет)
        // В нашем случае игра не имеет своей "страницы" с контентом, она прозрачная.
        // Поэтому если мы не в меню/магазине/настройках - мы в игре.
        const hud = document.getElementById('hud-layer');
        if (pageId === 'game') {
            hud.classList.add('active');
        } else {
            hud.classList.remove('active');
        }
    }
};