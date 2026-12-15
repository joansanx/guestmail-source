---
# Cada herramienta que se nombra aquí está en lib/actions/registry.js, y cada cliente en lib/docs/mcp-clients.js (la
# configuración que documenta /docs/mcp). Los recuentos son {{tokens}} que salen del registro: nunca se escriben a mano.
title: "Maneja GuestMail AI desde tu agente de IA"
description: "El servidor MCP de GuestMail AI da a ChatGPT, Claude, Cursor y otros agentes de IA {{tool_count}} herramientas para el email de hoteles y restaurantes."
slug: "agents"
lang: es
date: 2026-11-22
updated: 2026-11-22
status: published
translationOf: "agents"
faq:
  - q: "¿Qué agentes de IA funcionan con GuestMail AI?"
    a: "GuestMail AI documenta la configuración de {{client_count}} clientes de IA. ChatGPT, Claude y Grok Bot se conectan con tu inicio de sesión de GuestMail AI, sin copiar ninguna clave. Claude Code, Codex y Cursor se conectan con una clave de API de acceso completo. Todos llegan al mismo servidor MCP y a las mismas {{tool_count}} herramientas."
  - q: "¿Cuántas herramientas tiene el servidor MCP de GuestMail AI?"
    a: "El servidor MCP de GuestMail AI tiene {{tool_count}} herramientas, una por cada acción del panel, con las mismas entradas, comprobaciones y errores. {{read_tool_count}} de ellas solo leen. Un asistente conectado con una clave de solo altas ve una única herramienta, la que añade un contacto."
  - q: "¿Puede un agente de IA enviar una campaña de GuestMail AI sin preguntarme?"
    a: "GuestMail AI marca sus {{send_tool_count}} herramientas que envían o programan una campaña, añaden a alguien a una automatización o encienden una automatización o un email automático de hotel como acciones que no se pueden deshacer, y la descripción de cada una le dice al asistente que te pregunte antes. Las instrucciones del servidor le piden además que te enseñe el asunto y el número de contactos. Que pregunte depende del cliente de IA que uses. Una campaña que le dejas programar sale a su hora sin volver a preguntar. Una automatización que le dejas encender sigue enviando a cada persona que entra hasta que la apagas."
  - q: "¿Conectar un agente de IA a GuestMail AI tiene un coste extra?"
    a: "No. El servidor MCP y la API REST entran en todos los planes de GuestMail AI, desde {{starter_price}} al mes, sin ningún extra de IA. Necesitan un plan de pago para funcionar, igual que enviar. Lo que cueste tu cliente de IA es cosa tuya y de su proveedor. {{sales_note}}"
  - q: "¿Qué no puede hacer un agente de IA en GuestMail AI?"
    a: "Un agente de IA no puede pasar de lo que puede hacer tu cuenta de GuestMail AI: se le aplican los mismos límites del plan, las mismas reglas de remitente y las mismas comprobaciones antes de enviar, y solo llega a tu cuenta. No puede recuperar un email ya enviado ni borrar una campaña enviada. Con una clave de solo altas puede añadir contactos y nada más, y cada clave tiene {{requests_per_minute}} peticiones por minuto."
  - q: "¿Cómo desconecto un agente de IA de GuestMail AI?"
    a: "Abre la página API keys de tu panel de GuestMail AI. Lista tus claves y las aplicaciones que conectaste con tu inicio de sesión, cada una con la fecha de su último uso. Revoca una clave o desconecta una aplicación ahí y deja de funcionar en el momento. Una cuenta tiene hasta {{max_api_keys}} claves activas."
  - q: "¿GuestMail AI entrena modelos de IA con los datos de mis huéspedes?"
    a: "No. GuestMail AI no entrena modelos de IA con tu contenido ni con tus contactos, y no los vende. Lo que haga tu propio asistente de IA con los datos que lee a través de GuestMail AI se rige por las condiciones de la empresa que lo ofrece, así que elige uno cuyas condiciones aceptes para datos de huéspedes."
---

GuestMail AI es un software de email marketing para hoteles y restaurantes que un agente de IA puede manejar. Su servidor MCP da a ChatGPT, Claude, Grok Bot, Claude Code, Codex y Cursor {{tool_count}} herramientas: las mismas acciones del panel, con las mismas comprobaciones y los mismos límites del plan.

Tú sigues decidiendo qué sale. Las {{send_tool_count}} herramientas que envían o programan una campaña, añaden a alguien a una automatización o encienden una automatización o un email automático de hotel están marcadas como acciones que no se pueden deshacer y le dicen al asistente que te pregunte antes.

## Qué puede hacer un agente de IA con GuestMail AI

Cada línea es un trabajo que puedes encargar, con las herramientas que usa el agente para hacerlo.

