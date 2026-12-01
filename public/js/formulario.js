// ======================================================
// FORMULÁRIO
// Portal de Correções
// ======================================================

// ======================================================
// TIPO DE ALTERAÇÃO
// ======================================================
function exibirFormularioPorTipo(event) {

    const tipoSelecionado =
        event.target.value;

    // Exibe a área principal
    containerAjustes.classList.remove(
        "d-none"
    );

    // Esconde inicialmente os formulários
    formCorrecaoInformacoes.classList.add(
        "d-none"
    );

    formularioLegado.classList.add(
        "d-none"
    );

    // --------------------------------------------------
    // CORREÇÃO DE INFORMAÇÕES
    // --------------------------------------------------

    if (
        tipoSelecionado ===
        "correcao_informacoes"
    ) {

        formCorrecaoInformacoes.classList.remove(
            "d-none"
        );

        acoesFormulario.classList.remove(
            "d-none"
        );

        return;
    }

    // Outros tipos ainda não foram implementados
    acoesFormulario.classList.add(
        "d-none"
    );
}


// ======================================================
// ELEMENTOS DO DOM
// ======================================================

const formSolicitacao =
    document.getElementById("formSolicitacao");

const containerAjustes =
    document.getElementById("containerAjustes");

const campoSolicitante =
    document.getElementById("solicitante");

const campoDataSolicitacao =
    document.getElementById("dataSolicitacao");

const btnAdicionar =
    document.getElementById("btnAdicionar");

const btnEnviar =
    document.getElementById("btnEnviar");

const opcoesTipoAlteracao =
    document.querySelectorAll(
        'input[name="tipoAlteracao"]'
    );

const acoesFormulario =
    document.getElementById(
        "acoesFormulario"
    );

const formCorrecaoInformacoes =
    document.getElementById(
        "formCorrecaoInformacoes"
    );

const formularioLegado =
    document.getElementById(
        "formularioLegado"
    );    

// ======================================================
// INICIALIZAÇÃO
// ======================================================

function inicializarFormulario() {

    preencherDataSolicitacao();

    renumerarRegistros();

}


// ======================================================
// DADOS GERAIS
// ======================================================
function preencherDataSolicitacao() {

    const agora = new Date();

    const ano =
        agora.getFullYear();

    const mes =
        String(agora.getMonth() + 1)
            .padStart(2, "0");

    const dia =
        String(agora.getDate())
            .padStart(2, "0");

    const hora =
        String(agora.getHours())
            .padStart(2, "0");

    const minuto =
        String(agora.getMinutes())
            .padStart(2, "0");

    campoDataSolicitacao.value =
        `${ano}-${mes}-${dia}T${hora}:${minuto}`;
}


// ======================================================
// CONTADOR DE REGISTROS
// ======================================================
function atualizarContadorRegistros() {

    const registros =
        containerAjustes.querySelectorAll(".card-ajuste");

    const quantidade =
        registros.length;

    const descricao =
        quantidade === 1
            ? "registro"
            : "registros";

    btnEnviar.textContent =
        `Enviar Lote (${quantidade} ${descricao})`;
}

// ======================================================
// LIMPEZA DE NOVO REGISTRO
// ======================================================
function limparRegistro(card) {

    const campos =
        card.querySelectorAll(
            "input, select, textarea"
        );

    campos.forEach((campo) => {
        if (campo.tagName === "SELECT") {
            campo.selectedIndex = 0;
        } else {
            campo.value = "";
        }
    });
}

// ====================================================
// ATUALIZAR IDENTIFICADORES DO REGISTRO
// ====================================================
function atualizarIdentificadoresRegistro(card, numeroRegistro) {

    const campos = card.querySelectorAll(
        "input[name], select[name], textarea[name]"
    );

    campos.forEach((campo) => {

        const nomeCampo = campo.name;

        if (!nomeCampo) {
            return;
        }

        const novoId = `${nomeCampo}-${numeroRegistro}`;

        campo.id = novoId;

        const containerCampo = campo.closest(
            '[class*="col-"]'
        );

        if (!containerCampo) {
            return;
        }

        const label = containerCampo.querySelector(
            "label"
        );

        if (label) {
            label.setAttribute("for", novoId);
        }
    });
}





// ======================================================
// RENUMERAR REGISTROS
// ======================================================
function renumerarRegistros() {

    const registros =
        containerAjustes.querySelectorAll(
            ".card-ajuste"
        );

    registros.forEach(
        (registro, indice) => {

            const numero =
                indice + 1;

            // Atualiza número lógico do registro
            registro.dataset.registro =
                numero;

            // Atualiza badge
            const badge =
                registro.querySelector(
                    ".numero-registro"
                );

            // Atualiza título
            const titulo =
                registro.querySelector(
                    ".texto-titulo-registro"
                );

            if (badge) {
                badge.textContent =
                    `#${numero}`;
            }

            if (titulo) {
                titulo.textContent =
                    `REGISTRO DE AJUSTE #${numero}`;
            }

            // Atualiza IDs dos campos e labels
            atualizarIdentificadoresRegistro(
                registro,
                numero
            );

        }
    );

    atualizarContadorRegistros();
}

