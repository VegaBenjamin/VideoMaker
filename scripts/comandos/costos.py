"""Registro de costos por etapa y modelo (contratos §7): marcar, externo, calcular."""
from __future__ import annotations

import argparse
import hashlib
import json
import re
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import vmlib
from vmlib import RAIZ, ahora_iso, aviso, config, escribir_json, info, leer_json, ruta_video

AYUDA = "Registro de costos: marcar etapas, anotar costos externos y calcular tokens y USD por etapa y modelo"

ETAPAS = ["guion", "instrucciones", "audio", "animacion", "unificacion", "revision", "cambios", "entrega", "publicacion"]
SIN_ETAPA = "sin_etapa"


# ----------------------------------------------------------------------------- estado.json
def leer_estado(video: Path) -> dict[str, Any]:
    ruta = video / "estado.json"
    estado = leer_json(ruta) if ruta.is_file() else {}
    estado.setdefault("etapas", [])
    estado.setdefault("externos", [])
    return estado


def a_fecha(txt: str) -> datetime:
    """ISO 8601 (con o sin zona) -> datetime con zona. Sin zona se toma como hora local."""
    f = datetime.fromisoformat(txt.strip().replace("Z", "+00:00"))
    return f.astimezone()


def validar_etapa(nombre: str) -> str:
    if nombre not in ETAPAS:
        raise SystemExit(f"[vm] Etapa desconocida: {nombre!r}. Etapas válidas: {', '.join(ETAPAS)}")
    return nombre


def cmd_marcar(args) -> int:
    video = ruta_video(args.video)
    etapa = validar_etapa(args.etapa)
    estado = leer_estado(video)
    ahora = datetime.now(timezone.utc).isoformat(timespec="milliseconds")
    if args.momento == "inicio":
        for v in estado["etapas"]:
            if v.get("automatica") and not v.get("fin"):
                v["fin"] = ahora
        abierta = [v for v in estado["etapas"] if v["etapa"] == etapa and not v.get("fin")]
        if abierta:
            for v in abierta:
                v["fin"] = ahora
            aviso(f"Se cerró la marca anterior de {etapa} al comenzar la nueva.")
        estado["etapas"].append({"etapa": etapa, "inicio": ahora, "fin": None})
    else:
        abiertas = [v for v in estado["etapas"] if v["etapa"] == etapa and not v.get("fin")]
        if not abiertas:
            raise SystemExit(f"[vm] La etapa {etapa} no tiene un inicio abierto: marca primero `inicio`.")
        abiertas[-1]["fin"] = ahora
        # Lo que sigue a cada cierre tiene dueño: sin esto, el trabajo sin marca queda «sin etapa».
        siguiente = None
        if getattr(args, "animar", False) and etapa == "audio":
            siguiente = "animacion"
        elif etapa == "instrucciones" and (video / "tiempos.json").is_file():
            siguiente = "animacion"   # el plan visual se escribe con la voz ya medida
        elif etapa == "unificacion" and estado.get("versiones"):
            siguiente = "cambios"     # solo se cuenta si después hay otra marca (ver cmd_calcular)
        if siguiente and not any(not v.get("fin") for v in estado["etapas"]):
            estado["etapas"].append({"etapa": siguiente, "inicio": ahora, "fin": None, "automatica": True})
    escribir_json(video / "estado.json", estado)
    info(f"Marca registrada: {etapa} {args.momento} = {ahora}")
    return 0


def cmd_externo(args) -> int:
    video = ruta_video(args.video)
    if args.etapa:
        validar_etapa(args.etapa)
    if args.usd < 0:
        raise SystemExit("[vm] --usd no puede ser negativo.")
    estado = leer_estado(video)
    reg = {"fecha": ahora_iso(), "servicio": args.servicio, "usd": round(args.usd, 6), "detalle": args.detalle or "", "etapa": args.etapa}
    estado["externos"].append(reg)
    escribir_json(video / "estado.json", estado)
    info(f"Costo externo registrado: {args.servicio} US$ {args.usd:.4f}"
         f"{' (' + args.etapa + ')' if args.etapa else ''}")
    return 0


# ----------------------------------------------------------------------------- transcripciones
def carpeta_transcripciones(raiz: Path = RAIZ) -> Path:
    nombre = re.sub(r"[^A-Za-z0-9]", "-", str(raiz))
    return Path.home() / ".claude" / "projects" / nombre


