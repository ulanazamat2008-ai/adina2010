// Браузердің өзі ғана орындай алатын шағын әрекеттер. Қалған логика C# пен C++ тілдерінде.
window.site = {
    scrollTo: id => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }),
    setHash: route => { location.hash = route; },
    scrollTop: () => window.scrollTo(0, 0),
    setBodyClass: name => { document.body.className = name; },
    showFirstError: formId => requestAnimationFrame(() => {
        const field = document.querySelector('#' + formId + ' .is-invalid');
        if (!field) return;
        window.scrollTo({ top: Math.max(field.getBoundingClientRect().top + window.scrollY - 120, 0), behavior: 'smooth' });
        if (field.matches('input, textarea, select')) field.focus({ preventScroll: true });
    })
};

// Басты беттегі тау қабаттарының параллакс эффекті
let ticking = false;
window.addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
        ticking = false;
        document.querySelectorAll('.lp-hero .ly').forEach(layer => {
            layer.style.transform = `translateY(${(window.scrollY * layer.dataset.d).toFixed(1)}px)`;
        });
    });
});
