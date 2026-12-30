import { createRoot } from 'react-dom/client';
import Shell from './Shell';
import './styles.css';
import { sound } from './audio/SoundEngine';
sound.install();
createRoot(document.getElementById('root')!).render(<Shell />);
