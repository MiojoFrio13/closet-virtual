// Contas do closet, sem tela: dá para testar com `node teste.js`.
(function (raiz) {
  const TIPOS = [
    { id: 'camisetas', nome: 'Camisetas' },
    { id: 'camisas', nome: 'Camisas e polos' },
    { id: 'casacos', nome: 'Blusas e casacos' },
    { id: 'calcas', nome: 'Calças' },
    { id: 'bermudas', nome: 'Bermudas e shorts' },
    { id: 'calcados', nome: 'Calçados', prateleira: true },
    { id: 'acessorios', nome: 'Acessórios', prateleira: true },
    { id: 'intimas', nome: 'Meias e íntimas', prateleira: true },
    { id: 'outros', nome: 'Outros', prateleira: true },
  ];

  const CORES = [
    { id: 'preto', nome: 'Preto', hex: '#1c1c1e' },
    { id: 'cinza', nome: 'Cinza', hex: '#8d9196' },
    { id: 'branco', nome: 'Branco', hex: '#ffffff' },
    { id: 'bege', nome: 'Bege', hex: '#d9c4a0' },
    { id: 'marrom', nome: 'Marrom', hex: '#6f4a2f' },
    { id: 'vermelho', nome: 'Vermelho', hex: '#c0262d' },
    { id: 'rosa', nome: 'Rosa', hex: '#eb8fb4' },
    { id: 'laranja', nome: 'Laranja', hex: '#e87a24' },
    { id: 'amarelo', nome: 'Amarelo', hex: '#f0c92f' },
    { id: 'verde', nome: 'Verde', hex: '#3d7d4c' },
    { id: 'azul', nome: 'Azul', hex: '#2f5da8' },
    { id: 'roxo', nome: 'Roxo', hex: '#6e4597' },
    { id: 'estampado', nome: 'Estampado', hex: null },
  ];

  function nomeDaCor(r, g, b) {
    const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
    const v = max / 255, s = max ? d / max : 0;
    if (v < 0.18) return 'preto';
    if (s < 0.13) return v > 0.84 ? 'branco' : v < 0.3 ? 'preto' : 'cinza';
    let h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    if (h < 15 || h >= 345) return s < 0.55 && v > 0.7 ? 'rosa' : 'vermelho';
    if (h < 70 && s < 0.4 && v > 0.6) return 'bege';
    if (h < 45) return v < 0.65 ? 'marrom' : 'laranja';
    if (h < 70) return 'amarelo';
    if (h < 170) return 'verde';
    if (h < 255) return 'azul';
    if (h < 290) return 'roxo';
    return v < 0.5 ? 'roxo' : 'rosa';
  }

  // Cor que mais aparece. Sem recorte, olha só o miolo da foto, onde a peça costuma estar.
  function corDominante(px, w, h, recortada) {
    const votos = {};
    const mx = recortada ? 0 : w >> 2, my = recortada ? 0 : h >> 2;
    for (let y = my; y < h - my; y += 3) for (let x = mx; x < w - mx; x += 3) {
      const i = (y * w + x) * 4;
      if (px[i + 3] < 200) continue;
      const cor = nomeDaCor(px[i], px[i + 1], px[i + 2]);
      votos[cor] = (votos[cor] || 0) + 1;
    }
    return Object.keys(votos).sort((a, b) => votos[b] - votos[a])[0] || 'estampado';
  }

  // Apaga o fundo a partir das bordas. Altera `px` e devolve a caixa da peça, ou null se o
  // fundo não for liso (nesse caso `px` fica intacto).
  // shortcut: só fundo liso e de cor diferente da peça; trocar por um modelo de IA se não bastar.
  // `forca` vai de 0 a 100. Com `manual`, aceita fundo menos liso, porque a pessoa está vendo o resultado.
  function recortar(px, w, h, forca = 50, manual = false) {
    const limite = 8 + forca * 0.68, sombra = limite * 1.9;
    const borda = [];
    for (let x = 0; x < w; x++) borda.push(x, (h - 1) * w + x);
    for (let y = 1; y < h - 1; y++) borda.push(y * w, y * w + w - 1);
    const meio = c => borda.map(p => px[p * 4 + c]).sort((a, b) => a - b)[borda.length >> 1];
    const fundo = [meio(0), meio(1), meio(2)];
    const dist = p => Math.hypot(px[p * 4] - fundo[0], px[p * 4 + 1] - fundo[1], px[p * 4 + 2] - fundo[2]);
    const passo = (p, q) => Math.hypot(px[p * 4] - px[q * 4], px[p * 4 + 1] - px[q * 4 + 1], px[p * 4 + 2] - px[q * 4 + 2]);

    const fora = new Uint8Array(w * h), fila = new Int32Array(w * h);
    let fim = 0;
    for (const p of borda) if (!fora[p] && dist(p) < limite) { fora[p] = 1; fila[fim++] = p; }
    if (fim < borda.length * (manual ? 0.2 : 0.6)) return null;
    for (let i = 0; i < fim; i++) {
      const p = fila[i], x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= w * h || fora[q]) continue;
        const d = dist(q);
        // O segundo caso segue sombras suaves do tecido no fundo.
        if (d < limite || (d < sombra && passo(p, q) < 6)) { fora[q] = 1; fila[fim++] = q; }
      }
    }
    const parte = fim / (w * h);
    if (parte < 0.08 || parte > 0.94) return null;

    for (let p = 0; p < w * h; p++) {
      if (fora[p]) { px[p * 4 + 3] = 0; continue; }
      const x = p % w;
      if ((x > 0 && fora[p - 1]) || (x < w - 1 && fora[p + 1]) || fora[p - w] || fora[p + w]) px[p * 4 + 3] = 130;
    }
    return caixaDaPeca(px, w, h);
  }

  // Caixa do que não é transparente, ou null se não sobrar peça.
  function caixaDaPeca(px, w, h) {
    const linhas = new Int32Array(h), colunas = new Int32Array(w);
    for (let p = 0; p < w * h; p++) if (px[p * 4 + 3] > 20) { linhas[(p / w) | 0]++; colunas[p % w]++; }
    // Ignora sujeirinhas: a linha ou coluna precisa ter pelo menos 2% de peça.
    const faixa = (lista, minimo) => {
      let a = 0, b = lista.length - 1;
      while (a < b && lista[a] < minimo) a++;
      while (b > a && lista[b] < minimo) b--;
      return [a, b - a + 1];
    };
    const [x, larg] = faixa(colunas, h * 0.02), [y, alt] = faixa(linhas, w * 0.02);
    return larg < 8 || alt < 8 ? null : { x, y, w: larg, h: alt };
  }

  // PNG que já veio sem fundo.
  function jaRecortada(px) {
    let vazios = 0;
    for (let i = 3; i < px.length; i += 4) if (px[i] < 10) vazios++;
    return vazios > px.length / 4 * 0.05;
  }

  // Altura de 0 a 1 em cada ponto, como se a peça estivesse cheia de ar: zero na borda, um no miolo.
  function relevo(px, w, h) {
    const d = new Float32Array(w * h), em = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++)
      // Pixel meio transparente vale só a parte coberta: a borda sai lisa, sem degraus.
      d[y * w + x] = px[(y * w + x) * 4 + 3] < 250 ? px[(y * w + x) * 4 + 3] / 255 : Math.min(em(x - 1, y) + 1, em(x, y - 1) + 1, em(x - 1, y - 1) + 1.4, em(x + 1, y - 1) + 1.4);
    let max = 1;
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      d[i] = Math.min(d[i], em(x + 1, y) + 1, em(x, y + 1) + 1, em(x + 1, y + 1) + 1.4, em(x - 1, y + 1) + 1.4);
      if (d[i] > max) max = d[i];
    }
    let z = d.map(v => Math.sqrt(1 - (1 - Math.max(0, v - 1) / max) ** 2));
    for (let vez = 0; vez < 8; vez++) z = z.map((v, i) => {
      if (d[i] <= 1) return 0; // frente e costas se encontram na borda
      const x = i % w, y = (i / w) | 0, de = (a, b) => a < 0 || b < 0 || a >= w || b >= h ? 0 : z[b * w + a];
      return (v * 2 + de(x - 1, y) + de(x + 1, y) + de(x, y - 1) + de(x, y + 1)) / 6;
    });
    return z;
  }

  const simples = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function filtrar(pecas, busca, cor) {
    const palavras = simples(busca).split(/\s+/).filter(Boolean);
    return pecas.filter(p => {
      if (cor && p.cor !== cor) return false;
      const tipo = TIPOS.find(t => t.id === p.tipo), c = CORES.find(k => k.id === p.cor);
      const texto = simples([p.nome, p.nota, tipo && tipo.nome, c && c.nome].join(' '));
      return palavras.every(q => texto.includes(q));
    });
  }

  // Um look é uma lista de até 3 ids de peças.
  const lerLooks = lista => Array.isArray(lista) ? lista.filter(l => Array.isArray(l) && l.length > 0 && l.length <= 3 && l.every(id => typeof id === 'string')) : [];

  // Usos: { '2026-12-30': ['id', 'id'] }
  function lerUsos(dados) {
    const usos = {};
    if (dados && typeof dados === 'object') for (const [dia, ids] of Object.entries(dados))
      if (/^\d{4}-\d\d-\d\d$/.test(dia) && lerLooks([ids]).length) usos[dia] = ids;
    return usos;
  }
  const diasDeUso = (usos, id) => Object.keys(usos).filter(dia => usos[dia].includes(id)).sort();
  const jaUsados = (usos, a, b) => Object.values(usos).some(ids => ids.includes(a) && ids.includes(b));

  // Confere um backup antes de gravar. Lança erro se o arquivo não for do closet.
  function lerBackup(texto) {
    let dados;
    try { dados = JSON.parse(texto); } catch { throw new Error('Este arquivo não é um backup do closet.'); }
    if (!dados || dados.app !== 'closet-virtual' || !Array.isArray(dados.pecas)) throw new Error('Este arquivo não é um backup do closet.');
    const imagem = s => typeof s === 'string' && /^data:image\/(jpeg|png|webp);base64,/.test(s);
    const pecas = dados.pecas.filter(p => p && typeof p.id === 'string' && imagem(p.foto)).map(p => ({
      id: p.id,
      tipo: TIPOS.some(t => t.id === p.tipo) ? p.tipo : null,
      cor: CORES.some(c => c.id === p.cor) ? p.cor : 'estampado',
      nome: String(p.nome || '').slice(0, 60),
      nota: String(p.nota || '').slice(0, 300),
      foto: p.foto,
      recorte: imagem(p.recorte) ? p.recorte : null,
      semFundo: !!p.semFundo && imagem(p.recorte),
      suja: !!p.suja,
      forca: p.forca >= 0 && p.forca <= 100 ? Number(p.forca) : 50,
      criada: Number(p.criada) || 0,
      alterada: Number(p.alterada) || 0,
    }));
    return { pecas, looks: lerLooks(dados.looks), usos: lerUsos(dados.usos) };
  }

  const api = { TIPOS, CORES, nomeDaCor, corDominante, recortar, caixaDaPeca, jaRecortada, relevo, filtrar, lerLooks, lerUsos, diasDeUso, jaUsados, lerBackup };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Logica = api;
})(this);
