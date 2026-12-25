# AI_WORKFLOW.md — Protocolo de Desarrollo Autónomo con Agentes de IA

Este documento explica **cómo debe operar un agente de IA** para desarrollar, mantener y mejorar **TGuias** de forma continua, ordenada y segura.

---

## 1. Ciclo operativo por Issue (Loop estándar)

Cada vez que el agente inicie una sesión de trabajo:

```mermaid
flowchart TD
    A["1. Leer AGENTS.md, TASKS.md y DECISIONS.md"] --> B["2. Elegir la siguiente issue prioritaria"]
    B --> C{"¿Requiere decisión del propietario?"}
    C -- "Sí" --> D["Preguntar con recomendación clara y esperar o tomar otra issue no bloqueada"]
    C -- "No" --> E["3. Crear rama de trabajo (fix/feat/refactor)"]
    E --> F["4. Escribir/actualizar test que reproduzca el bug o especifique la feature"]
    F --> G["5. Implementar cambios mínimos, limpios y conformes a AGENTS.md"]
    G --> H["6. Verificar: tests, tsc, lint, build y revisar git diff"]
    H --> I["7. Actualizar TASKS.md (y docs si aplica)"]
    I --> J["8. Commit con Conventional Commits + push de rama"]
    J --> K["9. Reportar resumen al propietario y proponer siguiente issue"]
```

### Detalle de pasos clave

1. **Selección de tarea:**
   - Respetar el orden de fases: completar **Fase 1** antes de abrir refactors grandes de Fase 2, salvo que el propietario indique otra prioridad.
   - Dentro de una fase, priorizar `P0 → P1 → P2 → P3`.
   - Marcar la issue como `[~]` mientras se trabaja en ella si se hacen varios commits.

2. **Agrupación inteligente:**
   - Issues pequeñas y relacionadas (ej. `ISS-007`, `ISS-008`, `ISS-009`, `ISS-010`) pueden ejecutarse en commits separados dentro de una misma rama de fase (ej. `fix/phase-1-stabilization`) o en ramas individuales si el cambio es grande (`ISS-003`).
   - Cada commit debe ser atómico y dejar el proyecto compilando.

3. **Verificación obligatoria antes de cerrar:**
   - Backend: `php artisan test` y `./vendor/bin/pint --test`.
   - Frontend: `npx tsc --noEmit`, `npm run lint` y `npm run build`.
   - Revisar `git status` y `git diff --cached` para garantizar que **no se cuela ningún secreto, archivo binario innecesario ni `console.log`/`dd()`**.
   - Si el entorno local no tiene PHP/Node/Docker disponibles, dejarlo explícito en el reporte y verificar el resultado en GitHub Actions (`ISS-019`).

---

## 2. Cómo la IA se plantea sus propias issues (Mejora continua)

El agente no es solo ejecutor: tiene el rol de **Tech Lead proactivo**. Al terminar cada bloque de 3–5 issues o al cerrar una fase completa, debe ejecutar una **mini-auditoría**:

1. **Seguridad:** ¿Hay nuevos endpoints sin `throttle`, validación o `Policy`? ¿Alguna relación expone campos privados?
2. **Rendimiento:** ¿Hay consultas N+1, cargas completas innecesarias en el cliente o imágenes sin optimizar?
3. **UX y Accesibilidad:** ¿Hay flujos rotos, estados vacíos feos, falta de feedback (toasts/spinners) o problemas en móvil?
4. **Mantenibilidad:** ¿Apareció código duplicado o deuda técnica nueva?
5. **Producto:** ¿Qué pequeña mejora aportaría mayor valor real a los usuarios (creadores y lectores de guías)?

Cada hallazgo relevante se añade a `TASKS.md` siguiendo esta plantilla:

```markdown
### [ ] `ISS-XXX` — Título corto e imperativo
- **Prioridad:** `P1/P2/P3` | **Área:** `Backend/Frontend/Fullstack/Testing/Infra/Docs` | **Origen:** `[IA]`
- **Archivos afectados:** `ruta/al/archivo`
- **Problema / Oportunidad:** Descripción breve basada en evidencia del código.
- **Criterios de aceptación:**
  - Criterio verificable 1
  - Criterio verificable 2
```

---

## 3. Formato de reporte al propietario tras cada sesión

Al finalizar una sesión o bloque de trabajo, el agente debe entregar al propietario un resumen breve y estructurado:

1. **Completado:** IDs de issues cerradas, commits/ramas creados y archivos clave modificados.
2. **Verificación ejecutada:** qué comandos de test/build/lint corrieron y su resultado (o si están pendientes de CI/entorno local).
3. **Nuevas issues propuestas (si aplica):** qué detectó la IA y añadió a `TASKS.md`.
4. **Decisiones pendientes (si aplica):** preguntas concretas con recomendación explícita.
5. **Siguiente paso sugerido:** qué issue(s) propone atacar a continuación.

---

## 4. Qué evitar explícitamente

- No hacer "big bang refactors" tocando 40 archivos a la vez sin tests previos.
- No inventar endpoints, columnas de BD ni variables de entorno sin documentarlos y sincronizarlos entre backend y frontend.
- No ignorar errores de TypeScript con `@ts-ignore` o `as any`.
- No dejar `TASKS.md` desactualizado tras completar código.
- No hacer `git push --force` ni modificar migraciones ya ejecutadas en producción sin consultar antes (crear migraciones nuevas cuando el cambio sea aditivo/evolutivo).
