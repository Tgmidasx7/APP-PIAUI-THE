# Piauí Analytics X7 — versão atualizada (demonstração)

Subpasta nova, sem tocar na cópia atual, na nova-versao Matrix nem nas originais.
Identidade preservada: verde `#00ff41`, fundo escuro, Orbitron/Rajdhani/Fira Code, Matrix/HUD.

- 8 áreas com subabas, HUD persistente, busca Ctrl+K local, deep link por hash e apelidos antigos (`#/spia` → Segurança e Monitoramento).
- Mapa urbano realista de Teresina (MapLibre auto-hospedado, sob demanda; base OpenStreetMap via OpenFreeMap nesta demonstração, atribuição visível; 3D opt-in; lista equivalente de pontos).
- Segurança e Monitoramento em demonstração honesta: nenhum feed conectado, nenhuma câmera simulada como real. Módulo pronto para feeds oficiais autorizados do órgão (gateway/proxy/RBAC/auditoria/LGPD).
- Todo número com valor, período, fonte clicável e selo (OFICIAL/ESTIMATIVA/CURADORIA/AO VIVO/AGUARDANDO/DEMONSTRAÇÃO). Vermelho só para alerta oficial vigente; amarelo só para demonstração/estimativa/curadoria.
- Zero requisição a terceiro na abertura. Fontes oficiais (Banco Central/IBGE) só no botão de atualização, com validação e rejeição de dado futuro/fora de faixa.
- Sem service worker nesta entrega (decisão de segurança documentada na tela de licenças).

Testes (na pasta pai): `npm test` — esquema de dados, verdade operacional, CSP, navegação e orçamentos gzip medidos.
