# Meu closet

Mostra todas as suas roupas penduradas na tela, para não precisar abrir o guarda-roupa.

**Abrir:** https://miojofrio13.github.io/closet-virtual/

- Também funciona abrindo `index.html` no navegador. Não precisa instalar nada.
- **Adicionar fotos** aceita várias de uma vez. O app recorta o fundo liso, reconhece a cor e pergunta só o tipo.
- As fotos ficam só no navegador (IndexedDB), nunca no repositório. Cada aparelho tem o seu closet.
- **Salvar backup** gera um arquivo com tudo; **Abrir backup** em outro aparelho junta as peças, e a versão mais nova de cada uma vence.
- **Montar look** gira as peças de cima, de baixo e o calçado; dá para sortear e salvar. Os looks vão junto no backup.
- **Travar** segura uma peça no sorteio. **Vestir hoje** registra o uso, que aparece no mapa de combinações e nos últimos dias. **Ver em 3D** precisa de WebGL2.
- Peças no **cesto** ficam fora do sorteio até **Lavei tudo**.
- Testes: `node teste.js`

Letra: Outfit (licença SIL OFL 1.1).
