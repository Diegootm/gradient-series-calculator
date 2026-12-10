const ITEMS: { q: string; a: React.ReactNode }[] = [
  {
    q: "¿Qué resuelve esta calculadora?",
    a: (
      <p>
        Analiza una <strong>serie de pagos con gradiente geométrico</strong>: flujos que
        crecen o decrecen un porcentaje fijo <code className="font-mono-code">g</code> en cada
        período. A partir del primer pago, la tasa de interés, la variación y el número de
        períodos, obtiene el valor presente o futuro equivalente, o despeja el primer pago o el
        número de períodos.
      </p>
    ),
  },
  {
    q: "¿Qué significa cada variable?",
    a: (
      <ul className="list-disc space-y-1 pl-5">
        <li><strong>A</strong> — primer pago de la serie (período 1).</li>
        <li><strong>i</strong> — tasa de interés (o descuento) por período.</li>
        <li><strong>g</strong> — porcentaje de crecimiento o disminución por período.</li>
        <li><strong>n</strong> — cantidad de períodos (número de flujos).</li>
        <li><strong>tipo</strong> — <em>creciente</em> (el pago sube) o <em>decreciente</em> (el pago baja).</li>
      </ul>
    ),
  },
  {
    q: "¿Cómo se relacionan P y F?",
    a: (
      <p>
        El valor presente <code className="font-mono-code">P</code> descuenta todos los flujos al
        período 0; el valor futuro <code className="font-mono-code">F</code> los capitaliza al
        período <code className="font-mono-code">n</code>. Se cumple siempre que{" "}
        <code className="font-mono-code">F = P · (1 + i)ⁿ</code>. Cuando{" "}
        <code className="font-mono-code">i = g</code> (o <code className="font-mono-code">i + g = 0</code> en
        el caso decreciente) aparece una indeterminación y la calculadora aplica la fórmula límite,
        marcándolo como «caso límite».
      </p>
    ),
  },
  {
    q: "¿Cómo leer el gráfico y la tabla?",
    a: (
      <p>
        El gráfico muestra, período a período, el <strong>flujo de caja</strong> de la serie y su{" "}
        <strong>valor descontado</strong> (traído al presente). La tabla lista esos mismos valores
        y acumula el flujo descontado: su total coincide con el valor presente <code className="font-mono-code">P</code>.
        Puedes activar o desactivar cada serie del gráfico tocando su etiqueta.
      </p>
    ),
  },
  {
    q: "¿Puedo cargar los datos desde una imagen?",
    a: (
      <p>
        Sí. La sección de carga usa OCR en español directamente en tu navegador para leer el
        enunciado de una imagen (o un texto pegado) e intentar rellenar el formulario. Es un apoyo
        opcional: <strong>revisa siempre los valores detectados</strong> antes de calcular, ya que el
        reconocimiento puede fallar.
      </p>
    ),
  },
];

export function ExplanationSection() {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-[var(--cream)]">Cómo funciona</h2>
      <div className="space-y-2">
        {ITEMS.map((item) => (
          <details key={item.q} className="glass-inset px-4 py-3">
            <summary className="cursor-pointer text-sm font-semibold text-[var(--sand)]">{item.q}</summary>
            <div className="mt-2 text-sm leading-relaxed text-[var(--muted)] [&_strong]:text-[var(--cream)] [&_code]:text-[var(--sand)]">
              {item.a}
            </div>
          </details>
        ))}
      </div>
    </div>
  );
}
