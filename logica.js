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
  function recortar(px, w, h) {
    const borda = [];
    for (let x = 0; x < w; x++) borda.push(x, (h - 1) * w + x);
    for (let y = 1; y < h - 1; y++) borda.push(y * w, y * w + w - 1);
    const meio = c => borda.map(p => px[p * 4 + c]).sort((a, b) => a - b)[borda.length >> 1];
    const fundo = [meio(0), meio(1), meio(2)];
    const dist = p => Math.hypot(px[p * 4] - fundo[0], px[p * 4 + 1] - fundo[1], px[p * 4 + 2] - fundo[2]);
    const passo = (p, q) => Math.hypot(px[p * 4] - px[q * 4], px[p * 4 + 1] - px[q * 4 + 1], px[p * 4 + 2] - px[q * 4 + 2]);

    const fora = new Uint8Array(w * h), fila = new Int32Array(w * h);
    let fim = 0;
    for (const p of borda) if (!fora[p] && dist(p) < 42) { fora[p] = 1; fila[fim++] = p; }
    if (fim < borda.length * 0.6) return null;
    for (let i = 0; i < fim; i++) {
      const p = fila[i], x = p % w;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w]) {
        if (q < 0 || q >= w * h || fora[q]) continue;
        const d = dist(q);
        // O segundo caso segue sombras suaves do tecido no fundo.
        if (d < 42 || (d < 80 && passo(p, q) < 6)) { fora[q] = 1; fila[fim++] = q; }
      }
    }
    const parte = fim / (w * h);
    if (parte < 0.08 || parte > 0.94) return null;

    const linhas = new Int32Array(h), colunas = new Int32Array(w);
    for (let p = 0; p < w * h; p++) {
      if (fora[p]) { px[p * 4 + 3] = 0; continue; }
      const x = p % w;
      linhas[(p / w) | 0]++; colunas[x]++;
      if ((x > 0 && fora[p - 1]) || (x < w - 1 && fora[p + 1]) || fora[p - w] || fora[p + w]) px[p * 4 + 3] = 130;
    }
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
      criada: Number(p.criada) || 0,
      alterada: Number(p.alterada) || 0,
    }));
    return { pecas, looks: lerLooks(dados.looks) };
  }

  const api = { TIPOS, CORES, nomeDaCor, corDominante, recortar, filtrar, lerLooks, lerBackup };
  if (typeof module !== 'undefined') module.exports = api; else raiz.Logica = api;
})(this);
