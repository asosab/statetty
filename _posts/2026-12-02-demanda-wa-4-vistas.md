---
layout: page
title: "La capa «Demanda WhatsApp» ya muestra sus cuatro vistas"
date: 2026-12-02
categories: novedades, producto
comments: true
description: "Intensidad, Presupuesto y Oportunidad de la capa Demanda WhatsApp se dibujaban fuera del mapa por un error de coordenadas. Ya están corregidas."
image: "posts/2026-11-30-radar-2026w48-og.png"
tags: [statetty, mapa, demanda, whatsapp, correccion]
hashtags: [correccion, mapa, demanda, whatsapp]
published: true
---

![Demanda de inmuebles por zona](/assets/images/posts/2026-11-30-radar-2026w48-og.png)

{% include nl-suscripcion.html %}

La capa **Demanda WhatsApp** salió con una falla que la dejaba medio ciega: de sus cuatro vistas, solo **Qué piden** dibujaba donde correspondía. **Intensidad**, **Presupuesto** y **Oportunidad** calculaban bien los datos —el contador de celdas del panel subía igual— pero los hexágonos se pintaban con latitud y longitud invertidas, lejos del mapa, en el Atlántico Sur. Ya está corregido: las vistas caen donde tienen que caer, y de paso dejaron de ser excluyentes — ahora se combinan.

Con cuenta activa, marcá **Requerimientos** en el panel de capas (el icono 🗂️). La lectura se arma en dos pisos que se pueden superponer:

- **Relleno de las celdas**, a elegir uno: **Intensidad** (más opaco donde más se busca), **Presupuesto** (la mediana de lo que la gente presupuesta por zona; gris donde hay pocos datos para asegurar una cifra) u **Oportunidad** (azul donde la demanda le gana a la oferta publicada, naranja donde sobra oferta). Si solo te interesan los puntos, el relleno puede quedar en «Ninguno».
- **Qué piden**: un punto por zona, del tamaño de la demanda y del color de la operación que domina —venta, alquiler o anticrético. Va encima de cualquier relleno.
- **Opacidad por pedidos**: con relleno Presupuesto u Oportunidad, esta casilla hace más sólidas las celdas con más demanda. Así se leen dos variables a la vez: cuánto presupuestan (o si hay oportunidad) y cuántos pedidos hay.

La ventana sigue siendo de 7, 30 o 90 días; al tocar una celda o un punto se abre el detalle de la zona: pedidos en 7 y 30 días, tipo de inmueble dominante, mediana de presupuesto y lo que más piden de equipamiento.
