# AGENTS.md · atendcar-site

Contexto completo para qualquer IA (ou pessoa) que for trabalhar neste projeto.
Leia inteiro antes de mudar algo. As decisões da seção 7 vieram do dono e não
devem ser desfeitas sem ele pedir.

## 1. O que é

Landing page da **Atend-Car**, oficina mecânica em Recife, especialista em
ar-condicionado automotivo e câmbio automático e CVT. Site estático (HTML, CSS
e JS puros, sem etapa de build), hospedado na Vercel.

Objetivo da página: o visitante entende quem é a oficina, vê por dentro os
sistemas que ela conserta e manda uma mensagem pelo WhatsApp já escrita com o
serviço e o defeito do carro.

## 2. Dados reais da oficina (fonte de verdade)

| Dado | Valor |
|---|---|
| Nome | Atend-Car |
| Endereço | Av. Norte Miguel Arraes de Alencar, 2093, Recife, PE |
| Horário | Segunda a sexta, 8h às 17h30 · Sábado e domingo fechado |
| WhatsApp | (81) 99239-4626 → `https://wa.me/5581992394626` |
| Telefone fixo | Não existe mais. O (81) 3244-9526 ainda aparece em sites de terceiros: não usar |
| Instagram | @oficinaatendcar → `https://www.instagram.com/oficinaatendcar/` |
| Especialidades | Ar-condicionado automotivo; câmbio automático e CVT (reparo completo e manutenção preventiva com troca do fluido) |
| Também faz | Freios e revisão básica (óleo e filtros: óleo, ar, combustível e ar-condicionado) |
| Avaliação do defeito | Cobrada, com o valor abatido se o cliente fizer o serviço |
| Orçamento | Sempre aprovado pelo cliente antes de o serviço começar |
| Pagamento | Pix, dinheiro, débito e crédito sem juros (não citar número de parcelas: depende do valor) |
| Garantia | O dono pediu para não citar |
| Resposta fora do horário | No próximo dia útil, a partir das 8h |
| Google | 5,0 com 31 avaliações, visto em 28/12/2026 → `https://share.google/EIOG0hKBFEAQZEWFT` |

Regras de conteúdo:

- **Nunca inventar** números (anos de mercado, carros atendidos, notas), preços,
  depoimentos, prazos em km ou garantias. Para "quando
  fazer", orientar a trazer o carro para análise ou vir ao primeiro sintoma. Não
  mandar esperar o prazo do manual (decisão do dono).
- Não chamar de "oficina de família" (o dono pediu para tirar).
- Feriados não são tratados no "aberto agora" porque não foram informados.
- Os textos técnicos das peças (seção 6.3) são conhecimento mecânico geral
  escrito pela IA. O dono ainda precisa revisar. Não os trate como validados.

## 3. Identidade visual

Vem do sistema interno da oficina (repo `guilhermehcaguiar/AutoShop-Payables`).

| Papel | Valor |
|---|---|
| Fundo (canvas) | `#0e121a` |
| Superfície / cards | `#1a1d27` (gradientes `#161b27 → #11161f`) |
| Bordas | `#262b38`, `#343a4a` |
| Texto | `#f1f5f9`; secundário `#aab6c9` |
| Acento (único) | verde `#2ecc71`, texto sobre ele `#102218` |
| Card de peça (3D) | claro `#f4f3ef`, verde escuro `#15803d` no "SINAL" e no botão |

Todas essas cores (e os cinzas de texto) são tokens no `:root` de `site.css`
(`--ink-*`, `--card-*`, `--danger`, `--danger-soft`). Use os tokens, não hex soltos.
Botões e abas têm no mínimo 44px de altura (toque no celular).

- **Logo:** "Atend-Car" em **Sonic Extra Bold**. A fonte é comercial
  (Bitstream), então o arquivo `.otf` **não** vai para o site: o wordmark foi
  convertido em contornos SVG (`assets/atend-car-wordmark.svg`) e está embutido
  no `index.html` como `<symbol id="wordmark">`. Para regenerar, use
  `opentype.js` sobre o `.otf` do repo AutoShop-Payables.
- O "A" gigante do fundo do topo é o glifo "A" da mesma fonte, também em SVG.
- **Fontes de texto:** Archivo (títulos, eixo `wdth`) e Geist (texto), via
  Google Fonts.
