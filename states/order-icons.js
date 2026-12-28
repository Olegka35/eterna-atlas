const orderFigures={
 'Голубь':'orders/dove.webp',
 'Мышь':'orders/mouse.webp',
 'Пёс':'orders/dog.webp',
 'Агнец':'orders/lamb.webp',
 'Единорог':'orders/unicorn.webp',
 'Лев':'orders/lion.webp',
 'Сова':'orders/owl.webp'
};

function orderIcon(sign){
 return `<button type="button" class="enlarge order-icon" aria-haspopup="dialog" aria-label="Увеличить знак · ${sign} со свечой"><img src="${orderFigures[sign]}" alt=""></button>`;
}