def _sesion_de(arch: Path, carpeta: Path) -> str:
    """Id de la sesión dueña del archivo (los subagentes viven en <sesion>/subagents/)."""
    primero = arch.relative_to(carpeta).parts[0]
    return primero[:-6] if primero.endswith(".jsonl") else primero


def leer_mensajes(carpeta: Path, mencion: str | None = None) -> tuple[list[dict[str, Any]], int]:
    """Mensajes assistant con usage, deduplicados por message.id (gana el de más output_tokens).

    Con `mencion` (nombre de la carpeta del video) solo se cuentan las sesiones, con sus
    subagentes, cuyas transcripciones nombran ese video: así otras sesiones abiertas en el
    proyecto al mismo tiempo no contaminan el costo.
    """
    mejores: dict[str, dict[str, Any]] = {}
    archivos = sorted(carpeta.rglob("*.jsonl"))
    if mencion:
        validas = set()
        for arch in archivos:
            sesion = _sesion_de(arch, carpeta)
            if sesion in validas:
                continue
            try:
                if mencion in arch.read_text(encoding="utf-8", errors="replace"):
                    validas.add(sesion)
            except OSError:
                pass
        archivos = [a for a in archivos if _sesion_de(a, carpeta) in validas]
    for arch in archivos:
        agente = hashlib.sha256(str(arch.relative_to(carpeta)).encode()).hexdigest()[:10]
        de_subagente = "subagents" in arch.parts
        with arch.open(encoding="utf-8", errors="replace") as fh:
            for n, linea in enumerate(fh):
                if '"usage"' not in linea or '"assistant"' not in linea:
                    continue
                try:
                    d = json.loads(linea)
                except ValueError:
                    continue
                msg = d.get("message") or {}
                uso = msg.get("usage")
                if d.get("type") != "assistant" or not uso or not d.get("timestamp"):
                    continue
                modelo = msg.get("model") or "desconocido"
                if modelo.startswith("<"):  # "<synthetic>"
                    continue
                clave = msg.get("id") or d.get("requestId") or f"{arch.name}:{n}"
                c = uso.get("cache_creation") or {}
                c1h = int(c.get("ephemeral_1h_input_tokens") or 0)
                total_c = int(uso.get("cache_creation_input_tokens") or 0)
                # Solo imputar directamente las llamadas que escriben una escena identificable.
                editadas, destinos = set(), set()
                for parte in msg.get("content") or []:
                    if isinstance(parte, dict) and parte.get("name") in ("Edit", "Write", "MultiEdit"):
                        ruta = (parte.get("input") or {}).get("file_path", "").replace("\\", "/")
                        destino = re.search(r"(?:^|/)videos/([^/]+)/", ruta, re.I)
                        destinos.add(destino[1].casefold() if destino else None)
                        escena = re.search(r"(?:^|/)(escena_\d+)\.(?:html|py)$", ruta)
                        if escena:
                            editadas.add(escena[1])
                if mencion and destinos and None not in destinos and mencion.casefold() not in destinos:
                    continue
                reg = {
                    "agente": agente, "escena": next(iter(editadas)) if len(editadas) == len(destinos) == 1 else None,
                    "t": a_fecha(d["timestamp"]), "modelo": modelo,
                    "entrada": int(uso.get("input_tokens") or 0),
                    "salida": int(uso.get("output_tokens") or 0),
                    "cache_5m": max(total_c - c1h, 0), "cache_1h": c1h,
                    "cache_lectura": int(uso.get("cache_read_input_tokens") or 0),
                    "subagente": bool(d.get("isSidechain")) or de_subagente,
                }
                previo = mejores.get(clave)
                if previo is None or reg["salida"] > previo["salida"]:
                    mejores[clave] = reg
    return list(mejores.values()), len(archivos)


# ----------------------------------------------------------------------------- precios
def precio_de(modelo: str, precios: dict[str, Any]) -> dict[str, float] | None:
    tabla = precios["modelos"]
    alias = precios.get("alias", {})
    base = re.sub(r"\[.*?\]$", "", modelo)
    for c in (modelo, base, re.sub(r"-\d{8}$", "", base), alias.get(base), alias.get(base.lower())):
        if c and c in tabla:
            return tabla[c]
    return None


def valorizar(m: dict[str, int], p: dict[str, float]) -> float:
    return (m["entrada"] * p["entrada"] + m["salida"] * p["salida"]
            + m["cache_5m"] * p["cache_escritura_5m"] + m["cache_1h"] * p["cache_escritura_1h"]
            + m["cache_lectura"] * p["cache_lectura"]) / 1_000_000


