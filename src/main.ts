import './styles.css';
import { Game } from './game/Game';

const app = document.querySelector<HTMLDivElement>('#app');

if (!app) {
  throw new Error('Missing #app element');
}

Game.create(app).catch((error: unknown) => {
  console.error('Failed to start Claw Game', error);
  app.innerHTML = `
    <div class="startup-error">
      <h1>Claw Game failed to start</h1>
      <p>Check the developer console for details.</p>
    </div>
  `;
});
