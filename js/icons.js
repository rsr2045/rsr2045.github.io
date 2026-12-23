// Ícones originais, todos apontando para o norte (cima).
const svg = body => `<svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">${body}</svg>`;
export const VEHICLES = {
  car: svg(`<path d="M32 3c9 0 14 6 15 16l2 33c0 6-4 9-8 9H23c-4 0-8-3-8-9l2-33C18 9 23 3 32 3z" fill="#ff2e88" stroke="#fff" stroke-width="3"/>
    <path d="M22 23q10-5 20 0l-2 10H24zM24 46h16l2 7H22z" fill="#1d1b2e"/><path d="M29 6h6v15h-6zM29 34h6v11h-6z" fill="#8fe3d0"/>`),
  cart: svg(`<path d="M10 14h6v12h-6zM48 14h6v12h-6zM10 42h6v12h-6zM48 42h6v12h-6z" fill="#222"/>
    <path d="M16 12h32v46H16z" fill="#8f8f8f" stroke="#222" stroke-width="3"/><path d="M22 20h20v30H22z" fill="#8d5a2b"/>
    <path d="M28 2h8v6h6v6H22V8h6z" fill="#ffe14d" stroke="#222" stroke-width="2"/><path d="M26 26h6v6h-6zM34 36h6v6h-6z" fill="#b97a3d"/>`),
  horseshoe: svg(`<path d="M16 56C9 46 8 33 12 23 16 12 23 7 32 7s16 5 20 16c4 10 3 23-4 33l-10-4c5-8 6-16 4-23-2-6-5-10-10-10s-8 4-10 10c-2 7-1 15 4 23z" fill="#5a3a1c" stroke="#fff3da" stroke-width="3"/>
    <g fill="#f2c56b"><circle cx="18" cy="44" r="2.4"/><circle cx="17" cy="31" r="2.4"/><circle cx="23" cy="18" r="2.4"/><circle cx="41" cy="18" r="2.4"/><circle cx="47" cy="31" r="2.4"/><circle cx="46" cy="44" r="2.4"/></g>`),
  jet: svg(`<path d="M32 3l24 55-24-12L8 58z" fill="#061c2b" stroke="#00e5ff" stroke-width="4" stroke-linejoin="round"/>
    <path d="M32 17l9 26-9-5-9 5z" fill="#ff2bd1"/>`)
};