// ======================================================
// ADICIONAR REGISTRO
// ======================================================

function adicionarRegistro() {

    const primeiroRegistro =
        containerAjustes.querySelector(".card-ajuste");

    const novoRegistro =
        primeiroRegistro.cloneNode(true);

    // Limpa todos os campos clonados
    limparRegistro(novoRegistro);

    // Adiciona botão de remover
    adicionarBotaoRemover(novoRegistro);

    // Adiciona o novo card ao container
    containerAjustes.appendChild(novoRegistro);

    // Renumera todos os registros
    renumerarRegistros();

}

// ======================================================
// CRIAR BOTÃO DE REMOVER REGISTRO
// ======================================================
function adicionarBotaoRemover(card) {

    const tituloRegistro =
        card.querySelector(".titulo-registro");

    if (
        tituloRegistro.querySelector(
            ".btn-remover-registro"
        )
    ) {
        return;
    }

    const botaoRemover =
        document.createElement("button");

    botaoRemover.type = "button";
    botaoRemover.className = "btn-remover-registro";

    const icone =
        document.createElement("span");

    icone.className = "icone-remover";
    icone.textContent = "×";

    const texto =
        document.createElement("span");

    texto.textContent = "Remover";

    botaoRemover.appendChild(icone);
    botaoRemover.appendChild(texto);

    tituloRegistro.appendChild(botaoRemover);
}

// ======================================================
// FUNÇÃO QUE FAZ A REMOÇÃO DO FORMULÁRIO CRIADO
// ======================================================
function removerRegistro(card) {

    const registros =
        containerAjustes.querySelectorAll(".card-ajuste");

    // Segurança: nunca permitir zero registros
    if (registros.length <= 1) {
        return;
    }

    card.remove();

    renumerarRegistros();

}


// ======================================================
// COLETAR DADOS DO REGISTRO
// ======================================================

function obterDadosRegistro(card) {

    return {

        identificacao:
            card.querySelector(
                '[name="identificacao"]'
            ).value.trim(),

        justificativa:
            card.querySelector(
                '[name="justificativa"]'
            ).value.trim(),

        objeto:
            card.querySelector(
                '[name="objeto"]'
            ).value.trim(),

        data:
            card.querySelector(
                '[name="data"]'
            ).value,

        valor:
            card.querySelector(
                '[name="valor"]'
            ).value,

        estado:
            card.querySelector(
                '[name="estado"]'
            ).value,

        cidade:
            card.querySelector(
                '[name="cidade"]'
            ).value.trim(),

        tipoBrinde:
            card.querySelector(
                '[name="tipoBrinde"]'
            ).value.trim(),

        beneficiario:
            card.querySelector(
                '[name="beneficiario"]'
            ).value.trim(),

        funcao:
            card.querySelector(
                '[name="funcao"]'
            ).value.trim(),

        empresa:
            card.querySelector(
                '[name="empresa"]'
            ).value.trim(),

        tipoParticipante:
            card.querySelector(
                '[name="tipoParticipante"]'
            ).value.trim(),

        cnpj:
            card.querySelector(
                '[name="cnpj"]'
            ).value.trim(),

        numeroConselho:
            card.querySelector(
                '[name="numeroConselho"]'
            ).value.trim(),

        estadoConselho:
            card.querySelector(
                '[name="estadoConselho"]'
            ).value,

        comentario:
            card.querySelector(
                '[name="comentario"]'
            ).value.trim()

    };
}


// ======================================================
// MONTAR LOTE
// ======================================================

function montarLote() {

    const cards =
        document.querySelectorAll(
            ".card-ajuste"
        );

    const ajustes =
        Array.from(cards).map(
            obterDadosRegistro
        );

    return {

        solicitante:
            campoSolicitante.value,

        dataSolicitacao:
            campoDataSolicitacao.value,

        ajustes: ajustes

    };
}


// ======================================================
// ENVIO
// ======================================================

function tratarEnvioFormulario(event) {
    event.preventDefault();

    const lote =
        montarLote();

    for (let i = 0; i < lote.ajustes.length; i++) {

        const resultado =
            validarRegistro(lote.ajustes[i]);

        if (!resultado.valido) {

            alert(
                `Registro #${i + 1}\n\n${resultado.erros.join("\n")}`
            );

            return;
        }
    }

    console.log(
        "Lote:",
        lote
    );
}


// ======================================================
// EVENTOS
// ======================================================

opcoesTipoAlteracao.forEach((opcao) => {

    opcao.addEventListener(
        "change",
        exibirFormularioPorTipo
    );

});


btnAdicionar.addEventListener(
    "click",
    adicionarRegistro
);


