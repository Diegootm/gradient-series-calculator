# Calculadora de gradiente geométrico

Proyecto del Grupo 5 de Sistemas Económicos.

## Objetivo

Desarrollar una calculadora web de series variables con gradiente
geométrico, basada en el libro de la materia.

Permitirá calcular valor presente, valor futuro y primer pago
de series crecientes y decrecientes.

## Integrantes

- Soria Flores Xavier Daniel
- Lizarazu Fernandez Josue Joel
- Flores Mamani Daniel Teodoro
- Almanza Yana Darlin Rosse
- Tejerina Molina José Diego
- Morales Gutierrez Satet Belen

## Tecnologías

- Next.js y React
- TypeScript
- Tailwind CSS
- pnpm
- Vercel para publicación

## Requisitos

- Node.js 22
- pnpm 12.4.2

## Instalación

```bash
pnpm install
```

## Desarrollo

```bash
pnpm dev
```

Abrir http://localhost:3000.

## Verificaciones

```bash
pnpm lint
pnpm build
```

## Organización

- app: página principal, layout y estilos globales.
- components/calculator: formulario, resultados y tabla de pagos.
- lib/calculations: funciones matemáticas y sus pruebas.
- types: tipos compartidos.
- data: ejemplos del libro.
- docs: documentación del proyecto.
