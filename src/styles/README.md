# src/styles/ — CSS modular

Ordem de concatenação declarada em `src/manifest.json` (`css`),
intercalada com `src/title/00-titulo.css` na posição histórica da
cascata. Editar o módulo do assunto; nunca recriar `styles.css`.

| Módulo | Assunto |
|---|---|
| `00-tokens-e-base.css` | Tokens legados e base |
| `01-hud-batalha-menu.css` | HUD, batalha, menus |
| `02-responsivo.css` | Breakpoints e paisagem |
| `03-retrato.css` | Layout retrato 390×844 |
| `04-coesao.css` | Coesão visual pós-título |
| `05-coop-e-soft.css` | Coop e polimento soft |
| `06-sistema.css` | **Sistema canônico** (DESIGN.md): última palavra |

Regra: valor novo entra como token em `06-sistema.css`; correção de
tela entra no módulo do assunto ou como regra do sistema.