# ----------------------------------------------------------------------------- cálculo
def asignar(t: datetime, ventanas: list[dict[str, Any]], rango: tuple[datetime, datetime]) -> str | None:
    dentro = [v for v in ventanas if v["ini"] <= t <= v["fin"]]
    if dentro:
        return max(dentro, key=lambda v: v["ini"])["etapa"]  # solape: gana la que empezó más tarde
    if rango[0] <= t <= rango[1]:
        return SIN_ETAPA
    return None


def cmd_calcular(args) -> int:
    video = ruta_video(args.video)
    estado = leer_estado(video)
    precios = config("precios")
    ahora = datetime.now(timezone.utc).astimezone()

    ventanas = []
    for v in estado["etapas"]:
        if v["etapa"] not in ETAPAS:
            aviso(f"estado.json: etapa desconocida {v['etapa']!r}; se ignora.")
            continue
        if not v.get("inicio") or (v["etapa"] == "cambios" and v.get("automatica") and not v.get("fin")):
            continue   # tras la entrega: no se sabe si lo que siga será sobre este video
        ventanas.append({"etapa": v["etapa"], "ini": a_fecha(v["inicio"]),
                         "fin": a_fecha(v["fin"]) if v.get("fin") else ahora, "abierta": not v.get("fin")})
    advertencias: list[str] = []
    for v in ventanas:
        if v["fin"] < v["ini"]:
            advertencias.append(f"Ventana invertida en {v['etapa']} ({v['ini'].isoformat()} > {v['fin'].isoformat()}).")
        if v["abierta"]:
            advertencias.append(f"La etapa {v['etapa']} sigue abierta: se cuenta hasta ahora.")

    if not ventanas and not (args.desde or args.hasta):
        advertencias.append("estado.json no tiene marcas de etapa: no se asignó ningún mensaje. "
                            "Usa `costos marcar` o `--desde/--hasta`.")
    creado = a_fecha(estado["creado"]) if estado.get("creado") else None
    ini_rango = a_fecha(args.desde) if args.desde else (creado or (min(v["ini"] for v in ventanas) if ventanas else ahora))
    fin_rango = a_fecha(args.hasta) if args.hasta else (max(v["fin"] for v in ventanas) if ventanas else ahora)
    if args.desde or args.hasta:  # el rango explícito también recorta las ventanas
        for v in ventanas:
            v["ini"], v["fin"] = max(v["ini"], ini_rango), min(v["fin"], fin_rango)
    rango = (ini_rango, fin_rango)

    carpeta = Path(args.transcripciones) if args.transcripciones else carpeta_transcripciones()
    if not carpeta.is_dir():
        advertencias.append(f"No existe la carpeta de transcripciones {carpeta}: no hay tokens que contar.")
        mensajes, n_arch = [], 0
    else:
        mensajes, n_arch = leer_mensajes(carpeta, None if args.todas_las_sesiones else video.name)

    # agrupa por etapa y modelo
    acum: dict[str, dict[str, dict[str, int]]] = defaultdict(lambda: defaultdict(lambda: defaultdict(int)))
    desglose = defaultdict(float)
    descartados = 0
    entregas = [{"n": v["n"], "t": a_fecha(v["fecha"]), "usd": 0.0} for v in estado.get("versiones", [])]
    for m in mensajes:
        etapa = asignar(m["t"], ventanas, rango)
        if etapa is None:
            descartados += 1
            continue
        precio = precio_de(m["modelo"], precios)
        if precio:
            rol = "subagente" if m["subagente"] else "principal"
            desglose[etapa, rol, m["agente"], m.get("escena") or "compartido"] += valorizar(m, precio)
            entrega = next((v for v in entregas if m["t"] <= v["t"]), None)
            if entrega:
                entrega["usd"] += valorizar(m, precio)
        a = acum[etapa][m["modelo"]]
        a["mensajes"] += 1
        a["mensajes_subagente"] += int(m["subagente"])
        for k in ("entrada", "salida", "cache_5m", "cache_1h", "cache_lectura"):
            a[k] += m[k]

    desconocidos: set[str] = set()
    orden = [e for e in ETAPAS if e in acum or any(v["etapa"] == e for v in ventanas)]
    if SIN_ETAPA in acum:
        orden.append(SIN_ETAPA)
    etapas_out = []
    for e in orden:
        modelos_out, total_e = [], 0.0
        for modelo, a in sorted(acum.get(e, {}).items()):
            p = precio_de(modelo, precios)
            if p is None:
                desconocidos.add(modelo)
                usd = 0.0
            else:
                usd = valorizar(a, p)
            total_e += usd
            modelos_out.append({
                "modelo": modelo, "mensajes": a["mensajes"], "mensajes_de_subagentes": a["mensajes_subagente"],
                "tokens_entrada": a["entrada"], "tokens_salida": a["salida"],
                "tokens_cache_escritura_5m": a["cache_5m"], "tokens_cache_escritura_1h": a["cache_1h"],
                "tokens_cache_lectura": a["cache_lectura"], "usd": round(usd, 4)})
        etapas_out.append({"etapa": e, "usd": round(total_e, 4), "modelos": modelos_out})
    for m in sorted(desconocidos):
        advertencias.append(f"Modelo sin precio en config/precios.json: {m}. El total está incompleto.")
    if descartados:
        advertencias.append(f"{descartados} mensajes quedaron fuera del rango de tiempo del video y no se cuentan.")

    externos = [{"fecha": x.get("fecha"), "servicio": x.get("servicio", "?"), "usd": float(x.get("usd", 0)),
                 "detalle": x.get("detalle", ""), "etapa": x.get("etapa")} for x in estado["externos"]
                 if not (args.desde or args.hasta) or (x.get("fecha") and ini_rango <= a_fecha(x["fecha"]) <= fin_rango)]
    if (args.desde or args.hasta) and any(not x.get("fecha") for x in estado["externos"]):
        advertencias.append("Se excluyeron gastos externos históricos sin fecha del intervalo solicitado.")
    usd_tokens = round(sum(desglose.values()), 4)
    usd_ext = round(sum(x["usd"] for x in externos), 4)
    sin_etapa = next((e["usd"] for e in etapas_out if e["etapa"] == SIN_ETAPA), 0)
    if sin_etapa:
        advertencias.append(f"US$ {sin_etapa:.4f} sin etapa. No se infiere qué trabajo se realizó en esas ventanas.")
    salida = {
        "version": 2,
        "desglose": [{"etapa": e, "rol": rol, "agente": agente, "escena": esc, "usd": round(v, 6)}
                     for (e, rol, agente, esc), v in sorted(desglose.items())],
        "sin_etapa_usd": sin_etapa, "incompleto": bool(desconocidos),
        "por_version": [{"n": v["n"], "fecha": v["t"].isoformat(timespec="seconds"), "usd": round(v["usd"], 4)} for v in entregas],
        "mensajes_contados": len(mensajes) - descartados,
        "video": video.name, "generado": ahora_iso(),
        "rango": {"desde": rango[0].isoformat(), "hasta": rango[1].isoformat()},
        # Solo el nombre de la carpeta: la ruta completa incluye el usuario del equipo y los
        # videos se versionan.
        "transcripciones": {"carpeta": "~/.claude/projects/<proyecto>", "archivos": n_arch,
                            "mensajes_unicos": len(mensajes)},
        "etapas": etapas_out, "externos": externos,
        "tokens_usd": usd_tokens, "externos_usd": usd_ext, "total_usd": round(usd_tokens + usd_ext, 4),
        "advertencias": advertencias,
    }
    nombre = "costos_intervalo" if args.desde or args.hasta else "costos"
    escribir_json(video / f"{nombre}.json", salida)
    (video / f"{nombre}.md").write_text(markdown(salida), encoding="utf-8")
    for a in advertencias:
        aviso(a)
    info(f"Costos{' (INCOMPLETO: hay modelos sin precio)' if desconocidos else ''}: tokens US$ {usd_tokens:.2f} + "
         f"externos US$ {usd_ext:.2f} = US$ {usd_tokens + usd_ext:.2f} "
         f"-> {video / (nombre + '.json')}")
    return 0


