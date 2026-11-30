// Fecho de execução: registra cobertura verificável, sem certificar entrega.
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { ARQUIVO_DA_TRAVA, lerExecucao, lerPlano, salvarExecucao, tomarTravaDoLaco, soltarTravaDoLaco } from './estado.mjs';
import { assinaturaDoPlanoVigente } from './plano-codex.mjs';
import { diagnosticarFasesCodex } from './fases-codex.mjs';
import { evidenciaCodexVigente } from './evidencia-codex.mjs';
import { prechecagemApta } from './despacho-codex.mjs';
import { impressaoDosCriterios } from './gate-codex.mjs';
import { lerCriterios } from './zambot.mjs';
import { conferirSabotagem, avaliarGuardaComAceites } from './sabotagem.mjs';

const hash = texto => createHash('sha256').update(texto).digest('hex');
function tentativaValida(t, estado) {
    if (!t || typeof t.id!=='string' || !t.id || t.estado!=='concluida' || t.reauditoria===true || t.planoHash!==estado.planoHash) return false;
    if (t.tipo==='leitura') return typeof t.texto==='string' && !!t.texto.trim() && t.texto.length<=32000 && hash(t.texto)===t.textoHash && typeof t.fingerprint==='string';
    const arvore=t.arvoreDoFecho, revisao=t.revisao;
    if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(String(arvore??'')) || arvore!==t.arvoreProposta || t.fingerprintDoFecho!==hash(arvore) || !prechecagemApta(t) ||
        !revisao || revisao.fingerprint!==t.fingerprintDoFecho || revisao.criteriosHash!==impressaoDosCriterios(lerCriterios()) ||
        revisao.veredito?.verdict!=='APPROVED' || revisao.veredito?.coberturaIncompleta || revisao.decisao?.acao!=='seguir' ||
        !Array.isArray(revisao.decisao.correcao) || revisao.decisao.correcao.length ||
        !Array.isArray(revisao.cobertura?.naoVistos) || revisao.cobertura.naoVistos.length ||
        !Array.isArray(revisao.cobertura?.parciais) || revisao.cobertura.parciais.length) return false;
    return true;
}
export function avaliarCoberturaDasFases({estado,plano,diagnostico}) {
    if (!Array.isArray(plano?.microtasks) || !Array.isArray(estado?.checkpoint?.feitas) || !Array.isArray(estado?.checkpoint?.tentativas) || !Array.isArray(diagnostico?.fases)) throw new Error('dados para fecho inválidos');
    const feitas=estado.checkpoint.feitas, tentativas=estado.checkpoint.tentativas;
    if (feitas.length!==plano.microtasks.length || new Set(feitas).size!==feitas.length || tentativas.some(t=>typeof t?.id!=='string' || !t.id) || new Set(tentativas.map(t=>t.id)).size!==tentativas.length || plano.microtasks.some(m=>!feitas.includes(m.id) || m.dependeDe.some(d=>!feitas.includes(d))) ||
        tentativas.some(t=>['executando','proposta','integrando','aplicada'].includes(t?.estado))) throw new Error('microtasks pendentes ou checkpoint inválido');
    const provas=new Map();
    for(const m of plano.microtasks) {
        const t=[...tentativas].reverse().find(x=>x.microtask===m.id && x.estado==='concluida' && x.reauditoria!==true);
        if(!tentativaValida(t,estado)) throw new Error(`fecho da microtask ${m.id} sem registro verificável`);
        provas.set(m.id,t);
    }
    return diagnostico.fases.map(f=>{
        if(f.dispensa) return {fase:f.id,dispensa:f.dispensa,candidata:null,tentativa:null};
        if(['reauditoria-necessaria','indeterminada','sem-candidata-concluida'].includes(f.vigencia?.estado)) throw new Error(`fase ${f.id} exige revalidação ou candidata concluída`);
        const concluidas=f.candidatas.filter(c=>c.concluida && provas.has(c.id));
        if(!concluidas.length) throw new Error(`fase ${f.id} sem microtask concluída correspondente`);
        const candidatas=f.vigencia?.estado==='registro-na-arvore-atual' ? concluidas.filter(c=>c.vigencia?.estado==='registro-na-arvore-atual') : concluidas;
        if(!candidatas.length) throw new Error(`fase ${f.id} sem candidata vigente na árvore atual`);
        const candidata=f.id==='provar' ? candidatas.find(c=>{
            const t=provas.get(c.id);
            return t.exigeVermelho && t.provaVermelho?.ok && (estado.vermelho??[]).some(v=>v.microtask===c.id && v.planoHash===estado.planoHash);
        }) : candidatas[0];
        if(!candidata) throw new Error('fase provar sem prova do vermelho registrada');
        return {fase:f.id,dispensa:null,candidata:candidata.id,tentativa:provas.get(candidata.id).id};
    });
}
async function avaliar({raiz,id}) {
    const {dir,estado}=lerExecucao(raiz,id), antes=JSON.stringify(estado);
    if(!['EXECUTING','EXECUTED','REVIEWED'].includes(estado.status) || !assinaturaDoPlanoVigente({raiz,id}) || !await evidenciaCodexVigente({raiz,id})) throw new Error('fecho exige plano e evidência vigentes');
    const plano=lerPlano(dir,estado.planoRevisao).plano, diagnostico=await diagnosticarFasesCodex({raiz,id});
    const fases=avaliarCoberturaDasFases({estado,plano,diagnostico});
    if (!/^[a-f0-9]{40}(?:[a-f0-9]{24})?$/.test(String(estado.checkpoint.arvore??'')) || hash(estado.checkpoint.arvore)!==diagnostico.fingerprint) throw new Error('árvore do checkpoint inválida');
    const sabotagem=await conferirSabotagem(raiz,estado.baseRef,{arvore:estado.checkpoint.arvore});
    const guarda=avaliarGuardaComAceites(sabotagem,plano);
    if(guarda.achados.length || guarda.reguaPendente.length) {
        const seguro=x=>String(x??'').replace(/[\r\n\t]/g,' ').slice(0,200);
        const detalhes=[...guarda.achados.map(a=>`${seguro(a.padrao)} em ${seguro(a.arquivo)}`),...guarda.reguaPendente.map(a=>`verificador alterado: ${seguro(a)}`)];
        throw new Error(`guarda anti-sabotagem: ${detalhes.slice(0,10).join('; ')}`);
    }
    if(JSON.stringify(lerExecucao(raiz,id).estado)!==antes || !assinaturaDoPlanoVigente({raiz,id})) throw new Error('estado ou plano mudou durante o fecho');
    return {estado,fases,aceitesDeRegua:guarda.aceitos,sabotagemHash:hash(JSON.stringify(sabotagem)),fingerprint:diagnostico.fingerprint,evidenciaHash:estado.evidenciasCodex.hash};
}
export async function concluirExecucaoCodex({raiz,id}) {
    const {dir}=lerExecucao(raiz,id);if(existsSync(join(dir,ARQUIVO_DA_TRAVA)))throw new Error('execução já possui trava');
    tomarTravaDoLaco(dir,'concluir-execucao');
    try {
        const a=await avaliar({raiz,id});if(a.estado.status!=='EXECUTING')throw new Error('fecho exige execução em andamento');
        const antes=JSON.stringify(a.estado), b=await avaliar({raiz,id});
        if(JSON.stringify(b.estado)!==antes || JSON.stringify(a.fases)!==JSON.stringify(b.fases) || JSON.stringify(a.aceitesDeRegua)!==JSON.stringify(b.aceitesDeRegua) || a.fingerprint!==b.fingerprint || a.evidenciaHash!==b.evidenciaHash || a.sabotagemHash!==b.sabotagemHash) throw new Error('evidência ou fases mudaram durante o fecho');
        const registro={versao:1,planoHash:a.estado.planoHash,fingerprint:a.fingerprint,evidenciaHash:a.evidenciaHash,sabotagemHash:a.sabotagemHash,aceitesDeRegua:a.aceitesDeRegua,fases:a.fases};
        a.estado.fechoExecucao=registro;a.estado.status='EXECUTED';salvarExecucao(dir,a.estado);
        if(JSON.stringify(lerExecucao(raiz,id).estado)!==JSON.stringify(a.estado) || !await fechoExecucaoVigente({raiz,id})) {
            const atual=lerExecucao(raiz,id).estado;
            if(JSON.stringify(atual)===JSON.stringify(a.estado)) {atual.status='EXECUTING';delete atual.fechoExecucao;salvarExecucao(dir,atual);}
            throw new Error('fecho não foi persistido ou ficou inválido');
        }
        return {id,status:'EXECUTED',fases:a.fases,aceitesDeRegua:a.aceitesDeRegua,certificada:false,aviso:'Cobertura corresponde a microtasks registradas; não comprova a qualidade semântica nem certifica a entrega.'};
    } finally {soltarTravaDoLaco(dir);}
}
export async function fechoExecucaoVigente({raiz,id}) {
    try {
        const a=await avaliar({raiz,id}), r=a.estado.fechoExecucao;
        return ['EXECUTED','REVIEWED'].includes(a.estado.status) && r?.versao===1 && r.planoHash===a.estado.planoHash && r.fingerprint===a.fingerprint &&
            r.evidenciaHash===a.evidenciaHash && r.sabotagemHash===a.sabotagemHash && JSON.stringify(r.aceitesDeRegua)===JSON.stringify(a.aceitesDeRegua) && JSON.stringify(r.fases)===JSON.stringify(a.fases);
    } catch {return false;}
}
