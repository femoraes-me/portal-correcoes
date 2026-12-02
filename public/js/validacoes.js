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
// TIPO DE OBJETO
// ======================================================
function validarTipoObjeto(valor) {

    const tiposPermitidos = [
        "aulas_palestras_consultorias",
        "brindes",
        "educacao_continuada",
        "hospedagens",
        "inscricoes_eventos",
        "refeicoes",
        "transportes_passagens",
        "brindes_presentes"
    ];

    // Objeto é opcional
    if (!valor || valor.trim() === "") {
        return true;
    }

    // Se preenchido, precisa ser uma opção válida
    return tiposPermitidos.includes(valor.trim());
}

// ======================================================
// ESTADO / UF
// ======================================================
function validarEstado(valor) {

    // Campo vazio é permitido
    if (!valor || valor.trim() === "") {
        return true;
    }

    const ufsPermitidas = [
        "AC", "AL", "AP", "AM", "BA", "CE", "DF",
        "ES", "GO", "MA", "MT", "MS", "MG", "PA",
        "PB", "PR", "PE", "PI", "RJ", "RN", "RS",
        "RO", "RR", "SC", "SP", "SE", "TO"
    ];

    const estado = valor.trim().toUpperCase();

    return ufsPermitidas.includes(estado);
}


// ======================================================
// CONSELHO PROFISSIONAL
// ======================================================
function validarConselho(numeroConselho, estadoConselho) {

    const numero = (numeroConselho || "").trim();
    const estado = (estadoConselho || "").trim();

    // Os dois vazios são permitidos
    if (numero === "" && estado === "") {
        return true;
    }

    // Número informado sem UF
    if (numero !== "" && estado === "") {
        return false;
    }

    // UF informada sem número
    if (numero === "" && estado !== "") {
        return false;
    }

    // Os dois foram informados
    return true;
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
    if (!validarTipoObjeto(dados.objeto)) {
    erros.push(
        "O Tipo de Objeto informado é inválido."
        );
    }
    if (!validarEstado(dados.estado)) {
    erros.push(
        "O Estado/UF informado é inválido."
        );
    }
    if (!validarConselho(
        dados.numeroConselho,
        dados.estadoConselho
    )) {
        erros.push(
            "Número do Conselho e Estado do Conselho devem ser informados juntos."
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


// ======================================================
// VALIDAÇÕES - CORREÇÃO DE INFORMAÇÕES
// ======================================================

// Verifica se pelo menos uma informação foi selecionada
function validarCamposCorrecaoSelecionados() {

    const camposSelecionados = document.querySelectorAll(
        "#formCorrecaoInformacoes .campo-correcao:checked"
    );

    return camposSelecionados.length > 0;
}

// ======================================================
// VALIDAR FORMULÁRIO DE CORREÇÃO DE INFORMAÇÕES
// ======================================================

function validarCorrecaoInformacoes() {

    const erros = [];

    if (!validarCamposCorrecaoSelecionados()) {

        erros.push(
            "Selecione pelo menos uma informação para corrigir."
        );

    }

    return {
        valido: erros.length === 0,
        erros: erros
    };
}