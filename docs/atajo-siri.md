# Atajo de Siri: plazas libres en Vigo

Un atajo de la app **Atajos** del iPhone para preguntarle a Siri cuántas plazas quedan, también en el coche con CarPlay y sin tocar el móvil:

> **Tú:** Oye Siri, plazas en Vigo
> **Siri:** ¿Qué parking? Dime uno o varios, o «favoritos».
> **Tú:** El Areal y Urzáiz
> **Siri:** Parking Areal: 85 plazas libres de 285. Parking Urzáiz: 102 plazas libres de 330.

Sirve con uno («el Areal»), con varios («Areal y Calvario»), con la frase entera («cuántas plazas quedan en el Areal») y con **«favoritos»**, que son los que apuntes en el primer paso. Si no reconoce el nombre, te dice cuáles hay.

El atajo pide los datos directamente al Concello (`datos.vigo.org`), igual que la web: no pasa por nuestro servidor ni guarda nada.

## Cómo crearlo

Hay que montarlo a mano una vez (unos 10 minutos): Apple no deja instalar atajos desde un fichero sin firmar. En la app Atajos, pulsa **+**, ponle de nombre **Plazas en Vigo** (es la frase que dirás a Siri) y añade estas acciones en orden. Cada acción se busca por su nombre en la barra de abajo; entre paréntesis va el nombre en inglés por si tu iPhone está en ese idioma.

1. **Texto** (_Text_): escribe tus favoritos tal cual, por ejemplo `Areal, Urzáiz`.
2. **Establecer variable** (_Set Variable_): nombre `Favoritos`, valor: el _Texto_ de arriba.
3. **Pedir entrada** (_Ask for Input_): tipo **Texto**, pregunta `¿Qué parking? Dime uno o varios, o «favoritos».`
4. **Establecer variable**: nombre `Pregunta`, valor: _Entrada proporcionada_.
5. **Si** (_If_): `Pregunta` **contiene** `favorit`.
   - Dentro del _Si_: **Establecer variable** `Pregunta` con valor `Favoritos`.
   - Borra el _De lo contrario_ (_Otherwise_) que se añade solo, o déjalo vacío.
6. **Diccionario** (_Dictionary_): añade estas 12 entradas de tipo Texto. La clave es el nombre exacto que publica el Concello; el valor, las formas en que lo puedes decir (separadas por `|`, ya prueban las variantes que suele escribir Siri: «Estrella», «América» sin tilde, «la estación»…):

   | Clave                      | Valor                      |
   | -------------------------- | -------------------------- |
   | `Parking Areal`            | `areal`                    |
   | `Parking Calvario`         | `calvario`                 |
   | `Parking CC A Laxe`        | `laxe\|lage\|lache\|la xe` |
   | `Parking Independencia`    | `independencia`            |
   | `Parking Náutico Cíes`     | `n[aá]utico\|c[ií]es`      |
   | `Parking Pintor Colmeiro`  | `colmeiro\|pintor`         |
   | `Parking Policarpo Sanz`   | `policarpo\|sanz`          |
   | `Parking Portugal`         | `portugal`                 |
   | `Parking Praza América`    | `am[eé]rica`               |
   | `Parking Praza da Estrela` | `estrel+a`                 |
   | `Parking Urzáiz`           | `urz[aá]i[zs]`             |
   | `Parking Vialia Interior`  | `vialia\|estaci[oó]n`      |

7. **Establecer variable**: nombre `Nombres`, valor: el _Diccionario_.
8. **Obtener contenido de URL** (_Get Contents of URL_): `https://datos.vigo.org/data/trafico/parkings-ocupacion.json`
9. **Repetir con cada** (_Repeat with Each_) elemento de _Contenido de URL_. Dentro:
   1. **Obtener valor del diccionario** (_Get Dictionary Value_): obtener **valor** para la clave `nombre` en _Elemento de repetición_.
   2. **Obtener valor del diccionario**: obtener **valor** para la clave _Valor del diccionario_ (el resultado del paso anterior) en `Nombres`.
   3. **Si**: _Valor del diccionario_ (el del paso 2) **tiene algún valor**. Dentro:
      1. **Coincidir texto** (_Match Text_): patrón: _Valor del diccionario_ (el del paso 2), en: `Pregunta`. Despliega la acción y deja **Distinguir mayúsculas** desactivado.
      2. **Si**: _Coincidencias_ **tiene algún valor**. Dentro:
         1. **Texto**: `Nombre: N plazas libres de T.`, donde _Nombre_, _N_ y _T_ son _Elemento de repetición_ con la clave `nombre`, `plazaslibres` y `totalplazas` (inserta _Elemento de repetición_, tócalo y elige _Obtener valor de la clave_).
         2. **Añadir a la variable** (_Add to Variable_): `Respuesta`.
10. Después del _Repetir_: **Si** `Respuesta` **tiene algún valor**:
    - **Combinar texto** (_Combine Text_): `Respuesta` con **Espacio**.
    - **Mostrar resultado** (_Show Result_): _Texto combinado_.
    - En _De lo contrario_: **Mostrar resultado** con `No he encontrado ese parking. Puedes decir Areal, Calvario, A Laxe, Independencia, Náutico, Pintor Colmeiro, Policarpo Sanz, Portugal, Praza América, Estrela, Urzáiz o Vialia.`

Con Siri, _Pedir entrada_ te lo pregunta en voz alta y _Mostrar resultado_ te lee la respuesta, así que funciona igual en CarPlay.

## Atajos de una sola frase

Siri no deja pasarle el nombre del parking en la misma frase que abre el atajo: por eso pregunta «¿Qué parking?». Si quieres una frase directa para tus habituales, duplica el atajo (mantén pulsado, _Duplicar_), cambia la acción 3 por un **Texto** con el parking o `favoritos`, y ponle de nombre la frase que dirás, por ejemplo **Plazas en el Areal** o **Plazas en mis favoritos**.

## Limitaciones

- La web esconde las lecturas que el Concello lleva más de dos horas sin actualizar; el atajo no, lee lo último que haya.
- Si el Concello cambia los nombres o añade parkings, hay que tocar el diccionario del paso 6.
- Los favoritos del atajo son los del paso 1: no puede leer los que marcas con la estrella en la web, que solo existen en el navegador.
