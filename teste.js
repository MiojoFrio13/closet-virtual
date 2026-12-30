// Rode com: node teste.js
const assert = require('assert');
const L = require('./logica.js');

// Cores
for (const [rgb, nome] of [
  [[15, 15, 18], 'preto'], [[245, 245, 243], 'branco'], [[130, 132, 135], 'cinza'],
  [[30, 45, 90], 'azul'], [[70, 100, 140], 'azul'], [[190, 30, 40], 'vermelho'],
  [[215, 195, 160], 'bege'], [[100, 65, 40], 'marrom'], [[60, 120, 70], 'verde'],
  [[240, 200, 50], 'amarelo'], [[240, 150, 180], 'rosa'],
]) assert.strictEqual(L.nomeDaCor(...rgb), nome, rgb.join());

// Recorte: peça azul em fundo claro com sombra suave
const w = 100, h = 100;
const cena = (fundo, peca) => {
  const px = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dentro = x >= 30 && x < 70 && y >= 20 && y < 80;
    px.set([...(dentro ? peca : fundo(x, y)), 255], (y * w + x) * 4);
  }
  return px;
};
let px = cena(x => [230 - x / 4, 228 - x / 4, 225 - x / 4], [40, 70, 150]);
assert.deepStrictEqual(L.recortar(px, w, h), { x: 30, y: 20, w: 40, h: 60 });
assert.strictEqual(px[3], 0);
assert.strictEqual(px[(50 * w + 50) * 4 + 3], 255);
assert.strictEqual(L.corDominante(px, w, h, true), 'azul');

// Fundo bagunçado: não recorta e não mexe na foto
px = cena((x, y) => ((x >> 3) + (y >> 3)) % 2 ? [20, 20, 20] : [240, 200, 60], [40, 70, 150]);
const antes = px.slice();
assert.strictEqual(L.recortar(px, w, h), null);
assert.deepStrictEqual(px, antes);

// Busca sem acento, por tipo, cor e nota
const pecas = [
  { id: '1', tipo: 'calcas', cor: 'azul', nome: 'Jeans reta', nota: '' },
  { id: '2', tipo: 'camisetas', cor: 'preto', nome: '', nota: 'gaveta de cima' },
];
const ids = (b, c) => L.filtrar(pecas, b, c).map(p => p.id).join();
assert.strictEqual(ids('calca'), '1');
assert.strictEqual(ids('camiseta preto'), '2');
assert.strictEqual(ids('gaveta'), '2');
assert.strictEqual(ids('', 'azul'), '1');
assert.strictEqual(ids('gaveta', 'azul'), '');

// Backup
assert.throws(() => L.lerBackup('oi'));
assert.throws(() => L.lerBackup('{"app":"outro","pecas":[]}'));
const { pecas: lidas, looks } = L.lerBackup(JSON.stringify({ app: 'closet-virtual', pecas: [
  { id: 'a', tipo: 'inventado', cor: 'azul', foto: 'data:image/jpeg;base64,AA', semFundo: true },
  { id: 'b', foto: 'https://exemplo.com/x.jpg' },
], looks: [['a', 'b'], [1], 'x', []] }));
assert.deepStrictEqual(looks, [['a', 'b']]);
assert.deepStrictEqual(L.lerLooks(null), []);
assert.strictEqual(lidas.length, 1);
assert.strictEqual(lidas[0].tipo, null);
assert.strictEqual(lidas[0].semFundo, false);

console.log('Tudo certo.');