# ----------------------------------------------------------------------------- markdown
def n(x: int) -> str:
    return f"{x:,}".replace(",", ".")


def markdown(c: dict[str, Any]) -> str:
    L = [f"# Costos de {c['video']}", "",
         f"Generado: {c['generado']}. Rango considerado: {c['rango']['desde']} a {c['rango']['hasta']}.",
         f"Transcripciones: {c['transcripciones']['mensajes_unicos']} mensajes únicos en "
         f"{c['transcripciones']['archivos']} archivos (incluye subagentes).", "",
         "## Tokens por etapa y modelo", "",
         "| Etapa | Modelo | Mensajes | Entrada | Salida | Caché esc. 5 min | Caché esc. 1 h | Caché lectura | USD |",
         "|---|---|---:|---:|---:|---:|---:|---:|---:|"]
    for e in c["etapas"]:
        if not e["modelos"]:
            L.append(f"| {e['etapa']} | (sin mensajes) | 0 | 0 | 0 | 0 | 0 | 0 | 0,0000 |")
        for m in e["modelos"]:
            L.append(f"| {e['etapa']} | {m['modelo']} | {m['mensajes']} | {n(m['tokens_entrada'])} | "
                     f"{n(m['tokens_salida'])} | {n(m['tokens_cache_escritura_5m'])} | "
                     f"{n(m['tokens_cache_escritura_1h'])} | {n(m['tokens_cache_lectura'])} | "
                     f"{m['usd']:.4f} |")
    L += ["", "## Subtotal por etapa", "", "| Etapa | USD |", "|---|---:|"]
    L += [f"| {e['etapa']} | {e['usd']:.4f} |" for e in c["etapas"]]
    if c.get("por_version"):
        L += ["", "## Costo de cada versión (tokens desde la anterior)", "", "| Versión | USD |", "|---|---:|"]
        L += [f"| {v['n']} | {v['usd']:.4f} |" for v in c["por_version"]]
    L += ["", "## Costos externos", ""]
    if c["externos"]:
        L += ["| Servicio | Etapa | Detalle | USD |", "|---|---|---|---:|"]
        L += [f"| {x['servicio']} | {x['etapa'] or '-'} | {x['detalle'] or '-'} | {x['usd']:.4f} |" for x in c["externos"]]
    else:
        L.append("Ninguno registrado.")
    L += ["", "## Total", "",
          f"- Tokens de Claude: US$ {c['tokens_usd']:.4f}",
          f"- Servicios externos: US$ {c['externos_usd']:.4f}",
          f"- **Total{' (incompleto)' if c.get('incompleto') else ''}: US$ {c['total_usd']:.4f}**", ""]
    L += ["", f"Mensajes contabilizados: {c['mensajes_contados']}. El desglose por agente está en el JSON.",
          "Se atribuyen a una escena solo mensajes con escritura directa en un único archivo de escena. "
          "El resto cuenta como compartido. Los importes son estimaciones según los precios locales."]
    if c["advertencias"]:
        L += ["## Advertencias", ""] + [f"- {a}" for a in c["advertencias"]] + [""]
    return "\n".join(L)


