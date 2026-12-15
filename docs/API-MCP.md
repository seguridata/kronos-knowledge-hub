# API y conector MCP de Kronos

## 1. Crear una llave
Ajustes → **API keys** (solo owner/admin). Elige nombre, alcance (`read` o `write`) y caducidad (máx. 365 días). La llave (`kr_...`) se muestra una sola vez.

La llave actúa con los permisos del usuario que la creó: espacios, grupos y restricciones de página se respetan (el contenido restringido nunca se devuelve a quien no tiene acceso). Si el usuario se desactiva, la llave deja de funcionar.

## 2. API REST
Todas las llamadas son `POST` con `Authorization: Bearer kr_...` y cuerpo JSON, bajo `https://docs.seguridata.com/api`.

| Ruta | Alcance | Uso |
|---|---|---|
| `/spaces`, `/spaces/info` | read | listar / consultar espacios |
| `/search`, `/search/suggest` | read | búsqueda |
| `/pages/info`, `/pages/recent`, `/pages/sidebar-pages`, `/pages/breadcrumbs`, `/pages/backlinks` | read | leer páginas |
| `/pages/create`, `/pages/update` | write | crear / editar (`format`: markdown\|html\|json; `operation`: append\|prepend\|replace) |

Cualquier otra ruta (usuarios, ajustes, borrado, gestión de llaves) responde 403 con llave API.

```bash
curl -X POST https://docs.seguridata.com/api/search \
  -H "Authorization: Bearer kr_xxx" -H "Content-Type: application/json" \
  -d '{"query":"vacaciones"}'
```

## 3. Conector MCP
Endpoint: `https://docs.seguridata.com/api/mcp` (Streamable HTTP, sin estado).

Herramientas: `list_spaces`, `search_pages` (híbrida), `get_page`, `list_pages`; con llave `write` además `create_page` y `update_page`.

Claude Code:
```bash
claude mcp add --transport http kronos https://docs.seguridata.com/api/mcp \
  --header "Authorization: Bearer kr_xxx"
```
Otros clientes (config JSON):
```json
{ "mcpServers": { "kronos": { "type": "http", "url": "https://docs.seguridata.com/api/mcp",
  "headers": { "Authorization": "Bearer kr_xxx" } } } }
```
