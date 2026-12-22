# MDGraph (PT-BR)

**Mapeie, audite e pesquise uma base de conhecimento local em Markdown — wikilinks, backlinks, links quebrados, notas órfãs e tags — em uma CLI sem dependências de runtime.**

Bases de notas apodrecem em silêncio: links apontam para páginas renomeadas ou apagadas e notas inteiras viram órfãs. O MDGraph varre uma pasta de arquivos `.md`, monta o grafo completo de links e responde a essas perguntas offline. O comando `check` serve de portão de CI: sai com código `1` quando há link interno quebrado.

Instalação (Node.js ≥ 18): `npm install && npm run build` e, opcionalmente, `npm link`.
Comandos: `scan`, `check`, `search`, `backlinks`, `orphans`, `tags`, `stats`, `graph`, `report` — detalhes, exemplos com saída real e arquitetura no `README.md` (inglês). Testes: `npm test` (49 testes, `node:test`). Licença MIT © Marcelo Sampaio Rego.
