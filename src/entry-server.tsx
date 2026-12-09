import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import App, { ALL_PROJECTS, getRouteMeta, projectPath } from './App';

export { ALL_PROJECTS, getRouteMeta, projectPath };

export const ROUTES = ['/', ...ALL_PROJECTS.map(projectPath)];

export function render(pathname: string) {
  return renderToString(
    <StrictMode>
      <App pathname={pathname} />
    </StrictMode>,
  );
}
