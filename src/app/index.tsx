import { createRoot } from 'react-dom/client';
import '@fontsource/jetbrains-mono/400.css';
import '@fontsource/jetbrains-mono/700.css';
import '@xterm/xterm/css/xterm.css';
import '@design-system/tokens.css';
import '@design-system/components.css';
import './styles/app.css';
import App from './App';
import { followSystemTheme } from '@/shared/lib/theme';
import { api } from '@/shared/api';

followSystemTheme(); // before the first render: terminals read the tokens on mount
// Platform tokens (Windows caption-button room, T19).
document.documentElement.dataset.platform = api.platform.os;

// Moments this thread was blocked long enough to feel (typing stops, then catches up): ~/.aquila/stalls.log.
try {
  new PerformanceObserver((list) => {
    for (const e of list.getEntries()) if (e.duration >= 200) api.reportStall(e.duration, e.name);
  }).observe({ type: 'longtask' });
} catch {
  // long tasks not observable here: nothing to log
}

createRoot(document.getElementById('root')!).render(<App />);
