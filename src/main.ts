import './styles/base.css';
import './styles/theme.css';
import { blockIfFramed } from './app/frameGuard.js';
import { bootstrap } from './app/bootstrap.js';

// Открыли внутри чужой страницы (iframe) — сайт не запускаем.
if (!blockIfFramed()) bootstrap();