- Textura: grade técnica sutil (`.blueprint`) e granulado (`.sc-grain`).

## 4. Estrutura

```
atendsite/                      raiz do repositório
├── AGENTS.md                   este arquivo
├── CLAUDE.md                   aponta para este arquivo
├── README.md                   resumo para pessoas
├── FINGERPRINTS.md             registro da skill scroll-craft (histórico)
├── .scrollcraft.json           workspace da skill scroll-craft
└── builds/atend-car/           O SITE (é a pasta publicada na Vercel)
    ├── index.html              todo o conteúdo e a marcação
    ├── cambio-automatico.html  página da especialidade
    ├── ar-condicionado-automotivo.html  página da especialidade
    ├── site.css                estilos da página
    ├── site.js                 comportamento que não é 3D
    ├── systems.js              cena 3D (ES module, three.js)
    ├── scrollcraft.js/.css     motor da skill scroll-craft (não editar)
    ├── assets/
    │   ├── favicon-atend-car.png
    │   ├── og-atend-car.png            imagem de compartilhamento (1200×630)
    │   ├── atend-car-wordmark.svg      fonte do path do logo
    │   └── vendor/                     three 0.160.0, Lenis 1.1.13 (+ licenças)
    ├── tools/serve.cjs         servidor local sem dependências
    ├── tools/verify.cjs        teste de fumaça no navegador
    ├── tools/og.html, og.cjs   fonte e gerador da og-atend-car.png (`node tools/og.cjs`)
    ├── vercel.json, .vercelignore
    ├── package.json            só scripts e playwright-core (dev)
    └── BRIEF.md                brief original (histórico, ver seção 8)
```

Bibliotecas são **vendored** em `assets/vendor/` e carregadas por import map
(`three` e `three/addons/`). Não há CDN para JS. Para atualizar o three.js,
troque os três arquivos juntos (`three.module.min.js`, `RoomEnvironment.js`,
`RoundedBoxGeometry.js`) pela mesma versão.

## 5. Rodar e verificar

```bash
cd builds/atend-car
npm install          # só instala playwright-core, usado no verify
npm run dev          # http://localhost:4500
npm run verify       # em outro terminal, com o dev rodando
```

- O site **precisa de servidor HTTP** (módulos ES e import map). Abrir o
  `index.html` direto do disco não carrega o 3D.
- `npm run verify` abre Chrome ou Edge instalado (ou `BROWSER_PATH`) em
  desktop 1440×900 e celular 390×844 e checa: erros no console, rolagem
  horizontal, abrir os 5 sistemas por clique e navegar peças, "Incluir no
  agendamento", arrastar com o dedo, rolar passando pela seção 3D, abas do guia
  e a mensagem do WhatsApp. Capturas em `lab/verify/` (ignorado no git).
- `?lowgl` na URL: sem sombras, meia resolução e sem MSAA. Existe só para
  testes automatizados em WebGL por software (SwiftShader), que de outro jeito
  roda a ~1 quadro por segundo. Não é um modo para usuários.
- Teste automatizado não substitui um **celular real**: valide o 3D num
  aparelho antes de publicar mudanças grandes na cena.

## 6. Como a página funciona

### 6.1 Seções (ordem e ids)

1. `#quem-somos` · **Quem somos**: wordmark grande, frase de especialidade,
   texto, CTA, status aberto/fechado e ficha (especialidades, endereço,
   horário). Camadas com leve parallax (`.hero__far`, `.hero__glyph`).
2. `#especialidades` · **Carro em 3D** (`.stage`, uma tela de altura).
3. `#preventiva` · **Manutenção preventiva**: guia em abas por sistema.
4. `#como-funciona` · **Como funciona**: quatro passos (mensagem, avaliação,
   orçamento, pagamento) e a nota do Google. Ao atualizar a nota, mude também o
   mês, nas três páginas.
5. `#agendar` · **Agendamento**: serviços, sintomas, carro, mensagem,
   endereço, horário, wordmark final.

**Páginas por especialidade:** `cambio-automatico.html` e
`ar-condicionado-automotivo.html` (URLs sem `.html`). Usam os mesmos `site.css`
e `site.js`, sem 3D. `body[data-svc]` põe o serviço na mensagem do WhatsApp.
Barra, passos, nota do Google, rodapé e dock são repetidos nas três páginas:
mudou em uma, mude nas outras.

