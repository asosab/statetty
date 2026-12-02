---
layout: page
title: "Cómo calcula el ACM de Statetty: la metodología completa, con los números encima de la mesa"
date: 2026-11-29 22:00:00
categories: statetty, mapa
comments: true
description: "De dónde sale el valor estimado del ACM: los pools de comparables, la regresión potencial de la tierra, la construcción neta, los escenarios de precio, el nivel de confianza y todo lo que el informe declara y lo que no."
image: "posts/2026-11-29-acm-metodologia.jpg"
tags: [ACM, tasación, metodología, valor de mercado, comparables, regresión]
hashtags: [articulo, acm, tasacion, metodologia]
published: true
---

![Mapa con los comparables de la zona y la portada del informe ACM](/assets/images/posts/2026-11-29-acm-metodologia.jpg)

{% include nl-suscripcion.html %}

Cuando el ACM dice que un monoambiente en Equipetrol vale USD 53.879, ese número no salió de una tabla ni de un promedio a ojo. Es el resultado de una cadena de cálculos que empieza en tu búsqueda y termina en un PDF de seis páginas. Este post abre esa cadena por completo: qué datos usa, qué fórmulas aplica y qué cosas se niega a inventar.

## El sujeto sale de tu búsqueda

El ACM no te pide describir el inmueble dos veces. El tipo de inmueble que elegís en «Características» define al sujeto y acota los comparables; el rango de precio define el «precio pensado» que luego se para frente a la oferta; la zona sale del círculo, el polígono o el texto que escribiste. Si conocés datos que la búsqueda no cubre — m² de construcción, m² de terreno, dormitorios, baños, subtipo — los declarás en el grupo «Análisis de mercado (ACM)».

![El grupo ACM del buscador con los datos del sujeto](/assets/images/posts/2026-11-29-acm-form.jpg)

Cada supuesto que el sistema hace queda anotado. Si la operación (venta o alquiler) no se declaró, se infiere del rango de precio y el informe lo dice: «la operación se infirió del rango de precio, no se declaró en la búsqueda».

## Dos pools: la competencia y los que ya salieron

El corazón del ACM son dos conjuntos de inmuebles, ambos de la misma zona, mismo tipo y misma operación:

**Competencia activa.** Los avisos publicados hoy que cumplen tus filtros, dentro de un máximo de 1,5 km alrededor de las coordenadas del inmueble. Si en ese radio quedan menos de 4 comparables, el ACM no agranda el círculo: busca zonas de la ciudad con el mismo nivel socioeconómico y el mismo valor de m² de terreno, y toma de ahí inmuebles del mismo tipo con tamaños dentro del ±10% del sujeto, empezando por las zonas más cercanas. De ahí salen la mediana de la oferta, los cuartiles y el USD/m² de referencia.

**Retirados.** Los avisos que salieron del mercado en los últimos 24 meses. Con cada uno se calculan los días que estuvo publicado (fecha de desactivación menos fecha de publicación) y la mediana de esos días es el plazo realista de venta o alquiler de la zona. En el ejemplo del video: 77 retirados, mediana 940 días en monoambientes de Equipetrol — un mercado lento, y el informe lo dice.

Separar por operación importa: los pools de venta, alquiler y anticrético nunca se mezclan. En alquiler el «valor estimado» es el canon mensual en USD/mes, no un capital; mezclarlos fue un bug real que corregimos precisamente porque inflaba los números.

## El valor estimado: tres métodos según el tipo

El método de valuación depende de qué es el inmueble.

**Terreno.** Los lotes en oferta de la zona alimentan una regresión potencial ajustada en escala log-log:

> ln(precio) = ln(a) + b · ln(m²)  →  precio(m²) = a · m²ᵇ

La forma potencial captura algo que todo tasador sabe: el USD/m² de la tierra baja a medida que el lote crece. Con el modelo ajustado, el valor del terreno del sujeto es `m²t · uT(m²t)`, donde `uT` es el USD/m² que el modelo predice para ese tamaño. Antes de ajustar, los lotes con residuos fuera de 2,5 desviaciones estándar se descartan — un aviso mal cargado no te mueve la curva.

**Casa.** Tierra y construcción se valúan por separado y se suman:

> V = m²t · uT(m²t) + m²c · uC

`uC` es el USD/m² de construcción *neto*: a cada casa comparable se le descuenta el valor de su terreno (con la misma curva de arriba) y lo que queda se divide por sus m² construidos. El promedio de esos valores es una media recortada — se excluye todo lo que esté a más del 15% de la mediana antes de promediar.

**Construido** (departamentos, oficinas, locales). Acá no hay terreno separable, así que el valor es directo:

> V = m²c · ū

`ū` sale de una regresión potencial precio-m² del pool si hay al menos 4 comparables con m² declarado; si no, de la media recortada del USD/m² del pool.

**Sin m² del sujeto**, la honestidad manda: el estimado es la mediana de precios del pool y la confianza baja a «baja» de entrada.

## Del estimado a los escenarios

