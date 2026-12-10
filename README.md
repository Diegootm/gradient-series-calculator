<div align="center">

# Calculadora de Gradiente Geométrico

### Series variables crecientes y decrecientes — valor presente, valor futuro, primer pago y número de períodos

[![Demo en vivo](https://img.shields.io/badge/Demo_en_vivo-Vercel-000000?style=for-the-badge&logo=vercel)](https://gradient-series-calculator.vercel.app/)
&nbsp;
[![Next.js](https://img.shields.io/badge/Next.js-16-000000?style=for-the-badge&logo=nextdotjs)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38BDF8?style=for-the-badge&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)

**Aplicación en producción → [gradient-series-calculator.vercel.app](https://gradient-series-calculator.vercel.app/)**

</div>

---

## Descripción

Aplicación web para resolver **series con gradiente geométrico** —pagos que crecen o decrecen un porcentaje constante cada período—, basada en el libro de la materia. Resuelve el problema completo y presenta el **procedimiento paso a paso**.

| Capacidad | Descripción |
|-----------|-------------|
| Cuatro incógnitas | Calcula **P** (valor presente), **F** (valor futuro), **A** (primer pago) o **n** (número de períodos). |
| Creciente y decreciente | Soporta gradientes que aumentan o disminuyen, incluido el caso especial `i = g`. |
| Lectura por OCR | Pega el enunciado o sube una imagen y la aplicación extrae las variables automáticamente, incluso montos escritos con palabras (por ejemplo, «un millón»). |
| Gráfico de flujos | Visualiza los flujos de caja y su valor descontado período a período. |
| Tabla de pagos | Detalle de cada pago de la serie. |
| Explicación paso a paso | Fórmula utilizada, sustitución de valores y resultado. |
| Temas y modo claro/oscuro | Interfaz con varios temas. |

---

## Vista previa

> **Ejemplo (valor presente, gradiente creciente):**
> «Un ingreso de **$500 000** el primer año aumenta **8 %** cada año durante **5 años**, con una tasa de interés del **6 %** anual.»

```text
Entrada          A = 500 000   i = 6 %   g = 8 %   n = 5   (creciente)
Factor P/A       4,89837
──────────────────────────────────────────────────────────────────
Valor presente   P = 2 449 185,35
Valor futuro     F = 3 277 562,48
```

**[Abrir la aplicación y probarla con datos propios →](https://gradient-series-calculator.vercel.app/)**

---

## Tecnologías

- **Next.js 16** + **React 19** (App Router)
- **TypeScript**
- **Tailwind CSS 4**
- **Tesseract.js** para el OCR de imágenes
- **Vitest** para las pruebas
- **pnpm** · desplegado en **Vercel**

---

## Puesta en marcha

**Requisitos:** Node.js 22 · pnpm 12.4.2

```bash
# 1. Instalar dependencias
pnpm install

# 2. Entorno de desarrollo
pnpm dev          # abre http://localhost:3000

# 3. Verificaciones
pnpm lint         # análisis estático
pnpm test         # pruebas unitarias (Vitest)
pnpm build        # compilación de producción
```

---

## Organización del proyecto

```
app/                         Página principal, layout, estilos y fuentes autoalojadas
components/calculator/       Interfaz: formulario, resultados, gráfico, tabla y OCR
lib/finance/                 Motor financiero del gradiente geométrico (fórmulas y pasos)
lib/problem-parser/          Analizador de enunciados y motores de OCR
types/                       Tipos compartidos
data/                        Ejemplos del libro
docs/                        Documentación del proyecto
```

---

> **Desarrollo completo del proyecto a cargo de [José Diego Tejerina Molina](https://github.com/Diegootm).**
