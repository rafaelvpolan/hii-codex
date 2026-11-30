# Codex

Reservado para casos, execuções pareadas e resultados auditáveis. Nenhuma comparação de desenvolvimento foi executada.

Sonda de conectividade do adaptador read-only: uma chamada real retornou texto e uso de tokens, sem preço mensurado. É teste de integração, não resultado de arena. A bateria exige porte completo do ciclo, controles de isolamento, medição e testes independentes.

`comparar.mjs` confere a compatibilidade dos dados declarados de um par e mostra o custo como `null` quando desconhecido. A ferramenta não verifica a autenticidade das evidências; o executor e o juiz da arena ainda precisam produzi-las e validá-las.

## Preparar uma rodada

```sh
node arena/codex/preparar.mjs simples /tmp/hii-arena-rodada-1
```

Troque `simples` por `media` ou `complexa`. O diretório precisa não existir. O comando cria duas cópias Git com o mesmo commit, pedido e manifesto. Os gates ficam no repositório da arena, fora dos clones. Os casos e gates são públicos: sem bloquear leitura do repositório da arena **e acesso à sua cópia pública na rede**, uma execução pode consultar as respostas dos testes e não constitui comparação cega. O preparador não executa competidores, gates ou isolamento.

Após uma entrega, `node arena/codex/executar-gate.mjs <rodada> hii-codex` (ou `codex-puro`) executa o gate numa cópia somente de leitura, com Bubblewrap, namespace de rede e de processos próprios, sem home. Exige Linux, Bubblewrap e suporte a namespaces. Saída JSON contém resultado e hash do gate; falha de sandbox é inconclusiva. Isso não isola a execução do competidor nem impede que ele consulte o gate público antes da entrega.

O resultado inclui fingerprint da árvore verificada e reprova se ela divergir durante a cópia ou ao fim do gate. A dupla leitura não prova ausência de mudança seguida de restauração entre as leituras; a execução concorrente deve ser bloqueada pelo executor da arena.

A ponte CONNECT em `ponte.mjs` aceita somente destinos explícitos. Os testes locais verificam uma namespace de rede sem rota direta, conexão ao destino permitido e recusa ao GitHub; `ponte-local.mjs` expõe a ponte via loopback da namespace. Os componentes ainda **não estão integrados ao executor do Codex**, e não comprovam que a autenticação ou outros canais fiquem isolados. Não executar uma rodada como válida com base apenas nessa prova.

`perfil.mjs` cria um perfil de permissões para ferramentas Codex: workspace gravável, runtime especificado em leitura, caminhos sensíveis negados, rede e busca web desabilitadas e ambiente filtrado. `ambiente.mjs` cria homes descartáveis separados; só a variante HII recebe as cinco skills, uma cópia do núcleo público Codex, dependências e um diretório de estado próprio gravável. A cópia recusa links de dependência que apontem para fora de `node_modules`; o arquivo de autenticação fica negado às ferramentas. O runtime não copia nem exige o diretório privado `nucleo`. Testes locais cobrem acesso por symlink e rede, e uma chamada real exercitou o perfil. A política precisa ser integrada ao executor completo e auditada para todos os canais de ferramenta antes de uma rodada ser declarada válida.

`executar.mjs <rodada> <hii-codex|codex-puro> <modelo>` valida a base e o pedido, usa home descartável e executa um preflight do perfil antes de chamar o Codex. Ele **recusa iniciar** enquanto `motor-core/capacidades.json` indicar que o ciclo completo não está pronto. O registro de isolamento permanece `parcial`; ainda não é uma rodada válida para o comparador. O executor não publica, não executa o gate nem avalia inteligência automaticamente.

O preflight contém sondas para verificar que o shell não lê o gate, a credencial, o clone rival, a base nem os registros de execução, e não abre conexão direta. Na variante HII, a ausência do canal interno faz a recusa ocorrer antes dessas sondas. A prova cobre essas operações e não substitui auditoria dos demais canais de ferramenta; o resultado continua marcado como isolamento parcial.

As notas declaradas de inteligência e qualidade usam a escala de 0 a 10; o comparador rejeita valores fora dela. A escala, isoladamente, não substitui uma rubrica nem comprova que a avaliação foi cega.

O núcleo oferece uma contenção **opcional** por namespace de PID para comandos e despachos (`conterDescendentes`). Ela foi testada contra `setsid` em processos simulados e com uma chamada Codex real read-only. No perfil real de escrita da arena, as tentativas de combinar essa contenção com o sandbox interno falharam ou expiraram; o executor da arena não a habilita. Namespace de PID não fornece, por si só, isolamento de arquivos ou rede. Veja HC-048 em `ERROS.md`.

O preflight também inicia um descendente que chama `setsid`, confirma que ele começou, e verifica se consegue escrever após o encerramento do comando no sandbox nativo. Há um teste separado de timeout e uma chamada real ao Codex confirmou esse cenário de shell. Essas provas não cobrem automaticamente outros canais de ferramenta, condições de corrida ou todos os tipos de descendente; o isolamento da arena continua parcial.

O preflight também testa a contenção após timeout e recusa a rodada caso o descendente sobreviva. No runner do GitHub foi observado escape nesse cenário; portanto, resultado bem-sucedido da suíte, que confirma a recusa nesse ambiente, não significa que o runner está apto para a arena.

A execução registra o fingerprint da árvore final. Para comparar, os registros do gate, da avaliação e, no caso do motor, da evidência do ciclo devem apontar ao mesmo fingerprint; o gate deve registrar árvore estável. Isso evita associar resultados de árvores diferentes, mas não autentica registros JSON nem valida isolamento ou avaliação cega.

A preparação do runtime HII exige dependências instaladas com `npm ci`. Testes locais executam a CLI copiada e a abertura com estado separado; isso não comprova o ciclo completo nem valida todos os canais de isolamento.

O preflight da variante HII também executa a CLI copiada e cria e remove worktrees de prova dentro do sandbox. Os temporários ficam no estado separado; a variante HII recebe escrita explícita em `.git` do clone descartável para o Git administrar esses worktrees. Uma falha nessa verificação interrompe a rodada antes do despacho; o teste não comprova que o ciclo completo funciona ou que todos os canais estão isolados.

O preflight HII recusa a execução enquanto não houver canal autenticado e isolado comprovado para os subprocessos Codex do motor. Uma sonda local confirmou que a conexão TCP direta permitida fora do sandbox é bloqueada dentro dele; as credenciais também são negadas às ferramentas. A ponte experimental existente não foi integrada nem comprovada como solução.

Após cada execução, o executor verifica HEAD, branch, ausência de remotos e ausência de worktrees adicionais. Essa conferência detecta alterações específicas dos metadados Git; ela não autentica o estado nem substitui o isolamento completo.