| Trabajo | Herramientas |
| --- | --- |
| Escribir una campaña, verla y enviarte una prueba | `create_campaign`, `update_campaign`, `preview_campaign`, `send_test_email` |
| Programarla, o cancelar la programación | `schedule_campaign`, `unschedule_campaign` |
| Redactar una campaña con tus reseñas de Google | `get_reputation`, `create_review_campaign` |
| Partir de una plantilla para hoteles y restaurantes | `list_templates`, `create_campaign_from_template` |
| Importar huéspedes, hasta 1.000 por llamada, con las comprobaciones de la importación de CSV | `import_contacts`, `get_import`, `list_left_out` |
| Crear segmentos por estancias, canal de reserva, aperturas y clics | `count_segment`, `create_segment`, `update_segment` |
| Crear automatizaciones que envían solas: bienvenida, guía o curso | `create_automation`, `update_automation`, `turn_on_automation` |
| Preparar y encender los emails automáticos de un hotel | `list_hotel_automations`, `update_hotel_automation` |
| Leer resultados | `get_overview`, `get_campaign_report`, `list_campaign_recipients`, `get_summary` |
| Cuidar la cuenta: dominios de envío, equipo, plan y consumo | `list_domains`, `list_team_members`, `get_billing` |

Esa tabla es una parte de la lista. La página de [configuración del MCP](/docs/mcp), en inglés, enseña las {{tool_count}} herramientas, y {{read_tool_count}} de ellas solo leen.

## Qué clientes de IA se conectan a GuestMail AI

| Cliente | Cómo se conecta |
| --- | --- |
| ChatGPT | Con tu inicio de sesión de GuestMail AI |
| Claude, en claude.ai, Claude Desktop y las apps móviles | Con tu inicio de sesión de GuestMail AI |
| Grok Bot | Con tu inicio de sesión de GuestMail AI |
| Claude Code | Con una clave de API de acceso completo |
| Codex | Con una clave de API de acceso completo |
| Cursor | Con una clave de API de acceso completo |

OpenAI decide qué planes de ChatGPT pueden añadir un servidor MCP propio y hacer cambios con él. La página de configuración dice lo que aplica hoy.

## Conecta un agente de IA a GuestMail AI

1. Añade el servidor MCP de GuestMail AI a tu asistente. Su dirección es `{{mcp_url}}`.
2. Inicia sesión en GuestMail AI y pulsa Allow, en ChatGPT, Claude y Grok Bot. En Claude Code, Codex y Cursor, pega en su lugar una clave de acceso completo de la página API keys de tu panel.

La [configuración del MCP](/docs/mcp) tiene los pasos exactos y la configuración de cada cliente. Un agente de IA necesita un plan de pago, igual que enviar. {{sales_note}}

## Qué puede hacer cada tipo de acceso a GuestMail AI

| Acceso | Qué puede hacer | Dónde va |
| --- | --- | --- |
| Clave de acceso completo (full access) | Todas las herramientas y todos los endpoints de la API, también crear y revocar claves | Un servidor, o los ajustes de tu asistente de IA |
| Clave de solo altas (signups only) | Solo {{signup_tools}} | El código de tu web, para un formulario de alta propio |
| Aplicación conectada | Lo mismo que una clave de acceso completo, solo en tu cuenta, hasta que la desconectes | ChatGPT, Claude y Grok Bot |

Una clave se enseña una sola vez y GuestMail AI solo guarda su hash. Una cuenta tiene hasta {{max_api_keys}} claves activas, y cada una tiene {{requests_per_minute}} peticiones por minuto entre la API y el servidor MCP. Revocar una clave o desconectar una aplicación la detiene en el momento.

## Qué le pide GuestMail AI a un agente de IA que confirme

Un envío no se puede deshacer, así que {{send_tools}} están marcadas como destructivas, y la descripción de cada una le dice al asistente que te pregunte antes de ejecutarla. Las instrucciones del servidor le piden además que te enseñe el asunto y a cuántos contactos va. Que el asistente pregunte depende del cliente de IA que uses.

`send_test_email` va a tus direcciones de prueba guardadas, o al titular de la cuenta si no hay ninguna, salvo que nombre otras direcciones. GuestMail AI no elige, ejecuta ni supervisa tu asistente: lo que hace se hace en tu nombre, como explica [cómo usa GuestMail AI la IA](/es/ai).

## Peticiones que un agente de IA puede ejecutar en GuestMail AI

1. "Redacta una campaña con nuestras tres mejores reseñas de Google y envíame una prueba." Usa `get_reputation`, `create_review_campaign` y `send_test_email`.
2. "Importa los huéspedes de este fichero del mes pasado y dime a quién dejaste fuera y por qué." Usa `import_contacts`, `get_import` y `list_left_out`, con las filas que el asistente pueda leer.
3. "¿Cuántos huéspedes se alojaron en los últimos 90 días y reservaron directo? Guárdalos como segmento." Usa `count_segment` y `create_segment`.
4. "Programa la oferta de primavera para el domingo a las 10:00, solo a ese segmento." Usa `update_campaign` y `schedule_campaign`, y te pide confirmación.
5. "Prepara el email de después de la estancia y enséñamelo antes de encenderlo." En un hotel, usa `update_hotel_automation` y `preview_campaign`.
6. "¿Cómo fue la última campaña comparada con las anteriores?" Usa `list_campaigns` y `get_campaign_report`.
7. "Empieza un email de mejora de habitación antes de la llegada a partir de una plantilla." Usa `list_templates` y `create_campaign_from_template`.
8. "¿Cuántos emails me quedan este mes?" Usa `get_billing`.
