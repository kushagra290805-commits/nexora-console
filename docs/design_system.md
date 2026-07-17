# Custom Vanilla CSS Design System

## Overview
Nexora Developer Console eschews third-party CSS frameworks like Tailwind and Shadcn/UI in favor of a bespoke Vanilla CSS design system. This ensures complete control over the enterprise identity and zero reliance on utility-class bloat.

## Architecture
- ariables.css: Contains CSS Custom Properties (Variables) defining colors, typography, spacing, shadows, and z-indexes.
- eset.css: Standardizes element rendering.
- grid.css / lex.css: Utility constraints.
- components/*.css: Encapsulated styles for specific UI components.

## Component Categories
- ui: Base components (Button, Input, Card, Modal, Table, Tabs)
- layout: Layout blocks (Sidebar, Header, SplitPanel)
- 
avigation: Navigational blocks (Breadcrumb)
- eedback: User feedback states (Toast, Loading, ErrorBoundary)

## Accessibility
Every component is built with orwardRef and appropriate ARIA attributes for keyboard navigation.
