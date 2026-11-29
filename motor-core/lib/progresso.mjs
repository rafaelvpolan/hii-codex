import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { escreverAtomico } from './evidencias.mjs';
import { dirDoRepo, homeDoMotor } from './estado.mjs';
const IDADE_MAXIMA_MS = 20 * 60 * 1000;
export function dirDeProgresso(raizDoRepo) {
    return join(dirDoRepo(raizDoRepo), 'progresso');
}
function vivo(pid) {
    try {
        process.kill(pid, 0);
        return true;
    }
    catch {
        return false;
    }
}
export function abrirProgresso(req) {
    const dir = dirDeProgresso(req.raiz);
    const arquivo = join(dir, `${process.pid}-${randomUUID()}.json`);
    const inicio = Date.now();
    let ativo = true;
    const gravar = evento => {
        if (!ativo)
            return;
        try {
            escreverAtomico(arquivo, JSON.stringify({
                pid: process.pid,
                repo: req.raiz,
                rotulo: req.rotulo,
                nome: req.nome,
                area: req.area,
                escopo: req.escopo ?? '',
                modelo: req.modelo ?? '',
                effort: req.effort ?? '',
                inicio,
                atualizado: Date.now(),
                ...evento,
            }));
        }
        catch {
            ativo = false;
        }
    };
    try {
        mkdirSync(dir, { recursive: true });
    }
    catch {
        ativo = false;
    }
    gravar({ evento: 'entrou', ferramentas: 0, turnos: 0 });
    return {
        marcar(texto, contagem) {
            gravar({ evento: texto.slice(0, 120), ferramentas: contagem.ferramentas, turnos: contagem.turnos });
        },
        fechar() {
            ativo = false;
            try {
                rmSync(arquivo, { force: true });
            }
            catch { }
        },
    };
}
export function lerProgresso(raizDoCwd = '') {
    const base = raizDoCwd ? dirDoRepo(raizDoCwd) : '';
    const vivos = [];
    const casa = homeDoMotor();
    let checkouts;
    try {
        checkouts = readdirSync(casa, { withFileTypes: true });
    }
    catch {
        return [];
    }
    for (const d of checkouts) {
        if (!d.isDirectory())
            continue;
        const dir = join(casa, d.name, 'progresso');
        if (!existsSync(dir))
            continue;
        let arquivos;
        try {
            arquivos = readdirSync(dir);
        }
        catch {
            continue;
        }
        for (const f of arquivos) {
            if (!f.endsWith('.json'))
                continue;
            const caminho = join(dir, f);
            let e;
            try {
                e = JSON.parse(readFileSync(caminho, 'utf8'));
            }
            catch {
                continue;
            }
            if (!vivo(e.pid) || Date.now() - (e.atualizado ?? 0) > IDADE_MAXIMA_MS) {
                try {
                    rmSync(caminho, { force: true });
                }
                catch { }
                continue;
            }
            e.doCwd = !!base && dir === join(base, 'progresso');
            vivos.push(e);
        }
    }
    return vivos.sort((a, b) => a.inicio - b.inicio);
}
