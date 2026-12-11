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

function validarFormatoCodigoConcur(valor) {
    const codigo = (valor || "").trim();
    const padraoConcur = /^[A-Za-z0-9]{6}-\d+\.\d+$/;
    return padraoConcur.test(codigo);
}

function validarFormatoCodigoConcurLancamento(valor) {
    const codigo = (valor || "").trim();
    const padraoLancamento = /^[A-Za-z0-9]{6}-\d+$/;
    return padraoLancamento.test(codigo);
}

function avaliarCodigoConcurLancamento(valor) {
    if (!validarCodigoConcur(valor || "")) {
        return {
            valido: false,
            mensagem: "Informe o código CONCUR do lançamento."
        };
    }

    if (!validarFormatoCodigoConcurLancamento(valor)) {
        return {
            valido: false,
            mensagem: "Código CONCUR inválido. Utilize o formato do lançamento (ex.: KNK7YI-1)."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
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
// NOME DO BENEFICIÁRIO / PARTICIPANTE E NORMALIZAÇÃO
// ======================================================

/**
 * Normaliza nomes de profissionais e empresas para persistência/JSON.
 * Uma futura API Node.js/Express deve executar esta função no servidor
 * após revalidar tipoParticipante e regras de caracteres (nunca confiar apenas no frontend).
 */
function normalizarNomeBeneficiario(valor) {
    return String(valor || "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\p{Diacritic}/gu, "")
        .trim()
        .replace(/\s+/g, " ")
        .toLowerCase();
}

function sanitizarNomeProfissionalSaude(valor) {
    return String(valor || "")
        .replace(/[\r\n\t]+/g, " ")
        .normalize("NFC")
        .replace(/[^\p{L} ]+/gu, "");
}

function avaliarNomeBeneficiarioPorTipo(valor, tipoParticipante) {
    const textoBruto = String(valor || "");
    const texto = textoBruto.normalize("NFC").trim();
    const tipo = String(tipoParticipante || "").trim();

    if (texto === "") {
        return {
            valido: false,
            mensagem: "Informe o nome do beneficiário."
        };
    }

    if (/[\u0000-\u001F\u007F-\u009F]/.test(textoBruto)) {
        return {
            valido: false,
            mensagem: "O nome contém caracteres de controle não permitidos."
        };
    }

    if (/[\p{Extended_Pictographic}\uFE0F]/u.test(textoBruto)) {
        return {
            valido: false,
            mensagem: "O nome não pode conter emojis."
        };
    }

    const rotulosPessoaFisica = {
        beneficiario: "Profissional da área de saúde",
        colaborador_libbs: "Colaborador Libbs",
        convidado_negocio: "Convidado de Negócio"
    };

    const ehPessoaFisica = Object.prototype.hasOwnProperty.call(
        rotulosPessoaFisica,
        tipo
    );

    if (!ehPessoaFisica && tipo !== "empresa") {
        return {
            valido: false,
            mensagem: "Selecione o tipo de participante para validar o nome."
        };
    }

    if (ehPessoaFisica) {
        if (!/^[\p{L} ]+$/u.test(texto) || !/\p{L}/u.test(texto)) {
            return {
                valido: false,
                mensagem:
                    `Para ${rotulosPessoaFisica[tipo]}, informe apenas letras, acentos e espaços (sem números ou símbolos).`
            };
        }

        return {
            valido: true,
            mensagem: ""
        };
    }

    if (
        /[<>`$;{}\\]/.test(textoBruto) ||
        /<\s*\/?\s*(?:script|iframe|object|embed|svg|img)\b/i.test(textoBruto) ||
        /javascript\s*:/i.test(textoBruto)
    ) {
        return {
            valido: false,
            mensagem:
                "Para Empresa/Cliente, o nome contém caracteres ou sequências não permitidas."
        };
    }

    if (!/^[\p{L}0-9 &.\-'/,()ºª]+$/u.test(texto) || !/\p{L}/u.test(texto)) {
        return {
            valido: false,
            mensagem:
                "Para Empresa/Cliente, utilize letras, números, espaços ou pontuação empresarial usual (&, ponto, hífen, apóstrofo, barra)."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}

function validarNomeBeneficiario(valor, tipoParticipante = "beneficiario") {
    return avaliarNomeBeneficiarioPorTipo(valor, tipoParticipante).valido;
}

function obterTipoParticipanteLinhaCorrecao(linha) {
    if (!linha) {
        return {
            origem: "nenhuma",
            tipo: "",
            elementoTipo: null
        };
    }

    const checkboxTipoParticipante = linha.querySelector(
        '.campo-correcao[value="tipoParticipante"]'
    );
    const tipoParticipanteAtivo = Boolean(
        checkboxTipoParticipante && checkboxTipoParticipante.checked
    );

    if (tipoParticipanteAtivo) {
        const campoNovoTipo = linha.querySelector(
            '[data-base-id="novoTipoParticipante"], [id^="novoTipoParticipante"]'
        );
        return {
            origem: "correcao",
            tipo: campoNovoTipo ? campoNovoTipo.value.trim() : "",
            elementoTipo: campoNovoTipo
        };
    }

    const campoTipoValidacao = linha.querySelector(
        '[data-base-id="tipoParticipanteValidacaoNome"], [id^="tipoParticipanteValidacaoNome"]'
    );
    return {
        origem: "validacao",
        tipo: campoTipoValidacao ? campoTipoValidacao.value.trim() : "",
        elementoTipo: campoTipoValidacao
    };
}

function deveExibirConselhoVinculadoLinhaCorrecao(linha) {
    if (!linha) {
        return false;
    }

    const checkboxBeneficiario = linha.querySelector(
        '.campo-correcao[value="beneficiario"]'
    );

    if (!checkboxBeneficiario || !checkboxBeneficiario.checked) {
        return false;
    }

    const contextoTipo = obterTipoParticipanteLinhaCorrecao(linha);
    return contextoTipo.tipo === "beneficiario";
}

function cnpjPermitidoLinhaCorrecao(linha) {
    if (!linha) {
        return true;
    }

    const contextoTipo = obterTipoParticipanteLinhaCorrecao(linha);
    return contextoTipo.tipo !== "beneficiario";
}


// ======================================================
// VALOR
// ======================================================
function converterValorParaCentavos(valor) {
    const texto = String(valor || "").trim();

    if (texto === "") {
        return null;
    }

    if (texto.includes("-")) {
        return -1;
    }

    const digitos = texto.replace(/\D/g, "");

    if (digitos === "") {
        return null;
    }

    return Number.parseInt(digitos, 10);
}

function avaliarNovoValor(
    valor,
    mensagemVazio = "Informe o novo valor.",
    mensagemZero = "O novo valor deve ser maior que zero."
) {
    const texto = String(valor || "").trim();

    if (texto === "") {
        return {
            valido: false,
            centavos: null,
            mensagem: mensagemVazio
        };
    }

    const centavos = converterValorParaCentavos(texto);

    if (
        centavos === null ||
        Number.isNaN(centavos) ||
        !Number.isFinite(centavos)
    ) {
        return {
            valido: false,
            centavos: null,
            mensagem: "Informe um valor válido."
        };
    }

    if (centavos <= 0) {
        return {
            valido: false,
            centavos: centavos,
            mensagem: mensagemZero
        };
    }

    if (!Number.isSafeInteger(centavos)) {
        return {
            valido: false,
            centavos: null,
            mensagem: "O valor informado excede o limite numérico seguro."
        };
    }

    return {
        valido: true,
        centavos: centavos,
        mensagem: ""
    };
}


// ======================================================
// CNPJ
// ======================================================

function validarDigitosCnpjAlfanumerico(cnpj) {
    if (!/^[A-Z0-9]{12}\d{2}$/.test(cnpj)) {
        return false;
    }

    if (/^([A-Z0-9])\1{13}$/.test(cnpj)) {
        return false;
    }

    const calcularDigito = (base, pesos) => {
        let soma = 0;

        for (let i = 0; i < pesos.length; i++) {
            const valorChar = base.charCodeAt(i) - 48;
            soma += valorChar * pesos[i];
        }

        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const pesosPrimeiro = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const pesosSegundo = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];

    const dv1 = calcularDigito(cnpj.slice(0, 12), pesosPrimeiro);
    const dv2 = calcularDigito(cnpj.slice(0, 12) + dv1, pesosSegundo);

    return (
        Number(cnpj[12]) === dv1 &&
        Number(cnpj[13]) === dv2
    );
}

function avaliarCnpj(valor, mensagemVazio = "Informe o novo CNPJ.") {
    const bruto = (valor || "").trim();

    if (bruto === "") {
        return {
            valido: false,
            mensagem: mensagemVazio
        };
    }

    const cnpjLimpo = bruto.toUpperCase().replace(/[.\-/]/g, "");

    if (!/^[A-Z0-9]+$/.test(cnpjLimpo)) {
        return {
            valido: false,
            mensagem: "O CNPJ contém caracteres inválidos."
        };
    }

    if (cnpjLimpo.length !== 14) {
        return {
            valido: false,
            mensagem: "O CNPJ deve conter 14 caracteres."
        };
    }

    if (!validarDigitosCnpjAlfanumerico(cnpjLimpo)) {
        return {
            valido: false,
            mensagem: "Informe um CNPJ válido."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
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

function avaliarNovoTipoDespesa(
    valor,
    mensagemVazio = "Selecione o novo tipo de despesa."
) {
    const tipoDespesa = (valor || "").trim();

    if (tipoDespesa === "") {
        return {
            valido: false,
            mensagem: mensagemVazio
        };
    }

    if (!validarTipoObjeto(tipoDespesa)) {
        return {
            valido: false,
            mensagem: "Selecione um tipo de despesa válido."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}

const TIPOS_PARTICIPANTE_ALTERACAO = [
    "beneficiario",
    "empresa",
    "colaborador_libbs",
    "convidado_negocio"
];

function avaliarNovoTipoParticipante(
    valor,
    mensagemVazio = "Selecione o novo tipo de participante.",
    tiposPermitidos = ["beneficiario", "empresa"]
) {
    const tipoParticipante = (valor || "").trim();

    if (tipoParticipante === "") {
        return {
            valido: false,
            mensagem: mensagemVazio
        };
    }

    if (!tiposPermitidos.includes(tipoParticipante)) {
        return {
            valido: false,
            mensagem: "Selecione um tipo de participante válido."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}

function avaliarTipoParticipanteAlteracao(
    valor,
    mensagemVazio = "Selecione o tipo de participante."
) {
    return avaliarNovoTipoParticipante(
        valor,
        mensagemVazio,
        TIPOS_PARTICIPANTE_ALTERACAO
    );
}

const CLASSIFICACAO_PARTICIPANTE_ALTERACAO = Object.freeze({
    beneficiario: Object.freeze({
        participaRateio: true,
        elegibilidadeReporte: "pendente_definicao"
    }),
    empresa: Object.freeze({
        participaRateio: true,
        elegibilidadeReporte: "pendente_definicao"
    }),
    colaborador_libbs: Object.freeze({
        participaRateio: true,
        elegibilidadeReporte: "nao_elegivel"
    }),
    convidado_negocio: Object.freeze({
        participaRateio: true,
        elegibilidadeReporte: "nao_elegivel"
    })
});

/**
 * Classificação técnica interna para finalidade no rateio e elegibilidade ao reporte.
 * Não deve ser exposta na interface nem adicionada ao payload JSON desta etapa;
 * futuras integrações poderão reutilizá-la no backend após definição das regras de reporte.
 */
function obterClassificacaoParticipante(tipoParticipante) {
    const tipo = String(tipoParticipante || "").trim();

    if (
        Object.prototype.hasOwnProperty.call(
            CLASSIFICACAO_PARTICIPANTE_ALTERACAO,
            tipo
        )
    ) {
        return { ...CLASSIFICACAO_PARTICIPANTE_ALTERACAO[tipo] };
    }

    return {
        participaRateio: false,
        elegibilidadeReporte: "pendente_definicao"
    };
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

function avaliarNovaUf(
    valor,
    mensagemVazio = "Selecione a nova UF.",
    mensagemInvalida = "Selecione uma UF válida."
) {
    const uf = (valor || "").trim();

    if (uf === "") {
        return {
            valido: false,
            mensagem: mensagemVazio
        };
    }

    if (!validarEstado(uf)) {
        return {
            valido: false,
            mensagem: mensagemInvalida
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}


// ======================================================
// CONSELHO PROFISSIONAL
// ======================================================
function validarConselhoClasse(valor) {
    const textoBruto = String(valor || "");
    const conselho = textoBruto.trim();

    if (conselho === "") {
        return {
            valido: false,
            mensagem: "Informe o Conselho de Classe."
        };
    }

    if (/[\u0000-\u001F\u007F-\u009F]/.test(textoBruto)) {
        return {
            valido: false,
            mensagem: "O Conselho de Classe contém caracteres de controle não permitidos."
        };
    }

    if (/[\p{Extended_Pictographic}\uFE0F]/u.test(textoBruto)) {
        return {
            valido: false,
            mensagem: "O Conselho de Classe não pode conter emojis."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}

function validarNumeroConselho(valor) {
    const numero = String(valor || "").trim();

    if (numero === "") {
        return {
            valido: false,
            mensagem: "Informe o número do Conselho de Classe."
        };
    }

    if (!/^\d+$/.test(numero)) {
        return {
            valido: false,
            mensagem: "O número do Conselho deve conter apenas números."
        };
    }

    if (numero.length < 5 || numero.length > 7) {
        return {
            valido: false,
            mensagem: "O número do Conselho deve conter entre 5 e 7 dígitos."
        };
    }

    return {
        valido: true,
        mensagem: ""
    };
}

/**
 * Formata o Conselho de Classe no padrão corporativo (UF + Número sem separadores).
 * Preserva o número como string (incluindo zeros à esquerda) sem preenchimento automático.
 *
 * Segurança futura: o backend (Node.js/Express) deverá revalidar numeroConselho e
 * estadoConselho e recalcular conselhoFormatado no servidor a partir dos campos validados,
 * sem confiar exclusivamente no valor enviado pelo frontend.
 */
function formatarConselho(numero, uf) {
    const numeroTexto = String(numero ?? "").trim();
    const ufTexto = String(uf ?? "").trim().toUpperCase();

    if (!numeroTexto || !ufTexto) {
        return "";
    }

    return `${ufTexto}${numeroTexto}`;
}


// ======================================================
// VALIDAÇÕES - CORREÇÃO DE INFORMAÇÕES
// ======================================================

// Verifica se pelo menos uma informação foi selecionada em uma linha
function validarCamposCorrecaoSelecionados(
    linha = document.getElementById("formCorrecaoInformacoes")
) {

    if (!linha) {
        return false;
    }

    const camposSelecionados = Array.from(
        linha.querySelectorAll(".campo-correcao:checked")
    ).filter((checkbox) => {
        if (checkbox.disabled) {
            return false;
        }
        if (checkbox.value === "cnpj" && !cnpjPermitidoLinhaCorrecao(linha)) {
            return false;
        }
        return true;
    });

    return camposSelecionados.length > 0;
}

// ======================================================
// HELPERS DE ESTADO VISUAL E ACESSIBILIDADE DE ERROS
// ======================================================

let contadorIdFeedbackFallback = 0;

function garantirIdFeedbackCampo(elemento, feedback) {
    if (!feedback) {
        return "";
    }

    if (feedback.id) {
        return feedback.id;
    }

    const idGerado = elemento && elemento.id
        ? `erro-${elemento.id}`
        : `erro-campo-${++contadorIdFeedbackFallback}`;

    feedback.id = idGerado;
    return idGerado;
}

function sincronizarAriaDescribedBy(elemento, idFeedback, adicionar) {
    if (!elemento || !idFeedback) {
        return;
    }

    const atual = (elemento.getAttribute("aria-describedby") || "")
        .split(/\s+/)
        .map((item) => item.trim())
        .filter(Boolean);

    const proximo = adicionar
        ? (atual.includes(idFeedback) ? atual : [...atual, idFeedback])
        : atual.filter((item) => item !== idFeedback);

    if (proximo.length > 0) {
        elemento.setAttribute("aria-describedby", proximo.join(" "));
    } else {
        elemento.removeAttribute("aria-describedby");
    }
}

function aplicarEstadoErroElemento(elemento, feedback, mensagem, opcoes = {}) {
    const { definirAriaInvalid = true, idFeedback: idCustom = "" } = opcoes;

    const idFeedback = idCustom || garantirIdFeedbackCampo(elemento, feedback);

    if (elemento) {
        elemento.classList.add("is-invalid");

        if (definirAriaInvalid) {
            elemento.setAttribute("aria-invalid", "true");
        }

        if (idFeedback) {
            sincronizarAriaDescribedBy(elemento, idFeedback, true);
        }
    }

    if (feedback && mensagem !== undefined) {
        feedback.textContent = mensagem;
    }
}

function limparEstadoErroElemento(elemento, feedback, opcoes = {}) {
    const {
        removerAriaInvalid = false,
        limparFeedback = true,
        idFeedback: idCustom = ""
    } = opcoes;

    const idFeedback = idCustom || (feedback ? feedback.id : "");

    if (elemento) {
        elemento.classList.remove("is-invalid");

        if (removerAriaInvalid) {
            elemento.removeAttribute("aria-invalid");
        } else {
            elemento.setAttribute("aria-invalid", "false");
        }

        if (idFeedback) {
            sincronizarAriaDescribedBy(elemento, idFeedback, false);
        }
    }

    if (feedback && limparFeedback) {
        feedback.textContent = "";
    }
}

// ======================================================
// VALIDAR FORMULÁRIO DE CORREÇÃO DE INFORMAÇÕES
// ======================================================

function validarCorrecaoInformacoes() {

    const erros = [];

    const linhas = document.querySelectorAll(
        "#listaCorrecoesInformacoes .card-ajuste"
    );

    linhas.forEach((linha, indice) => {

        const numeroLinha =
            linha.dataset.registro || (indice + 1);

        const campoCodigo = linha.querySelector(
            '[data-base-id="codigoLinha"], [id^="codigoLinha"]'
        );

        const feedbackCodigo = campoCodigo
            ? campoCodigo.parentElement.querySelector(".invalid-feedback")
            : null;

        limparEstadoErroElemento(campoCodigo, feedbackCodigo);

        const codigo = campoCodigo
            ? campoCodigo.value
            : "";

        if (!validarCodigoConcur(codigo)) {

            const mensagem = "O Código CONCUR é obrigatório.";

            aplicarEstadoErroElemento(campoCodigo, feedbackCodigo, mensagem);

            erros.push(
                `Linha ${numeroLinha}: ${mensagem}`
            );

        } else if (!validarFormatoCodigoConcur(codigo)) {

            const mensagem = "Código CONCUR inválido. Utilize o formato KNK7YI-1.1.";

            aplicarEstadoErroElemento(campoCodigo, feedbackCodigo, mensagem);

            erros.push(
                `Linha ${numeroLinha}: ${mensagem}`
            );

        }

        const grupoCampos = linha.querySelector(
            ".grupo-campos-correcao"
        );

        const feedbackCampos = grupoCampos
            ? grupoCampos.parentElement.querySelector(".invalid-feedback")
            : null;

        const checkboxes = linha.querySelectorAll(
            ".campo-correcao"
        );

        const idFeedbackCampos = garantirIdFeedbackCampo(
            grupoCampos,
            feedbackCampos
        );

        limparEstadoErroElemento(grupoCampos, feedbackCampos, {
            idFeedback: idFeedbackCampos
        });

        checkboxes.forEach((checkbox) => {
            limparEstadoErroElemento(checkbox, null, {
                limparFeedback: false,
                idFeedback: idFeedbackCampos
            });
        });

        if (!validarCamposCorrecaoSelecionados(linha)) {

            const mensagem =
                "Selecione pelo menos uma informação para corrigir.";

            aplicarEstadoErroElemento(grupoCampos, feedbackCampos, mensagem, {
                idFeedback: idFeedbackCampos
            });

            checkboxes.forEach((checkbox) => {
                aplicarEstadoErroElemento(checkbox, null, undefined, {
                    idFeedback: idFeedbackCampos
                });
            });

            erros.push(
                `Linha ${numeroLinha}: ${mensagem}`
            );

        }

        const campoJustificativa = linha.querySelector(
            '[data-base-id="justificativaCorrecao"], [id^="justificativaCorrecao"]'
        );

        const feedbackJustificativa = campoJustificativa
            ? campoJustificativa.parentElement.querySelector(".invalid-feedback")
            : null;

        limparEstadoErroElemento(campoJustificativa, feedbackJustificativa);

        const justificativa = campoJustificativa
            ? campoJustificativa.value
            : "";

        if (!validarJustificativa(justificativa)) {

            const mensagem = "Informe a justificativa da correção.";

            aplicarEstadoErroElemento(
                campoJustificativa,
                feedbackJustificativa,
                mensagem
            );

            erros.push(
                `Linha ${numeroLinha}: ${mensagem}`
            );

        }

        const checkboxBeneficiario = linha.querySelector(
            '.campo-correcao[value="beneficiario"]'
        );

        const campoNovoBeneficiario = linha.querySelector(
            '[data-base-id="novoBeneficiario"], [id^="novoBeneficiario"]'
        );

        const feedbackBeneficiario = campoNovoBeneficiario
            ? campoNovoBeneficiario.parentElement.querySelector(".invalid-feedback")
            : null;

        const campoTipoValidacaoNome = linha.querySelector(
            '[data-base-id="tipoParticipanteValidacaoNome"], [id^="tipoParticipanteValidacaoNome"]'
        );

        const feedbackTipoValidacaoNome = campoTipoValidacaoNome
            ? campoTipoValidacaoNome.parentElement.querySelector(".invalid-feedback")
            : null;

        const beneficiarioAtivo = Boolean(
            checkboxBeneficiario && checkboxBeneficiario.checked
        );

        const contextoTipoLinha = obterTipoParticipanteLinhaCorrecao(linha);
        const tipoValidacaoExclusivoAtivo =
            beneficiarioAtivo && contextoTipoLinha.origem === "validacao";

        limparEstadoErroElemento(
            campoTipoValidacaoNome,
            feedbackTipoValidacaoNome,
            {
                removerAriaInvalid: !tipoValidacaoExclusivoAtivo
            }
        );

        limparEstadoErroElemento(campoNovoBeneficiario, feedbackBeneficiario, {
            removerAriaInvalid: !beneficiarioAtivo
        });

        if (beneficiarioAtivo) {
            const nomeBeneficiario = campoNovoBeneficiario
                ? campoNovoBeneficiario.value
                : "";

            if (tipoValidacaoExclusivoAtivo) {
                const resultadoTipoValidacao = avaliarNovoTipoParticipante(
                    contextoTipoLinha.tipo,
                    "Selecione o tipo de participante para validar o nome."
                );

                if (!resultadoTipoValidacao.valido) {
                    aplicarEstadoErroElemento(
                        campoTipoValidacaoNome,
                        feedbackTipoValidacaoNome,
                        resultadoTipoValidacao.mensagem
                    );

                    erros.push(
                        `Linha ${numeroLinha}: ${resultadoTipoValidacao.mensagem}`
                    );
                }
            }

            if (nomeBeneficiario.trim() === "") {
                const mensagem = "Informe o novo nome do beneficiário.";

                aplicarEstadoErroElemento(
                    campoNovoBeneficiario,
                    feedbackBeneficiario,
                    mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${mensagem}`
                );
            } else if (
                contextoTipoLinha.tipo === "beneficiario" ||
                contextoTipoLinha.tipo === "empresa"
            ) {
                const resultadoNome = avaliarNomeBeneficiarioPorTipo(
                    nomeBeneficiario,
                    contextoTipoLinha.tipo
                );

                if (!resultadoNome.valido) {
                    aplicarEstadoErroElemento(
                        campoNovoBeneficiario,
                        feedbackBeneficiario,
                        resultadoNome.mensagem
                    );

                    erros.push(
                        `Linha ${numeroLinha}: ${resultadoNome.mensagem}`
                    );
                }
            } else {
                const resultadoCaracteresBase = avaliarNomeBeneficiarioPorTipo(
                    nomeBeneficiario,
                    "empresa"
                );

                if (
                    !resultadoCaracteresBase.valido &&
                    (
                        /[\u0000-\u001F\u007F-\u009F]/.test(nomeBeneficiario) ||
                        /[\p{Extended_Pictographic}\uFE0F]/u.test(nomeBeneficiario)
                    )
                ) {
                    aplicarEstadoErroElemento(
                        campoNovoBeneficiario,
                        feedbackBeneficiario,
                        resultadoCaracteresBase.mensagem
                    );

                    erros.push(
                        `Linha ${numeroLinha}: ${resultadoCaracteresBase.mensagem}`
                    );
                }
            }
        }

        const campoConselhoClasse = linha.querySelector(
            '[data-base-id="novoConselhoClasse"], [id^="novoConselhoClasse"]'
        );

        const feedbackConselhoClasse = campoConselhoClasse
            ? campoConselhoClasse.parentElement.querySelector(".invalid-feedback")
            : null;

        const campoNumeroConselho = linha.querySelector(
            '[data-base-id="novoNumeroConselho"], [id^="novoNumeroConselho"]'
        );

        const feedbackNumeroConselho = campoNumeroConselho
            ? campoNumeroConselho.parentElement.querySelector(".invalid-feedback")
            : null;

        const campoEstadoConselho = linha.querySelector(
            '[data-base-id="novoEstadoConselho"], [id^="novoEstadoConselho"]'
        );

        const feedbackEstadoConselho = campoEstadoConselho
            ? campoEstadoConselho.parentElement.querySelector(".invalid-feedback")
            : null;

        const conselhoAtivo = deveExibirConselhoVinculadoLinhaCorrecao(linha);

        limparEstadoErroElemento(campoConselhoClasse, feedbackConselhoClasse, {
            removerAriaInvalid: !conselhoAtivo
        });

        limparEstadoErroElemento(campoNumeroConselho, feedbackNumeroConselho, {
            removerAriaInvalid: !conselhoAtivo
        });

        limparEstadoErroElemento(campoEstadoConselho, feedbackEstadoConselho, {
            removerAriaInvalid: !conselhoAtivo
        });

        if (conselhoAtivo) {

            const conselhoClasse = campoConselhoClasse
                ? campoConselhoClasse.value
                : "";

            const numeroConselho = campoNumeroConselho
                ? campoNumeroConselho.value
                : "";

            const estadoConselho = campoEstadoConselho
                ? campoEstadoConselho.value
                : "";

            const resultadoConselhoClasse = validarConselhoClasse(conselhoClasse);

            if (!resultadoConselhoClasse.valido) {

                aplicarEstadoErroElemento(
                    campoConselhoClasse,
                    feedbackConselhoClasse,
                    resultadoConselhoClasse.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoConselhoClasse.mensagem}`
                );

            }

            const resultadoNumero = validarNumeroConselho(numeroConselho);

            if (!resultadoNumero.valido) {

                aplicarEstadoErroElemento(
                    campoNumeroConselho,
                    feedbackNumeroConselho,
                    resultadoNumero.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoNumero.mensagem}`
                );

            }

            if (estadoConselho.trim() === "" || !validarEstado(estadoConselho)) {

                const mensagemEstado = "Selecione a nova UF do conselho.";

                aplicarEstadoErroElemento(
                    campoEstadoConselho,
                    feedbackEstadoConselho,
                    mensagemEstado
                );

                erros.push(
                    `Linha ${numeroLinha}: ${mensagemEstado}`
                );

            }

        }

        const checkboxCnpj = linha.querySelector(
            '.campo-correcao[value="cnpj"]'
        );

        const campoNovoCnpj = linha.querySelector(
            '[data-base-id="novoCnpj"], [id^="novoCnpj"]'
        );

        const feedbackCnpj = campoNovoCnpj
            ? campoNovoCnpj.parentElement.querySelector(".invalid-feedback")
            : null;

        const cnpjPermitido = cnpjPermitidoLinhaCorrecao(linha);
        const cnpjAtivo = Boolean(
            checkboxCnpj &&
            checkboxCnpj.checked &&
            !checkboxCnpj.disabled &&
            cnpjPermitido
        );

        limparEstadoErroElemento(campoNovoCnpj, feedbackCnpj, {
            removerAriaInvalid: !cnpjAtivo
        });

        if (cnpjAtivo) {

            const cnpj = campoNovoCnpj
                ? campoNovoCnpj.value
                : "";

            const resultadoCnpj = avaliarCnpj(cnpj);

            if (!resultadoCnpj.valido) {

                aplicarEstadoErroElemento(
                    campoNovoCnpj,
                    feedbackCnpj,
                    resultadoCnpj.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoCnpj.mensagem}`
                );

            }

        }

        const checkboxUf = linha.querySelector(
            '.campo-correcao[value="uf"]'
        );

        const campoNovaUf = linha.querySelector(
            '[data-base-id="novaUf"], [id^="novaUf"]'
        );

        const feedbackUf = campoNovaUf
            ? campoNovaUf.parentElement.querySelector(".invalid-feedback")
            : null;

        const ufAtiva = Boolean(checkboxUf && checkboxUf.checked);

        limparEstadoErroElemento(campoNovaUf, feedbackUf, {
            removerAriaInvalid: !ufAtiva
        });

        if (ufAtiva) {

            const uf = campoNovaUf
                ? campoNovaUf.value
                : "";

            const resultadoUf = avaliarNovaUf(uf);

            if (!resultadoUf.valido) {

                aplicarEstadoErroElemento(
                    campoNovaUf,
                    feedbackUf,
                    resultadoUf.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoUf.mensagem}`
                );

            }

        }

        const checkboxValor = linha.querySelector(
            '.campo-correcao[value="valor"]'
        );

        const campoNovoValor = linha.querySelector(
            '[data-base-id="novoValorCorrecao"], [id^="novoValorCorrecao"]'
        );

        const feedbackValor = campoNovoValor
            ? campoNovoValor.parentElement.querySelector(".invalid-feedback")
            : null;

        const valorAtivo = Boolean(checkboxValor && checkboxValor.checked);

        limparEstadoErroElemento(campoNovoValor, feedbackValor, {
            removerAriaInvalid: !valorAtivo
        });

        if (valorAtivo) {

            const valor = campoNovoValor
                ? campoNovoValor.value
                : "";

            const resultadoValor = avaliarNovoValor(valor);

            if (!resultadoValor.valido) {

                aplicarEstadoErroElemento(
                    campoNovoValor,
                    feedbackValor,
                    resultadoValor.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoValor.mensagem}`
                );

            }

        }

        const checkboxTipoDespesa = linha.querySelector(
            '.campo-correcao[value="tipoDespesa"]'
        );

        const campoNovoTipoDespesa = linha.querySelector(
            '[data-base-id="novoTipoDespesa"], [id^="novoTipoDespesa"]'
        );

        const feedbackTipoDespesa = campoNovoTipoDespesa
            ? campoNovoTipoDespesa.parentElement.querySelector(".invalid-feedback")
            : null;

        const tipoDespesaAtivo = Boolean(
            checkboxTipoDespesa && checkboxTipoDespesa.checked
        );

        limparEstadoErroElemento(campoNovoTipoDespesa, feedbackTipoDespesa, {
            removerAriaInvalid: !tipoDespesaAtivo
        });

        if (tipoDespesaAtivo) {

            const tipoDespesa = campoNovoTipoDespesa
                ? campoNovoTipoDespesa.value
                : "";

            const resultadoTipoDespesa = avaliarNovoTipoDespesa(tipoDespesa);

            if (!resultadoTipoDespesa.valido) {

                aplicarEstadoErroElemento(
                    campoNovoTipoDespesa,
                    feedbackTipoDespesa,
                    resultadoTipoDespesa.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoTipoDespesa.mensagem}`
                );

            }

        }

        const checkboxTipoParticipante = linha.querySelector(
            '.campo-correcao[value="tipoParticipante"]'
        );

        const campoNovoTipoParticipante = linha.querySelector(
            '[data-base-id="novoTipoParticipante"], [id^="novoTipoParticipante"]'
        );

        const feedbackTipoParticipante = campoNovoTipoParticipante
            ? campoNovoTipoParticipante.parentElement.querySelector(".invalid-feedback")
            : null;

        const tipoParticipanteAtivo = Boolean(
            checkboxTipoParticipante && checkboxTipoParticipante.checked
        );

        limparEstadoErroElemento(
            campoNovoTipoParticipante,
            feedbackTipoParticipante,
            { removerAriaInvalid: !tipoParticipanteAtivo }
        );

        if (tipoParticipanteAtivo) {

            const tipoParticipante = campoNovoTipoParticipante
                ? campoNovoTipoParticipante.value
                : "";

            const resultadoTipoParticipante =
                avaliarNovoTipoParticipante(tipoParticipante);

            if (!resultadoTipoParticipante.valido) {

                aplicarEstadoErroElemento(
                    campoNovoTipoParticipante,
                    feedbackTipoParticipante,
                    resultadoTipoParticipante.mensagem
                );

                erros.push(
                    `Linha ${numeroLinha}: ${resultadoTipoParticipante.mensagem}`
                );

            }

        }

    });

    return {
        valido: erros.length === 0,
        erros: erros
    };
}


