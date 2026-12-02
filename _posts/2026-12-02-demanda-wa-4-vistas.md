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

La capa **Demanda WhatsApp** salió con una falla que la dejaba medio ciega: de sus cuatro vistas, solo **Qué piden** dibujaba donde correspondía. **Intensidad**, **Presupuesto** y **Oportunidad** calculaban bien los datos —el contador de celdas del panel subía igual— pero los hexágonos se pintaban con latitud y longitud invertidas, lejos del mapa, en el Atlántico Sur. Ya está corregido: las cuatro vistas caen donde tienen que caer.

Con cuenta activa, marcá **Requerimientos** en el panel de capas (el icono 🗂️) y probá cada vista con la ventana de 7, 30 o 90 días:

- **Intensidad**: los hexágonos se ven más sólidos donde más se busca.
- **Qué piden**: un punto por zona, del tamaño de la demanda y del color de la operación que domina —venta, alquiler o anticrético.
- **Presupuesto**: el mapa se tiñe según la mediana de lo que la gente presupuesta en cada zona; las celdas grises juntaron pocos datos para asegurar una cifra.
- **Oportunidad**: azul donde la demanda le gana a la oferta publicada, naranja donde sobra oferta. Es la vista para decidir dónde captar.

En cualquiera de las cuatro, al tocar una celda se abre el detalle de la zona: cuántos pedidos hubo en 7 y 30 días, qué tipo de inmueble domina, la mediana de presupuesto y lo que más piden de equipamiento.
