# Protocolo Fácil 0.4.1

Aplicación de escritorio para redactar, distribuir e imprimir escrituras sobre el papel de protocolo costarricense. Para Windows y para Mac. **Todo local: no usa internet, no sube nada a ningún servidor.**

---

## Instalación

### Mac

Elegí el archivo según tu equipo (menú Apple → Acerca de esta Mac):

- `...-mac-x64...` para Mac con procesador **Intel**.
- `...-mac-arm64...` para Mac con **Apple Silicon** (M1 en adelante).

**Con el .tar.gz (lo más confiable):** abrí la Terminal y pegá

```sh
cd ~/Downloads
tar -xzf ProtocoloFacil-0.4.1-mac-x64.tar.gz
xattr -dr com.apple.quarantine "Protocolo Facil.app"
rm -rf "/Applications/Protocolo Facil.app"
mv "Protocolo Facil.app" /Applications/
open "/Applications/Protocolo Facil.app"
```

**Con el .dmg:** doble clic y arrastrá la aplicación sobre Aplicaciones. Abrila con clic secundario → Abrir → Abrir, sólo la primera vez.

### Windows

Descomprimí `ProtocoloFacil-0.4.1-win-x64.zip` en una carpeta permanente (por ejemplo `C:\Programas\ProtocoloFacil`) y ejecutá `Protocolo Facil.exe`. Es portátil: no requiere instalación ni permisos de administrador. Podés crear un acceso directo con clic secundario → Enviar a → Escritorio.

SmartScreen va a advertir en la primera apertura: **Más información → Ejecutar de todas formas**.

### Sin instalar

`dist/ProtocoloFacil-0.4.1.html` es la aplicación entera en un archivo que abre con doble clic en cualquier navegador. **Guarda en el navegador, no en archivos**: sirve para probarla, no para uso diario.

---

## Dónde quedan tus datos

| Sistema | Carpeta |
|---|---|
| Windows | `%APPDATA%\Protocolo Facil\` |
| Mac | `~/Library/Application Support/Protocolo Facil/` |

```
datos.json           libros, escrituras, plantillas y perfil
instantaneas.json    copias previas a cada operación irreversible
respaldos/           copias fechadas, nunca sobrescritas (las 200 últimas)
```

Llegás ahí desde **Archivo → Abrir la carpeta de datos**. Reinstalar o actualizar no toca esa carpeta. La escritura es atómica: un corte de energía no deja un archivo a medias.

Aun así, **el respaldo que importa es el que está fuera de la máquina.** Archivo → Respaldar y guardá el JSON donde conservás los respaldos del despacho.

---

## Qué hace

**Libros y tomos.** Nombre, número de tomo, cantidad de folios, razones de apertura y cierre guardadas en el libro. Los libros se crean, se editan y se eliminan; al eliminar uno se avisa cuántas escrituras se van con él y queda copia recuperable. El último libro no se puede eliminar.

**Escrituras.** Número, fecha, hora, acto, otorgantes, estado, notas internas y texto. Posición inicial por folio, cara y renglón, con propuesta del siguiente renglón libre del tomo.

**Distribución por folios.** El texto se reparte entre frente y vuelto recalculando el ancho útil de cada cara. Vista con zoom, impresión por rango de caras o filtrada por frente/vuelto, y guardado en PDF con el tamaño exacto del papel.

**Piezas notariales.** Razón de apertura del tomo, razón de cierre, razón de testimonio (distingue el primero de los ulteriores) y razón de entrelineados y testaduras. Las razones concuerdan con el trato que registres en Herramientas («El suscrito / Notario Público» o «La suscrita / Notaria Pública») y escriben cédula y carné en letras.

**Marcado notarial.** Escribí `«así»` lo entrelineado y `[[así]]` lo testado; el botón correspondiente arma la razón final.

**Mapa de folios.** Ocupación de todo el tomo, con los choques de renglón señalados. La impresión se bloquea si dos escrituras comparten renglones.

**Conversión a letras.** Enteros hasta doce cifras, ordinales, importes con céntimos en colones, dólares y euros, fechas y horas en la forma de la comparecencia, y cédulas o carnés con sus guiones.

**Índice de trabajo.** En pantalla y en CSV, con posiciones inicial y final calculadas. No es la presentación oficial del índice notarial.

**Honorarios y timbres.** Estimación por tramos con tabla **editable**. Los valores iniciales son una base de trabajo marcada «verificar vigencia».

**Calibración.** Ancho, alto, renglones, separación, fuente y tamaño; márgenes y desplazamientos X/Y independientes para cada cara; hojas de prueba con guías que no se imprimen en las escrituras.

---

## Primera impresión

1. En **Configurar impresión**, ingresá las medidas reales de tu papel y la cantidad de renglones. Medí del renglón uno al once y dividí entre diez para obtener la separación.
2. Guardá el perfil.
3. Imprimí una prueba de frente y otra de vuelto **en papel común**.
4. En el diálogo: tamaño de papel exacto, escala **100 %**, sin ajuste automático al área imprimible, sin encabezados ni pies.
5. Compará con el papel real. X positivo mueve a la derecha; Y positivo mueve hacia abajo.

**No uses papel de protocolo hasta completar este paso.** Esta entrega no se probó en una impresora física.

---

## Atajos

| Atajo | Acción |
|---|---|
| `Ctrl/Cmd + N` | Nueva escritura |
| `Ctrl/Cmd + S` | Guardar |
| `Ctrl/Cmd + B` | Respaldar en un archivo |
| `Ctrl/Cmd + P` | Imprimir |
| `Ctrl/Cmd + Shift + P` | Guardar como PDF |

---

## Importar un machotero propio

**Plantillas → Importar plantillas** lee un archivo `.json` con esta forma y
agrega lo que no esté ya, comparando por nombre:

```json
[
  { "name": "Poderes — Poder especial judicial", "text": "Número…" },
  { "name": "Bienes Inmuebles — Compraventa", "text": "Ante mí…" }
]
```

Antes de agregar nada se guarda una instantánea, de modo que la importación
se puede deshacer desde **Restaurar**.

Para convertir una carpeta de formularios en HTML —por ejemplo la de Tirant—
a ese formato:

```sh
python3 -I herramientas/importar-tirant.py ~/Dropbox/tirant-formularios plantillas-tirant.json
```

Recorre el árbol completo, descarta el marcado, descodifica las entidades,
normaliza los espacios duros, omite los índices de menos de doscientos
caracteres y los duplicados exactos, y antepone a cada nombre su carpeta
temática para que queden agrupados en el desplegable. Solo usa la biblioteca
estándar de Python 3.

> **Los machoteros licenciados no se versionan.** Los formularios de Tirant y
> de servicios equivalentes son contenido de pago: quedan en la máquina del
> notario y el programa los importa en tiempo de ejecución. El `.gitignore`
> excluye `plantillas-*.json` para que no se suban por descuido.

---

## Código y construcción

```
app/                 interfaz compartida por la aplicación y la versión web
  engine.js            núcleo de cálculo (sin navegador)
  notarial.js          razones, mapa de folios, índice, honorarios y timbres
  store.js             persistencia: archivos en la aplicación, navegador en la web
  ui.js                controlador de la interfaz
  index.html           estructura de las pantallas
  style.css            apariencia
