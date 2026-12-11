import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

// Casca mínima do tracer (plan 01-02): prova que o Worker entrega o app com a CSP do _headers.
// As telas reais (login, cadastro) chegam nas próximas plans.
function AppShell() {
  return <h1>Audry</h1>;
}

const rootElement = document.getElementById('root');
if (rootElement === null) {
  throw new Error('Elemento #root ausente em index.html; esperado <div id="root"></div>.');
}

createRoot(rootElement).render(
  <StrictMode>
    <AppShell />
  </StrictMode>,
);
