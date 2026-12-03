---
layout: page
title: "La capa «Demanda WhatsApp» ya muestra sus cuatro vistas"
date: 2026-12-02
categories: novedades, producto
comments: true
description: "Intensidad, Presupuesto y Oportunidad de la capa Demanda WhatsApp se dibujaban fuera del mapa por un error de coordenadas. Ya están corregidas — con video del recorrido completo."
image: "posts/2026-12-03-demanda-wa-video.jpg"
tags: [statetty, mapa, demanda, whatsapp, correccion, video]
hashtags: [correccion, conVideo, mapa, demanda, whatsapp]
published: true
---

[![Demanda WhatsApp en el mapa: una celda con 33 pedidos en 7 días](/assets/images/posts/2026-12-03-demanda-wa-video.jpg)](https://youtube.com/shorts/lj3E5EiO-aI)

{% include nl-suscripcion.html %}

La capa **Demanda WhatsApp** salió con una falla que la dejaba medio ciega: de sus cuatro vistas, solo **Qué piden** dibujaba donde correspondía. **Intensidad**, **Presupuesto** y **Oportunidad** calculaban bien los datos —el contador de celdas del panel subía igual— pero los hexágonos se pintaban con latitud y longitud invertidas, lejos del mapa, en el Atlántico Sur. Ya está corregido: las vistas caen donde tienen que caer, y de paso dejaron de ser excluyentes — ahora se combinan.

Si preferís verlo en movimiento, este video de un minuto recorre cada control de la capa:

<div style="position:relative;padding-bottom:177.78%;height:0;overflow:hidden;max-width:420px;margin:1rem auto;border-radius:8px;">
  <iframe src="https://www.youtube.com/embed/lj3E5EiO-aI" style="position:absolute;top:0;left:0;width:100%;height:100%;" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Video: capa Demanda WhatsApp en el mapa de Statetty"></iframe>
</div>

Con cuenta activa, marcá **Requerimientos** en el panel de capas (el icono 🗂️). La lectura se arma en dos pisos que se pueden superponer:

- **Relleno de las celdas**, a elegir uno: **Intensidad** (más opaco donde más se busca), **Presupuesto** (la mediana de lo que la gente presupuesta por zona; gris donde hay pocos datos para asegurar una cifra) u **Oportunidad** (azul donde la demanda le gana a la oferta publicada, naranja donde sobra oferta). Si solo te interesan los puntos, el relleno puede quedar en «Ninguno».
- **Qué piden**: un punto por zona, del tamaño de la demanda y del color de la operación que domina —venta, alquiler o anticrético. Va encima de cualquier relleno.
- **Opacidad por pedidos**: con relleno Presupuesto u Oportunidad, esta casilla hace más sólidas las celdas con más demanda. Así se leen dos variables a la vez: cuánto presupuestan (o si hay oportunidad) y cuántos pedidos hay.

La ventana sigue siendo de 7, 30 o 90 días; al tocar una celda o un punto se abre el detalle de la zona: pedidos en 7 y 30 días, tipo de inmueble dominante, mediana de presupuesto y lo que más piden de equipamiento.

Y cuadro por cuadro, así se ve el recorrido:

![Celdas de demanda pintadas sobre el mapa de Santa Cruz](/assets/images/posts/2026-12-03-demanda-wa-celdas.jpg)
*Con «Requerimientos» encendido, cada celda coloreada es una zona con pedidos de WhatsApp en la ventana elegida.*

![Relleno Presupuesto: celdas por mediana de presupuesto](/assets/images/posts/2026-12-03-demanda-wa-presupuesto.jpg)
*Con relleno «Presupuesto», el tono de cada celda marca la mediana de lo que la gente presupuesta ahí.*

![Puntos de operación dominante sobre las celdas](/assets/images/posts/2026-12-03-demanda-wa-puntos.jpg)
*«Qué piden» suma un punto por zona con el color de la operación dominante, encima del relleno que elijas.*

![Solo los puntos de demanda, sin relleno](/assets/images/posts/2026-12-03-demanda-wa-ninguno.jpg)
*Relleno «Ninguno»: el mapa limpio con solo los puntos.*

![Tooltip de una celda: pedidos, operación y mediana](/assets/images/posts/2026-12-03-demanda-wa-tooltip.jpg)
*Al pasar por una celda sale el resumen al instante; al tocarla, el detalle completo con medianas y lo que más piden.*
