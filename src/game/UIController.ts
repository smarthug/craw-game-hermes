import type { GameStats } from './types';

export class UIController {
  private readonly root: HTMLDivElement;
  private readonly stateValue: HTMLElement;
  private readonly scoreValue: HTMLElement;
  private readonly attemptsValue: HTMLElement;
  private readonly resultValue: HTMLElement;
  private readonly pickButton: HTMLButtonElement;
  private readonly resetButton: HTMLButtonElement;

  constructor(
    parent: HTMLElement,
    onPick: () => void,
    onReset: () => void,
  ) {
    this.root = document.createElement('div');
    this.root.className = 'hud';
    this.root.innerHTML = `
      <div class="hud__panel">
        <h1>Claw Game</h1>
        <dl class="hud__stats">
          <div><dt>Score</dt><dd data-ui="score">0</dd></div>
          <div><dt>Attempts</dt><dd data-ui="attempts">0</dd></div>
          <div><dt>State</dt><dd data-ui="state">ready</dd></div>
          <div><dt>Last Result</dt><dd data-ui="result">Line up the claw and press Pick.</dd></div>
        </dl>
        <div class="hud__buttons">
          <button type="button" class="button button--primary" data-ui="pick">Pick</button>
          <button type="button" class="button" data-ui="reset">Reset</button>
        </div>
        <p class="hud__hints">Move: WASD / Arrow keys · Pick: Space</p>
      </div>
    `;
    parent.appendChild(this.root);

    this.stateValue = this.getElement('state');
    this.scoreValue = this.getElement('score');
    this.attemptsValue = this.getElement('attempts');
    this.resultValue = this.getElement('result');
    this.pickButton = this.getElement<HTMLButtonElement>('pick');
    this.resetButton = this.getElement<HTMLButtonElement>('reset');

    this.pickButton.addEventListener('click', onPick);
    this.resetButton.addEventListener('click', onReset);
  }

  update(stats: GameStats): void {
    this.stateValue.textContent = stats.state;
    this.scoreValue.textContent = String(stats.score);
    this.attemptsValue.textContent = String(stats.attempts);
    this.resultValue.textContent = stats.lastResult || 'Line up the claw and press Pick.';
    this.pickButton.disabled = stats.state !== 'moving';
  }

  private getElement<T extends HTMLElement = HTMLElement>(key: string): T {
    const element = this.root.querySelector<T>(`[data-ui="${key}"]`);
    if (!element) {
      throw new Error(`Missing UI element: ${key}`);
    }
    return element;
  }
}