// ======================================================
// VALIDAÇÕES - ALTERAÇÃO DE PARTICIPANTES
// ======================================================

function avaliarQuantidadeParticipantes(valorBruto) {
    const texto = String(valorBruto || "").trim();

    if (texto === "") {
        return {
            vazio: true,
            valido: false,
            valor: null,
            mensagem: "Informe a quantidade total de participantes."
        };
    }

    if (!/^\d+$/.test(texto)) {
        return {
            vazio: false,
            valido: false,
            valor: null,
            mensagem: "Informe um número inteiro maior que zero."
        };
    }

    const numero = Number.parseInt(texto, 10);

    if (!Number.isInteger(numero) || numero <= 0) {
        return {
            vazio: false,
            valido: false,
            valor: null,
            mensagem: "Informe um número inteiro maior que zero."
        };
    }

    return {
        vazio: false,
        valido: true,
        valor: numero,
        mensagem: ""
    };
}

const TIPOS_DESPESA_BRINDES = ["brindes", "brindes_presentes"];

function obterConfiguracaoQuantidadeParticipante(tipoDespesa, tipoParticipante) {
    const despesa = String(tipoDespesa || "").trim();
    const tipo = String(tipoParticipante || "").trim();
    const despesaBrindes = TIPOS_DESPESA_BRINDES.includes(despesa);

    if (despesaBrindes) {
        return {
            editavel: true,
            contexto: "brindes",
            rotulo: "Quantidade de brindes",
            quantidadeFixa: null
        };
    }

    if (tipo === "empresa") {
        return {
            editavel: true,
            contexto: "empresa_pessoas",
            rotulo: "Quantidade de pessoas",
            quantidadeFixa: null
        };
    }

    return {
        editavel: false,
        contexto: "fixo",
        rotulo: "",
        quantidadeFixa: 1
    };
}

