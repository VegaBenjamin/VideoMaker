// Prueba mínima de VMMundo modular (sin navegador): node motor/pruebas/prueba_mundo.js
const assert = require("assert");
const fs = require("fs");
const vm = require("vm");

function entorno() {
  const cuadros = [];
  const W = { console, VM: { escena: { id: "escena_02", inicio: 5 } },
    VMUtileria: { crear: (o) => ({ V: {}, THREE: {}, opciones: o, alCuadro: (f) => cuadros.push(f) }) } };
  W.window = W;
  vm.runInNewContext(fs.readFileSync(__dirname + "/../vm-mundo.js", "utf8"), W);
  return { W, cuadros };
}

// 1) mundo modular, en desorden: pieza y ampliar ANTES de definir
{
  const { W, cuadros } = entorno();
  const log = [];
  W.VMMundo.pieza("tu", () => ({ quien: "tu" }));
  W.VMMundo.ampliar({ cambios: { escena_01: { luz: 1 } }, animar: () => log.push("a2") });
  W.VMMundo.definir({ nombre: "m", inicial: { luz: 0, hora: "03:00" }, orden: ["escena_01", "escena_02"],
    piezas: { calle: () => {} }, animar: () => log.push("a1") });
  W.VMMundo.ampliar({ cambios: { escena_02: { hora: "04:00" } } });
  const M = W.VMMundo.montar({ piezas: ["calle", "tu"] });
  assert.strictEqual(M.tu.quien, "tu");
  assert.strictEqual(M.calle, true);
  assert.strictEqual(M.estado.luz, 1);
  assert.strictEqual(M.estadoFinal.hora, "04:00");
  assert.strictEqual(M.inicio, 5);
  cuadros.forEach((f) => f(0));
  assert.deepStrictEqual(log, ["a2", "a1"]); // animar encadenados en orden de carga
  assert.throws(() => W.VMMundo.montar({ piezas: ["ella"] }), /«ella»[\s\S]*mundo\/ella\.js/);
}
// 2) compatibilidad: definir con todo junto
{
  const { W } = entorno();
  W.VMMundo.definir({ piezas: { a: () => 1, b: (U, M) => M.usar("a") + 1 } });
  const M = W.VMMundo.montar();
  assert.strictEqual(M.b, 2);
}
console.log("prueba_mundo: ok");
