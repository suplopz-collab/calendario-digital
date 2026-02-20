const pantallaAviso = document.getElementById("pantallaAviso");
const pantallaPagas = document.getElementById("pantallaPagas");
const pantallaDatos = document.getElementById("pantallaDatos");
const pantallaResultado = document.getElementById("pantallaResultado");

const checkbox = document.getElementById("aceptoAviso");
const botonAviso = document.getElementById("btnContinuar");
const botonPagas = document.getElementById("btnPagasContinuar");
const botonPagasAtras = document.getElementById("btnPagasAtras");
const botonDatos = document.getElementById("btnDatosContinuar");
const botonDatosAtras = document.getElementById("btnDatosAtras");
const botonResultadoAtras = document.getElementById("btnResultadoAtras");
const botonReiniciar = document.getElementById("btnReiniciar");
const situacionFamiliar = document.getElementById("situacionFamiliar");
const numHijos = document.getElementById("numHijos");
const hijosMenor3 = document.getElementById("hijosMenor3");
const ascendientes = document.getElementById("ascendientes");
const discapacidad = document.getElementById("discapacidad");
const movilidadReducida = document.getElementById("movilidadReducida");
const pensionCompensatoria = document.getElementById("pensionCompensatoria");
const anualidadesAlimentos = document.getElementById("anualidadesAlimentos");
const otrasReducciones = document.getElementById("otrasReducciones");
const hipotecaPre2011 = document.getElementById("hipotecaPre2011");
const valorHipotecaPre2011 = document.getElementById("valorHipotecaPre2011");

const brutoAnterior = document.getElementById("brutoAnterior");
const irpfAnterior = document.getElementById("irpfAnterior");

const tablaMesesBody = document.querySelector("#tablaMeses tbody");
const tablaFile = document.getElementById("tablaFile");
const tablaEstado = document.getElementById("tablaEstado");
const resumenTexto = document.getElementById("resumenTexto");
const deltaMesSiguiente = document.getElementById("deltaMesSiguiente");
const tablaBody = document.querySelector("#tablaProyeccion tbody");
const totalCobradoEl = document.getElementById("totalCobrado");
const irpfOrientativoMedioEl = document.getElementById("irpfOrientativoMedio");

const MESES = [
    { nombre: "Enero", factor: 1, detalle: "Mensual" },
    { nombre: "Febrero", factor: 1, detalle: "Mensual" },
    { nombre: "Marzo", factor: 1.5, detalle: "Mensual + 1/2 fidelización" },
    { nombre: "Abril", factor: 1, detalle: "Mensual" },
    { nombre: "Mayo", factor: 1, detalle: "Mensual" },
    { nombre: "Junio", factor: 2, detalle: "Mensual + paga completa" },
    { nombre: "Julio", factor: 1, detalle: "Mensual" },
    { nombre: "Agosto", factor: 1, detalle: "Mensual" },
    { nombre: "Septiembre", factor: 1, detalle: "Mensual" },
    { nombre: "Octubre", factor: 1.5, detalle: "Mensual + 1/2 fidelización" },
    { nombre: "Noviembre", factor: 1, detalle: "Mensual" },
    { nombre: "Diciembre", factor: 2, detalle: "Mensual + paga completa" }
];

const FACTORES_PRORRATEADAS = MESES.map(function () { return 1; });
const FACTORES_NO_PRORRATEADAS = MESES.map(function (m) { return m.factor; });

let tablaIRPF = { tramos: [] };
let cacheRows = [];

function mostrarPantalla(origen, destino) {
    origen.classList.add("oculto");
    destino.classList.remove("oculto");
}

