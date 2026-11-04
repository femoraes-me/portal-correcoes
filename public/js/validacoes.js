// ======================================================
// VALIDAÇÕES
// Portal de Correções
// ======================================================

// ======================================================
// CÓDIGO CONCUR
// ======================================================

function validarCodigoConcur(valor) {
    const codigo = valor.trim();
    if (codigo === "") {
        return false;
    }
    return true;
}


// ======================================================
// JUSTIFICATIVA
// ======================================================
function validarJustificativa(valor) {
    const justificativa = valor.trim();

    if (justificativa === "") {
        return false;
    }
    return true;
}


// ======================================================
// VALOR
// ======================================================
function validarValor(valor) {
    // Campo vazio é permitido neste momento.
    if (valor === "") {
        return true;
    }
    const numero = Number(valor);
    return !Number.isNaN(numero) && numero >= 0;
}


// ======================================================
// CNPJ
// ======================================================

function validarCnpj(valor) {
    // Ainda não aplicaremos uma regra específica,
    // pois o campo foi definido como alfanumérico.
    if (valor.trim() === "") {
        return true;
    }
    return true;
}

// ======================================================
// DATA
// ======================================================
function validarData(valor) {
    if (valor === "") {
        return true;
    }
    const data = new Date(`${valor}T00:00:00`);
    return !Number.isNaN(data.getTime());
}


// ======================================================
// VALIDAÇÃO DE UM REGISTRO
// ======================================================
function validarRegistro(dados) {
    const erros = [];
    if (!validarCodigoConcur(dados.identificacao)) {
        erros.push(
            "O Código CONCUR é obrigatório."
        );
    }
    if (!validarJustificativa(dados.justificativa)) {
        erros.push(
            "A justificativa da correção é obrigatória."
        );
    }
    if (!validarValor(dados.valor)) {
        erros.push(
            "O valor informado é inválido."
        );
    }

    if (!validarData(dados.data)) {
        erros.push(
            "A data informada é inválida."
        );
    }
    if (!validarCnpj(dados.cnpj)) {
        erros.push(
            "O CNPJ informado é inválido."
        );
    }

    return {
        valido: erros.length === 0,
        erros: erros
    };
}