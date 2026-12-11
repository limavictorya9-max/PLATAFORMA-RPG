# Vertex VTT

Plataforma web de RPG de mesa online que reúne mapa tático, ficha, dados, voz e trilha sonora em um só lugar, sem janelas cobrindo o mapa.

## Como abrir

Baixe a pasta e dê dois cliques em `lobby.html`. Não precisa instalar nada.

## O que já funciona

- Tela "Meus jogos" e lobby com teste de câmera e microfone.
- Modo narrativo e modo combate, com visão de Jogador e de Mestre.
- Fichas de jogador, NPC e monstro, com nível, XP e retrato.
- Combate por turnos com cálculo de dano, vida e mana, em um alvo ou em área (esfera, cilindro, cone, linha, cubo).
- Dados 3D, régua de distância, mapas próprios e leitor de pistas.

Ainda não funciona entre computadores diferentes: voz, vídeo e sincronização são os próximos passos.

## Arquivos

| Arquivo | O que faz |
|---|---|
| `lobby.html`, `visual.css` | Telas e estilo |
| `home.js` | Meus jogos |
| `fichas.js`, `ficha-tela.js` | Fichas, nível e XP |
| `combate.js` | Regras do combate e painel lateral |
| `medir.js` | Régua e formatos de área |
| `dados3d.js` | Dados |
| `art.js`, `realista.js` | Arte gerada por código |

## Pastas

- `prototipo/`: protótipo das 5 telas (Lobby, Narrativo, Combate, Mestre e Pistas). Para ver funcionando: https://claude.ai/artifact/8dwKKmZ6ho46X8ENeqBvUg
- `referencias/`: documento de contexto, design system, wireframes e identidade visual. Fica só no computador (não vai para o GitHub), porque contém nomes reais dos entrevistados.

## Plano

1. As 5 telas em React + TypeScript + Tailwind, com dados de exemplo, publicadas na Vercel.
2. Multiplayer (login, salas, tokens sincronizados) com Supabase.
3. Voz e vídeo com LiveKit.