function avaliarQuantidadeRateioParticipante(valorBruto, numeroParticipante = null) {
    const texto = String(valorBruto ?? "").trim();

    if (texto === "") {
        return {
            vazio: true,
            valido: false,
            valor: null,
            mensagem: numeroParticipante
                ? `Informe a quantidade do Participante ${numeroParticipante}.`
                : "Informe a quantidade do participante."
        };
    }

    if (!/^\d+$/.test(texto)) {
        return {
            vazio: false,
            valido: false,
            valor: null,
            mensagem: "A quantidade deve ser um número inteiro maior que zero."
        };
    }

    const numero = Number.parseInt(texto, 10);

    if (!Number.isSafeInteger(numero) || numero < 1) {
        return {
            vazio: false,
            valido: false,
            valor: null,
            mensagem: "A quantidade deve ser um número inteiro maior que zero."
        };
    }

    return {
        vazio: false,
        valido: true,
        valor: numero,
        mensagem: ""
    };
}

function avaliarValorIndividualRateio(valor) {
    const texto = String(valor || "").trim();

    if (texto === "") {
        return {
            valido: false,
            centavos: null,
            mensagem: "Valor individual não calculado."
        };
    }

    const centavos = converterValorParaCentavos(texto);

    if (
        centavos === null ||
        Number.isNaN(centavos) ||
        !Number.isSafeInteger(centavos) ||
        centavos < 0
    ) {
        return {
            valido: false,
            centavos: null,
            mensagem: "O valor individual calculado é inválido."
        };
    }

    return {
        valido: true,
        centavos: centavos,
        mensagem: ""
    };
}