escritorio/          aplicación Electron
  src/main.js          proceso principal: archivos, menú, impresión, PDF
  src/preload.js       puente aislado con la interfaz
  mac/                 instalador de macOS y su LEEME
  herramientas/        preparación, iconos y empaquetado
pruebas/             313 comprobaciones automáticas
herramientas/        generador de la versión de un solo archivo
construir-aplicacion.sh   aplicación e instaladores
construir-web.sh          versión de un solo archivo
```

```sh
bash construir-aplicacion.sh        # aplicación e instaladores
bash construir-aplicacion.sh mac    # sólo Mac
bash construir-web.sh               # versión de un solo archivo

node pruebas/engine.test.cjs
node pruebas/notarial.test.cjs
node pruebas/store.test.cjs
node pruebas/paginacion.test.cjs
node pruebas/navegador.cjs "$PWD/dist/ProtocoloFacil-0.4.1.html"
node pruebas/aplicacion.cjs
```

Para construir hacen falta Node y npm; además wine para el instalador `.exe` de Windows desde Linux, rcodesign para la firma ad-hoc de Mac y xorriso para los `.dmg`. Para **usar** la aplicación no hace falta nada de eso.

---

## Alcance

Las razones y los modelos son estructuras de trabajo parametrizables, no fórmulas verificadas para un caso concreto. Las tarifas son editables y el programa no afirma que cifra alguna esté vigente. El índice CSV no es la presentación oficial del índice notarial. El estado «Firmada» es una anotación manual, no una firma electrónica.

No se implementaron: sincronización web, licencias, servicios remotos, firma digital, importación de SQLite, versiones históricas de escrituras, editor enriquecido ni generación completa de testimonios sobre papel de seguridad.

Ningún paquete lleva firma de editor: no hay certificado de firma de código para Windows ni firma Developer ID con certificación de Apple. SmartScreen y Gatekeeper advierten en la primera apertura.
