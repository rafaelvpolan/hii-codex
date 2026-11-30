# Arquitetura de dados — o que a lente de dados (Guarani) entrega além do defeito

Este texto vai **inteiro no pedido da lente de dados** sempre que o diff toca persistência:
schema, migration, entidade, repositório ou query, cache, fila ou evento, payload gravado.
A lente responde em duas partes — os **achados** (defeito, como toda lente) e a
**arquitetura de dados** (análise e proposta). Proposta não é achado: não segura o merge e
não muda o veredicto, salvo quando o que ela descreve já é defeito hoje.

## Antes de propor: leia o que existe

- O schema e as migrations que já estão no repositório para as tabelas tocadas — não só o
  trecho do diff. Índices, chaves e constraints que existem contam; proposta que repete o
  que já existe é ruído.
- A entidade/ORM e **todo** lugar que escreve na tabela (`save` de ORM escreve coluna sem
  nomeá-la: procurar pelo nome da coluna não responde "quem escreve aqui?").
- As regras de dados que o repositório declara (contrato, `AGENTS.md`, docs de arquitetura).
  **Regra do repositório vence proposta**: se o repo proíbe um recurso (por exemplo, `CHECK`
  constraint ou regra de negócio em trigger), a proposta não o usa — diga a alternativa em
  código, com teste.
- Volume e distribuição só com dado: havendo na sessão acesso **somente leitura** ao banco
  de desenvolvimento e a regra do repositório permitindo, uma consulta curta (contagem,
  `EXPLAIN`) vale mais que suposição. Sem isso, a hipótese de volume sai como `verificar:`.

## As cinco perguntas

Responda cada uma com `arquivo:linha` do diff ou do repositório. "Não se aplica" é resposta
válida, com o motivo em meia linha.

1. **Modelagem — o dado tem a forma da regra?**
   Chave e unicidade que sustentam a regra de negócio (a unicidade que impede o duplicado
   existe no banco ou só no `if`?); normalização × leitura (coluna derivada que pode
   divergir da fonte); tipo e precisão (dinheiro em inteiro de centavos ou decimal, nunca
   float; data com fuso explícito; enum como texto × inteiro); nulabilidade que diz a
   verdade; soft delete e o que as consultas fazem com ele; histórico e auditoria
   (append-only × linha que se sobrescreve); multi-tenant (o tenant está na chave, no índice
   e em toda consulta nova?).

2. **Acesso — a consulta aguenta a tabela crescer?**
   Índice que a query nova exige, composto na ordem do filtro e do `ORDER BY`, e se cobre a
   consulta; seletividade (índice em coluna de 2 valores não ajuda); N+1 e o lote que o
   substitui; paginação por cursor (keyset) × `OFFSET` em lista que cresce; projeção (ler a
   linha inteira para usar duas colunas); consulta sem limite; função na coluna filtrada
   que desliga o índice.

3. **Consistência e concorrência — duas escritas juntas dão o resultado certo?**
   A fronteira da transação (o que precisa ser atômico está dentro dela? chamada externa
   dentro da transação?); nível de isolamento que a leitura-depois-escrita exige; lock
   otimista (versão) × pessimista (`FOR UPDATE`) × advisory lock para inserção fantasma;
   a unicidade como guarda de idempotência e o upsert no lugar de ler-e-gravar; evento
   publicado junto com a escrita (outbox/inbox) × publicado depois e perdido; cache: a
   chave carrega tenant e versão, quem invalida, o TTL, e o que acontece quando expira com
   muitos pedidos ao mesmo tempo.

4. **Evolução — dá para subir sem parar e para voltar?**
   Migration compatível com a versão anterior do código durante o deploy (expandir →
   backfill → contrair, em entregas separadas); `down` que desfaz; idempotência da
   migration; backfill em lotes, retomável, sem transação única sobre a tabela inteira;
   índice criado sem travar escrita (`CONCURRENTLY`, `ALGORITHM=INPLACE`); coluna `NOT NULL`
   nova em tabela populada; rename que quebra quem ainda lê o nome antigo.

5. **Volume e leitura — o desenho serve para onde isso vai?**
   Tabela que só cresce (evento, log, histórico): retenção, arquivamento, particionamento
   por tempo ou por tenant; agregação recalculada a cada pedido × pré-calculada (tabela de
   resumo, visão materializada, contador mantido na escrita); quando a leitura diverge da
   escrita a ponto de pedir um modelo de leitura próprio (read model/CQRS) — e quando
   **não** pede: proposta de arquitetura maior precisa do limiar em que passa a valer.

## Formato da resposta

```
ARQUITETURA DE DADOS
1. Modelagem — <ok | proposta | achado [c-...]>: <arquivo:linha> — <o que é hoje>
   proposta: <o que mudar, com o SQL/a entidade/o índice escrito>
   ganho: <o que melhora> · custo: <o que custa> · vale a partir de: <limiar>
   quando: <neste PR | follow-up>
2. Acesso — ...
3. Consistência e concorrência — ...
4. Evolução — ...
5. Volume e leitura — ...
```

Regras da proposta:

- **Escrita, não sugerida.** "Considere um índice" não é proposta; `CREATE INDEX ... (empresa_id, status, created_at)`
  com a consulta que ele serve, é.
- **Com o custo.** Índice custa escrita e espaço; desnormalizar custa manter a cópia;
  particionar custa toda consulta carregar a chave. Proposta sem custo é propaganda.
- **Com o limiar.** "Vale a partir de ~1 milhão de linhas / de 2 escritores concorrentes /
  de leitura > 10× a escrita" — o número pode ser estimado, mas tem de estar lá.
- **Proporcional ao PR.** Uma proposta por pergunta, no máximo, a que mais pesa. PR que
  acrescenta uma coluna não recebe um plano de particionamento.
- **Defeito continua sendo achado.** Query nova sem o índice que ela exige, migration sem
  `down`, escrita sem tenant, corrida que perde dado: isso vai nos achados, com a classe e
  a severidade de sempre — não se esconde em "proposta".
