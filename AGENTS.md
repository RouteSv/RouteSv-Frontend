You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## File and Folder Architecture for Components

- **Dedicated Component Folders**: Every component must have its own dedicated folder named after the component (e.g., `src/app/shared/components/route-card/` containing `route-card.component.ts` and `route-card.component.html`).
- **Template Separation**: Always divide components into two separate files: the TypeScript logic file (`.component.ts`) and the external HTML template file (`.component.html`). Do not use inline templates.
- **Categorization by Scope**:
  - `src/app/layout/`: Global structural layout components (e.g., `header/`, `bottom-nav/`).
  - `src/app/features/<feature-name>/`: Specific pages and views (e.g., `home/`, `routes/`, `payment/`, `map/`, `profile/`).
  - `src/app/shared/components/<component-name>/`: Reusable UI components shared across multiple features (e.g., `search-bar/`, `route-card/`).
  - `src/app/core/`: Application-wide singleton infrastructure without visual UI components (e.g., `services/`, `guards/`, `interceptors/`, `models/`).

## Icons and UI Assets

- **Exclusive Icon Library**: Exclusively use icons from the **Lucide** icon library (`@iconify-json/lucide` with prefix `lucide:`).
- **Explanation Requirement**: If the user asks about using other icon libraries or sets, the agent must explain that Lucide is used exclusively to maintain design consistency across the application (matching stroke-width, visual weight, and border-radius), optimize bundle size, and avoid dependency fragmentation.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

### Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Use the `providedIn: 'root'` option for singleton services
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection

## Project Documentation

- Before making changes, review the relevant files inside `docs/`.
- Treat documentation in `docs/` as the source of project decisions, feature behavior, integration contracts, limitations, and implementation phases.
- Keep the relevant documentation updated when implementation behavior or an agreed project decision changes.
- When working on a phase from the implementation plan, review its dependencies, scope, and acceptance criteria before editing code.
