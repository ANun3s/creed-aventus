/** Fonte única dos dados do Aventus. Cada facto aponta para uma fonte em SOURCES. */
export type Stage = 'saida' | 'coracao' | 'fundo'
export interface Note { id: string; name: string; short: string; stage: Stage; accord?: boolean; profile: string; role: string; text: string }
export const OFFICIAL_URL = 'https://www.creedfragrance.com/p/aventus/12870029/'
export const CONSULTED = 'dezembro de 2026'

export const STAGES: Record<Stage, { n: string; name: string; en: string; title: string; text: string }> = {
  saida: { n: '01', name: 'Saída', en: 'The Opening', title: 'A luz chega primeiro.', text: 'Bergamota da Calábria e limão siciliano abrem com brilho e acidez precisa. A folha de groselha-preta entra por baixo, verde, e impede que o frescor seja óbvio.' },
  coracao: { n: '02', name: 'Coração', en: 'The Character', title: 'O caráter de Aventus.', text: 'O acorde de abacaxi traz a luminosidade tropical que tornou a fragrância reconhecível. A pimenta rosa acrescenta um calor especiado e seco. O jasmim suaviza as arestas com delicadeza floral.' },
  fundo: { n: '03', name: 'Fundo', en: 'The Depth', title: 'A profundidade que permanece.', text: 'A bétula dá o registro amadeirado, defumado e levemente coriáceo. O patchouli aprofunda com terra e sombra. O acorde de almíscar fecha junto à pele, macio e limpo.' },
}
export const ORDER: Stage[] = ['saida', 'coracao', 'fundo']
export const NOTES: Note[] = [
  { id: 'bergamota', name: 'Bergamota da Calábria', short: 'Bergamota', stage: 'saida', profile: 'Cítrico, luminoso, levemente floral.', role: 'Define o primeiro segundo da fragrância.', text: 'É uma das notas que a própria Creed destaca na descrição atual. Menos ácida do que o limão, dá à abertura um brilho polido.' },
  { id: 'limao', name: 'Limão siciliano', short: 'Limão siciliano', stage: 'saida', profile: 'Cítrico, vivo, cortante.', role: 'Acrescenta nitidez e velocidade.', text: 'Afia a bergamota e limpa a entrada. É a parte mais direta da composição.' },
  { id: 'groselha', name: 'Acorde de folha de groselha-preta', short: 'Folha de groselha-preta', stage: 'saida', accord: true, profile: 'Verde, frutado, ligeiramente ácido.', role: 'Faz a ponte entre o cítrico e a fruta.', text: 'Verde de folha esmagada, não de fruta doce. Prepara a chegada do abacaxi sem o anunciar.' },
  { id: 'abacaxi', name: 'Acorde de abacaxi', short: 'Abacaxi', stage: 'coracao', accord: true, profile: 'Frutado, suculento, solar.', role: 'É a assinatura da fragrância.', text: 'Não é a fruta num copo. É a ideia dela, com brilho e um leve contorno defumado que já anuncia a bétula.' },
  { id: 'pimenta', name: 'Pimenta rosa', short: 'Pimenta rosa', stage: 'coracao', profile: 'Especiado, seco, rosado.', role: 'Dá tensão à doçura da fruta.', text: 'Mais aromática do que picante. Mantém o coração seco e evita que o abacaxi pese.' },
  { id: 'jasmim', name: 'Acorde de jasmim', short: 'Jasmim', stage: 'coracao', accord: true, profile: 'Floral, claro, sedoso.', role: 'Arredonda a passagem para as madeiras.', text: 'Uma presença discreta. Quase não se nota como flor, nota-se como suavidade.' },
  { id: 'betula', name: 'Bétula', short: 'Bétula', stage: 'fundo', profile: 'Amadeirado, defumado, coriáceo.', role: 'Constrói a estrutura e a profundidade.', text: 'A Creed descreve-a como defumada e coriácea. É o contraponto escuro de tudo o que veio antes.' },
  { id: 'patchouli', name: 'Patchouli', short: 'Patchouli', stage: 'fundo', profile: 'Terroso, escuro, seco.', role: 'Prende a composição ao chão.', text: 'Trabalha em segundo plano e dá peso à bétula, com uma dimensão terrosa.' },
  { id: 'almiscar', name: 'Acorde de almíscar', short: 'Almíscar', stage: 'fundo', accord: true, profile: 'Macio, limpo, envolvente.', role: 'Sustenta o rastro junto à pele.', text: 'Não tem forma nem cor próprias. Aqui surge como uma superfície abstrata de luz, porque um acorde não tem ingrediente para fotografar.' },
]
export const NOTE = Object.fromEntries(NOTES.map((n) => [n.id, n])) as Record<string, Note>
export const notesOf = (s: Stage) => NOTES.filter((n) => n.stage === s)

