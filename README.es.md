[English](README.md) · [한국어](README.ko.md) · [简体中文](README.zh-CN.md) · [日本語](README.ja.md) · **Español** · [Русский](README.ru.md)

# ftl-dev

Escribe plantillas y scripts de Apache FreeMarker en VS Code y en editores basados en CodeOSS. Desde la llamada a una macro o función puedes saltar a su definición en otro archivo y consultar qué parámetros acepta y qué devuelve.

[Sitio del proyecto](https://devnathan.github.io/ftl-dev/) · [Probar en el navegador](https://devnathan.github.io/ftl-dev/playground.html) · [Historial de cambios](extension/CHANGELOG.md)

## Instalación

- **VS Code** — Busca [ftl-dev (freemarker)](https://marketplace.visualstudio.com/items?itemName=nathan-0910.ftl-dev-freemarker) en la vista Extensiones. Su identificador es `nathan-0910.ftl-dev-freemarker`.
- **Editores CodeOSS con Open VSX** — Busca `nathan-0910.ftl-dev` en [Open VSX](https://open-vsx.org/extension/nathan-0910/ftl-dev).
- **Instalación manual** — Descarga el VSIX de tu editor desde [GitHub Releases](https://github.com/DevNathan/ftl-dev/releases) y selecciona **Install from VSIX…**.
- **Vim y Neovim** — Usa [ftl-dev.vim](https://github.com/DevNathan/ftl-dev.vim).

## Funciones principales

- **Ir a la definición en otro archivo** — Pulsa `F12` sobre la llamada a una macro o función. ftl-dev sigue las rutas literales de `#include`, incluso cuando la definición está en un archivo que la plantilla padre ha incluido antes.
- **Leer la documentación desde la llamada** — Pasa el puntero sobre el nombre de una macro o función para leer su ftldoc. Sobre la ruta de un `#import` o `#include` verás la descripción `@file` del archivo de destino.
- **Editar bloques FTL** — El editor completa directivas y funciones integradas, muestra pistas de parámetros y cierra etiquetas automáticamente. También señala los bloques mal emparejados mientras escribes.
- **Leer y refactorizar código** — El resaltado de sintaxis distingue el FTL dentro de HTML y el SQL dentro de bloques de captura de FTL. Puedes buscar las referencias a un símbolo o cambiar su nombre en todo el archivo actual.

[Buscar la definición de `lib.helper()` desde `main.ftl`](https://devnathan.github.io/ftl-dev/playground.html?file=navigation%2Fmain.ftl)

## Habilidades para agentes de programación

Instala desde el directorio del proyecto la habilidad que necesites para que tu agente escriba FTL compatible con tu versión de FreeMarker o aproveche la documentación existente. Ambas habilidades están escritas en inglés.

### [Escritura de FTL](skills/ftl-writing/SKILL.md)

Orienta al agente sobre la sintaxis estándar y las prácticas recomendadas de FreeMarker. Por ejemplo, usa `#include` para renderizar un fragmento e importa con `#import` las bibliotecas de funciones en la propia plantilla que las llama.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftl-writing
```

### [ftldoc](skills/ftldoc/SKILL.md)

Ayuda al agente a leer y escribir comentarios FTL con un formato uniforme al estilo de Javadoc. Al pasar el puntero, ftl-dev muestra las descripciones de etiquetas como `@param` y `@return`. Al introducir argumentos, muestra la documentación del parámetro correspondiente.

```sh
npx skills add https://github.com/DevNathan/ftl-dev --skill ftldoc
```

## Desarrollo

[Configuración local y comprobaciones manuales](docs/development.md) · [Índice de documentación](docs/index.md) · [Arquitectura de la extensión](ARCHITECTURE.md)

## Licencia

[Apache-2.0](LICENSE). Consulta [NOTICE](NOTICE).

<sub>Los agentes de IA se encargan de todo el desarrollo y mantenimiento del proyecto.</sub>
