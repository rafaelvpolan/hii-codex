import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
const IGNORAR = /^(?:node_modules|\.git|dist|build|coverage|\.next|vendor|__pycache__)$/;
const MAX_IRMAOS = 14;
const MAX_PASTAS = 12;
function entradas(dir) {
    try {
        return readdirSync(dir, { withFileTypes: true }).filter(e => !IGNORAR.test(e.name) && !e.name.startsWith('.'));
    }
    catch {
        return [];
    }
}
export function pacoteDe(raiz, arquivo) {
    const manifestos = ['package.json', 'composer.json', 'go.mod', 'Cargo.toml', 'pyproject.toml'];
    let dir = dirname(join(raiz, arquivo));
    while (dir.startsWith(raiz) && dir !== raiz) {
        if (manifestos.some(m => existsSync(join(dir, m))))
            return relative(raiz, dir) || '.';
        dir = dirname(dir);
    }
    return arquivo.includes('/') ? arquivo.split('/')[0] : '.';
}
export function vizinhancaDe(raiz, arquivos) {
    const porPasta = new Map();
    for (const a of arquivos) {
        const pasta = a.includes('/') ? dirname(a) : '.';
        if (!porPasta.has(pasta))
            porPasta.set(pasta, []);
        porPasta.get(pasta).push(a);
    }
    const pacotes = [];
    for (const [pasta, tocados] of porPasta) {
        const abs = join(raiz, pasta);
        if (!existsSync(abs))
            continue;
        const dentro = entradas(abs);
        const irmaos = dentro.filter(e => e.isFile()).map(e => e.name);
        const subpastas = dentro.filter(e => e.isDirectory()).map(e => e.name);
        const acima = pasta === '.' ? [] : entradas(join(raiz, dirname(pasta))).filter(e => e.isDirectory()).map(e => e.name);
        pacotes.push({
            pasta,
            pacote: pacoteDe(raiz, tocados[0]),
            tocados,
            irmaos: irmaos.slice(0, MAX_IRMAOS),
            maisIrmaos: Math.max(0, irmaos.length - MAX_IRMAOS),
            subpastas: subpastas.slice(0, MAX_PASTAS),
            vizinhas: acima.slice(0, MAX_PASTAS),
        });
    }
    const texto = pacotes.length ? [
        'VIZINHANCA DO QUE VOCE VAI MEXER (lida do disco agora — este e o padrao REAL do projeto):',
        ...pacotes.flatMap(p => [
            '',
            `  ${p.pasta}/   (pacote: ${p.pacote})`,
            `    voce mexe em: ${p.tocados.map(t => t.split('/').pop()).join(', ')}`,
            p.irmaos.length ? `    ao lado ja existem: ${p.irmaos.join(', ')}${p.maisIrmaos ? ` (+${p.maisIrmaos})` : ''}` : '    nao ha outro arquivo nesta pasta',
            p.subpastas.length ? `    subpastas: ${p.subpastas.join(', ')}` : '',
            p.vizinhas.length ? `    pastas irmas: ${p.vizinhas.join(', ')}` : '',
        ].filter(Boolean)),
        '',
        'Siga o que ESTA aqui: nome de arquivo, onde mora cada coisa, como o barrel se chama.',
        'Se o contrato pedir uma estrutura que esta pasta nao tem, diga isso em vez de reorganizar o pacote inteiro — refatoracao de vizinhanca nao e o escopo desta tarefa.',
    ].join('\n') : '';
    return { pacotes, texto };
}
