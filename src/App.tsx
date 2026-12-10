import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './theme/ThemeContext';
import { AppProvider } from './app/AppContext';
import { AppRoutes } from './routes/AppRoutes';

export const App: React.FC = () => (
  <ThemeProvider>
    <AppProvider>
      <BrowserRouter>
        <AppRoutes />
      </BrowserRouter>
    </AppProvider>
  </ThemeProvider>
);

export default App;
