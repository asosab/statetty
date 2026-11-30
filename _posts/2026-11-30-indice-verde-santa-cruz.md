---
layout: page
title: "El índice verde de Santa Cruz"
date: 2026-11-30
categories: investigacion, metodologia
comments: true
description: "Método completo del índice verde de Statetty: medición satelital de copas, medición callejera sobre 3.400 panoramas, la escala del índice, la temperatura de superficie por zona y lo que encontramos en los 16 distritos de Santa Cruz."
image: "posts/2026-11-30-indice-verde-santa-cruz-mapa.png"
tags: [statetty, indice verde, metodologia, santa cruz, investigacion, datos abiertos]
published: true
---

![Mapa del índice verde compuesto de Santa Cruz de la Sierra: cada hexágono es una zona de la ciudad coloreada de rojo a verde según su índice](/assets/images/posts/2026-11-30-indice-verde-santa-cruz-mapa.png)

Medimos el verde urbano de Santa Cruz de la Sierra por dos vías que no se parecen: la copa arbórea vista desde el satélite y el verde que un peatón tiene delante. Cruzamos ambas en un índice de 0 a 100 por zona de la ciudad. La medición satelital cubrió los 16 distritos; la callejera analizó 3.443 panoramas en 15 de ellos. El resultado principal: donde el satélite ve mucho verde, la calle no siempre lo confirma — la correlación entre ambas medidas es débil (r = 0,39) y eso, justamente, es lo que hace útil medir las dos. También medimos la temperatura de superficie por zona: la copa enfría (r = −0,74) y cada 10 puntos de copa valen medio grado menos.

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

Ojo con la escala: esto es temperatura de la superficie — lo que siente la planta del pie — y el aire se mueve menos, en el mismo sentido. Los estudios con sensores en calle miden entre 1 y 3,5 °C de aire entre zonas desnudas y zonas arboladas.

Convertido a escenario: si los barrios con menos del 10 % de copa alcanzaran el 30–40 % — el umbral donde el enfriamiento de aire se vuelve sustancial según la literatura — ganarían de 2 a 3 °C de alivio en las horas calientes. Nuestro coeficiente (−0,5 °C por cada +10 %) queda por debajo del de la literatura (−0,9 °C por +10 % en siete ciudades estadounidenses): medimos la mediana anual completa, no solo los días más calurosos, que es cuando el efecto es mayor.

## Limitaciones, dichas de frente

- **Las capturas de Google del centro son de 2014–2015.** Guardamos la fecha de cada panorama y quedan registradas; en zonas de expansión la cobertura es más reciente. Cuando Google renueve, repetimos.
- El píxel de 10 metros diluye copas pequeñas: un palo borracho joven en una plaza puede no pintar.
- La mediana anual favorece lo permanente; cultivos de ciclo corto cuentan menos de lo que un turista vería en febrero.
- En el campo, «copa» incluye cultivo y monte; el índice está pensado para la mancha urbana, aunque medimos todo.
- Un punto cada 100 metros deja huecos en pasajes peatonales y zonas sin calle registrada en OSM.
- La temperatura es de superficie y de día (las escenas pasan ~10:30): lo que el peatón siente de noche queda fuera, aunque la isla de calor nocturna sigue otra física — ahí pesa más el suelo impermeable que la copa.

La ciudad próxima será Lima; la cadena ya corre distrito por distrito y el método es el mismo. Si te dedicas a esto y quieres los datos crudos por celda, escríbenos.

*Fuentes y referencias: Sentinel-2 L2A vía catálogo STAC de Element 84; Landsat 8/9 Collection 2 L2 (banda térmica ST_B10) vía catálogo STAC de Microsoft Planetary Computer; red vial de OpenStreetMap vía Overpass; panoramas de Google Street View; escala GVI según el proyecto Treepedia del MIT Senseable City Lab; referencia de terreno: catastro visual de copas del distrito 11 de García-Paz; relación copa↔temperatura: Ziter et al. 2019 (PNAS) y Schwaab et al. 2021 (Nature Communications).*
