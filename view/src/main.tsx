import '#/lib/drag-guard';
import '@wailsio/runtime';
import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import {Router} from 'wouter';
import {useHashLocation} from 'wouter/use-hash-location';
import './styles/index.css';
import App from './app';

createRoot(document.getElementById('root')!).render(
	<StrictMode>
		<Router hook={useHashLocation}>
			<App />
		</Router>
	</StrictMode>,
);
