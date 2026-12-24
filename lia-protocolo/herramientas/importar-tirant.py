#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Convierte la carpeta de formularios de Tirant en plantillas de LIA Protocolo.

Uso:
    python3 -I importar-tirant.py ~/Dropbox/tirant-formularios plantillas-tirant.json

Recorre el árbol, extrae el texto de cada archivo .html y escribe un JSON con
la forma que el programa espera: [{"name": ..., "text": ...}, ...].
El nombre de cada plantilla lleva por delante la carpeta temática, de modo que
en el desplegable aparezcan agrupadas.

No usa bibliotecas externas: solo la biblioteca estándar de Python 3.
El archivo resultante se carga desde Plantillas -> Importar plantillas.
"""

import sys
import json
import re
import unicodedata
from html.parser import HTMLParser
from pathlib import Path

SALTAR = {"script", "style", "head", "meta", "link", "title"}
BLOQUE = {"p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4", "h5", "h6", "table", "section"}


class Extractor(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.partes = []
        self.omitir = 0

    def handle_starttag(self, tag, attrs):
        if tag in SALTAR:
            self.omitir += 1
        elif tag in BLOQUE:
            self.partes.append("\n")

    def handle_endtag(self, tag):
        if tag in SALTAR and self.omitir:
            self.omitir -= 1
        elif tag in BLOQUE:
            self.partes.append("\n")

    def handle_data(self, data):
        if not self.omitir:
            self.partes.append(data)

    def texto(self):
        bruto = "".join(self.partes)
        bruto = unicodedata.normalize("NFC", bruto)
        bruto = bruto.replace("\u00a0", " ").replace("\u200b", "")
        lineas = [re.sub(r"[ \t]+", " ", l).strip() for l in bruto.split("\n")]
        salida, vacias = [], 0
        for l in lineas:
            if l:
                salida.append(l)
                vacias = 0
            else:
                vacias += 1
                if vacias == 1 and salida:
                    salida.append("")
        return "\n".join(salida).strip()


def titulo(texto, respaldo):
    for linea in texto.split("\n"):
        linea = linea.strip(" .:;-—")
        if len(linea) >= 8:
            return linea[:110]
    return respaldo


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    raiz = Path(sys.argv[1]).expanduser().resolve()
    destino = Path(sys.argv[2]).expanduser()
    if not raiz.is_dir():
        print("No existe la carpeta: %s" % raiz)
        return 1

    plantillas, vistos, saltados = [], set(), 0
    archivos = sorted(raiz.rglob("*.html")) + sorted(raiz.rglob("*.htm"))
    for ruta in archivos:
        try:
            crudo = ruta.read_text(encoding="utf-8", errors="replace")
        except OSError:
            saltados += 1
            continue
        ex = Extractor()
        try:
            ex.feed(crudo)
        except Exception:
            saltados += 1
            continue
        texto = ex.texto()
        if len(texto) < 200:          # descarta índices y páginas vacías
            saltados += 1
            continue
        huella = hash(texto)
        if huella in vistos:          # descarta duplicados exactos
            saltados += 1
            continue
        vistos.add(huella)
        rel = ruta.relative_to(raiz)
        carpeta = rel.parts[0] if len(rel.parts) > 1 else "General"
        plantillas.append({
            "name": "%s — %s" % (carpeta, titulo(texto, ruta.stem)),
            "text": texto,
        })

    destino.write_text(
        json.dumps(plantillas, ensure_ascii=False, indent=1),
        encoding="utf-8",
    )
    print("Archivos leídos:      %d" % len(archivos))
    print("Plantillas escritas:  %d" % len(plantillas))
    print("Descartados:          %d  (vacíos, índices o repetidos)" % saltados)
    print("Salida:               %s  (%.1f MB)"
          % (destino, destino.stat().st_size / 1048576))
    print()
    print("En LIA Protocolo: Plantillas -> Importar plantillas -> elegir ese archivo.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