function formatoEuros(valor) {
    return valor.toLocaleString("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 0 });
}

function formatoPorcentaje(valor) {
    const signo = valor > 0 ? "+" : "";
    return signo + valor.toFixed(2) + "%";
}

function clamp(valor, min, max) {
    return Math.max(min, Math.min(max, valor));
}

function numeroSeguro(valor, min, max) {
    const n = Number(valor);
    if (!Number.isFinite(n)) return min;
    if (typeof max === "number") return Math.max(min, Math.min(max, n));
    return Math.max(min, n);
}

function cuotaDesdeTramos(base, tramos) {
    if (!Array.isArray(tramos) || tramos.length === 0 || base <= 0) return 0;

    let baseRestante = base;
    let anteriorHasta = 0;
    let cuota = 0;

    for (let i = 0; i < tramos.length && baseRestante > 0; i += 1) {
        const tramo = tramos[i];
        const techo = tramo.hasta == null ? Infinity : Number(tramo.hasta);
        const tipo = Number(tramo.tipo) / 100;
        const ancho = Math.max(0, Math.min(baseRestante, techo - anteriorHasta));

        cuota += ancho * tipo;
        baseRestante -= ancho;
        anteriorHasta = techo;
    }

    return cuota;
}

function calcularReduccionesPersonalesYEconomicas() {
    let reducciones = 5550;

    if (situacionFamiliar.value === "conyuge_sin_rentas") reducciones += 3400;

    const hijos = numeroSeguro(numHijos.value, 0, 10);
    const menores3 = numeroSeguro(hijosMenor3.value, 0, hijos);
    const ascend = numeroSeguro(ascendientes.value, 0, 10);

    const minimosHijos = [2400, 2700, 4000, 4500];
    for (let i = 0; i < hijos; i += 1) {
        reducciones += i < minimosHijos.length ? minimosHijos[i] : 4500;
    }

    reducciones += menores3 * 2800;
    reducciones += ascend * 1150;

    if (discapacidad.value === "33") reducciones += 3000;
    if (discapacidad.value === "65") reducciones += 9000;
    if (movilidadReducida.checked) reducciones += 3000;

    reducciones += numeroSeguro(pensionCompensatoria.value, 0);
    reducciones += numeroSeguro(anualidadesAlimentos.value, 0);
    reducciones += numeroSeguro(otrasReducciones.value, 0);
    reducciones += numeroSeguro(hipotecaPre2011.value, 0, 9040) * 0.15;

    return reducciones;
}

function actualizarTextoHipoteca() {
    valorHipotecaPre2011.textContent = numeroSeguro(hipotecaPre2011.value, 0, 9040).toFixed(0) + " EUR";
}

function tipoRetencionOrientativo(proyeccionBrutaAnual) {
    if (!proyeccionBrutaAnual || proyeccionBrutaAnual <= 0) return 0;

    const reducciones = calcularReduccionesPersonalesYEconomicas();
    const baseSujeta = Math.max(0, proyeccionBrutaAnual - reducciones);
    const cuota = cuotaDesdeTramos(baseSujeta, tablaIRPF.tramos);

    return (cuota / proyeccionBrutaAnual) * 100;
}

function aplicarAnclaAnoAnterior(irpfBase, proyeccionAnual, indiceMes) {
    const brutoAnt = Number(brutoAnterior.value);
    const irpfAnt = Number(irpfAnterior.value);

    const historicoValido =
        Number.isFinite(brutoAnt) && brutoAnt > 0 &&
        Number.isFinite(irpfAnt) && irpfAnt >= 0 && irpfAnt <= 100;

    if (!historicoValido) return irpfBase;

    const diferenciaRelativa = Math.abs(proyeccionAnual - brutoAnt) / brutoAnt;
    const compatibilidad = clamp(1 - diferenciaRelativa, 0, 1);
    const pesoTemporal = clamp((6 - indiceMes) / 6, 0, 1);
    const pesoFinal = 0.45 * pesoTemporal * (0.5 + 0.5 * compatibilidad);

    return (irpfBase * (1 - pesoFinal)) + (irpfAnt * pesoFinal);
}

function sumaHasta(arr, idx) {
    let total = 0;
    for (let i = 0; i <= idx; i += 1) total += arr[i];
    return total;
}

async function cargarTablaPorDefecto() {
    try {
        const resp = await fetch("data/tablas_irpf_2025.json", { cache: "no-store" });
        const data = await resp.json();
        if (!data || !Array.isArray(data.tramos) || data.tramos.length === 0) throw new Error("tabla vacía");
        tablaIRPF = data;
        tablaEstado.textContent = "Tabla activa: referencia 2025";
    } catch (error) {
        tablaIRPF = {
            tramos: [
                { hasta: 12450, tipo: 19 },
                { hasta: 20200, tipo: 24 },
                { hasta: 35200, tipo: 30 },
                { hasta: 60000, tipo: 37 },
                { hasta: 300000, tipo: 45 },
                { hasta: null, tipo: 47 }
            ]
        };
        tablaEstado.textContent = "Tabla activa: fallback local";
    }
}

function renderMeses() {
    const filas = [];
    for (let i = 0; i < MESES.length; i += 1) {
        filas.push(
            "<tr>" +
            "<td data-label='Mes'>" + MESES[i].nombre + "</td>" +
            "<td data-label='Detalle paga'>" + MESES[i].detalle + "</td>" +
            "<td data-label='Importe bruto (EUR)'><input type='number' min='0' step='0.01' data-mes='" + i + "' class='input-mes' placeholder='0'></td>" +
            "<td data-label='% IRPF orientativo' id='irpfMes" + i + "' class='valor-estimacion'>-</td>" +
            "<td data-label='IRPF nómina (%)'><input type='number' min='0' max='100' step='0.01' data-mes='" + i + "' class='input-irpf-nomina' placeholder='0'></td>" +
            "<td data-label='Diferencia (p.p.)' id='difMes" + i + "' class='valor-diferencia'>-</td>" +
            "<td data-label='Estado' id='estadoMes" + i + "'>Sin dato</td>" +
            "</tr>"
        );
    }
    tablaMesesBody.innerHTML = filas.join("");

    document.querySelectorAll(".input-mes, .input-irpf-nomina").forEach(function (input) {
        input.addEventListener("input", actualizarCalculoEnTabla);
    });
}

function obtenerFactores() {
    const elegido = document.querySelector("input[name='tipoPagas']:checked");
    const tipo = elegido ? elegido.value : "prorrateadas";
    return tipo === "prorrateadas" ? FACTORES_PRORRATEADAS : FACTORES_NO_PRORRATEADAS;
}

function leerImportes() {
    const vals = [];
    document.querySelectorAll(".input-mes").forEach(function (input) {
        const v = Number(input.value);
        vals.push(Number.isFinite(v) && v > 0 ? v : null);
    });
    return vals;
}

function leerIrpfNomina() {
    const vals = [];
    document.querySelectorAll(".input-irpf-nomina").forEach(function (input) {
        const v = Number(input.value);
        vals.push(Number.isFinite(v) && v >= 0 && v <= 100 ? v : null);
    });
    return vals;
}

function calcularBase(entradas, factores) {
    let sumaImportes = 0;
    let sumaFactores = 0;
    for (let i = 0; i < entradas.length; i += 1) {
        if (entradas[i] != null) {
            sumaImportes += entradas[i];
            sumaFactores += factores[i];
        }
    }
    if (sumaFactores === 0) return null;
    return sumaImportes / sumaFactores;
}

function construirFilasCalculo() {
    const entradas = leerImportes();
    const irpfNomina = leerIrpfNomina();
    const factores = obtenerFactores();
    const base = calcularBase(entradas, factores);
    const totalFactorAnual = factores.reduce(function (a, b) { return a + b; }, 0);

    const rows = [];
    let acumulado = 0;

    for (let i = 0; i < 12; i += 1) {
        const real = entradas[i] != null;
        const brutoMes = real ? entradas[i] : (base == null ? null : base * factores[i]);

        if (brutoMes != null) acumulado += brutoMes;

        const factorHastaMes = sumaHasta(factores, i);
        const proyeccionAnual = brutoMes == null ? null : (acumulado / factorHastaMes) * totalFactorAnual;
        let irpfOrientativo = proyeccionAnual == null ? null : tipoRetencionOrientativo(proyeccionAnual);
        if (irpfOrientativo != null) {
            irpfOrientativo = aplicarAnclaAnoAnterior(irpfOrientativo, proyeccionAnual, i);
        }
        const variacion = i === 0 || irpfOrientativo == null || rows[i - 1].irpfOrientativo == null
            ? 0
            : irpfOrientativo - rows[i - 1].irpfOrientativo;

        rows.push({
            mes: MESES[i].nombre,
            brutoMes,
            acumulado: brutoMes == null ? null : acumulado,
            proyeccionAnual,
            irpfOrientativo,
            irpfNomina: irpfNomina[i],
            variacion,
            estado: real ? "Real" : (base == null ? "Sin dato" : "Proyectado")
        });
    }

    return rows;
}

function actualizarCalculoEnTabla() {
    cacheRows = construirFilasCalculo();

    let mesesConDato = 0;
    let totalCobrado = 0;
    let sumaIrpfOrientativo = 0;

    for (let i = 0; i < cacheRows.length; i += 1) {
        const row = cacheRows[i];
        const celdaIrpf = document.getElementById("irpfMes" + i);
        const celdaDif = document.getElementById("difMes" + i);
        const celdaEstado = document.getElementById("estadoMes" + i);

        celdaIrpf.textContent = row.irpfOrientativo == null ? "-" : row.irpfOrientativo.toFixed(2) + "%";
        if (row.irpfNomina != null && row.irpfOrientativo != null) {
            const dif = row.irpfNomina - row.irpfOrientativo;
            celdaDif.textContent = (dif > 0 ? "+" : "") + dif.toFixed(2);
        } else {
            celdaDif.textContent = "-";
        }
        celdaEstado.textContent = row.estado;

        if (row.estado === "Real") {
            mesesConDato += 1;
            totalCobrado += row.brutoMes || 0;
            sumaIrpfOrientativo += row.irpfOrientativo || 0;
        }
    }

    totalCobradoEl.textContent = formatoEuros(totalCobrado);
    irpfOrientativoMedioEl.textContent = mesesConDato > 0
        ? (sumaIrpfOrientativo / mesesConDato).toFixed(2) + "%"
        : "-";

    botonDatos.disabled = mesesConDato === 0;
}

function pintarResumen() {
    tablaBody.innerHTML = cacheRows.map(function (r) {
        return "<tr>" +
            "<td data-label='Mes'>" + r.mes + "</td>" +
            "<td data-label='Bruto mes'>" + (r.brutoMes == null ? "-" : formatoEuros(r.brutoMes)) + "</td>" +
            "<td data-label='Acumulado'>" + (r.acumulado == null ? "-" : formatoEuros(r.acumulado)) + "</td>" +
            "<td data-label='Proyección anual'>" + (r.proyeccionAnual == null ? "-" : formatoEuros(r.proyeccionAnual)) + "</td>" +
            "<td data-label='% IRPF orientativo'>" + (r.irpfOrientativo == null ? "-" : r.irpfOrientativo.toFixed(2) + "%") + "</td>" +
            "<td data-label='Variación'>" + formatoPorcentaje(r.variacion) + "</td>" +
            "<td data-label='Estado'>" + r.estado + "</td>" +
            "</tr>";
    }).join("");

    let ultimoReal = -1;
    for (let i = 0; i < cacheRows.length; i += 1) {
        if (cacheRows[i].estado === "Real") ultimoReal = i;
    }

    const ref = ultimoReal >= 0 ? ultimoReal : 0;
    const actual = cacheRows[ref];
    const sig = cacheRows[Math.min(11, ref + 1)];

    const extraAnterior = (brutoAnterior.value && irpfAnterior.value)
        ? " Referencia año anterior: " + formatoEuros(Number(brutoAnterior.value)) + " y " + Number(irpfAnterior.value).toFixed(2) + "% (ancla opcional aplicada al inicio del año)."
        : "";

    resumenTexto.textContent =
        "Con la trayectoria actual, en " + actual.mes +
        " el tipo medio orientativo es " + (actual.irpfOrientativo == null ? "-" : actual.irpfOrientativo.toFixed(2) + "%") +
        ". Reducciones aplicadas estimadas: " + formatoEuros(calcularReduccionesPersonalesYEconomicas()) + "." + extraAnterior;

    deltaMesSiguiente.classList.remove("sube", "baja", "igual");

    if (ref === 11 || actual.irpfOrientativo == null || sig.irpfOrientativo == null) {
        deltaMesSiguiente.textContent = "No hay mes siguiente con estimación adicional.";
        deltaMesSiguiente.classList.add("igual");
        return;
    }

    const delta = sig.irpfOrientativo - actual.irpfOrientativo;
    if (delta > 0.01) {
        deltaMesSiguiente.textContent = "Para " + sig.mes + " podría subir aprox. " + delta.toFixed(2) + " puntos.";
        deltaMesSiguiente.classList.add("sube");
    } else if (delta < -0.01) {
        deltaMesSiguiente.textContent = "Para " + sig.mes + " podría bajar aprox. " + Math.abs(delta).toFixed(2) + " puntos.";
        deltaMesSiguiente.classList.add("baja");
    } else {
        deltaMesSiguiente.textContent = "Para " + sig.mes + " el tipo medio seria muy parecido.";
        deltaMesSiguiente.classList.add("igual");
    }
}

checkbox.addEventListener("change", function () {
    botonAviso.disabled = !checkbox.checked;
});

botonAviso.addEventListener("click", function () {
    mostrarPantalla(pantallaAviso, pantallaPagas);
});

botonPagasAtras.addEventListener("click", function () {
    mostrarPantalla(pantallaPagas, pantallaAviso);
});

document.querySelectorAll("input[name='tipoPagas']").forEach(function (radio) {
    radio.addEventListener("change", function () {
        botonPagas.disabled = false;
    });
});

[
    situacionFamiliar,
    numHijos,
    hijosMenor3,
    ascendientes,
    discapacidad,
    movilidadReducida,
    pensionCompensatoria,
    anualidadesAlimentos,
    otrasReducciones,
    hipotecaPre2011
].forEach(function (input) {
    input.addEventListener("input", actualizarCalculoEnTabla);
    input.addEventListener("change", actualizarCalculoEnTabla);
});

hipotecaPre2011.addEventListener("input", actualizarTextoHipoteca);

botonPagas.addEventListener("click", function () {
    mostrarPantalla(pantallaPagas, pantallaDatos);
    actualizarCalculoEnTabla();
});

botonDatosAtras.addEventListener("click", function () {
    mostrarPantalla(pantallaDatos, pantallaPagas);
});

tablaFile.addEventListener("change", function (event) {
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = function () {
        try {
            const data = JSON.parse(reader.result);
            if (!data || !Array.isArray(data.tramos) || data.tramos.length === 0) throw new Error("Formato no válido");
            tablaIRPF = data;
            tablaEstado.textContent = "Tabla cargada correctamente";
            actualizarCalculoEnTabla();
        } catch (error) {
            tablaEstado.textContent = "No se pudo cargar la tabla. Se mantiene la actual.";
        }
    };
    reader.readAsText(file);
});

botonDatos.addEventListener("click", function () {
    if (botonDatos.disabled) return;
    pintarResumen();
    mostrarPantalla(pantallaDatos, pantallaResultado);
});

botonResultadoAtras.addEventListener("click", function () {
    mostrarPantalla(pantallaResultado, pantallaDatos);
});

botonReiniciar.addEventListener("click", function () {
    window.location.reload();
});

renderMeses();
actualizarTextoHipoteca();
cargarTablaPorDefecto().then(actualizarCalculoEnTabla);