Chrome: barra fixa (`.bar`, índice + CTA), no celular um dock inferior
(`.dock`: seções, rota, WhatsApp) e um `<dialog>` de seções.

### 6.2 `site.js`

- **Lenis** (rolagem suave), desligada com `prefers-reduced-motion`. Links
  `#ancora` são interceptados e rolam pela Lenis. Instância em `window.__lenis`.
- **Revelação de texto:** `[data-words]` entra palavra por palavra (máscara);
  `[data-fade]` sobe com fade. Disparo único via IntersectionObserver.
- **WhatsApp:** monta a mensagem a partir de `#servicos .chip[data-key]`,
  `#chips .chip[data-msg]` e `#modelo`; reescreve o `href` de todo `[data-wa]`.
- **API para o 3D:** `window.AtendCar.has(key)` e `.toggle(key)` marcam um
  serviço; dispara o evento `atendcar:services`.
- **Status aberto/fechado** pelo fuso `America/Recife`, atualizado a cada minuto.
- **Fora do horário:** `[data-fechado]` avisa quando a resposta vem.
- **3D sob demanda:** `systems.js` só é importado quando a seção está a meia tela
  de distância. Clique numa aba antes disso é repetido depois de carregar.
- **Dock:** enquanto `[data-cta-main]` está na tela, o dock mostra só Seções e rota.
- **Google Analytics 4:** desligado enquanto `<meta name="ga4">` estiver vazio (o
  código `G-...` vai nas três páginas). Só carrega depois do aceite no aviso de
  cookies. Eventos `whatsapp_click` e `link_click` levam só `local` (`data-local`
  do link), nunca o carro ou a mensagem.
- Abas do guia preventivo (`.guia__tabs`, setas do teclado), nav ativa, dock.

### 6.3 `systems.js` (cena 3D)

- **Uma cena, um renderer.** Um carro procedural (`buildCar`) e cinco
  sistemas, cada um com seu builder: `buildCambio`, `buildCVT`, `buildAr`,
  `buildFreios`, `buildRevisao`. Tudo modelado em código (sem arquivos .glb).
- **Só abre com clique.** A seção não prende a rolagem: quem rola passa direto.
  Clicar numa aba de sistema deixa a carroceria transparente, o sistema sai do
  carro (posição `home` → `disp` em `DEFS`), cresce e se desmonta.
- **Peças:** cada builder chama `part(sys, group, offset, opts)`. `offset` é o
  deslocamento da peça desmontada; `opts.fade` some com a peça (carcaças);
  `opts.extra(k)` anima detalhes (metades de polia, tampas); `anchor` é o ponto
  onde a linha guia encosta. **A ordem das chamadas `part()` precisa bater com a
  ordem das `<li>` em `.parts` no HTML.**
- **Conteúdo fica no HTML**, não no JS. Para cada sistema, em `.sel > ol > li`:
  - `.sel-info`: card de resumo do sistema;
  - `.parts > li`: nome da peça (`button`), título (`.pt`), sinal (`.ps`) e
    descrição (`.pd`). O JS lê isso e monta o card de cada peça.
- **Chaves de serviço** (iguais em `DEFS[].key`, `li[data-key]` e
  `#servicos .chip[data-key]`): `cambio`, `cvt`, `ar`, `freios`, `revisao`.
- **Card no estilo da referência:** rótulo "SISTEMA · PEÇA", título, caixa
  "SINAL", descrição, botão "Incluir no agendamento", setas ‹ › e contador.
  Esc fecha; setas do teclado trocam de peça.
- **Enquadramento automático:** a câmera mede a caixa do que está visível e
  calcula a distância para caber na **área livre** (`safe()`: o canvas menos o
  card e as abas), usando `camera.setViewOffset`. Não use distâncias fixas.
- **Cores reais** das peças (alumínio, aço, fricção marrom, latão, pinça
  vermelha, filtro azul). A peça em foco ganha só um leve brilho verde.
