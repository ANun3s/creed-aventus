# Creed Aventus — The Essence of Excellence

Experiência 3D conceitual e **independente**, sem vínculo com a House of Creed. Não vende nada e não pede dados.

## Ver o site
https://anun3s.github.io/creed-aventus/ (ramo `gh-pages`, com o conteúdo de `dist/`)

No computador:
```
npm install
npm run build
npm run preview      # http://localhost:4180
```
`npm run dev` para editar. A pasta `dist/` é estática e funciona em qualquer alojamento.

## O que está implementado
- Frasco 3D próprio (Blender), com tampa, atomizador, colar, tubo, líquido, revestimento, rótulo e base separados. O vidro e o líquido são calculados por traçado de raios dentro do shader; o líquido inclina com o movimento.
- Rotação por arrasto, toque e teclado, com inércia e regresso; tampa que abre; borrifador com névoa procedural repetível.
- Coreografia do frasco em `src/experience/moves.ts`: cambalhota à saída da abertura, voltas entre capítulos, inclinação para cada palavra, resposta à velocidade da rolagem. O líquido mantém o volume em qualquer ângulo. Com movimento reduzido, nada disto acontece.
- 16 secções comandadas por uma partitura única de rolagem, água com ondulações e reflexo, nove ingredientes em 3D, explorador, linha de performance, vista desmontada, visualizador 360°, ritual, história, ficha com fontes e encerramento.
- Quatro níveis de qualidade automáticos (LOW a ULTRA; forçar com `?q=0` a `?q=3`), versão editorial sem WebGL (`?nogl`), recuperação de perda de contexto, movimento reduzido, som opcional desligado por omissão, texto legível sem JavaScript.

## Medições (17/12/2026, Chrome sem janela, gráfica integrada AMD, servidor local)
| | Computador | Telemóvel simulado |
|---|---|---|
| Lighthouse Performance | 55 a 82 em quatro medições | 71 |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| LCP | 1,1 s | 0,8 s |
| CLS | 0 | 0 |
| Bloqueio (TBT) | 330 a 600 ms | 1,8 s |

- O LCP corresponde ao texto, que pinta antes do frasco 3D. O frasco aparece depois da abertura.
- 87 a 132 quadros por segundo por secção a 1600×900 no nível automático. Com o nível HIGH forçado, 58 a 98.
- A coreografia acrescentada depois custa até cerca de 18% de quadros por segundo (comparação lado a lado com a placa gráfica ocupada por um jogo: 46 a 57 contra 48 a 64). Os valores acima são anteriores a ela e devem ser medidos de novo com a máquina livre.
- axe-core: 0 violações automáticas; contraste sobre a cena 3D não é verificável automaticamente e foi visto a olho.
- 17 testes unitários (`npm test`) e 123 verificações no navegador (`npm run e2e`, com o preview ativo).
- Outros: `tests/fps.mjs`, `tests/a11y.mjs`, `tests/lighthouse.sh`, `tests/profile.mjs`, `tests/shots.mjs`.

## Limitações
- Testado só em Chrome, com telemóvel simulado. Falta Safari, Firefox e um aparelho real. No telemóvel simulado o arranque ainda bloqueia cerca de 2 s.
- **Interpretações do frasco**: não foi encontrada foto do atomizador sem tampa, logo o seu desenho é interpretado; a profundidade lateral foi estimada a partir de uma foto a três quartos; o relevo do topo da tampa também.
- **Marca**: nome, logótipo e cavaleiro do rótulo pertencem à Creed; o cavaleiro foi retificado de uma foto da marca. Pedir autorização antes de uso público ou comercial.
- Jasmim, abacaxi, almíscar e folha de groselha são acordes: as imagens interpretam o cheiro. As ondas da performance são arte, não medição.
- Parfumo, Fragrantica e a página britânica da Creed recusaram leitura direta; o que delas se cita veio do resumo do buscador, e isso está dito na ficha.
- Autoria (Olivier Creed / Jean-Christophe Hérault) e listas de notas divergem entre fontes: o site mostra as duas versões.
- O antisserrilhado do vidro é calculado só onde a refração muda depressa e entra depois da abertura, para não atrasar o arranque. No nível LOW é mais leve, e as arestas ficam um pouco mais ásperas.

## Estrutura
`src/data/aventus.ts` factos e fontes · `src/state/machine.ts` estados · `src/experience/` cena 3D (`director.ts` partitura, `moves.ts` movimentos) · `src/sections/` conteúdo · `scripts/` geração de texturas, imagens e pré-renderização · `assets-src/` originais.

Texturas de apoio: Poly Haven (CC0). Fontes: Bodoni Moda e Manrope (OFL).
