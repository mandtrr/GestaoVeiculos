// =======================
// ARRAY
// =======================
let veiculos = [];
let marcas = [];
let modelos = [];


// =======================
// DOM
// =======================
const tabela = document.getElementById('tabela');
const form = document.getElementById('formVeiculo');
const editIndex = document.getElementById('editIndex');

const marcaSelect = document.getElementById('marcaSelect');
const modeloSelect = document.getElementById('modeloSelect');

const ano = document.getElementById('ano');
const inspecao = document.getElementById('inspecao');
const vendido = document.getElementById('vendido');

// filtros
const fMarca = document.getElementById('fMarca');
const fAno = document.getElementById('fAno');
const fVendido = document.getElementById('fVendido');


// =======================
// INSPEÇÃO
// =======================
function inspecaoEstado(data) {
    const agora = new Date();
    const diffMeses = (agora - data) / (1000 * 60 * 60 * 24 * 30);

    if (diffMeses > 12) return '<span class="vendido">Expirada</span>';
    if (diffMeses > 10) return '<span class="aviso">A expirar</span>';
    return '<span class="ok">Válida</span>';
}


// =======================
// DATA
// =======================
function toInputDateLocal(d) {
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}


// =======================
// CARREGAR VEÍCULOS
// =======================
async function carregar() {
    const response = await fetch("https://localhost:7060/veiculos");
    const data = await response.json();

    veiculos = data.map(v => ({
        ...v,
        ultimaInspecao: new Date(v.ultimaInspecao)
    }));

    preencherFiltros();
    render();
}


// =======================
// CARREGAR MARCAS
// =======================
async function carregarMarcas() {
    const response = await fetch("https://localhost:7060/veiculos/marcas");
    marcas = await response.json();

    marcaSelect.innerHTML = '<option value="">Selecionar marca</option>';

    marcas.forEach(m => {
        marcaSelect.innerHTML += `<option value="${m.id}">${m.nome}</option>`;
    });
}


// =======================
// CARREGAR MODELOS
// =======================
async function carregarModelos() {
    const response = await fetch("https://localhost:7060/veiculos/modelos");
    modelos = await response.json();

    console.log("modelos carregados:", modelos);
}


// =======================
// FILTRAR MODELOS POR MARCA
// =======================
marcaSelect.addEventListener('change', () => {
    const marcaId = parseInt(marcaSelect.value);

    modeloSelect.innerHTML = '<option value="">Selecionar modelo</option>';

    if (!marcaId) return; // 🔥 ESSA LINHA É CRÍTICA

    const filtrados = modelos.filter(m => m.marcaId === marcaId);

    filtrados.forEach(m => {
        modeloSelect.innerHTML += `<option value="${m.id}">${m.modelo}</option>`;
    });
});


// =======================
// RENDER
// =======================
function render() {
    tabela.innerHTML = '';

    veiculos
        .filter(v =>
            (fMarca.value === '' || v.marca === fMarca.value) &&
            (fAno.value === '' || v.ano == fAno.value) &&
            (fVendido.value === '' || String(v.vendido) === fVendido.value)
        )
        .forEach((v, i) => {
            const tr = document.createElement('tr');

            tr.innerHTML = `
                <td>${v.marca}</td>
                <td>${v.modelo}</td>
                <td>${v.ano}</td>
                <td>
                    ${v.ultimaInspecao.toLocaleDateString()}
                    ${inspecaoEstado(v.ultimaInspecao)}
                </td>
                <td>
                    <span class="${v.vendido ? 'vendido' : 'ok'}">
                        ${v.vendido ? 'Vendido' : 'Disponível'}
                    </span>
                </td>
                <td>
                    <button onclick="editar(${i})">Editar</button>
                    <button onclick="apagar(${i})">Apagar</button> 
                </td>
            `;

            tabela.appendChild(tr);
        });
}


// =======================
// FILTROS
// =======================
function preencherFiltros() {
    fMarca.innerHTML = '<option value="">Todas as marcas</option>';
    fAno.innerHTML = '<option value="">Todos os anos</option>';

    [...new Set(veiculos.map(v => v.marca))].forEach(m => {
        fMarca.innerHTML += `<option>${m}</option>`;
    });

    [...new Set(veiculos.map(v => v.ano))].forEach(a => {
        fAno.innerHTML += `<option>${a}</option>`;
    });
}


// =======================
// EDITAR
// =======================
function editar(i) {
    const v = veiculos[i];

    editIndex.value = i;

    const marcaObj = marcas.find(m => m.nome === v.marca);

    if (marcaObj) {
        marcaSelect.value = marcaObj.id;

        modeloSelect.innerHTML = '<option value="">Selecionar modelo</option>';

        modelos
            .filter(m => m.marcaId === Number(marcaObj.id))
            .forEach(m => {
                modeloSelect.innerHTML += `<option value="${m.id}">${m.modelo}</option>`;
            });

        const modeloObj = modelos.find(m =>
            m.modelo === v.modelo && m.marca === v.marca
        );

        if (modeloObj) {
            modeloSelect.value = modeloObj.id;
        }
    }

    ano.value = v.ano;
    inspecao.value = toInputDateLocal(v.ultimaInspecao);
    vendido.checked = v.vendido;
}


// =======================
// DELETE
// =======================
async function apagar(i) {
    const id = veiculos[i].id;

    await fetch(`https://localhost:7060/veiculos/${id}`, {
        method: "DELETE"
    });

    carregar();
}


// =======================
// SUBMIT (POST + PUT)
// =======================
form.onsubmit = async e => {
    e.preventDefault();

    if (!modeloSelect.value) {
        alert("Seleciona um modelo primeiro 😅");
        return;
    }

    const novo = {
        modeloId: Number(modeloSelect.value),
        ano: Number(ano.value),
        ultimaInspecao: inspecao.value,
        vendido: vendido.checked
    };

    if (editIndex.value === '') {
        await fetch("https://localhost:7060/veiculos", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(novo)
        });
    } else {
        const id = veiculos[editIndex.value].id;

        await fetch(`https://localhost:7060/veiculos/${id}`, {
            method: "PUT",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(novo)
        });

        editIndex.value = '';
    }

    form.reset();
    carregar();
};


// =======================
// EVENTOS
// =======================
[fMarca, fAno, fVendido].forEach(f =>
    f.addEventListener('change', render)
);


// =======================
// INIT
// =======================
async function iniciar() {
    await carregarMarcas();
    await carregarModelos();
    await carregar();
}

iniciar();
