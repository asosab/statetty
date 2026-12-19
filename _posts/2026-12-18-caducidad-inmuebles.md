---
layout: page
title: "Los avisos del mapa ahora caducan solos (en prueba)"
date: 2026-12-18
categories: herramientas, mapa
comments: true
description: "Activamos en prueba la caducidad de avisos: cada fuente define cuántos meses vive una publicación según el tipo de negocio, y un proceso nocturno apaga del mapa lo que ya venció. Galerías: alquiler 3 meses, venta y anticrético 12. Inmobiliarias: alquiler 6, venta 24, anticrético 12. La primera pasada desactivó 26.417 avisos."
image: "posts/2026-12-18-caducidad.jpg"
tags: [statetty, mapa, inmuebles, caducidad, fuentes]
hashtags: [novedad, conVideo, inmuebles, mapa, fuentes]
published: true
---

![Caducidad de avisos en Statetty](/assets/images/posts/2026-12-18-caducidad.jpg)

Abrí cualquier aviso en el mapa y vas a ver una línea que dice «Publicado hace tantos meses». Esa antigüedad ahora decide algo: cada publicación tiene fecha de caducidad y, cuando vence, el aviso se apaga solo del mapa.

Lo activamos en periodo de prueba: la regla ya corre todas las noches, pero los plazos todavía se pueden ajustar.

{% include nl-suscripcion.html %}

## Cómo funciona

Cada fuente define cuánto vive un aviso según el tipo de negocio. De base hay dos reglas, una para galerías y otra para inmobiliarias:

| Clase de fuente | Alquiler | Venta | Anticrético |
|---|---|---|---|
| Galería | 3 meses | 12 meses | 12 meses |
| Inmobiliaria | 6 meses | 24 meses | 12 meses |

Las galerías son los portales donde publica cualquiera: InfoCasas en Bolivia y Perú, UltraCasas, Bien Inmuebles, Hogaria, Sin Intermediarios, LaEncontre, Nexo Inmobiliario, Ubicasa, IDI y Santa Cruz Estate. Las inmobiliarias son las agencias con cartera propia: RE/MAX y Century 21 en los dos países, Keller Williams, Capital Corp, TuBalcón y los avisos que publican los usuarios en Statetty.

Los plazos de la tabla son el punto de partida. Cada fuente puede llevar los suyos: TuBalcón, por ejemplo, ya corre con valores propios (alquiler a los 6 meses, venta y anticrético a los 24).

Cada noche un proceso revisa la antigüedad de todo lo activo. El aviso que pasó su límite se desactiva con motivo «caducidad»: no se borra, queda guardado como inactivo. Y si el portal de origen lo sigue mostrando, no vuelve a colarse por el raspado — un aviso caducado no se reactiva solo.

## Qué caduca y qué no

Caduca todo lo publicado: una preventa, un inmueble en planos o una reserva también vencen, porque siguen siendo ofertas visibles. Lo único exento es el borrador, que de todos modos no se muestra, y el aviso marcado a mano como «sin caducidad».

## El primer barrido

La primera pasada del proceso dejó 26.417 avisos apagados en una sola noche. Así quedó el reparto por fuente y tipo de negocio:

| Fuente | Alquiler | Venta | Anticrético | Total |
|---|---|---|---|---|
| InfoCasas Bolivia | 4.025 | 8.328 | 311 | 12.664 |
| InfoCasas Perú | 9.773 | | | 9.773 |
| Sin Intermediarios | 1.639 | 1.145 | 102 | 2.886 |
| LaEncontre Perú | 891 | | | 891 |
| RE/MAX Bolivia | 64 | 48 | 1 | 113 |
| Century 21 Perú | 80 | | | 80 |
| IDI Bolivia | 8 | | | 8 |
| Century 21 Bolivia | 2 | | | 2 |
| **Total** | **16.482** | **9.521** | **414** | **26.417** |

Casi todo lo apagado salió de las galerías: ahí los plazos son más cortos y arrastraban años de avisos viejos. De las inmobiliarias cayó poco, porque sus plazos son el doble de largos. Las celdas vacías son tipos de negocio sin avisos vencidos en esa fuente.

## Por qué

El mapa vale por lo fresco que está. Un aviso de hace dos años que sigue activo te hace perder tiempo y le quita seriedad a la búsqueda. Con la caducidad, lo que ves es lo que sigue vigente.

Acá va en 15 segundos:

<video src="/assets/videos/caducidad-inmuebles.mp4" width="315" controls muted playsinline loop style="display:block;margin:0 auto;border-radius:8px;"></video>

Está en prueba: si sos de una agencia y creés que tus plazos deberían ser otros, escribinos. Cada fuente puede tener sus propios valores, incluso por tipo de inmueble.
