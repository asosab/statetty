---
layout: page
title: "Índice verde: cuánta sombra tiene cada zona de Santa Cruz"
date: 2026-11-27
categories: novedades, producto
comments: true
description: "Nueva capa en el mapa: el índice verde muestra cuánta sombra tiene cada zona de Santa Cruz de la Sierra, medida desde satélite y desde la calle. La ficha de cada inmueble también muestra el verde de su zona."
image: "posts/2026-11-27-indice-verde.png"
tags: [statetty, mapa, indice verde, arboles, santa cruz]
hashtags: [novedad, mapa, indiceVerde, capas]
published: true
---

![Santa Cruz vista desde el índice verde: en verde la vegetación que el satélite distingue, en oscuro la mancha urbana sin copa](/assets/images/posts/2026-11-27-indice-verde.png)

{% include nl-suscripcion.html %}

La imagen de arriba es Santa Cruz de la Sierra entera, contada por árboles. La hicimos nosotros, con imágenes de satélite públicas, y ya está convertida en dos capas del mapa: en el menú 🗂️ **Capas** (abajo a la izquierda) hay ahora dos opciones verdes, **«Verde satélite»** y **«Verde en calle»**.

La primera pinta cada zona de rojo a verde según la copa que se ve desde arriba. La segunda dibuja un anillo coloreado encima con el verde que se ve a pie de calle. Pasa el cursor sobre cualquier hexágono y ves los dos números por separado — porque miden cosas distintas y a veces cuentan historias opuestas.

En la ficha de cada inmueble también aparece, debajo del bloque de clima y ruido: «Verde de la zona» con la copa satelital, el verde de calle y una comparación frente al resto de la ciudad. Y en **Buscar Inmuebles** hay un bloque nuevo, «Índice verde», donde puedes exigir un mínimo de cada uno con dos deslizantes.

## Cómo se mide

El índice ya corre con dos fuentes:

- **Verde satélite:** el porcentaje de copa que distingue el satélite Sentinel-2 sobre cada hexágono de ~700 m de ancho. Combinamos seis fotos del último año, casi sin nubes, y nos quedamos con la vegetación que aguanta todo el año — así el pasto de una semana de lluvias no infla el número.
- **Verde en calle:** recorrimos la red vial de la ciudad punto por punto, abriendo cada vista de 360° de Google, y medimos qué fracción de lo que ve un peatón es vegetación. Analizamos más de 3.400 panoramas en 15 de los 16 distritos; cada imagen se procesa al vuelo y se descarta — solo queda el número. Es la misma métrica que el MIT publicó como *Green View Index*.

Calibramos el satélite contra un dato medido a pie: un estudio del plan Pdeus contó la copa del distrito central (el que va de la plaza al segundo anillo) y obtuvo 13,2 %. Nuestro satélite marca 15,3 % para ese mismo distrito — lo bastante cerca para arrancar, y sabemos por dónde se desvía.

## Por qué dos números y cómo se combinan

La copa vista desde arriba y el verde que se siente caminando no son lo mismo. En el centro de Santa Cruz pasa al revés de lo que uno esperaría: el satélite marca 15 % de copa, pero desde la vereda el verde apenas llega a 7 de cada 100 puntos. La explicación es que buena parte de esa copa está en patios internos — árboles que sombrean la casa, no la calle. Lo mismo ocurre en los distritos rurales, donde la copa abunda pero el peatón no la ve.

Combinar los dos en un solo número tiene una trampa: ninguna ciudad del mundo supera por mucho el 30 en verde de calle — Singapur, el ejemplo de manual de ciudad jardín, ronda 29 — mientras la copa satelital sí llega a 90. Si promediáramos los valores en crudo, la experiencia del peatón pesaría casi nada. Por eso el verde de calle se lee en su propia escala: un 30 de calle equivale a 100 puntos. Con eso, el índice compuesto mezcla 55 % copa satelital y 45 % verde peatonal (guardamos un cupo para el censo de árboles cuando arranque).

De todas formas, el compuesto nunca te esconde las partes: en el mapa, en la ficha y en los filtros siempre ves los dos números por separado.

## Lo que falta

Dos cosas. El distrito de Montero Hoyos no tiene vistas de 360° disponibles — ahí el índice queda solo con satélite hasta que exista cobertura. Y falta la tercera fuente: un censo colaborativo donde ustedes mismos podrán registrar árboles, que va a afinar el índice manzana a manzana.

El levantamiento de calle ya cubrió 15 distritos trabajando desde la plaza hacia afuera, y los datos de calle son de capturas de Google de hace años en algunas zonas — donde el verde creció desde entonces, el índice va a quedar conservador hasta que se renueven las vistas.

Si una zona te marca un verde que no calza con la realidad, contanos por WhatsApp — la retroalimentación de la calle es justamente lo que vamos a usar para afinar el índice.