# ----------------------------------------------------------------------------- principal
def main(argv: list[str]) -> int:
    ap = argparse.ArgumentParser(prog="costos", description=AYUDA)
    sub = ap.add_subparsers(dest="sub", required=True)

    m = sub.add_parser("marcar", help="registra el inicio o el fin de una etapa en estado.json")
    m.add_argument("video")
    m.add_argument("etapa", help="una de: " + ", ".join(ETAPAS))
    m.add_argument("momento", choices=["inicio", "fin"])
    m.add_argument("--animar", action="store_true", help="al cerrar audio, abre animación hasta la próxima etapa")
    m.set_defaults(f=cmd_marcar)

    x = sub.add_parser("externo", help="anota un costo externo (voz, API, etc.)")
    x.add_argument("video")
    x.add_argument("--servicio", required=True)
    x.add_argument("--usd", type=float, required=True)
    x.add_argument("--detalle", default="")
    x.add_argument("--etapa", default=None)
    x.set_defaults(f=cmd_externo)

    c = sub.add_parser("calcular", help="lee las transcripciones y escribe costos.json y costos.md")
    c.add_argument("video")
    c.add_argument("--desde", help="ISO 8601: inicio del rango (por defecto: creación o primera marca)")
    c.add_argument("--hasta", help="ISO 8601: fin del rango (por defecto: última marca)")
    c.add_argument("--transcripciones", help="carpeta de transcripciones (por defecto ~/.claude/projects/<proyecto>)")
    c.add_argument("--todas-las-sesiones", action="store_true",
                   help="cuenta todas las sesiones del proyecto, no solo las que nombran este video")
    c.set_defaults(f=cmd_calcular)

    args = ap.parse_args(argv)
    return args.f(args)
