# hii-codex

Skills de desenvolvimento para Codex, baseadas nas lições práticas do HII e do hii-claude. Mantêm estudo, desenho e implementação na sessão principal; usam revisão proporcional e só afirmam evidência quando uma verificação realmente executou. Não dependem de Nexus.

## Estado

Protótipo inicial para avaliação. A CLI recomenda um modo e oferece leitura e notas manuais da base por repositório; ela **não** executa o motor completo e não oferece os gates, certificado nem despacho automático do hii-claude. Não há medição que demonstre equivalência ou superioridade. Veja [histórico e limites](docs/historico.md).

## Usar

Requer Node.js 20+, Codex e utilitários GNU (`mv -T`) para o instalador. Clone o repositório e execute `npm ci --ignore-scripts` na raiz. Execute `bash instalar.sh` para instalar as cinco skills no diretório de skills do Codex; o script recusa substituir skills existentes. Defina `HII_CODEX_HOME` com o caminho absoluto deste clone no ambiente em que o Codex inicia. Reinicie a sessão para carregar as skills. Invoque `$hii`, `$hii-plan`, `$hii-review`, `$hii-review-pr` ou `$hii-refinar`.

```sh
node bin/hii.mjs modo 'criar job com concorrência'
node bin/hii.mjs base
node bin/hii.mjs base nota 'chave' 'aprendizado'
npm test
```

O modo é uma sugestão conservadora, não um gate de segurança. A autorização para subagentes depende do ambiente e das instruções da sessão. Não executa publicação nem envia mensagens por conta própria.

A base é mantida fora do repositório em `MOTOR_HOME` ou no diretório de estado padrão. `base --payload` e ingestão automática de achados dependem do ciclo ainda não integrado.
