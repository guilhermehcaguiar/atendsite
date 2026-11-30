> **Histórico.** Este é o brief da primeira versão (desenho técnico em SVG e atos presos na rolagem), que foi substituída a pedido do dono. O estado atual, as decisões e a arquitetura estão em `AGENTS.md`, na raiz do repositório.

# BRIEF · Atend-Car

> **Brief parcial.** Os fatos da oficina vieram do dono (citados abaixo, verbatim).
> As decisões de experiência (vibe, sequência, energia, estética, mundo) foram
> **autoradas por Claude**, porque o usuário respondeu só aos dados essenciais
> depois de receber a opção "decide você". Cada decisão autorada está marcada
> como tal.

## Fatos fornecidos pelo usuário (verbatim)

- "nossa oficina é localizada na Avenida norte miguel arraes de alencar em recife, numero 2093"
- "funcionamento das 8-17 segunda a sexta e sabado 8-11"
- "somos especialistas em ar condicionado automotivo e cambio (automatico e cvt) alem das manutençoes mais basicas do carro, freios, revisão básica"
- "em cambio somos reparadores de cambio e tambem fazemos manutenção preventiva (troca do fluido de cambio)"
- "instagram: oficinaatendcar / whatsapp: (81) 99239-4626"
- "vamos usar a skill scroll mas queria tambem que o site ficasse interativo pra celular"
- "a identidade visual da oficina da minha familia condiz com esse projeto meu [AutoShop-Payables] nosso logo é Atend-Car na fonte sonic extra bold"
- Hospedagem: Vercel.

## Marca (lida do repositório AutoShop-Payables)

- Wordmark "Atend-Car" em Sonic Extra Bold, branco. Convertido em SVG (contornos) para não publicar o arquivo da fonte.
- Canvas `#0E121A`/`#0F1117`, surface `#1A1D27`, borda `#2A2D3A`, ink `#F1F5F9`, ink-soft `#AAB6C9`, accent `#2ECC71`, accent-ink `#102218`.
- Grade técnica sutil e diagonais discretas (tela de login). Favicon: o "a" estilizado.

## As oito perguntas

1. **Vibe** *(autorado)*: precisa, técnica, de confiança, sem enfeite. Referências: desenho de patente / vista explodida de manual de oficina; a tela de login do próprio sistema Atend-Car.
2. **Jornada** *(autorado, ajustado ao pedido)*: abertura → resumo da oficina → especialidades abertas pela rolagem (câmbio, CVT, ar-condicionado) → entre em contato e agende seu serviço.
3. **Energia** *(autorado)*: calma na abertura e no diagnóstico, intensa no câmbio, média no CVT e no ar, baixa no básico, firme no fim.
4. **Sentimento e momento** *(autorado)*: ver a curva abaixo. O momento: o câmbio desmontando sob a mão.
5. **O que nenhum site de oficina faz** *(autorado)*: deixar o cliente desmontar um câmbio com o dedo e sair do site com o defeito do carro já escrito na mensagem do WhatsApp.
6. **Distância do premium-minimal** *(autorado)*: denso-técnico. Escuro como o sistema, uma cor (verde), desenho de engenharia, rótulos de fato.
7. **Mundo contínuo ou cenas** *(autorado)*: cenas distintas. Cada sistema do carro é um capítulo do catálogo.
8. **Assets**: nenhuma foto fornecida, sem chave kie.ai. Todo o visual é desenho técnico em SVG feito à mão (mundo 8 de worlds.md). Custo de geração: zero.

## Pedido adicional do usuário (verbatim)

- "queria que alem de ter nosso resumo, queria que tivesse uma parte sobre especialidades e ai demonstrasse os sistemas sendo "abertos" usando a skill scroll, e tambem algo que levasse direto ao nosso whatsapp, algo como entre em contato e agende seu serviço"

## Journey (beats)

1. Reconhecimento: o carro desenhado por dentro, os sistemas que a Atend-Car trata acesos.
2. Confiança: o resumo. Oficina da família em Recife, especialidades e o básico (freios, revisão).
3. Prova (Especialidades): o câmbio automático aberto peça por peça.
4. Entendimento: o CVT aberto, polias mudando de diâmetro.
5. Amplitude: o ar-condicionado aberto componente por componente, seguindo o gás.
6. Compromisso: "Entre em contato e agende seu serviço", com a mensagem do WhatsApp montada pelo próprio visitante.

**O que o visitante deve acreditar no fim** *(autorado)*: "Eles entendem do meu carro por dentro, e é perto."
**Ação única**: "Agendar pelo WhatsApp" (mesmo rótulo em todo lugar).

## Curva de sentimento

