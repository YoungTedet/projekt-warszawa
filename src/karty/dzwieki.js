// Krótkie dźwięki aplikacji „Twoja Talia”, liczone na żywo (bez nagrań). Idą szyną radia, jak reszta telefonu.
export function dzwiekiKart(sound) {
  const h = (f, t, g, q = 1.2, o = {}) => sound.hit(f, t, g, q, 'bandpass', { to: sound.bus.radio, ...o }), n = (f, t, g, o = {}) => sound.tone(f, t, g, { to: sound.bus.radio, type: 'triangle', attack: 0.004, ...o });
  const gama = (nuty, co, t, g) => nuty.forEach((f, i) => n(f, t, g, { delay: i * co }));
  const D = {
    krok: () => h(2600, 0.02, 0.1, 2.5), klik: () => { h(1900, 0.03, 0.22, 2.2); n(880, 0.05, 0.04); }, karta: () => { h(3400, 0.07, 0.28, 0.8, { slide: 0.45 }); h(900, 0.05, 0.2, 1.4, { delay: 0.05 }); },
    wez: () => { h(2800, 0.06, 0.24, 0.9, { slide: 0.5 }); n(523, 0.1, 0.09, { delay: 0.03 }); n(784, 0.14, 0.08, { delay: 0.09 }); }, odloz: () => { h(1500, 0.08, 0.24, 0.9, { slide: 0.5 }); n(392, 0.12, 0.07, { delay: 0.02 }); }, gotowa: () => gama([523, 659, 784, 1047], 0.07, 0.3, 0.1),
    szelest: () => { for (let i = 0; i < 6; i++) h(3000 + 700 * (i % 3), 0.05, 0.2, 0.8, { delay: i * 0.085 }); }, rozdarcie: () => { h(1800, 0.42, 0.5, 0.6, { slide: 2.6 }); h(5200, 0.3, 0.26, 0.9, { delay: 0.05, slide: 1.4 }); },
    rzadka: () => { D.karta(); gama([659, 880], 0.08, 0.3, 0.09); }, epicka: () => { D.karta(); gama([523, 698, 880, 1047], 0.075, 0.45, 0.1); }, legendarna: () => { D.karta(); gama([392, 523, 659, 784, 1047, 1319], 0.085, 0.8, 0.11); n(196, 1.1, 0.12, { attack: 0.02 }); h(6000, 0.9, 0.08, 0.7, { delay: 0.4, slide: 1.3 }); },
  };
  // Ekran partii: proste fale prostokątne, jak w starych konsolach.
  const q = (f, t, g, o = {}) => n(f, t, g, { type: 'square', attack: 0.001, ...o }), nuty = (l, co, t, g) => l.forEach((f, i) => f && q(f, t, g, { delay: i * co }));
  Object.assign(D, {
    'p-krok': () => q(880, 0.03, 0.035), 'p-litera': () => q(1320, 0.012, 0.012), 'p-klik': () => nuty([988, 1319], 0.045, 0.05, 0.04), 'p-karta': () => { h(1400, 0.05, 0.22, 0.7, { slide: 0.4 }); nuty([330, 494], 0.04, 0.05, 0.05); }, 'p-odloz': () => nuty([220, 165], 0.08, 0.09, 0.05), 'p-gotowa': () => nuty([523, 659, 784, 1047], 0.06, 0.07, 0.045), 'p-szelest': () => { for (let i = 0; i < 4; i++) h(2400, 0.03, 0.14, 0.8, { delay: i * 0.06 }); },
    'p-mrok': () => nuty([196, 233, 277, 330, 392, 466, 554, 659], 0.045, 0.05, 0.045), 'p-wygrana': () => { nuty([523, 523, 523, 659, 0, 587, 659, 784, 0, 1047], 0.105, 0.12, 0.05); nuty([262, 0, 262, 330, 0, 294, 330, 392, 0, 523], 0.105, 0.14, 0.04); }, 'p-przegrana': () => nuty([392, 370, 349, 330, 0, 262], 0.14, 0.16, 0.045),
  });
  // Nowoczesny wygląd partii: miękkie, okrągłe tony.
  const m = (l, co, t, g) => l.forEach((f, i) => { if (!f) return; n(f, t, g, { type: 'sine', delay: i * co }); n(f * 3, t * 0.35, g * 0.25, { type: 'sine', delay: i * co }); });
  Object.assign(D, {
    'n-krok': () => m([1175], 0, 0.06, 0.05), 'n-klik': () => m([784, 1175], 0.05, 0.12, 0.08), 'n-karta': () => { h(2600, 0.06, 0.24, 0.8, { slide: 0.45 }); m([587, 880], 0.05, 0.14, 0.07); }, 'n-odloz': () => m([392, 311], 0.08, 0.16, 0.08), 'n-gotowa': () => m([523, 659, 784, 1047], 0.07, 0.3, 0.08), 'n-szelest': D.szelest,
    'n-mrok': () => { h(900, 0.45, 0.3, 0.6, { slide: 3.2 }); m([392, 523, 784], 0.09, 0.3, 0.07); }, 'n-wygrana': () => m([523, 659, 784, 0, 659, 784, 1047, 0, 1319], 0.1, 0.4, 0.09), 'n-przegrana': () => m([523, 466, 392, 0, 311], 0.15, 0.4, 0.08),
  });
  return (nazwa) => { if (sound.ctx) D[nazwa]?.(); };
}
