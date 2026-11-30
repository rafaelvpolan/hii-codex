export function normalizarTexto(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, ' ')
        .trim();
}
export function jsoncParaJson(texto) {
    const s = String(texto ?? '');
    const pularComentario = j => {
        if (s[j] === '/' && s[j + 1] === '/') {
            while (j < s.length && s[j] !== '\n')
                j++;
            return j;
        }
        if (s[j] === '/' && s[j + 1] === '*') {
            const fim = s.indexOf('*/', j + 2);
            if (fim < 0) throw new Error('comentário JSONC não terminado');
            return fim + 2;
        }
        return -1;
    };
    let saida = '';
    let i = 0;
    while (i < s.length) {
        const c = s[i];
        if (c === '"') {
            let j = i + 1;
            while (j < s.length && s[j] !== '"')
                j += s[j] === '\\' ? 2 : 1;
            saida += s.slice(i, j + 1);
            i = j + 1;
            continue;
        }
        const depoisDoComentario = pularComentario(i);
        if (depoisDoComentario >= 0) {
            saida += ' ';
            i = depoisDoComentario;
            continue;
        }
        if (c === ',') {
            let j = i + 1;
            for (;;) {
                while (j < s.length && /\s/.test(s[j]))
                    j++;
                const k = pularComentario(j);
                if (k < 0)
                    break;
                j = k;
            }
            if (s[j] === '}' || s[j] === ']') {
                i++;
                continue;
            }
        }
        saida += c;
        i++;
    }
    return saida;
}
export function contemTrecho(texto, trecho) {
    const t = normalizarTexto(trecho);
    return !!t && ` ${normalizarTexto(texto)} `.includes(` ${t} `);
}
