---
layout: page
title: "El índice verde de Lima: lo que la calle ve y el satélite no"
date: 2026-12-14
categories: investigacion, metodologia
comments: true
description: "Medimos el verde visible desde la calle en los 50 distritos de Lima y Callao con 14.581 panoramas de Street View: la mediana quedó en 0,89, la pobreza distrital correlaciona a −0,756 con el verde visible y el precio de departamentos responde a la zona, no a la cuadra. Datos abiertos en Zenodo."
image: "posts/2026-12-14-indice-verde-lima-mapa.png"
tags: [statetty, indice verde, metodologia, lima, peru, investigacion, datos abiertos]
hashtags: [articulo, conPodcast, indiceVerde, datos, lima]
published: true
---

![Mapa del GVI medio por celda H3 en Lima Metropolitana y Callao: los hexágonos verdes se concentran en San Isidro, Miraflores y La Molina mientras la periferia queda en morado oscuro](/assets/images/posts/2026-12-14-indice-verde-lima-mapa.png)

¿Sin tiempo para leer? Este estudio también es el capítulo 25 de [Statetty Podcast](https://open.spotify.com/episode/1FGD5iQOnzK4aacxDImiyP), que sale al aire este miércoles; suscríbete al newsletter aquí abajo y lo escuchas apenas salga:

<iframe style="border-radius:8px" src="https://open.spotify.com/embed/episode/1FGD5iQOnzK4aacxDImiyP?utm_source=generator" width="100%" height="152" frameborder="0" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture" loading="lazy" title="Podcast: El índice verde de Lima"></iframe>

{% include nl-suscripcion.html %}

Lima tiene menos verde visible de lo que uno imagina mirando la ciudad desde arriba. Lo medimos desde la calle, panorama por panorama, y la mediana quedó en 0,89: en al menos la mitad de las capturas urbanas, la vegetación ocupa menos del 1 % de lo que se ve al mirar en cuatro direcciones. Es el porcentaje calculado sobre 14.581 panoramas únicos de Google Street View, repartidos por los 50 distritos de Lima Metropolitana y el Callao.

## Qué medimos exactamente

Primero sembramos la red vial de OpenStreetMap con 15.751 puntos, uno cada 150 metros. Luego buscamos el panorama de Street View más cercano a cada punto. Obtuvimos 15.304 observaciones válidas punto-panorama y, después de quitar repeticiones de una misma captura, quedaron 14.581 panoramas únicos. En cada uno medimos los cuatro rumbos: norte, este, sur y oeste.

El indicador se llama GVI, Green View Index. En simple: qué fracción de la imagen visible desde la calle es vegetación. No cuenta parques escondidos detrás de un muro ni jardines privados que el satélite sí alcanza a ver. La validación automática fue preliminar y la máscara se queda corta en escenas muy verdes, así que conviene leer los números como un orden territorial, no como una verdad milimétrica.

Esas lecturas se agregaron en celdas hexagonales H3 y después por distrito. El promedio urbano por celda fue 1,76 puntos y la mediana 1,31. San Isidro llega a 6,30. La ciudad verde existe, pero está muy concentrada.

## El satélite y la calle no cuentan lo mismo

Aquí está el hallazgo que más nos importa. El satélite puede pintar vegetación donde el peatón no ve casi nada.

Chaclacayo y Cieneguilla son los dos casos más limpios. En el compuesto satelital tienen 5,81 % y 9,29 % de vegetación densa, que no equivale a copa arbórea, y más de 22 % de píxeles con fracción vegetal alta. Sin embargo, su GVI queda en 0,00 y 0,26. La explicación no es misteriosa: el satélite mezcla cultivos, maleza, juncos, patios, laderas y remanentes rurales. La cámara de calle mira otra cosa. Registra lo que acompaña a una vereda, una avenida o una carretera.

Esta diferencia cambia el diagnóstico. Al cruzar pobreza distrital con las tres medidas, la correlación fue más fuerte para GVI que para la fracción de cobertura vegetal satelital (FVC) y que para la vegetación densa. El test de Steiger respalda esa jerarquía bajo independencia estadística, aunque los distritos vecinos se parecen demasiado entre sí para tratarlos como observaciones perfectamente independientes. La lectura honesta: el orden GVI, FVC y vegetación densa es consistente en los datos, no una ley cerrada.

La literatura internacional venía apuntando en la misma dirección. En Guangzhou, el verde a nivel de ojo se vinculó con el bienestar con más claridad que el NDVI; en Seúl predijo mejor el tiempo de caminata que la proximidad a parques.[^2] Para una ciudad como Lima, donde gran parte del verde visible tiene que ser regado y mantenido, esa diferencia pesa todavía más.

## La desigualdad tiene número

La correlación entre pobreza distrital y GVI fue r = −0,756 en los 50 distritos. Dicho sin abreviatura estadística: a mayor pobreza distrital, menos verde visible desde la calle.[^3] Con FVC la correlación fue −0,599; con vegetación densa satelital, −0,434. Controlando por distancia a la costa quedó en −0,722 y controlando por elevación en −0,732.

El resultado no depende de un par de distritos extremos. Quitando San Isidro y Miraflores queda en −0,739; quitando también Ventanilla y Mi Perú, en −0,742. Con tres distritos retirados de cada extremo ronda −0,710, y usando solo panoramas de 2022 a 2026 sale −0,758.

![Dispersión de los 50 distritos de Lima y Callao: a mayor pobreza distrital, menor GVI; San Isidro en un extremo y los distritos periurbanos del cono norte en el otro](/assets/images/posts/2026-12-14-indice-verde-lima-scatter.png)

Los extremos ayudan a ponerle cara al coeficiente. San Isidro tiene pobreza cercana a 0,1 %, GVI de 6,30 y mediana publicada de departamentos en US$ 2.806 por metro cuadrado. San Juan de Lurigancho registra pobreza de 17,7 %, GVI de 1,57 y mediana de US$ 1.393. No estamos diciendo que el árbol cause el precio ni que la pobreza explique cada calle. Estamos mostrando una geometría urbana que se repite con demasiada fuerza como para ignorarla.

## Entonces, ¿el verde sube el precio?

Sí aparece una relación, pero hay que leerla fino. En los 28 distritos con al menos 50 avisos de departamentos, la correlación entre precio publicado por metro cuadrado y GVI fue r = 0,402. La señal existe. El problema está en la escala.

Cuando miramos los avisos uno por uno con un modelo multinivel, el 16,8 % de la variación del precio queda entre distritos y el 83,2 % dentro de ellos. El verde de la celda H3 donde está el aviso no muestra una prima intradistrital detectable. En términos llanos: el verde funciona como "marca de zona", no como un plus automático de una cuadra específica.

Esto importa para tasaciones. Un departamento dentro de San Isidro puede beneficiarse del paquete completo del distrito: parqueos, mantenimiento, veredas, comercio, seguridad percibida y arbolado. Pero no tenemos evidencia para decir que una cuadra con algo más de GVI valga X por ciento más que otra del mismo distrito. La literatura internacional sí encontró capitalización de árboles de calle y cobertura arbórea en Perth y Minnesota.[^4] Nuestro resultado es compatible con esa dirección, pero no mide una prima causal ni el valor del suelo.

![Dispersión del precio publicado por metro cuadrado frente a GVI y fracción de cobertura vegetal en los distritos con mercado líquido](/assets/images/posts/2026-12-14-indice-verde-lima-precio.png)

Para el comprador, la enseñanza práctica es clara. El verde visible es una amenidad real porque está donde uno camina y busca sombra. Lo que no sirve es vender "zona verde" con una captura satelital bonita. Hay que mirar la calle.

## En Lima cada árbol es una decisión de agua

Lima y Callao suman más de 11 millones de personas sobre un desierto costero donde llueve alrededor de 9 mm al año.[^5] La garúa humedece el aire, pero no riega un árbol. Por eso cada ficus, cada jacarandá y cada franja de pasto implica una decisión material: sacar agua de una red, de un pozo, de un canal o de un camión.

El contraste con Santa Cruz de la Sierra es brutal. Allá llueve más de 1.200 mm anuales y la vegetación puede sobrevivir largos tramos del año sin que nadie pague un riego. En el estudio anterior medimos esa ciudad con el mismo sistema general.[^6] Incluso recortando solo su casco urbano, el GVI medio de Santa Cruz es 4,3 veces el de Lima y la vegetación satelital media es 7,4 veces la limeña. Es otra máquina urbana.

En Lima el agua convierte al verde en política pública. La tarifa doméstica base de SEDAPAL empieza en S/2,20 por metro cúbico de agua, antes de saneamiento e IGV; el tramo por encima de 50 m³ llega a S/7,32 y la categoría estatal que pagan las municipalidades cuesta S/5,80.[^7] En zonas periurbanas sin red, SUNASS midió un precio medio de cisterna de S/10 por metro cúbico, con casos de S/15 a S/25 en verano o zonas altas.[^8] Regar en un cerro sin red compite con el agua de beber, cocinar y bañarse.

Por eso una meta municipal de arborización sin presupuesto de riego es papel. Si un municipio quiere usar este mapa como diagnóstico, la primera pregunta no es cuántos árboles caben. Es quién pagará su agua durante los primeros cinco años, de qué fuente saldrá y qué especie puede sobrevivir ahí. El verde bien mantenido es inversión urbana. El verde plantado para la foto y abandonado en marzo es gasto seco.

## Qué puede hacer un asesor con esto

Nosotros lo usaríamos así. Antes de valorar un departamento, revisa la capa de verde visible y compara el entorno inmediato con el distrito completo. Si el aviso promete un entorno arbolado, camina la cuadra o mira el panorama. Pregunta quién mantiene las áreas comunes y de dónde sale el agua. En una ciudad húmeda esa pregunta suena exagerada. En Lima no.

Y si trabajas con desarrolladores o municipalidades, el GVI sirve como radiografía de servicio público. No reemplaza los metros cuadrados de área verde por habitante ni los inventarios de árboles. Los complementa con una pregunta incómoda y útil: ¿qué verde puede usar de verdad la persona que va por la calle?

Hay un uso que todavía no aparece en los avisos: este índice también sirve para la ciudad que se está construyendo. Cuando acompañas a un cliente en preventa o asesoras a un desarrollador, la pregunta correcta cambia de forma: de cuántos metros de área verde promete el plano a cuánto de ese verde será visible y caminable desde la vereda dentro de diez años. La sombra de calle es refrigeración. Menos sol directo sobre fachadas y aceras significa viviendas que gastan menos energía en enfriarse y barrios donde caminar de día sigue siendo posible. La literatura lo respalda también desde la salud: el verde a nivel de ojo se asocia con mejor bienestar y con más minutos de caminata que la cercanía a un parque medida en el plano.[^2]

Asesorar con este mapa en la mano cambia la conversación con clientes y con desarrolladores. Al cliente le explicas qué entorno va a acompañar su inversión cuando el proyecto envejezca; al desarrollador le muestras que el arbolado real de calle, el que se riega y se mantiene, es lo que distingue un proyecto que envejece bien de uno que quedó en el render. Quien trabaja con estos datos vende con evidencia lo que otros solo prometen.

El estudio completo está publicado como preprint bilingüe, en inglés y español, con DOI https://doi.org/10.5281/zenodo.25140125.[^9] Los datos, las tablas por celda y distrito y el código están en Zenodo bajo licencia CC-BY 4.0, con DOI https://doi.org/10.5281/zenodo.25138726.[^1] El método ya se aplicó en Santa Cruz; ese artículo sigue aquí: [El índice verde de Santa Cruz](/indice-verde-santa-cruz/). Puedes explorar las capas en el [mapa de Statetty](https://statetty.com/) y comparar, celda por celda, cuánto verde promete el satélite con cuánto aparece al pararse en la calle.

[^1]: Sosa Briceño, A. (2026). *Índice de verde visible a nivel de calle (GVI) de Lima Metropolitana y Callao: mediciones por panorama, tablas distritales y código de cómputo* (Versión 1.0.0) [Conjunto de datos]. Zenodo. https://doi.org/10.5281/zenodo.25138726
[^2]: Wang, R., Helbich, M., Yao, Y., Zhang, J., Liu, P., Yuan, Y., y Liu, Y. (2019). Urban greenery and mental wellbeing in adults: Cross-sectional mediation analyses on multiple pathways across different greenery measures. *Environmental Research, 176*, 108535. https://doi.org/10.1016/j.envres.2019.108535; Ki, D., y Lee, S. (2021). Analyzing the effects of Green View Index of neighborhood streets on walking time using Google Street View and deep learning. *Landscape and Urban Planning, 205*, 103920. https://doi.org/10.1016/j.landurbplan.2020.103920
[^3]: Instituto Nacional de Estadística e Informática. (2020). *Mapa de pobreza provincial y distrital 2018* [Anexo estadístico]. https://www.gob.pe/institucion/inei/informes-publicaciones/3204872-mapa-de-pobreza-provincial-y-distrital-2018
[^4]: Pandit, R., Polyakov, M., Tapsuwan, S., y Moran, T. (2013). The effect of street trees on property value in Perth, Western Australia. *Landscape and Urban Planning, 110*, 134-142. https://doi.org/10.1016/j.landurbplan.2012.11.001; Sander, H. A., Polasky, S., y Haight, R. G. (2010). The value of urban tree cover: A hedonic property price model in Ramsey and Dakota Counties, Minnesota, USA. *Ecological Economics, 69*(8), 1646-1656. https://doi.org/10.1016/j.ecolecon.2010.03.011
[^5]: Servicio Nacional de Meteorología e Hidrología del Perú. (s. f.). *Normales climatológicas estación Campo de Marte, Lima* [Base de datos en línea]. Recuperado el 12 de diciembre de 2026, de https://observatorio.senamhi.gob.pe/investigadores/clima/normales-climaticas
[^6]: Servicio Nacional de Meteorología e Hidrología de Bolivia. (2026). *Resúmenes climáticos mensuales: Monitoreo climático* [Boletines con normales 1991-2020 por estación]. Recuperado el 12 de diciembre de 2026, de https://senamhi.gob.bo/climatologia/
[^7]: SUNASS. (2025). *Resolución de Consejo Directivo N.° 145-2025-SUNASS-CD y estructura tarifaria SEDAPAL*. https://www.gob.pe/institucion/sunass/normas-legales/7549211-145-2025-sunass-cd
[^8]: SUNASS. (2026). *Vivir sin agua potable: ¿cómo se abastecen de agua los hogares de las zonas periurbanas de Lima Metropolitana y Callao?* https://www.gob.pe/institucion/sunass/informes-publicaciones/7917856-vivir-sin-agua-potable-como-se-abastecen-de-agua-los-hogares-de-las-zonas-periurbanas-de-lima-metropolitana-y-callao
[^9]: Sosa Briceño, A. (2026). *The greenery seen from the street: green view index, poverty, and housing prices in a Peruvian coastal-desert megacity* [Preprint bilingüe, inglés y español]. Zenodo. https://doi.org/10.5281/zenodo.25140125