formSolicitacao.addEventListener(
    "submit",
    tratarEnvioFormulario
);


document.addEventListener(
    "DOMContentLoaded",
    inicializarFormulario
);


// Evento para capturar clique e remover registro
containerAjustes.addEventListener(
    "click",
    function (event) {

        const botaoRemover =
            event.target.closest(".btn-remover-registro");

        if (!botaoRemover) {
            return;
        }

        const card =
            botaoRemover.closest(".card-ajuste");

        if (!card) {
            return;
        }

        removerRegistro(card);

    }
);


// ======================================================
// CAMPOS DINÂMICOS - CORREÇÃO DE INFORMAÇÕES
// ======================================================

const corrigirBeneficiario = document.getElementById(
    "corrigirBeneficiario"
);

const campoNovoBeneficiario = document.getElementById(
    "campoNovoBeneficiario"
);

corrigirBeneficiario.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoBeneficiario.classList.remove(
                "d-none"
            );

        } else {

            campoNovoBeneficiario.classList.add(
                "d-none"
            );

            document.getElementById(
                "novoBeneficiario"
            ).value = "";

        }

    }
);


// ======================================================
// CONSELHO DE CLASSE
// ======================================================

const corrigirConselho = document.getElementById(
    "corrigirConselho"
);

const campoNovoConselho = document.getElementById(
    "campoNovoConselho"
);

const novoNumeroConselho = document.getElementById(
    "novoNumeroConselho"
);

const novoEstadoConselho = document.getElementById(
    "novoEstadoConselho"
);

corrigirConselho.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoConselho.classList.remove(
                "d-none"
            );

        } else {

            campoNovoConselho.classList.add(
                "d-none"
            );

            novoNumeroConselho.value = "";
            novoEstadoConselho.value = "";

        }

    }
);

// ======================================================
// CNPJ
// ======================================================

const corrigirCnpj = document.getElementById(
    "corrigirCnpj"
);

const campoNovoCnpj = document.getElementById(
    "campoNovoCnpj"
);

const novoCnpj = document.getElementById(
    "novoCnpj"
);

corrigirCnpj.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoCnpj.classList.remove(
                "d-none"
            );

        } else {

            campoNovoCnpj.classList.add(
                "d-none"
            );

            novoCnpj.value = "";

        }

    }
);


// ======================================================
// UF
// ======================================================

const corrigirUf = document.getElementById(
    "corrigirUf"
);

const campoNovaUf = document.getElementById(
    "campoNovaUf"
);

const novaUf = document.getElementById(
    "novaUf"
);

corrigirUf.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovaUf.classList.remove(
                "d-none"
            );

        } else {

            campoNovaUf.classList.add(
                "d-none"
            );

            novaUf.value = "";

        }

    }
);



// ======================================================
// VALOR
// ======================================================

const corrigirValor = document.getElementById(
    "corrigirValor"
);

const campoNovoValor = document.getElementById(
    "campoNovoValor"
);

const novoValorCorrecao = document.getElementById(
    "novoValorCorrecao"
);

corrigirValor.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoValor.classList.remove(
                "d-none"
            );

        } else {

            campoNovoValor.classList.add(
                "d-none"
            );

            novoValorCorrecao.value = "";

        }

    }
);

// ======================================================
// TIPO DE DESPESA
// ======================================================

const corrigirTipoDespesa = document.getElementById(
    "corrigirTipoDespesa"
);

const campoNovoTipoDespesa = document.getElementById(
    "campoNovoTipoDespesa"
);

const novoTipoDespesa = document.getElementById(
    "novoTipoDespesa"
);

corrigirTipoDespesa.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoTipoDespesa.classList.remove(
                "d-none"
            );

        } else {

            campoNovoTipoDespesa.classList.add(
                "d-none"
            );

            novoTipoDespesa.value = "";

        }

    }
);


// ======================================================
// TIPO DE PARTICIPANTE
// ======================================================

const corrigirTipoParticipante = document.getElementById(
    "corrigirTipoParticipante"
);

const campoNovoTipoParticipante = document.getElementById(
    "campoNovoTipoParticipante"
);

const novoTipoParticipante = document.getElementById(
    "novoTipoParticipante"
);

corrigirTipoParticipante.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovoTipoParticipante.classList.remove(
                "d-none"
            );

        } else {

            campoNovoTipoParticipante.classList.add(
                "d-none"
            );

            novoTipoParticipante.value = "";

        }

    }
);


// ======================================================
// DATA
// ======================================================

const corrigirData = document.getElementById(
    "corrigirData"
);

const campoNovaData = document.getElementById(
    "campoNovaData"
);

const novaData = document.getElementById(
    "novaData"
);

corrigirData.addEventListener(
    "change",
    function () {

        if (this.checked) {

            campoNovaData.classList.remove(
                "d-none"
            );

        } else {

            campoNovaData.classList.add(
                "d-none"
            );

            novaData.value = "";

        }

    }
);