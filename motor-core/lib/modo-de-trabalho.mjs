import { contemTrecho, normalizarTexto } from './texto.mjs';
import { arquivoDeFront, riscoDoTrabalho } from './risco.mjs';
export const MODOS = Object.freeze(['simples', 'direto', 'so-execucao', 'gate']);
export const POLITICAS_DO_DESENHAR = Object.freeze(['nao', 'uma', 'completo']);
const LINHA_FORA_DO_ESCOPO = /(?:^|\W)(?:fora d(?:esta|a|o|e) (?:fatia|fase|escopo|tarefa)|nao (?:mexer|mexa|toque|tocar|altere|alterar|mude|mudar|faca|comece|crie|aplicar?)\b)/;
const EXTENSAO_DE_DOC = /\.(?:md|mdx|txt|rst)$/i;
const EXTENSAO_DE_CODIGO = /\.(?:ts|tsx|js|jsx|mjs|cjs|json|php|py|go|rs|java|kt|sql|yml|yaml|css|scss|html|sh|tf|prisma|vue|svelte)$/i;
const CAMINHO_NO_TEXTO = /[\w@./-]+\.(?:ts|tsx|js|jsx|mjs|cjs|json|php|py|go|rs|java|kt|sql|yml|yaml|css|scss|html|sh|tf|prisma|vue|svelte|md|mdx|txt|rst)\b/gi;
const CONCORRENCIA_SEM_GATILHO = ['lease', 'pub sub', 'pubsub', 'sse', 'event stream', 'heartbeat', 'compare and set', 'single flight',
    'singleflight', 'calculo unico', 'recalculo unico', 'por vez', 'ao mesmo tempo', 'simultaneo', 'simultanea', 'simultaneos', 'simultaneas',
    'em paralelo', 'websocket', 'websockets', 'reconexao', 'last event id', 'sendbeacon', 'debounce', 'throttle'];
const PERSISTENCIA_QUE_MUDA = ['migration', 'migrations', 'schema', 'alter table', 'create table', 'drop table', 'create index', 'backfill',
    'entidade', 'entidades', 'entity', 'entities', 'repositorio', 'repositorios', 'repository', 'repositories', 'orm', 'typeorm', 'drizzle',
    'eloquent', 'nova coluna', 'coluna nova', 'novo indice', 'indice novo'];
const AUTH_E_SEGURANCA = ['autenticacao', 'autorizacao', 'auth', 'jwt', 'jwtguard', 'permissao', 'permissoes', 'rbac', 'csrf', 'cors', 'cookie',
    'cookies', 'segredo', 'segredos', 'secret', 'secrets', 'senha', 'senhas', 'password', 'credencial', 'credenciais', 'criptografia', 'ticket',
    'ajuste no guard', 'novo guard', 'alterar o guard', 'mudar o guard'];
const EFEITO_EXTERNO = ['email', 'e mail', 'sms', 'whatsapp', 'push notification', 'notificacao push', 'webhook', 'webhooks', 'pagamento',
    'pagamentos', 'pix', 'cobranca', 'cobrancas', 'boleto', 'stripe', 'galaxpay', 'celcoin', 'slack', 'ses', 's3', 'sqs'];
const TENANT = ['tenant', 'tenants', 'multi tenant', 'multitenant', 'isolamento por empresa', 'isolamento entre empresas', 'outra empresa',
    'outras empresas', 'entre empresas', 'do token', 'da empresa do token'];
const DADOS = ['calibracao', 'calibrar', 'calibre', 'calibrada', 'calibradas', 'amostra', 'amostras', 'percentil', 'percentis', 'distribuicao',
    'banco de dev', 'consulta read only', 'consultas read only', 'so leitura no banco'];
const SUPERFICIE = ['endpoint', 'endpoints', 'rota', 'rotas', 'controller', 'controllers', 'dto', 'flag', 'unleash'];
const VISUAL = ['tela', 'telas', 'componente', 'componentes', 'css', 'scss', 'layout', 'visual', 'estilo', 'estilos', 'botao', 'modal', 'responsivo',
    'pixel', 'pixels', 'animacao', 'tema', 'dark mode', 'tipografia', 'cor', 'cores', 'icone', 'icones'];
const MUDANCA = ['alterar', 'altera', 'alterado', 'mudar', 'muda', 'mudou', 'renomear', 'renomeia', 'remover', 'remove', 'deprecar', 'quebrar', 'quebra', 'trocar'];
const ALVO_DE_CONTRATO = ['rota', 'rotas', 'payload', 'resposta', 'respostas', 'campo', 'campos', 'contrato', 'endpoint', 'dto', 'api'];
const CONTRATO_INCERTO = [/\bcontrato (?:novo|incerto|a definir|ainda nao (?:existe|definido)|nao definido)\b/, /\b(?:definir|decidir|propor|escolher|desenhar) (?:o |um |a )?(?:novo )?(?:contrato|formato|payload|dto|schema)\b/,
    /\bconsumidor (?:a definir|nao definido|desconhecido|incerto)\b/, /\bsem contrato\b/];
