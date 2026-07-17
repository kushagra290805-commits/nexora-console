# Theme System

## CSS Variables
The application's look and feel are entirely dictated by CSS Variables. [data-theme='light'] and [data-theme='dark'] blocks in ariables.css redefine the color palette without needing JS recalculations.

## Provider
<ThemeProvider> initializes the theme by checking localStorage. If set to system, it evaluates window.matchMedia('(prefers-color-scheme: dark)') and attaches the appropriate data-theme attribute to the HTML root node.