function calcularRateioParticipantesCentavos(valorTotalCentavos, quantidades) {
    if (
        !Number.isSafeInteger(valorTotalCentavos) ||
        valorTotalCentavos < 0 ||
        !Array.isArray(quantidades) ||
        quantidades.length === 0 ||
        quantidades.some(
            (quantidade) =>
                !Number.isSafeInteger(quantidade) || quantidade < 1
        )
    ) {
        return {
            valido: false,
            valoresCentavos: [],
            mensagem: "Informe um Valor Total e quantidades válidos para o rateio."
        };
    }

    const totalCentavosBig = BigInt(valorTotalCentavos);
    const quantidadesBig = quantidades.map((quantidade) => BigInt(quantidade));

    let totalQuantidadeBig = 0n;
    for (const quantidadeBig of quantidadesBig) {
        totalQuantidadeBig += quantidadeBig;
    }

    if (totalQuantidadeBig <= 0n) {
        return {
            valido: false,
            valoresCentavos: [],
            mensagem: "A soma das quantidades deve ser maior que zero."
        };
    }

    const parcelasBig = [];
    let somaParcelasBig = 0n;

    for (const quantidadeBig of quantidadesBig) {
        const parcelaInteiraBig =
            (totalCentavosBig * quantidadeBig) / totalQuantidadeBig;
        parcelasBig.push(parcelaInteiraBig);
        somaParcelasBig += parcelaInteiraBig;
    }

    const centavosRestantesBig = totalCentavosBig - somaParcelasBig;
    if (centavosRestantesBig < 0n) {
        return {
            valido: false,
            valoresCentavos: [],
            mensagem: "Falha de consistência no cálculo proporcional dos centavos."
        };
    }

    const valoresBig = parcelasBig.slice();
    let restantes = centavosRestantesBig;
    let indice = 0;
    const totalCartoes = valoresBig.length;

    while (restantes > 0n) {
        valoresBig[indice] += 1n;
        restantes -= 1n;
        indice = (indice + 1) % totalCartoes;
    }

    const maxSafeBig = BigInt(Number.MAX_SAFE_INTEGER);
    const valoresCentavos = [];
    let somaFinalBig = 0n;

    for (const valorBig of valoresBig) {
        if (valorBig < 0n || valorBig > maxSafeBig) {
            return {
                valido: false,
                valoresCentavos: [],
                mensagem: "O valor calculado excede o limite numérico seguro."
            };
        }
        somaFinalBig += valorBig;
        valoresCentavos.push(Number(valorBig));
    }

    const somaFinalNumber = valoresCentavos.reduce(
        (acumulado, valor) => acumulado + valor,
        0
    );

    if (
        somaFinalBig !== totalCentavosBig ||
        !Number.isSafeInteger(somaFinalNumber) ||
        somaFinalNumber !== valorTotalCentavos
    ) {
        return {
            valido: false,
            valoresCentavos: [],
            mensagem: "A soma dos valores distribuídos não corresponde exatamente ao Valor Total."
        };
    }

    return {
        valido: true,
        valoresCentavos: valoresCentavos,
        mensagem: ""
    };
}