| Ato | Emoção | O que na tela causa |
|---|---|---|
| 1 Abertura | Reconhecimento | O carro se desenha linha a linha; ao rolar, a câmera entra na carroceria e os sistemas verdes ficam |
| 2 Resumo | Confiança, calma | Texto plano, endereço e horário reais, nada se mexe além da entrada |
| 3 Câmbio | **Admiração (pico)** | A carcaça se ergue e o câmbio se separa peça por peça, com nome em cada uma; no celular, arrastando |
| 4 CVT | Curiosidade | As polias se abrem e fecham conforme a rolagem; a correia sobe e desce |
| 5 Ar-condicionado | Fluxo, frescor | Viagem lateral seguindo o gás; cada componente abre ao passar |
| 6 Agendar | Decisão, resolução | Tocar nos sintomas escreve a mensagem; status "aberto agora"; o nome Atend-Car grande fecha |

**Pico**: ato 3. Frase de quem visitou: *"tem um câmbio lá que desmonta inteiro enquanto você rola, e no celular dá pra desmontar com o dedo."*
Recebe o maior span da página (3.4vh) e o silêncio antes dele (o ato 2 é parado).

**Tell-someone**: "É o site da oficina onde você desmonta um câmbio automático com o dedo, e o WhatsApp já abre escrito com o defeito do seu carro."

**Silêncio autorado**: nenhum viewport vazio planejado. O ato 2 é propositalmente estático: não é dead scroll.

## Restrições de conteúdo

- Sem números inventados: nenhum contador, nenhum "X anos", nenhuma avaliação.
- Serviços listados apenas os que o dono citou. Descrições de componentes são conhecimento mecânico geral, não promessas.
- Sem feriados no cálculo de "aberto agora" (não informados).

## Gramática, assinatura e score

**Gramática**: Gallery / catalog (uniqueness.md §2.6), adaptada: cada especialidade é um objeto aberto e rotulado com o mesmo esquema de fatos (nome, função, sinal de defeito), o nav é um índice que salta, e o fechamento é uma placa no mesmo tom das etiquetas. Exceção consciente: o hero tem um título-claim, porque uma oficina local precisa dizer o que faz e onde fica na primeira tela.
Por que não as outras: filmic one-shot (sem vídeo, e o pedido é "especialidades", catálogo); chaptered editorial (não é texto longo); live surface (não há produto de software); continuous world (não é viagem por um lugar); typographic poster (o argumento é visual, a peça aberta); split stage (não há dois lados); rhythmic cutlist (energia errada para uma oficina de confiança).

**Assinatura**: o câmbio automático desenhado em linha que se desenha ao entrar e se desmonta peça por peça com a rolagem; no celular, um controle "Montado / Desmontado" deixa desmontar com o dedo. Somado à mensagem do WhatsApp montada pelos sintomas.

| Ato | Device | Por quê |
|---|---|---|
| 1 Abertura | `pin` + planos com taxas diferentes (bespoke, `--sc-p`) | Câmera entra na carroceria; carroceria, sistemas e anotações escalam em ritmos distintos |
| 2 Resumo | `flow` + `in` | O único ato que se lê como documento, parado de propósito antes do pico |
| 3 Câmbio (pico) | `pin` 3.4vh + desenho por `stroke-dashoffset` + explode bespoke + range | Maior span da página, a peça abre sob a mão |
| 4 CVT | `flow` + `reveal` (wipe) + geometria bespoke | O wipe é a mudança de estado; as polias abrem conforme a rolagem |
| 5 Ar-condicionado | `pan` | Lateral = seguir o gás pelo circuito; cada componente abre ao cruzar o centro |
| 6 Agendar | `flow` + interação (chips, campo, mensagem) | Fecha numa ação real e no nome Atend-Car grande |

Famílias: pin, flow/in, reveal, pan, parallax/bespoke (5). Nenhuma repetida em sequência. Zero `scrub`. 6 atos, ~11.5vh (fora da faixa 13.6–13.8).

## Feel check (frio, depois do harness)

| Ato | Pretendido | Sentido |
|---|---|---|
| 1 | Reconhecimento | Reconhecimento (o carro se desenha, os sistemas acendem) |
| 2 | Confiança, calma | Calma |
| 3 | Admiração | Admiração: é a maior mudança visual da página e o maior span |
| 4 | Curiosidade | Curiosidade (a correia sobe e desce) |
| 5 | Fluxo, frescor | Fluxo; o "frescor" é fraco, as tampas abrem de forma discreta no desktop |
| 6 | Decisão | Decisão, resolve no wordmark |

Mudanças após o primeiro passe: título do hero reduzido (encostava no carro), frase do segundo beat movida para não cruzar a roda, retângulo do motor preto corrigido (`fill: none`), câmbio maior e carcaça subindo mais, títulos de Sobre e Agendar um degrau menores.
