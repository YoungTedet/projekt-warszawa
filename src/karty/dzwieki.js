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
  return (nazwa) => { if (sound.ctx) D[nazwa]?.(); };
}
