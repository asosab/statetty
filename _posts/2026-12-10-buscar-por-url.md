---
layout: page
title: "¿Viste un aviso en otra inmobiliaria? Pegá el link y Statetty lo pone en tu mapa"
date: 2026-12-10
categories: herramientas, webscraping
comments: true
description: "Nueva forma de buscar en Statetty: pegás el URL de una publicación de Remax, Century 21 o cualquier agencia soportada y el inmueble aparece marcado en el mapa. Si no está, con cuenta activa el sistema lo trae del sitio de origen al momento. Funciona sin cuenta y sin saldo."
image: "posts/2026-12-10-buscar-url.png"
tags: [statetty, busqueda, url, webscraping, telegram, mapa]
hashtags: [novedad, conVideo, busqueda, inmuebles, mapa]
published: true
---

![Inmueble encontrado por URL en el mapa de Statetty](/assets/images/posts/2026-12-10-buscar-url.png)

Estás navegando la web de una inmobiliaria y encontrás un aviso que te interesa. Hasta ahora, para ubicarlo en Statetty tenías que salirte, entrar al mapa y rezar para que estuviera cargado. Ahora es más simple: copiás el link y lo pegás donde ya estás.

Te lo muestro en un minuto:

<iframe src="https://www.youtube.com/embed/vsCE5qESBvc" width="100%" height="480" style="max-width: 315px; margin: 0 auto; display: block; border-radius: 8px;" frameborder="0" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" allowfullscreen title="Video: buscar un inmueble pegando su URL en Statetty"></iframe>

{% include nl-suscripcion.html %}

## Tres lugares donde pegar el link

La misma habilidad vive en los tres puntos donde normalmente le escribís a Statetty.

## Por Telegram

Le mandás el URL al bot tal cual, sin comando ni formato. El bot lo reconoce, te dice en qué posición de la cola quedó y, cuando termina de actualizarlo, te manda el reporte: cuántos inmuebles trajo y en cuánto tiempo.

![URL enviado al bot de Telegram con la cola y el reporte](/assets/images/posts/2026-12-10-url-telegram.jpg)

## En la caja de búsqueda del mapa

En statetty.com, esa caja donde escribís "casa en venta en Equipetrol" ahora también acepta el link de una publicación. Si el inmueble está en la base, aparece el pin al instante. Si no está y tu cuenta tiene permiso, la búsqueda espera al scraping y te lo trae en el momento, sin que tengas que reintentar.

## En el buscador de inmuebles

El formulario Buscar inmuebles tiene un grupo "Búsqueda por URL". Cuando completás ese campo, manda solo: el resto del formulario se ignora y la búsqueda va directo a esa publicación, esté activa o inactiva.

![Campo Búsqueda por URL del buscador de inmuebles](/assets/images/posts/2026-12-10-url-formulario.jpg)

## Qué pasa del otro lado

Cuando pegás un URL de inmueble con cuenta activa, Statetty lo mete en una cola de actualización y corre el webscraping contra el sitio de origen: trae el aviso con sus fotos, precio, ubicación y datos del agente, y lo deja fresco en la base. Una sola actualización corre a la vez, para no pisarse con el scraping programado que ya corre por su lado.

Dos reglas que conviene conocer. Si mandás el mismo URL dos veces, solo se procesa una: la cola detecta duplicados y te dice dónde quedó el primero. Y una vez que una publicación se actualizó, hay un descanso de 5 minutos antes de poder pedirla de nuevo. Si los datos ya están frescos, no tiene sentido golpear al sitio de origen otra vez.

## Si no tenés cuenta (o se te acabó el tiempo)

Acá está la parte que me gusta: ver el inmueble en el mapa **no pide cuenta ni saldo**. Si el aviso ya está en la base de datos, cualquiera puede pegar el link en la caja del mapa y ver el pin. Anónimo, sin registro, sin tiempo comprado.

Lo que sí pide cuenta activa es disparar la actualización. Sin permiso, si el inmueble no está cargado, la respuesta es honesta: "Inmueble no encontrado" o "No parece el URL de un inmueble válido". Nada de prometer una búsqueda que no puede correr.

## Un detalle técnico que ya estaba dando problemas

Los links que comparte la gente vienen sucios: `?agent_id=`, `?utm_source=`, `#seccion`. La búsqueda compara solo la ruta del URL, así que `remax.bo/propiedad/x?agent_id=42` y `remax.bo/propiedad/x` cuentan como el mismo aviso, tanto para encontrarlo en la base como para el dedupe de la cola.

Probalo: agarrá el link de cualquier aviso publicado en una agencia soportada y pegálo en la caja del mapa de [statetty.com](https://statetty.com/). Si está, lo ves. Si no está y tenés cuenta activa, va y lo busca.