export const STEPS = [
  { name: 'Aplicação', text: 'O álcool evapora e a névoa assenta. É o momento mais expansivo.' },
  { name: 'Abertura', text: 'Os cítricos dominam. A fragrância parece mais clara e mais viva.' },
  { name: 'Desenvolvimento', text: 'O abacaxi, a pimenta rosa e o jasmim ocupam o centro. O conjunto fica mais redondo.' },
  { name: 'Secagem', text: 'A bétula e o patchouli avançam. O perfume aproxima-se do corpo e o tom aquece.' },
  { name: 'Rastro residual', text: 'Resta o almíscar junto à pele, percebido sobretudo de perto.' },
]
export const REPORTS = [
  { k: 'Fixação', t: 'Os relatos divergem muito. No Parfumo há quem fale em pelo menos 8 horas e quem diga que o cheiro se perdeu em 3 ou 4.', s: 'parfumo' },
  { k: 'Projeção', t: 'Costuma ser descrita como mais evidente no início e mais contida depois. Não encontramos medição oficial.', s: 'scento' },
  { k: 'Rastro olfativo', t: 'A Creed lembra que o calor das zonas de pulsação ajuda a fragrância a difundir-se.', s: 'aplicacao' },
  { k: 'Evolução na pele', t: 'Da bergamota e do acorde de abacaxi, luminosos, para a bétula defumada e coriácea.', s: 'produto' },
  { k: 'Intensidade percebida', t: 'Há quem sinta lotes mais frutados e outros mais defumados. A diferença entre lotes é muito discutida, mas a marca não a confirma.', s: 'wikipedia' },
]
export const FACTORS = ['pele', 'clima', 'quantidade aplicada', 'lote', 'ambiente', 'percepção individual']

export interface PartInfo { id: string; name: string; pos: [number, number, number]; view: { theta: number; phi: number; dist: number }; concept?: boolean; text: string }
export const PARTS: PartInfo[] = [
  { id: 'tampa', name: 'Tampa', pos: [0, 1.62, 0.3], view: { theta: 0.35, phi: 0.42, dist: 5.4 }, text: 'Preta, facetada e ligeiramente mais larga no topo, que é abaulado e traz o emblema da casa em relevo.' },
  { id: 'atomizador', name: 'Atomizador', pos: [0, 1.46, 0.14], view: { theta: 0.5, phi: 0.14, dist: 4 }, concept: true, text: 'Bomba, colar e botão com a saída do perfume. Não encontramos fotografia oficial sem a tampa: este conjunto é uma interpretação.' },
  { id: 'vidro', name: 'Vidro', pos: [-0.8, 0.5, 0.2], view: { theta: -0.45, phi: 0.12, dist: 5.4 }, text: 'Transparente, com ombros que descem em curva desde o gargalo e arestas que concentram a luz.' },
  { id: 'revestimento', name: 'Revestimento', pos: [0.8, -0.7, 0.3], view: { theta: 0.5, phi: 0.08, dist: 4.8 }, text: 'Capa preta com textura de estrias horizontais. No centro sobe num vértice que aponta para o emblema.' },
  { id: 'rotulo', name: 'Rótulo', pos: [0.2, -0.88, 0.38], view: { theta: 0.14, phi: 0.04, dist: 4.4 }, text: 'Placa prateada com moldura dupla, o cavaleiro e o nome Aventus.' },
  { id: 'base', name: 'Base', pos: [0.5, -1.92, 0.4], view: { theta: 0.35, phi: 0.16, dist: 4.8 }, text: 'Vidro maciço, com um rebordo mais largo do que o corpo. É aqui que a refração é mais intensa.' },
  { id: 'liquido', name: 'Líquido', pos: [0.5, 0.2, 0.36], view: { theta: -0.2, phi: 0.2, dist: 4.8 }, text: 'Tom champanhe muito claro. No modelo, a superfície responde ao movimento com atraso e acaba por assentar.' },
]