El valor `V` se despliega en cuatro precios distintos, porque «cuánto vale» y «a cuánto publicar» son preguntas diferentes:

- **Venta rápida** = 0,70 · V — un 30% por debajo para cerrar en menos tiempo que la mediana de la zona.
- **Precio objetivo** = V — la mediana del mercado, con tiempo de oferta cercano al de la zona.
- **Posicionamiento alto** = 1,08 · V — si el inmueble está por encima del promedio en estado o extras.
- **Cierre realista estimado** = V menos la rebaja típica oferta→cierre, que depende del tipo de inmueble: terrenos −15% (0,85 · V), casas −10% (0,90 · V) y departamentos, tiendas y oficinas −5% (0,95 · V). Los precios publicados son de oferta, no de cierre: la tierra negocia más que la construcción, y el informe lo descuenta de antemano.

Al lado va el **rango sano** `[Q1, Q3]` de la competencia: el intervalo donde está el 50% central de la oferta. Y el precio pensado se ubica en su percentil — en el ejemplo, USD 48.990 queda en el percentil 21 de una oferta cuya mediana es USD 61.000: barato contra la competencia, saldría rápido y probablemente dejaría plata en la mesa.

![Los métodos de valuación, el precio pensado frente a la oferta y los escenarios](/assets/images/posts/2026-11-29-acm-metodologia-p3.png)

## Cuánto confiar: el nivel de confianza

El estimado siempre viaja con su nivel de confianza, calculado así:

- **Alta**: 8 o más comparables con precio en el pool.
- **Media**: entre 4 y 7.
- **Baja**: menos de 4.

Dos situaciones lo degradan un escalón. Si la dispersión es grande — `(Q3 − Q1) / mediana > 0,6` — significa que la zona mezcla productos muy distintos y «alta» baja a «media». Y si los m² del sujeto caen fuera del rango con el que se ajustó la regresión (extrapolación), también baja: la curva deja de ser medida y pasa a ser adivinada, y el informe lo confiesa.

## Y si lo alquilaras

Con el pool de alquileres de la zona se calcula el canon ideal:

> Canon ideal = ū_alquiler · m² del sujeto

con su rango `[Q25, Q75]` de los alquileres comparables. En el monoambiente del ejemplo: USD 158/mes (rango USD 450–2.275, dispersión enorme porque el pool incluye productos distintos — el informe muestra el rango tal cual es).

El **cap rate de la zona** cierra el círculo entre ambos mercados:

> cap rate = (12 · mediana_alquiler) / mediana_venta

## El barrio, con y sin datos

El informe cruza la ubicación con las capas urbanas de Statetty: ruido, índice verde, nivel socioeconómico del manzano, confort climático, líneas de micro a menos de 150 m y distancia a las puntas de ruta (≤ 300 m cuenta como «en la cuadra»). Acá hay una decisión deliberada: **si un índice no tiene dato, no se dibuja en cero**. Ruido y movilidad derivan de las líneas de micro; una zona sin líneas no es una zona silenciosa medida, es una zona sin medición. El informe lo dice — «se estima nivel bajo, verificar en la visita» — en vez de fabricar un defecto que no existe.

También compara la zona con otras de la ciudad de perfil parecido en movilidad y precios (celdas h3 cercanas). Solo entran comparables a menos de 80 km y con USD/m² dentro de rangos razonables; una celda corrupta o demasiado lejos se descarta.

![El mercado del segmento y el barrio frente al resto de la ciudad](/assets/images/posts/2026-11-29-acm-metodologia-p2.png)

## Lo que el ACM no hace

Conviene ser claros, porque un informe que oculta sus límites vale menos que uno que los declara:

- Los precios son **de lista**, nunca de cierre. Por eso existe el descuento por tipo de inmueble (5 al 15%).
- Un aviso retirado **no siempre fue una venta**: pudo ser un cambio de estrategia o una captación perdida. Los días en mercado se leen como absorción presunta.
- No hay historial de precios del mismo aviso, así que no existe todavía la curva precio-tiempo-probabilidad ni el análisis de supervivencia. Está en el plan, documentado, esperando los datos.
- Cada supuesto — operación inferida, tipo deducido del filtro, extrapolación — aparece en los avisos del informe. Nada se estima a escondidas.

## El resultado: un PDF para entregar

Todo esto termina en «🖨️ Imprimir ACM»: seis páginas verticales con el veredicto en portada, el minimapa con sujeto y comparables, el mercado del segmento, los métodos de valuación lado a lado, los escenarios, la tabla de comparables con fotos, el historial de retirados, el neto estimado en mano del vendedor, la lista de verificación para la visita y esta misma metodología resumida. Tu nombre y tu agencia van al pie de cada página.

El ACM automático es función de asesor: necesitás sesión iniciada y tiempo activo. Encendé la casilla «Generar ACM automático» en el buscador, buscá como siempre, y el estudio se arma mientras llegan los resultados.

[Probalo en statetty.com](https://statetty.com)
