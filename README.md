# atendcar-site

Site da **Atend-Car**, oficina em Recife especialista em ar-condicionado
automotivo e câmbio automático e CVT.

- **Quem somos**: quem é a oficina, endereço e horário.
- **Especialidades**: um carro em 3D. Clique em um sistema (câmbio, CVT,
  ar-condicionado, freios, revisão) e ele sai do carro e se desmonta, com um
  card explicando cada peça.
- **Manutenção preventiva**: por que cuidar de cada sistema antes de quebrar.
- **Agendamento**: monta a mensagem e abre o WhatsApp da oficina.

Av. Norte Miguel Arraes de Alencar, 2093, Recife, PE · (81) 99239-4626 ·
[@oficinaatendcar](https://www.instagram.com/oficinaatendcar/)

## Rodar localmente

Requer Node 18+.

```bash
cd builds/atend-car
npm install
npm run dev        # http://localhost:4500
npm run verify     # teste no navegador (com o dev rodando)
```

O site precisa ser servido por HTTP. Abrir o `index.html` direto do disco não
carrega o 3D.

## Publicar

Vercel, importando este repositório com **Root Directory** `builds/atend-car`
e **Framework Preset** `Other` (sem comando de build).

## Tecnologia

HTML, CSS e JavaScript sem framework nem build. 3D com
[three.js](https://threejs.org) 0.160, rolagem suave com
[Lenis](https://lenis.darkroom.engineering) 1.1, ambos em `assets/vendor/`.
Feito com a skill scroll-craft.

Documentação completa para quem for manter o projeto (pessoas ou IAs):
[AGENTS.md](AGENTS.md).