export const SPECS = [['Casa', 'House of Creed'], ['Fragrância', 'Aventus'], ['Concentração', 'Eau de Parfum'], ['Volume', '100 ml'], ['Lançamento', 'Desde 2010'], ['Público', 'Masculina']] as const
export const RITUAL = [
  { t: 'Prepare a pele', d: 'Limpa e seca depois do banho. A Creed sugere hidratá-la antes, porque a pele hidratada retém melhor a fragrância.' },
  { t: 'Escolha zonas de calor', d: 'Pulsos, pescoço abaixo das orelhas, dobra dos cotovelos. Também atrás dos joelhos e nos tornozelos.' },
  { t: 'Deixe assentar', d: 'Não esfregue os pulsos. A quantidade é sua: comece com pouco e ajuste ao lugar e à ocasião.' },
  { t: 'Guarde longe do calor', d: 'Temperatura estável, sem sol direto. A Creed desaconselha o banheiro e o carro.' },
]
export const OCCASIONS = ['Eventos profissionais', 'Encontros', 'Ocasiões sofisticadas', 'Uso cotidiano', 'Eventos noturnos']
export const HISTORY = [
  { t: 'Lançamento', d: 'Aventus chega em 2010, no ano em que a casa assinala 250 anos da data de fundação que reivindica, 1760.', s: 'colecao' },
  { t: 'Inspiração', d: 'A fragrância é associada à figura de Napoleão. A marca resume-a em força, poder, visão e sucesso. No rótulo, um cavaleiro a galope.', s: 'wikipedia' },
  { t: 'Desenvolvimento', d: 'A Creed diz que o perfume é misturado à mão, macerado e maturado em Ury, na França.', s: 'produto' },
  { t: 'Autoria', d: 'A Creed atribui a criação a Olivier Creed, da sexta geração. Fontes especializadas creditam também o perfumista Jean-Christophe Hérault. Apresentamos as duas versões.', s: 'autoria' },
  { t: 'Relevância', d: 'Tornou-se uma das fragrâncias de nicho mais discutidas entre colecionadores, incluindo um debate persistente sobre diferenças entre lotes.', s: 'wikipedia' },
]
export const INGREDIENTS = ['Álcool', 'Fragrância (parfum)', 'Limoneno', 'Água (aqua)', 'Linalol', 'Citral', 'Citronelol']
export const SOURCES: Record<string, { name: string; url: string; use: string }> = {
  produto: { name: 'Creed, página do Aventus', url: OFFICIAL_URL, use: 'Descrição, ano, ingredientes, volumes, fabrico' },
  notas: { name: 'Creed Reino Unido, Aventus Traveller', url: 'https://www.creedfragrances.co.uk/products/aventus-traveller', use: 'Notas de saída, coração e fundo, lidas no resumo do buscador porque a página recusou a leitura direta' },
  colecao: { name: 'Creed, coleção Aventus', url: 'https://www.creedfragrance.com/c/fragrances/aventus-collection/', use: 'Origem, autoria segundo a marca e uma lista de notas diferente' },
  aplicacao: { name: 'Creed Journal, fragrâncias duradouras', url: 'https://www.creedfragrance.com/c/journal/long-lasting-fragrance/', use: 'Aplicação e conservação' },
  autoria: { name: 'Everfumed, Jean-Christophe Hérault', url: 'https://everfumed.com/jean-christophe-herault/', use: 'Autoria' },
  olfastory: { name: 'Olfastory, composição do Aventus', url: 'https://www.olfastory.com/en/perfume/aventus-creed/composition', use: 'Autoria e inspiração' },
  wikipedia: { name: 'Wikipédia em inglês, Aventus', url: 'https://en.wikipedia.org/wiki/Aventus', use: 'Contexto, inspiração e discussão sobre lotes' },
  parfumo: { name: 'Parfumo, avaliações do Aventus', url: 'https://www.parfumo.com/Perfumes/Creed/Aventus', use: 'Relatos de consumidores, lidos no resumo do buscador' },
  scento: { name: 'Scento, análise do Aventus', url: 'https://www.scento.com/blog/creed-aventus-review-notes-longevity-honest-verdict.md', use: 'Relatos de desempenho, lidos no resumo do buscador' },
}
const list = (s: Stage) => notesOf(s).map((n) => n.name).join(', ')
export interface Row { k: string; v: string; more?: string; src?: string[] }
export const SHEET: Row[] = [
  { k: 'Nome comercial', v: 'Aventus' },
  { k: 'Marca', v: 'Creed (House of Creed)' },
  { k: 'Concentração', v: 'Eau de Parfum' },
  { k: 'Volume de referência', v: '100 ml', more: 'A página oficial dos Estados Unidos lista também 30, 50, 240 e 490 ml. A disponibilidade muda conforme o país, e a Creed avisa que a embalagem está sendo atualizada.', src: ['produto'] },
  { k: 'Lançamento', v: '2010', src: ['produto', 'colecao'] },
  { k: 'Público', v: 'Masculino, segundo a marca' },
  { k: 'Família olfativa', v: 'Amadeirada seca, com frescor cítrico e frutado', src: ['produto'] },
  { k: 'Notas de saída', v: list('saida'), src: ['notas'] },
  { k: 'Notas de coração', v: list('coracao'), src: ['notas'] },
  { k: 'Notas de fundo', v: list('fundo'), src: ['notas'], more: 'Há outra lista na página da coleção Aventus, também da marca: maçã, groselha-preta, abacaxi e bergamota na saída; jasmim, bétula e zimbro no coração; musgo de carvalho, baunilha e âmbar-gris no fundo. Este site usa a versão mais recente que encontramos e não mistura as duas.' },
  { k: 'Perfil aromático', v: 'Luminoso na abertura, frutado no centro, defumado e amadeirado na secagem' },
  { k: 'Fixação relatada', v: 'De 3 a 4 horas até mais de 8, conforme o avaliador', more: 'São experiências individuais, não uma garantia. Não encontramos teste público da marca.', src: ['parfumo', 'scento'] },
  { k: 'Projeção relatada', v: 'Mais evidente no início, próxima da pele depois', src: ['scento'] },
  { k: 'Rastro olfativo', v: 'Variável: depende da pele, do clima, da quantidade e do ambiente' },
  { k: 'Ocasiões', v: 'Do cotidiano a eventos noturnos. É sugestão nossa, não regra' },
  { k: 'Aplicação', v: 'Pele limpa, zonas de pulsação, sem esfregar', src: ['aplicacao'] },
  { k: 'Armazenamento', v: 'Local fresco e estável, longe do sol direto', src: ['aplicacao'] },
]