const achados = (termos, texto) => termos.filter(t => contemTrecho(texto, t));
const NEGACAO = new Set(['sem', 'nao', 'nem', 'nenhum', 'nenhuma', 'evitar', 'evite', 'evitando', 'fora']);
function achadosSemNegacao(termos, bruto) {
    const oracoes = String(bruto).split(/[.;!?\n,]+/).map(normalizarTexto).filter(Boolean).map(o => o.split(' '));
    return termos.filter(termo => {
        const t = termo.split(' ');
        return oracoes.some(p => p.some((_, i) => t.every((x, k) => p[i + k] === x) && !p.slice(0, i).some(w => NEGACAO.has(w))));
    });
}
function contratoQueMuda(norm) {
    const p = norm.split(' ');
    for (let i = 0; i < p.length; i++) {
        if (!MUDANCA.includes(p[i]))
            continue;
        const alvo = p.slice(Math.max(0, i - 2), i + 7).find(x => ALVO_DE_CONTRATO.includes(x));
        if (alvo)
            return `${p[i]} ... ${alvo}`;
    }
    return /\b(?:breaking change|quebra de contrato|retrocompat\w*|nao retrocompativel)\b/.test(norm) ? 'breaking change' : '';
}
export function textoDoEscopo(texto) {
    return String(texto ?? '').split('\n').filter(l => !LINHA_FORA_DO_ESCOPO.test(normalizarTexto(l))).join('\n');
}
export function arquivosCitados(texto) {
    return [...new Set((String(texto ?? '').match(CAMINHO_NO_TEXTO) ?? []).map(a => a.replace(/^\.\//, '')))];
}
export function recomendarModo({ objetivo = '', textos = [], arquivos = [], raiz = '', riscoDeclarado = '' } = {}) {
    const bruto = [objetivo, ...textos].filter(t => typeof t === 'string' && t.trim()).join('\n');
    const escopo = textoDoEscopo(bruto);
    const norm = normalizarTexto(escopo);
    const informados = [...new Set(arquivos.map(a => String(a).trim()).filter(Boolean))];
    const todosOsArquivos = informados.length ? informados : arquivosCitados(escopo);
    const declaraSoLeitura = /\b(?:so com leitura|somente leitura|so leitura|unico arquivo que esta fase pode criar ou alterar)\b/.test(norm);
    const sinais = ({});
    const motivos = [];
    if (!norm && !todosOsArquivos.length) {
        return { modo: 'gate', desenhar: 'completo', risco: 'alto', contratoIncerto: false, soDocumentacao: false, sinais, motivos: ['sem objetivo nem arquivos: nada para classificar — na duvida, o modo mais forte'] };
    }
    const soDocumentacao = (informados.length > 0 || declaraSoLeitura) && todosOsArquivos.length > 0 && todosOsArquivos.every(a => EXTENSAO_DE_DOC.test(a)) && !todosOsArquivos.some(a => EXTENSAO_DE_CODIGO.test(a));
    const gatilho = riscoDoTrabalho({ textos: [escopo], arquivos: informados, raiz });
    const soCache = gatilho.ativo && gatilho.motivos.every(m => /"caches?"|\(caches?\)/.test(m));
    if (gatilho.ativo && !soCache) {
        sinais.gatilho = gatilho.motivos;
        motivos.push(`gatilho de risco do motor: ${gatilho.motivos.slice(0, 3).join('; ')}`);
    }
    for (const [chave, lista, rotulo] of ([
        ['concorrencia', CONCORRENCIA_SEM_GATILHO, 'concorrencia'], ['persistencia', PERSISTENCIA_QUE_MUDA, 'persistencia que muda'],
        ['auth', AUTH_E_SEGURANCA, 'auth/seguranca'], ['efeitoExterno', EFEITO_EXTERNO, 'efeito colateral externo'],
    ])) {
        const a = chave === 'persistencia' ? achadosSemNegacao(lista, escopo) : achados(lista, norm);
        if (a.length) {
            sinais[chave] = a;
            motivos.push(`${rotulo}: ${a.slice(0, 3).join(', ')}`);
        }
    }
    const muda = contratoQueMuda(norm);
    if (muda) {
        sinais.contratoQueMuda = [muda];
        motivos.push(`contrato publico que muda: ${muda}`);
    }
    if (riscoDeclarado === 'high')
        motivos.push('risco declarado high no plano');
    const alto = motivos.length > 0;
    const contratoIncerto = CONTRATO_INCERTO.some(r => r.test(norm)) || !!muda;
    const medio = [];
    if (soCache) {
        sinais.cache = gatilho.motivos;
        medio.push(`cache: ${gatilho.motivos.slice(0, 2).join('; ')} (chave sem tenant vaza entre empresas)`);
    }
    const tenant = achados(TENANT, norm);
    if (tenant.length) {
        sinais.tenant = tenant;
        medio.push(`tenant: ${tenant.slice(0, 3).join(', ')}`);
    }
    if (alto)
        return { modo: 'gate', desenhar: 'completo', risco: 'alto', contratoIncerto, soDocumentacao: false, sinais, motivos };
    if (medio.length && contratoIncerto) {
        return { modo: 'gate', desenhar: 'uma', risco: 'medio', contratoIncerto, soDocumentacao: false, sinais, motivos: [...medio, 'contrato incerto: uma passada do Desenhar'] };
    }
    if (medio.length) {
        return { modo: 'direto', desenhar: 'nao', risco: 'medio', contratoIncerto, soDocumentacao: false, sinais, motivos: [...medio, 'sem fila, concorrencia, persistencia que muda nem auth: direto, e o revisor cobra o filtro por empresa na consulta e na chave'] };
    }
    if (soDocumentacao && !contratoIncerto) {
        return { modo: 'simples', desenhar: 'nao', risco: 'baixo', contratoIncerto, soDocumentacao, sinais, motivos: [`somente documentação (${todosOsArquivos.slice(0, 3).join(', ')}) sem sinal de risco`] };
    }
    const superficie = achados(SUPERFICIE, norm);
    const visual = achados(VISUAL, norm);
    const soFront = todosOsArquivos.length > 0 && todosOsArquivos.every(a => arquivoDeFront(a, { raiz }));
    if (superficie.length)
        sinais.superficie = superficie;
    if (visual.length)
        sinais.visual = visual;
    if (contratoIncerto) {
        return { modo: 'gate', desenhar: 'uma', risco: 'baixo', contratoIncerto, soDocumentacao: false, sinais, motivos: ['contrato incerto, sem risco de concorrencia, persistencia ou auth: gate com no maximo uma passada do Desenhar'] };
    }
    const dados = achados(DADOS, norm);
    if (dados.length) {
        sinais.dados = dados;
        return { modo: 'direto', desenhar: 'nao', risco: 'baixo', contratoIncerto: false, soDocumentacao: false, sinais, motivos: [`trabalho de dados (${dados.slice(0, 3).join(', ')}): direto, com a calibracao em agente proprio e orcamento fixo`] };
    }
    if (soFront || visual.length || superficie.length) {
        const porque = soFront ? `so arquivos de front (${todosOsArquivos.slice(0, 3).join(', ')})` : superficie.length ? `superficie nova (${superficie.slice(0, 3).join(', ')}) sem risco de concorrencia, persistencia, auth ou tenant` : `ajuste visual (${visual.slice(0, 3).join(', ')})`;
        return { modo: 'so-execucao', desenhar: 'nao', risco: 'baixo', contratoIncerto: false, soDocumentacao: false, sinais, motivos: [`${porque}: a prova e a evidencia por comando; o humano valida o que ve`] };
    }
    return { modo: 'simples', desenhar: 'nao', risco: 'baixo', contratoIncerto: false, soDocumentacao: false, sinais, motivos: ['escopo claro e pequeno: nenhum sinal de fila, concorrencia, persistencia que muda, auth, tenant, contrato publico que muda nem efeito externo'] };
}
export function textoDoModo(r) {
    const desenhar = { nao: 'sem Desenhar', uma: 'Desenhar em no maximo 1 passada', completo: 'Desenhar ate o teto de passadas' }[r.desenhar];
    const comando = { simples: '/hii <objetivo> --simples', direto: '/hii <objetivo> --direto', 'so-execucao': '/hii <objetivo> --fast', gate: '/hii <objetivo> --gate' }[r.modo];
    return [
        `modo recomendado: ${r.modo.toUpperCase()} (risco ${r.risco}${r.modo === 'gate' ? `; ${desenhar}` : ''})`,
        ...r.motivos.map(m => `  · ${m}`),
        `  segue por: ${comando}`,
        '  a recomendacao e por regra (lib/risco.mjs e os sinais acima), nao por palpite; o humano escolhe, e na duvida o modo mais forte vale.',
    ].join('\n');
}
