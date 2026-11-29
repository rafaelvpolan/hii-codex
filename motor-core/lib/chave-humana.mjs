import { createPrivateKey, createPublicKey, randomBytes, scryptSync, sign, timingSafeEqual, verify, createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { escreverAtomico } from './evidencias.mjs';
export const MINIMO_DA_FRASE = 16;
export const PARAMETROS = Object.freeze({ N: 2 ** 17, r: 8, p: 1 });
const PARAMETROS_LEGADOS = Object.freeze({ N: 16384, r: 8, p: 1 });
const N_MAXIMO = 2 ** 20;
function parametrosDa(c) {
    const N = Number(c.N ?? PARAMETROS_LEGADOS.N);
    const r = Number(c.r ?? PARAMETROS_LEGADOS.r);
    const p = Number(c.p ?? PARAMETROS_LEGADOS.p);
    if (!Number.isInteger(N) || N < 2 || N > N_MAXIMO || (N & (N - 1)) !== 0 || !Number.isInteger(r) || r < 1 || r > 32 || !Number.isInteger(p) || p < 1 || p > 16) {
        throw new Error(`a chave do aval traz parametros de scrypt invalidos (N=${c.N}, r=${c.r}, p=${c.p}) — refaca com "hii chave definir"`);
    }
    return { N, r, p, maxmem: 128 * N * r * p + 32 * 1024 * 1024 };
}
const PKCS8_ED25519 = Buffer.from('302e020100300506032b657004220420', 'hex');
export function arquivoDaChave(env = process.env) {
    return join(env.XDG_CONFIG_HOME || join(env.HOME || homedir(), '.config'), 'hii-motor', 'chave.json');
}
export function lerChave(env = process.env) {
    const arquivo = arquivoDaChave(env);
    if (!existsSync(arquivo))
        return null;
    let doc;
    try {
        doc = JSON.parse(readFileSync(arquivo, 'utf8'));
    }
    catch (e) {
        throw new Error(`a chave do aval em ${arquivo} esta ilegivel (${e instanceof Error ? e.message : String(e)}) — refaca com "hii chave definir" (o humano, no terminal)`);
    }
    if (!doc?.publica || !doc?.sal || !doc?.verificador || !doc?.id)
        throw new Error(`a chave do aval em ${arquivo} esta incompleta — refaca com "hii chave definir"`);
    return { ...doc, arquivo };
}
function derivar(frase, c) {
    const bruto = scryptSync(String(frase).normalize('NFC'), Buffer.from(c.sal, 'hex'), 64, parametrosDa(c));
    const semente = bruto.subarray(0, 32);
    const verificador = bruto.subarray(32);
    const privada = createPrivateKey({ key: Buffer.concat([PKCS8_ED25519, semente]), format: 'der', type: 'pkcs8' });
    const publica = createPublicKey(privada).export({ type: 'spki', format: 'der' }).toString('base64');
    return { privada, publica, verificador: verificador.toString('hex') };
}
function confere(frase, c) {
    const d = derivar(frase, c);
    const a = Buffer.from(d.verificador, 'hex');
    const b = Buffer.from(String(c.verificador), 'hex');
    return a.length === b.length && timingSafeEqual(a, b) && d.publica === c.publica ? d : null;
}
export function exigirTerminal(opcoes, comando) {
    const tty = opcoes.tty ?? (!!process.stdin.isTTY && !!process.stdout.isTTY);
    if (!tty)
        throw new Error(`"${comando}" exige terminal interativo (TTY): e o HUMANO quem digita a frase secreta, sem eco — nunca o agente. Rode-o em um terminal interativo sob controle humano.`);
}
export function lerFraseDoTerminal(pergunta) {
    return new Promise((resolve, reject) => {
        const entrada = process.stdin;
        process.stdout.write(pergunta);
        let frase = '';
        const acabar = erro => {
            entrada.setRawMode?.(false);
            entrada.pause();
            entrada.removeListener('data', aoLer);
            process.stdout.write('\n');
            if (erro)
                reject(erro);
            else
                resolve(frase);
        };
        const aoLer = pedaco => {
            for (const ch of pedaco.toString('utf8')) {
                if (ch === '\r' || ch === '\n')
                    return acabar();
                if (ch === '\u0003')
                    return acabar(new Error('cancelado (Ctrl-C)'));
                if (ch === '\u007f' || ch === '\b') {
                    frase = [...frase].slice(0, -1).join('');
                    continue;
                }
                if (ch >= ' ')
                    frase += ch;
            }
        };
        entrada.setRawMode?.(true);
        entrada.resume();
        entrada.on('data', aoLer);
    });
}
const leitor = opcoes => opcoes.lerFrase ?? lerFraseDoTerminal;
const dizer = (opcoes, t) => (opcoes.escrever ?? (x => process.stdout.write(x)))(t);
export async function definirChave(opcoes = {}) {
    exigirTerminal(opcoes, 'hii chave definir');
    const env = opcoes.env ?? process.env;
    const ler = leitor(opcoes);
    const atual = lerChave(env);
    if (atual) {
        dizer(opcoes, `ja existe uma chave do aval (${atual.id}) em ${atual.arquivo}.\n`);
        if (!confere(await ler('frase atual: '), atual))
            throw new Error('a frase atual nao confere — a chave do aval nao foi trocada');
    }
    const frase = await ler('frase secreta nova (nao aparece na tela): ');
    if ([...String(frase)].length < MINIMO_DA_FRASE)
        throw new Error(`a frase precisa de ${MINIMO_DA_FRASE}+ caracteres — nada foi gravado`);
    if ((await ler('repita a frase: ')) !== frase)
        throw new Error('as duas frases nao batem — nada foi gravado');
    const sal = randomBytes(16).toString('hex');
    const d = derivar(frase, { sal, ...PARAMETROS });
    const id = createHash('sha256').update(d.publica).digest('hex').slice(0, 16);
    const arquivo = arquivoDaChave(env);
    mkdirSync(dirname(arquivo), { recursive: true, mode: 0o700 });
    const doc = {
        versao: 1, id, algoritmo: 'scrypt', ...PARAMETROS, sal, verificador: d.verificador, assinatura: 'ed25519', publica: d.publica,
        criadaEm: new Date().toISOString(),
        sobre: 'Chave do aval humano do motor (E-121). Guarda so o sal, o verificador scrypt e a chave publica: a frase nunca vai para o disco. Com ela, evidencias e fechar exigem "hii humano --assinar".',
    };
    escreverAtomico(arquivo, `${JSON.stringify(doc, null, 2)}\n`);
    chmodSync(arquivo, 0o600);
    return `chave do aval definida (${id}) em ${arquivo} — so o hash e a chave publica, modo 0600.\nA partir da proxima abertura, "hii evidencias" e "hii fechar" exigem o aval ASSINADO: "hii humano --assinar", digitado pelo humano no terminal.`;
}
export function mensagemDoAval(execucao, fingerprint) {
    if (typeof execucao !== 'string' || !execucao || /[\r\n]/.test(execucao) || typeof fingerprint !== 'string' || !fingerprint || /[\r\n]/.test(fingerprint))
        throw new Error('execucao ou fingerprint invalido');
    return Buffer.from(`hii-motor/aval/v1\n${execucao}\n${fingerprint}\n`, 'utf8');
}
export async function assinarAval(p, opcoes = {}) {
    exigirTerminal(opcoes, 'hii humano --assinar');
    const d = confere(await leitor(opcoes)(`frase secreta da chave ${p.chave.id} (nao aparece na tela): `), p.chave);
    if (!d)
        throw new Error(`a frase nao confere com a chave do aval ${p.chave.id} — nada foi assinado`);
    return { chave: p.chave.id, sig: sign(null, mensagemDoAval(p.execucao, p.fingerprint), d.privada).toString('base64'), fingerprint: p.fingerprint, em: new Date().toISOString() };
}
export function assinaturaConfere(chave, assinatura, execucao, fingerprint) {
    if (!chave || !assinatura?.sig || assinatura.chave !== chave.id)
        return false;
    try {
        const publica = createPublicKey({ key: Buffer.from(chave.publica, 'base64'), format: 'der', type: 'spki' });
        return verify(null, mensagemDoAval(execucao, fingerprint), publica, Buffer.from(assinatura.sig, 'base64'));
    }
    catch {
        return false;
    }
}
