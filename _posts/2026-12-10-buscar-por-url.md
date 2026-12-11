---
layout: page
title: "¿Está tu publicación en Statetty? Verificala pegando su link"
date: 2026-12-10
categories: herramientas, webscraping
comments: true
description: "Pegá el URL de una publicación de Remax, Century 21 o cualquier agencia soportada y el inmueble aparece marcado en el mapa al instante, aunque tus filtros no lo muestren. Si no está, con cuenta activa el sistema lo trae del sitio de origen en el momento. Funciona sin cuenta y sin saldo."
image: "posts/2026-12-10-buscar-url.png"
tags: [statetty, busqueda, url, webscraping, telegram, mapa]
hashtags: [novedad, conVideo, busqueda, inmuebles, mapa]
published: true
---

![Inmueble encontrado por URL en el mapa de Statetty](/assets/images/posts/2026-12-10-buscar-url.png)

Publicaste tu casa en una agencia y querés confirmar que Statetty ya la tiene. O armaste un filtro, el mapa muestra de todo menos ese inmueble puntual, y te queda la duda: ¿no está cargado o es mi filtro el que lo esconde?

La respuesta a las dos dudas es la misma: pegá el link de la publicación y Statetty te lo marca en el mapa. La búsqueda por URL no pasa por tus filtros: va directo a ese aviso, esté activo o inactivo, lo vea tu filtro o no.

Te lo muestro en menos de un minuto:

<iframe src="https://www.youtube.com/embed/vsCE5qESBvc" width="100%" height="480" style="max-width: 315px; margin: 0 auto; display: block; border-radius: 8px;" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Video: verificar un inmueble pegando su URL en Statetty"></iframe>

{% include nl-suscripcion.html %}

## Verificación instantánea: la caja del mapa

En statetty.com, la caja donde escribís "casa en venta en Equipetrol" también acepta el link de una publicación. Si el inmueble está en la base, el pin aparece al instante con su ficha: precio, superficie, antigüedad y el contacto del agente.

Y acá la parte que me gusta: esto **no pide cuenta ni saldo**. Si el aviso ya está cargado, cualquiera puede pegar el link y ver el pin. Anónimo, sin registro, sin tiempo comprado. Es la forma más rápida de contestarte "¿está o no está?".

## Si no está: lo trae en el momento

Con cuenta activa, cuando el aviso todavía no está en la base, Statetty va y lo busca del sitio de origen mientras esperás. Desde el menú de tu cuenta abrí **Buscar Inmuebles**, expandí el grupo "Búsqueda por URL" y pegá el link ahí: ese campo manda solo, el resto del formulario se ignora.

La búsqueda espera al scraping y cuando termina el inmueble entra como **«¡Nuevo!»**, marcado en el mapa con su ficha completa: fotos, precio, ubicación y datos del agente. Recién ingresado, con "Publicado hoy" en la ficha.

![Campo Búsqueda por URL del buscador de inmuebles](/assets/images/posts/2026-12-10-url-formulario.jpg)

## También por Telegram

Le mandás el URL al bot tal cual, sin comando ni formato. El bot lo reconoce, te dice en qué posición de la cola quedó y, cuando termina de actualizarlo, te manda el reporte: cuántos inmuebles trajo y en cuánto tiempo.

![URL enviado al bot de Telegram con la cola y el reporte](/assets/images/posts/2026-12-10-url-telegram.jpg)

## Qué pasa del otro lado

Cuando pegás un URL de inmueble con cuenta activa, Statetty lo mete en una cola de actualización y corre el webscraping contra el sitio de origen: trae el aviso con sus fotos, precio, ubicación y datos del agente, y lo deja fresco en la base. Una sola actualización corre a la vez, para no pisarse con el scraping programado que ya corre por su lado.

Dos reglas que conviene conocer. Si mandás el mismo URL dos veces, solo se procesa una: la cola detecta duplicados y te dice dónde quedó el primero. Y una vez que una publicación se actualizó, hay un descanso de 5 minutos antes de poder pedirla de nuevo. Si los datos ya están frescos, no tiene sentido golpear al sitio de origen otra vez.

Sin cuenta o sin tiempo, si el inmueble no está cargado, la respuesta es honesta: "Inmueble no encontrado" o "No parece el URL de un inmueble válido". Nada de prometer una búsqueda que no puede correr.

## Un detalle técnico que ya estaba dando problemas

Los links que comparte la gente vienen sucios: `?agent_id=`, `?utm_source=`, `#seccion`. La búsqueda compara solo la ruta del URL, así que `remax.bo/propiedad/x?agent_id=42` y `remax.bo/propiedad/x` cuentan como el mismo aviso, tanto para encontrarlo en la base como para el dedupe de la cola.

Probalo: agarrá el link de tu publicación —o de cualquier aviso de una agencia soportada— y pegálo en la caja del mapa de [statetty.com](https://statetty.com/). Si está, lo ves al instante. Si no está y tenés cuenta activa, va y lo busca.
