---
layout: page
title: "El índice verde de Santa Cruz"
date: 2026-11-30
categories: investigacion, metodologia
comments: true
description: "Método completo del índice verde de Statetty: medición satelital de copas, medición callejera sobre 3.400 panoramas, la escala del índice, la temperatura de superficie y del aire por zona y lo que encontramos en los 16 distritos de Santa Cruz."
image: "posts/2026-11-30-indice-verde-santa-cruz-mapa.jpg"
tags: [statetty, indice verde, metodologia, santa cruz, investigacion, datos abiertos]
hashtags: [articulo, conPodcast, indiceVerde, datos, santaCruz]
published: true
---

![El mapa de Statetty con la malla del índice verde activa sobre Santa Cruz de la Sierra: cada hexágono es una zona coloreada de rojo a verde según su índice, con anillos marcando el verde de calle](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-mapa.jpg)

¿Sin tiempo para leer? Este estudio también es el capítulo 22 de [Statetty Podcast](https://open.spotify.com/episode/0iS9xbjEwx9cPR7xdZwDgi) — sale al aire el miércoles 2 de diciembre a las 6 de la mañana:

<iframe style="border-radius:8px" src="https://open.spotify.com/embed/episode/0iS9xbjEwx9cPR7xdZwDgi?utm_source=generator" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Podcast: El índice verde de Santa Cruz"></iframe>

{% include nl-suscripcion.html %}

Medimos el verde urbano de Santa Cruz de la Sierra por dos vías que no se parecen: la copa arbórea vista desde el satélite y el verde que un peatón tiene delante. Cruzamos ambas en un índice de 0 a 100 por zona de la ciudad. La medición satelital cubrió los 16 distritos; la callejera analizó 3.443 panoramas en 15 de ellos. El resultado principal: donde el satélite ve mucho verde, la calle no siempre lo confirma — la correlación entre ambas medidas es débil (r = 0,39) y eso, justamente, es lo que hace útil medir las dos. También medimos la temperatura por zona, del suelo y del aire: la copa enfría la superficie (r = −0,74, cada 10 puntos de copa valen medio grado menos) y el aire medido en las estaciones de tierra confirma la dirección con medio grado entre los extremos.

## Dos verdes que no son el mismo

Un árbol dentro del patio de una casa pinta en el satélite. Para quien camina por la vereda, ese árbol no existe. Esa diferencia es el corazón de este trabajo, y no es una idea nuestra: el único levantamiento previo de copas de esta ciudad — el de García-Paz sobre el distrito central — encontró que **el 88 % de la cubierta arbórea estaba en espacio privado**. Si el verde de Santa Cruz vive detrás de las rejas, un índice honesto tiene que mirar desde arriba y desde abajo.

Por eso el índice verde lleva dos números siempre visibles por separado:

- **Copa (%)**: fracción del terreno cubierta por vegetación densa, vista desde arriba.
- **Verde en calle (0–100)**: fracción de lo que ve un peatón que es vegetación, la métrica que el MIT publicó como *Green View Index*.

## Medición satelital

Tomamos imágenes Sentinel-2 de 10 metros por píxel, públicas, de los últimos doce meses. Descartadas las nubes, quedaron seis escenas casi limpias. Para cada píxel calculamos el NDVI — el índice de vegetación clásico — y nos quedamos con la **mediana del año**, no con una foto de un día: lo que sobrevive doce meses es vegetación de verdad, no un potrero reverdecido.

El corte que decide «esto cuenta como copa» se calibró contra terreno real. García-Paz midió el distrito 11 contando copas a ojo: 13,2 %. Barrimos el umbral hasta que nuestro número quedó cerca: con 0,45 nos da 15,3 %. Queda un poco por encima, y está bien que quede así — el NDVI cuenta también vegetación densa no arbórea, mientras que el píxel de 10 metros se pierde las copas chicas. Los dos sesgos se compensan.

La ciudad quedó dividida en 529 zonas hexagonales de unas 74 hectáreas cada una. Cada zona guarda su porcentaje de copa.

## Medición callejera

Aquí el trabajo fue de hormiga. Descargamos la red vial completa de OpenStreetMap y sembramos un punto cada 100 metros de calle, con tope de nueve puntos por zona para que los cruces densos no pesen más que las avenidas largas. Por cada punto buscamos el panorama de Street View más cercano registrando su fecha, lo abrimos en un navegador, miramos en cuatro direcciones y en cada encuadre medimos qué parte de la imagen es vegetación (máscara de color, ignorando los botones y tarjetas de la interfaz de Google). Las imágenes se procesan en memoria y se descartan — no guardamos fotos, solo números.

Un detalle que nos costó horas: Google no sirve Street View a navegadores sin ventana. El levantamiento corre en un Chrome real con pantalla virtual, más lento pero funcional.

En total: **3.443 panoramas únicos** — puntos vecinos a menudo resuelven a la misma captura y se cuentan una sola vez — en 15 de los 16 distritos. El distrito 15, Montero Hoyos, no tiene cobertura de Street View ni buscando a 500 metros a la redonda; ahí el índice vive solo del satélite.

## La escala y el índice compuesto

La medida cruda de calle llega como mucho a 27,5 en toda la ciudad. Nadie llega a 100: la escala GVI teórica tiene un techo práctico alrededor de 30 — Singapur, la ciudad más verde medida así, marca 29,3. Si mezcláramos los números crudos, la calle aportaría una décima parte de lo que aporta la copa y el peatón desaparecería del índice.

Por eso normalizamos con un techo absoluto: **30 puntos de verde en calle equivalen a 100**. Elegimos un límite universal, no un percentil local, para poder comparar con otras ciudades y repetir la medición dentro de cinco años con la misma vara.

El índice de cada zona combina las fuentes disponibles:

```
índice = 55 % copa + 45 % verde en calle
```

(Cuando entre el censo de árboles — la tercera fuente prevista — la fórmula pasa a 50 % copa, 40 % calle y 10 % densidad arbórea. En las zonas sin cobertura de calle la copa manda sola.)

## Lo que encontramos

![Comparación por zonas: a la izquierda la copa vista desde el satélite, a la derecha el verde que ve el peatón, en la misma escala de color](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-capas.png)

El centro denso marca alrededor de 15 % de copa y apenas 24–26 puntos de calle en la escala común. La periferia sube en ambas medidas, pero no parejo. Visto por distrito, el contraste es todavía más claro:

![Barras por distrito comparando la copa satelital con el verde en calle: los distritos rurales tienen mucha copa y poca calle](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-distritos.png)

Los distritos 13, 14 y 15 tienen copas de 85 a 88 % — son rurales, ahí la fracción vegetal real es casi total — pero sus calles casi no tienen panoramas. Y donde los tienen, el verde peatonal queda por debajo de lo que promete el satélite.

El gráfico que resume todo es este: cada punto es una zona con las dos medidas.

![Dispersión de las 358 zonas con ambas medidas: copa en el eje horizontal, verde en calle en el vertical; en rojo las zonas con mucha copa y calle desnuda](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-scatter.png)

La correlación es r = 0,39: existe, pero es débil. Las zonas rojas son las interesantes — 81 zonas con copa superior al 30 % donde la calle marca menos de 8 puntos. Concentradas en el casco histórico y barrios cerrados, son el verde privado hecho mapa: patios internos, jardines detrás del muro, clubes. El satélite los contabiliza; el peatón nunca los ve.

## La copa también enfría — medido

El mismo ejercicio se puede hacer con calor. La banda térmica de Landsat 8 y 9 mide la temperatura de la superficie a 30 metros por píxel: veinte escenas de los últimos catorce meses, mediana por píxel, una temperatura de superficie por zona, el mismo riguroso filtro de nubes. Con eso pudimos medir directamente cuánto cambia el calor con la copa en esta ciudad:

![Dispersión de las 532 zonas: a más copa, menos temperatura de superficie; cada 10 puntos de copa baja medio grado](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-temperatura.png)

La correlación entre copa y temperatura es **r = −0,74** — casi el doble de fuerte que la de copa y verde en calle. Donde hay más árboles el suelo está más frío, y la relación es casi lineal:

- Cada **+10 % de copa equivale a −0,5 °C** de superficie, en promedio.
- El cuartil más desnudo de la ciudad (copa < 26 %) registra **35,6 °C** de mediana anual; el más arbolado (copa > 71 %), **32,3 °C**. Tres grados y medio separan a los barrios.
- Las zonas más calientes llegan a **38,6 °C** con menos del 15 % de copa; las más frescas bajan de **30 °C** con más del 65 %.

Ojo con la escala: esto es temperatura de la superficie — lo que siente la planta del pie — y el aire se mueve menos, en el mismo sentido. Los estudios con sensores en calle miden entre 1 y 3,5 °C de aire entre zonas desnudas y zonas arboladas. Y el aire ya podemos medirlo nosotros también.

Santa Cruz tiene dos estaciones meteorológicas con series largas y abiertas: El Trompillo, al sur, y Viru Viru, al norte. Con sus normales 1991-2020 corregimos el sesgo de la rejilla climática de la NASA — celdas de unos 55 km, demasiado gruesas para una ciudad — y la aterrizamos a puntos de unos 2 km por zona. Es otra vara para la misma pregunta, esta vez para el aire que respira el peatón.

El resultado confirma la dirección con números más bajos. El cuartil más desnudo promedia **25,0 °C** de media anual del aire; el más arbolado, **24,6 °C**: medio grado entre extremos, mucho menos que los 3,3 °C del suelo. La correlación copa↔aire queda en **r = −0,59** y la pendiente en **−0,07 °C por cada +10 % de copa**. Y la máxima de tarde en verano, de diciembre a febrero, no se mueve: **31,1 a 31,3 °C** en los cuatro cuartiles.

Dos salvedades honestas. Una: con dos estaciones flanqueando la ciudad y una rejilla base de 55 km, el campo de aire queda suave — el rango total dentro de Santa Cruz es de 1,4 °C — así que sirve para corregir el nivel de las normales y confirmar la dirección, no para resolver la isla de calor barrio a barrio. La otra: nuestras normales promedian treinta años con noches y días frescos incluidos, mientras que el 1–3,5 °C de la literatura se mide en las horas calientes. El efecto real del aire en la hora mala queda entre los dos números.

Convertido a escenario: si los barrios con menos del 10 % de copa alcanzaran el 30–40 % — el umbral donde el enfriamiento de aire se vuelve sustancial según la literatura — ganarían de 2 a 3 °C de alivio en las horas calientes. Nuestro coeficiente (−0,5 °C por cada +10 %) queda por debajo del de la literatura (−0,9 °C por +10 % en siete ciudades estadounidenses): medimos la mediana anual completa, no solo los días más calurosos, que es cuando el efecto es mayor.

## Santa Cruz contra el mundo

La vara que usamos para la calle es la misma idea que el proyecto Treepedia del MIT aplicó a 34 ciudades del mundo. El podio de esa tabla: Tampa marca 36,1; Breda y Singapur empatan en 29,3; Oslo llega a 28,8; Sídney y Vancouver a 25,9. Y en la cola: París 8,8, Quito 10,8, São Paulo 11,7.

Santa Cruz registra **7,8 de mediana** en verde de calle: la parte baja de la tabla, por debajo incluso de París, ciudad famosa por su cemento. Y sin embargo su mejor zona toca 27,5 — el nivel de Sídney y Vancouver. La ciudad no es un promedio plano; es un abismo entre barrios. Salvedad honesta: no es la misma máquina ni las mismas fotos que las del MIT, pero la brecha entre ciudades es más ancha que la diferencia entre métodos.

Sudamérica ya tiene su propia radiografía: un estudio publicado en 2024 midió la copa urbana de 888 ciudades del continente con imágenes de alta resolución. Promedio: alrededor de 20 %, con extremos de 0,76 a 69,5 %. Solo 357 ciudades — la mitad de la población — superan ese 20 %. La mediana de copa de Santa Cruz ronda el 32 %, por encima del promedio continental.

¿Y Lima? La capital menos verde de Sudamérica: 2,76 m² de áreas verdes por habitante contra los 9 que recomienda la OMS, con un déficit de 4.710 hectáreas y casi tres millones y medio de árboles que le faltan. De sus 43 distritos solo tres cumplen el estándar. Por eso es la próxima ciudad de la cadena.

El arbolado, además, es negocio medible. En Portland, los árboles de vereda sumaron 8.870 dólares al precio de venta de las casas y les recortaron días de espera para venderse. En Perth, un solo árbol de hoja ancha en la acera valió 16.889 dólares australianos. En Sídney, un árbol a 10–20 metros del lote sube el precio unos 30.000 dólares — aunque pegado a la casa lo baja hasta 70.000. La prima promedio documentada ronda el 7 % del valor del inmueble.

Ese idioma es el que el sector habló esta semana en su propia casa: el 26 de noviembre, en el 5to Congreso de Desarrollos e Inversiones Inmobiliarias en el Hotel Marriott, el ingeniero forestal Juan Emilio Bragado (Fundación ACUDE y Urbanizadora 360) presentó «Ciudades que respiran» — el arbolado como infraestructura que sube plusvalía y baja el consumo de aire acondicionado en torno a 30 %, no como decoración. El índice verde convierte ese argumento en número medible: zona por zona, proyecto por proyecto.

Los urbanistas lo venían pidiendo hace años. Cecil Konijnendijk, el investigador más citado en bosques urbanos, lo resumió en la regla 3-30-300: cada casa debería poder ver 3 árboles, vivir en un barrio con 30 % de copa y tener un parque a menos de 300 metros. Su frase de cabecera: «los árboles son tan importantes como la vivienda, las calles o los negocios». Un análisis en *Nature Communications* sobre 2,5 millones de edificios en ocho ciudades mostró que casi todos incumplen el «30» — solo Singapur y Seattle pasan el umbral en más de un quinto de sus edificios. Y un estudio de Barcelona sobre 93 ciudades europeas estimó que alcanzar el 30 % de copa evitaría 2.644 muertes por calor cada verano: el 40 % de las atribuibles a la isla de calor.

Santa Cruz ahora tiene su propia vara, con datos propios, en las tres medidas que importan: copa, calle y calor.

## Limitaciones, dichas de frente

- **Las capturas de Google del centro son de 2014–2015.** Guardamos la fecha de cada panorama y quedan registradas; en zonas de expansión la cobertura es más reciente. Cuando Google renueve, repetimos.
- El píxel de 10 metros diluye copas pequeñas: un palo borracho joven en una plaza puede no pintar.
- La mediana anual favorece lo permanente; cultivos de ciclo corto cuentan menos de lo que un turista vería en febrero.
- En el campo, «copa» incluye cultivo y monte; el índice está pensado para la mancha urbana, aunque medimos todo.
- Un punto cada 100 metros deja huecos en pasajes peatonales y zonas sin calle registrada en OSM.
- La temperatura es de superficie y de día (las escenas pasan ~10:30): lo que el peatón siente de noche queda fuera, aunque la isla de calor nocturna sigue otra física — ahí pesa más el suelo impermeable que la copa.

La ciudad próxima será Lima; la cadena ya corre distrito por distrito y el método es el mismo. Si te dedicas a esto y quieres los datos crudos por celda, escríbenos.

*Fuentes y referencias: Sentinel-2 L2A vía catálogo STAC de Element 84; Landsat 8/9 Collection 2 L2 (banda térmica ST_B10) vía catálogo STAC de Microsoft Planetary Computer; red vial de OpenStreetMap vía Overpass; panoramas de Google Street View; ranking GVI del proyecto Treepedia del MIT Senseable City Lab; copa urbana de 888 ciudades sudamericanas (ISPRS Journal of Photogrammetry and Remote Sensing, 2024); áreas verdes de Lima: INEI y La República (2026); valor inmobiliario del arbolado: Donovan & Butry 2010 (Portland), Pandit et al. 2013 (Perth), UTS 2026 (Sídney); regla 3-30-300: Konijnendijk (Journal of Forestry Research 2022) y Nature Communications 2024; mortalidad evitable con 30 % de copa: estudio de 93 ciudades europeas (Barcelona); referencia de terreno: catastro visual de copas del distrito 11 de García-Paz; relación copa↔temperatura: Ziter et al. 2019 (PNAS) y Schwaab et al. 2021 (Nature Communications); normales del aire 1991-2020: estaciones El Trompillo (WMO 85245) y Viru Viru (85244) vía Meteostat, con corrección de sesgo IDW sobre la serie diaria de NASA POWER; charla «Ciudades que respiran», Juan Emilio Bragado, 5to Congreso de Desarrollos e Inversiones Inmobiliarias, Santa Cruz, 26-nov-2026.*