- **Desempenho:** sombras PCF com `shadowMap.autoUpdate = false`; o mapa só
  é refeito quando algo se mexe (a órbita da câmera não muda sombras). MSAA
  sempre ligado e densidade até 2,5x no celular e 2x no desktop; `adapt()` reduz a
  densidade sozinho se o aparelho não der conta (o dono viu o 3D pixelado). Instâncias (`InstancedMesh`) para
  aletas, pregas, correia e partículas de gás.
- **Sem WebGL:** `html.no-webgl` mostra os sistemas e peças como lista de texto.
- Debug: `window.__stage` (estado: `sys`, `part`, `subs`, `user.yaw`).

### 6.4 Motor scroll-craft

`scrollcraft.js/.css` vêm da skill **scroll-craft** e são o mecanismo de
tokens, barra de progresso e granulado. **Não edite esses dois arquivos**;
customize por tokens no `:root` de `site.css` e por código próprio. Hoje nenhuma
seção usa atos "pinned" do motor (foram removidos de propósito, ver 7).

## 7. Decisões do dono (não desfazer sem pedido)

Registradas em ordem, durante a construção:

1. A primeira parte do site é **"Quem somos"**. Os sistemas vêm depois.
2. Os sistemas são **3D e bem visíveis**, inspirados num site de ar-condicionado
   que se desmonta mostrando cada peça com explicação (referência: card claro
   com rótulo, título, caixa "SINAL", texto e botão "Incluir na visita", linha
   ligando card e peça, abas das peças no topo).
3. Seleção do sistema numa **aba**: o sistema escolhido se expande. Cobre
   câmbio automático, CVT, ar-condicionado, freios e revisão (manutenções
   básicas).
4. **Rolar não abre sistema.** Se o visitante não clicar, a rolagem segue para
   baixo normalmente. Nada de seção presa na rolagem.
5. **Um card por peça**, com cores reais das peças, rolagem suave e sem
   interrupções.
6. A revisão inclui **filtro de combustível** e **filtro de ar-condicionado**.
7. Seção informativa de **manutenção preventiva** (por que trocar o óleo do
   câmbio etc.). Formato de "dúvidas comuns"/FAQ foi **recusado**: é um guia em
   abas com por quê, o que cada parte faz, sinais, o que a oficina faz e
   "em dia × se esperar quebrar".
8. O site deve ser **interativo no celular** (arrastar para girar, abas,
   dock com WhatsApp).
9. Uma única ação principal, com o mesmo rótulo em todo lugar:
   **"Agendar pelo WhatsApp"**.

## 8. Convenções

- Texto do site em **português do Brasil**. Código, nomes de classes e
  comentários podem ficar em inglês.
- **Sem travessão (—)** em texto visível. Use ponto, vírgula ou dois-pontos.
- Acessibilidade: foco visível, `aria-pressed`/`aria-selected` nos botões de
  estado, `aria-live` no card, `prefers-reduced-motion` respeitado (sem
  rolagem suave, sem animações de posição).
- Animações só com `transform`, `opacity` e `clip-path`.
- Mudou markup das peças? Rode `npm run verify`.
- `BRIEF.md` e `FINGERPRINTS.md` são artefatos da skill scroll-craft. O BRIEF
  descreve a **primeira** versão (desenho técnico em SVG, atos presos na
  rolagem), que foi substituída. A verdade atual é este arquivo.

## 9. Deploy (Vercel)

- No ar em **https://oficinaatendcar.vercel.app** (projeto `atend-car`), conectado ao
  GitHub: todo push na `main` publica sozinho. Configuração do projeto:
- **Root Directory:** `builds/atend-car`
- **Framework Preset:** Other. Build command vazio, output a própria pasta.
- `.vercelignore` tira `tools/`, `lab/`, `node_modules/`, `package*.json` e
  `BRIEF.md` do pacote publicado. `vercel.json` liga `cleanUrls`.

## 10. Pendências conhecidas

- Dono revisar os textos técnicos das peças e do guia preventivo.
- Teste em celular real (iPhone e Android), principalmente desempenho do 3D.
- Domínio próprio ainda não existe. Quando houver, trocar `https://oficinaatendcar.vercel.app`
  no `<head>` das três páginas, no `sitemap.xml` e no `robots.txt`.
- Feriados não entram no "aberto agora".
- Falta o código do Google Analytics 4 (`G-...`).
- Fotos reais da oficina: adiadas pelo dono.
