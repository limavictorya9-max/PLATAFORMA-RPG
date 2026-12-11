# Vertex VTT

Plataforma web de RPG de mesa online que reúne mapa tático, ficha, dados, voz e trilha sonora em um só lugar, sem janelas cobrindo o mapa.

## Pastas

- `prototipo/`: protótipo das 5 telas (Lobby, Narrativo, Combate, Mestre e Pistas). Para ver funcionando: https://claude.ai/artifact/8dwKKmZ6ho46X8ENeqBvUg
- `referencias/`: documento de contexto, design system, wireframes e identidade visual. Fica só no computador (não vai para o GitHub), porque contém nomes reais dos entrevistados.

## Plano

1. As 5 telas em React + TypeScript + Tailwind, com dados de exemplo, publicadas na Vercel.
2. Multiplayer (login, salas, tokens sincronizados) com Supabase.
3. Voz e vídeo com LiveKit.