function validarAlteracaoParticipantes() {
    const erros = [];
    let primeiroCampoInvalido = null;

    const form = document.getElementById("formAlteracaoParticipantes");
    const campoCodigoConcur = document.getElementById(
        "codigoConcurParticipantes"
    );
    const campoValorTotal = document.getElementById(
        "valorTotalParticipantes"
    );
    const campoTipoDespesaGeral = document.getElementById(
        "tipoDespesaParticipantes"
    );
    const listaParticipantes = document.getElementById(
        "listaParticipantesAlteracao"
    );
    const campoJustificativa = document.getElementById(
        "justificativaParticipantes"
    );

    if (!form) {
        return {
            valido: false,
            erros: ["Formulário Alteração de participantes não encontrado."],
            primeiroCampoInvalido: null
        };
    }

    function limparEstadoCampo(campo) {
        if (!campo) {
            return;
        }

        const feedback =
            campo.parentElement?.querySelector(".invalid-feedback");

        const ocultoPorCondicao = Boolean(
            campo.closest(
                "[data-grupo-conselho].hidden, [data-grupo-cnpj].hidden, [data-grupo-quantidade-rateio].hidden"
            )
        );

        limparEstadoErroElemento(campo, feedback, {
            removerAriaInvalid: ocultoPorCondicao || campo.disabled
        });
    }

    function registrarErroCampo(campo, mensagemFeedback, mensagemLista) {
        if (campo) {
            const feedback =
                campo.parentElement?.querySelector(".invalid-feedback");

            aplicarEstadoErroElemento(campo, feedback, mensagemFeedback);

            if (!primeiroCampoInvalido) {
                primeiroCampoInvalido = campo;
            }
        }

        erros.push(mensagemLista || mensagemFeedback);
    }

    // 1. Código CONCUR do lançamento (XXXXXX-N)
    limparEstadoCampo(campoCodigoConcur);

    const resultadoCodigo = avaliarCodigoConcurLancamento(
        campoCodigoConcur ? campoCodigoConcur.value : ""
    );

    if (!resultadoCodigo.valido) {
        registrarErroCampo(
            campoCodigoConcur,
            resultadoCodigo.mensagem,
            resultadoCodigo.mensagem
        );
    }

    // 2. Valor Total do Lançamento (> 0)
    limparEstadoCampo(campoValorTotal);

    const resultadoValorTotal = avaliarNovoValor(
        campoValorTotal ? campoValorTotal.value : "",
        "Informe o valor total do lançamento.",
        "O valor total do lançamento deve ser maior que zero."
    );

    if (!resultadoValorTotal.valido) {
        if (campoValorTotal) {
            delete campoValorTotal.dataset.centavos;
        }

        registrarErroCampo(
            campoValorTotal,
            resultadoValorTotal.mensagem,
            resultadoValorTotal.mensagem
        );
    } else if (campoValorTotal) {
        campoValorTotal.dataset.centavos = String(resultadoValorTotal.centavos);
    }

    // 3. Tipo de Despesa único nas Informações Gerais (obrigatório)
    limparEstadoCampo(campoTipoDespesaGeral);

    const resultadoTipoDespesaGeral = avaliarNovoTipoDespesa(
        campoTipoDespesaGeral ? campoTipoDespesaGeral.value : "",
        "Selecione o tipo de despesa."
    );

    if (!resultadoTipoDespesaGeral.valido) {
        registrarErroCampo(
            campoTipoDespesaGeral,
            resultadoTipoDespesaGeral.mensagem,
            resultadoTipoDespesaGeral.mensagem
        );
    }

    // 4. Quantidade automática derivada dos cartões cadastrados (mínimo 1)
    const blocos = listaParticipantes
        ? Array.from(
            listaParticipantes.querySelectorAll(
                "[data-participante-bloco]"
            )
        )
        : [];

    const quantidadeAutomatica = blocos.length;

    if (quantidadeAutomatica <= 0) {
        erros.push("Adicione pelo menos um participante.");
    }

    // 5. Quantidades individuais válidas determinam se o rateio proporcional é calculável
    const quantidadesPorBloco = blocos.map((bloco, indice) => {
        const numeroParticipante =
            Number(bloco.dataset.participanteIndice) || (indice + 1);
        const campoTipoParticipante = bloco.querySelector(
            '[data-campo-participante="tipoParticipante"]'
        );
        const tipoParticipante = campoTipoParticipante
            ? campoTipoParticipante.value.trim()
            : "";
        const configQuantidade = obterConfiguracaoQuantidadeParticipante(
            campoTipoDespesaGeral ? campoTipoDespesaGeral.value : "",
            tipoParticipante
        );

        if (!configQuantidade.editavel) {
            return configQuantidade.quantidadeFixa || 1;
        }

        const campoQuantidadeRateio = bloco.querySelector(
            '[data-campo-participante="quantidadeRateio"]'
        );
        const resultadoQuantidade = avaliarQuantidadeRateioParticipante(
            campoQuantidadeRateio ? campoQuantidadeRateio.value : "",
            numeroParticipante
        );
        return resultadoQuantidade.valido ? resultadoQuantidade.valor : null;
    });

    const todasQuantidadesValidas =
        quantidadesPorBloco.length > 0 &&
        quantidadesPorBloco.every(
            (quantidade) => Number.isSafeInteger(quantidade) && quantidade >= 1
        );

    const rateioEsperado =
        resultadoValorTotal.valido &&
        quantidadeAutomatica > 0 &&
        todasQuantidadesValidas
            ? calcularRateioParticipantesCentavos(
                resultadoValorTotal.centavos,
                quantidadesPorBloco
            )
            : { valido: false, valoresCentavos: [], mensagem: "" };

    const rateioPossivel =
        resultadoValorTotal.valido &&
        quantidadeAutomatica > 0 &&
        todasQuantidadesValidas &&
        rateioEsperado.valido;

    if (
        resultadoValorTotal.valido &&
        quantidadeAutomatica > 0 &&
        todasQuantidadesValidas &&
        !rateioEsperado.valido
    ) {
        const mensagemRateio =
            rateioEsperado.mensagem ||
            "Não foi possível calcular o rateio proporcional.";

        registrarErroCampo(
            campoValorTotal,
            mensagemRateio,
            mensagemRateio
        );
    }

    // 6. Validação individual de cada participante e soma dos valores readonly
    let somaCentavosParticipantes = 0;
    let todosValoresIndividuaisValidos = true;

    blocos.forEach((bloco, indice) => {
        const numeroParticipante =
            Number(bloco.dataset.participanteIndice) || (indice + 1);
        const prefixoErro = `Participante ${numeroParticipante}: `;
        let blocoComErro = false;

        function registrarErroParticipante(campo, mensagem) {
            blocoComErro = true;
            registrarErroCampo(
                campo,
                mensagem,
                `${prefixoErro}${mensagem}`
            );
        }

        const campoBeneficiario = bloco.querySelector(
            '[data-campo-participante="beneficiario"]'
        );
        const campoTipoParticipante = bloco.querySelector(
            '[data-campo-participante="tipoParticipante"]'
        );
        const campoNumeroConselho = bloco.querySelector(
            '[data-campo-participante="numeroConselho"]'
        );
        const campoEstadoConselho = bloco.querySelector(
            '[data-campo-participante="estadoConselho"]'
        );
        const campoCnpj = bloco.querySelector(
            '[data-campo-participante="cnpj"]'
        );
        const campoUf = bloco.querySelector(
            '[data-campo-participante="uf"]'
        );
        const campoQuantidadeRateio = bloco.querySelector(
            '[data-campo-participante="quantidadeRateio"]'
        );
        const campoValor = bloco.querySelector(
            '[data-campo-participante="valor"]'
        );

        [
            campoBeneficiario,
            campoTipoParticipante,
            campoNumeroConselho,
            campoEstadoConselho,
            campoCnpj,
            campoUf,
            campoQuantidadeRateio,
            campoValor
        ].forEach(limparEstadoCampo);

        // Tipo de Participante
        const tipoParticipante = campoTipoParticipante
            ? campoTipoParticipante.value.trim()
            : "";

        const resultadoTipoParticipante = avaliarTipoParticipanteAlteracao(
            tipoParticipante,
            "Selecione o tipo de participante."
        );

        if (!resultadoTipoParticipante.valido) {
            registrarErroParticipante(
                campoTipoParticipante,
                resultadoTipoParticipante.mensagem
            );
        }

        // Nome do Beneficiário (exigido e validado após seleção do Tipo de Participante)
        const nomeBeneficiario = campoBeneficiario
            ? campoBeneficiario.value
            : "";

        if (TIPOS_PARTICIPANTE_ALTERACAO.includes(tipoParticipante)) {
            if (!campoBeneficiario || nomeBeneficiario.trim() === "") {
                registrarErroParticipante(
                    campoBeneficiario,
                    "Informe o nome do beneficiário."
                );
            } else {
                const resultadoNome = avaliarNomeBeneficiarioPorTipo(
                    nomeBeneficiario,
                    tipoParticipante
                );

                if (!resultadoNome.valido) {
                    registrarErroParticipante(
                        campoBeneficiario,
                        resultadoNome.mensagem
                    );
                }
            }
        } else if (
            nomeBeneficiario.trim() !== "" &&
            (
                /[\u0000-\u001F\u007F-\u009F]/.test(nomeBeneficiario) ||
                /[\p{Extended_Pictographic}\uFE0F]/u.test(nomeBeneficiario)
            )
        ) {
            const resultadoCaracteresBase = avaliarNomeBeneficiarioPorTipo(
                nomeBeneficiario,
                "empresa"
            );
            registrarErroParticipante(
                campoBeneficiario,
                resultadoCaracteresBase.mensagem
            );
        }

        // Campos condicionais (não exigir campos ocultos)
        if (tipoParticipante === "beneficiario") {
            const numeroConselho = campoNumeroConselho
                ? campoNumeroConselho.value
                : "";
            const estadoConselho = campoEstadoConselho
                ? campoEstadoConselho.value
                : "";

            const resultadoNumeroConselho =
                validarNumeroConselho(numeroConselho);

            if (!resultadoNumeroConselho.valido) {
                registrarErroParticipante(
                    campoNumeroConselho,
                    resultadoNumeroConselho.mensagem
                );
            }

            const resultadoEstadoConselho = avaliarNovaUf(
                estadoConselho,
                "Selecione a UF do conselho.",
                "Selecione uma UF do conselho válida."
            );

            if (!resultadoEstadoConselho.valido) {
                registrarErroParticipante(
                    campoEstadoConselho,
                    resultadoEstadoConselho.mensagem
                );
            }
        } else if (tipoParticipante === "empresa") {
            const cnpj = campoCnpj ? campoCnpj.value : "";
            const resultadoCnpj = avaliarCnpj(cnpj, "Informe o CNPJ.");

            if (!resultadoCnpj.valido) {
                registrarErroParticipante(
                    campoCnpj,
                    resultadoCnpj.mensagem
                );
            }
        }

        // Campos comuns (UF, Valor readonly calculado e Tipo de Despesa)
        const resultadoUf = avaliarNovaUf(
            campoUf ? campoUf.value : "",
            "Selecione a UF.",
            "Selecione uma UF válida."
        );

        if (!resultadoUf.valido) {
            registrarErroParticipante(campoUf, resultadoUf.mensagem);
        }

        const configQuantidade = obterConfiguracaoQuantidadeParticipante(
            campoTipoDespesaGeral ? campoTipoDespesaGeral.value : "",
            tipoParticipante
        );

        if (configQuantidade.editavel) {
            const resultadoQuantidade = avaliarQuantidadeRateioParticipante(
                campoQuantidadeRateio ? campoQuantidadeRateio.value : "",
                numeroParticipante
            );

            if (!resultadoQuantidade.valido) {
                registrarErroParticipante(
                    campoQuantidadeRateio,
                    resultadoQuantidade.mensagem
                );
            } else {
                bloco.dataset.quantidadeRateio = String(
                    resultadoQuantidade.valor
                );
                if (campoQuantidadeRateio) {
                    campoQuantidadeRateio.dataset.quantidadeRateio = String(
                        resultadoQuantidade.valor
                    );
                }
            }
        } else {
            bloco.dataset.quantidadeRateio = "1";
        }

        const resultadoValor = avaliarValorIndividualRateio(
            campoValor ? campoValor.value : ""
        );

        if (!resultadoValor.valido) {
            todosValoresIndividuaisValidos = false;

            if (campoValor) {
                delete campoValor.dataset.centavos;
            }

            if (rateioPossivel) {
                registrarErroParticipante(
                    campoValor,
                    resultadoValor.mensagem
                );
            }
        } else {
            const centavosDataset = campoValor?.dataset.centavos;
            const divergenteDataset =
                centavosDataset !== undefined &&
                centavosDataset !== "" &&
                Number.parseInt(centavosDataset, 10) !== resultadoValor.centavos;
            const divergenteRateio =
                rateioPossivel &&
                rateioEsperado.valoresCentavos[indice] !== resultadoValor.centavos;

            if (divergenteDataset || divergenteRateio) {
                todosValoresIndividuaisValidos = false;
                if (rateioPossivel) {
                    registrarErroParticipante(
                        campoValor,
                        "O valor individual está divergente do rateio proporcional calculado."
                    );
                }
            } else {
                if (campoValor) {
                    campoValor.dataset.centavos = String(resultadoValor.centavos);
                }
                somaCentavosParticipantes += resultadoValor.centavos;
            }
        }

        // Identificação visual do participante com erro
        bloco.classList.toggle("is-invalid", blocoComErro);

        const badgeErroBloco = bloco.querySelector(
            "[data-participante-erro]"
        );

        if (badgeErroBloco) {
            if (blocoComErro) {
                badgeErroBloco.textContent =
                    `Participante ${numeroParticipante} com erro de preenchimento`;
                badgeErroBloco.classList.remove("hidden");
            } else {
                badgeErroBloco.textContent = "";
                badgeErroBloco.classList.add("hidden");
            }
        }
    });

    // 6. Verificação da soma exata do rateio em centavos inteiros
    if (
        rateioPossivel &&
        (
            !todosValoresIndividuaisValidos ||
            somaCentavosParticipantes !== resultadoValorTotal.centavos
        )
    ) {
        const mensagemSoma =
            "A soma dos valores individuais não corresponde exatamente ao Valor Total do Lançamento.";

        registrarErroCampo(
            campoValorTotal,
            mensagemSoma,
            mensagemSoma
        );
    }

    // 7. Justificativa da alteração
    limparEstadoCampo(campoJustificativa);

    const justificativa = campoJustificativa
        ? campoJustificativa.value
        : "";

    if (!validarJustificativa(justificativa)) {
        const mensagemJustificativa =
            "Informe a justificativa da alteração.";

        registrarErroCampo(
            campoJustificativa,
            mensagemJustificativa,
            mensagemJustificativa
        );
    }

    if (primeiroCampoInvalido) {
        primeiroCampoInvalido.focus();
    }

    return {
        valido: erros.length === 0,
        erros: erros,
        primeiroCampoInvalido: primeiroCampoInvalido
    };
}

// ======================================================
// EXPORTAÇÃO PARA REUSO EM BACKEND NODE.JS (FUTURA API)
// ======================================================
// Em uma futura integração com Express, o servidor deve reexecutar
// avaliarNovoTipoParticipante, avaliarNomeBeneficiarioPorTipo e
// normalizarNomeBeneficiario antes de persistir os dados.
if (typeof module !== "undefined" && module.exports) {
    module.exports = {
        normalizarNomeBeneficiario,
        sanitizarNomeProfissionalSaude,
        avaliarNomeBeneficiarioPorTipo,
        validarNomeBeneficiario,
        avaliarNovoTipoParticipante,
        avaliarNovoValor,
        obterClassificacaoParticipante,
        obterConfiguracaoQuantidadeParticipante,
        avaliarQuantidadeRateioParticipante,
        avaliarValorIndividualRateio,
        calcularRateioParticipantesCentavos
    };
}