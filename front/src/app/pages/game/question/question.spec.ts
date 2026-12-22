import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameConnection } from '../../../core/game/game-connection';
import { GameState, PlayerView, QuestionView } from '../../../core/game/game.models';
import { Question } from './question';

const YOU: PlayerView = {
  id: 'you',
  name: 'You',
  is_host: false,
  is_playing: true,
  is_connected: true,
  is_ready: true,
  score: 0,
  rank: 1,
  has_answered: false,
  is_right: null,
};

function question(overrides: Partial<QuestionView> = {}): QuestionView {
  return {
    prompt: 'Question',
    question_type: 'multiple_choice',
    media: null,
    options: ['a', 'b', 'c', 'd'].map((id) => ({ id, label: id, detail: null, votes: null })),
    your_answer: null,
    solution: null,
    ...overrides,
  };
}

function gameState(current: QuestionView, you: Partial<PlayerView> = {}): GameState {
  return {
    type: 'state',
    code: 'ABCD',
    phase: current.solution ? 'reveal' : 'question',
    step: current.solution ? 2 : 1,
    playlist: { id: 0, title: 'Test', timer_seconds: null },
    start_blocker: null,
    question_number: 1,
    question_count: 2,
    seconds_left: null,
    your_id: 'you',
    players: [{ ...YOU, ...you }],
    question: current,
  };
}

describe('Question', () => {
  let fixture: ComponentFixture<Question>;
  const send = vi.fn();
  const buttons = () =>
    [...fixture.nativeElement.querySelectorAll('.question__options button')] as HTMLButtonElement[];
  const sent = () => send.mock.lastCall?.[0].option_ids;

  async function render(current: QuestionView, you: Partial<PlayerView> = {}): Promise<void> {
    fixture.componentRef.setInput('state', gameState(current, you));
    fixture.componentRef.setInput('question', current);
    await fixture.whenStable();
  }

  beforeEach(() => {
    send.mockClear();
    const connection = { send, error: signal(null), status: signal('open') };
    TestBed.configureTestingModule({
      imports: [Question],
      providers: [{ provide: GameConnection, useValue: connection }],
    });
    fixture = TestBed.createComponent(Question);
  });

  it('toggles several answers, but keeps only one for a single choice', async () => {
    await render(question());
    buttons()[0].click();
    buttons()[2].click();
    expect(sent()).toEqual(['a', 'c']);
    buttons()[0].click();
    expect(sent()).toEqual(['c']);

    await render(question({ question_type: 'single_choice' }));
    buttons()[1].click();
    expect(sent()).toEqual(['b']);
  });

  it('sends an order only once it is complete', async () => {
    await render(question({ question_type: 'ordering' }));
    for (const index of [3, 1, 0]) buttons()[index].click();
    expect(sent()).toEqual([]);
    // Another player answers meanwhile: a new state comes in, and the picks must stay.
    await render(question({ question_type: 'ordering' }));
    buttons()[2].click();
    expect(sent()).toEqual(['d', 'b', 'a', 'c']);
  });

  it('reveals wrong picks in red, every right answer in green, and celebrates the found ones', async () => {
    await render(question({ your_answer: ['a', 'b'], solution: ['b', 'c'] }));
    const has = (modifier: string) =>
      buttons().map((button) => button.classList.contains(`answer-option--${modifier}`));
    expect(has('wrong')).toEqual([true, false, false, false]);
    expect(has('right')).toEqual([false, true, true, false]);
    expect(has('celebrated')).toEqual([false, true, false, false]);
    expect(buttons().every((button) => button.disabled)).toBe(true);
  });

  it('shows the votes of a "would you rather" as gauges, without right or wrong', async () => {
    const current = question({
      question_type: 'would_you_rather',
      options: [
        { id: 'a', label: 'a', detail: null, votes: 3 },
        { id: 'b', label: 'b', detail: null, votes: 1 },
      ],
      your_answer: ['b'],
      solution: [],
    });
    await render(current, { has_answered: true });
    const [first, second] = buttons();
    expect(first.textContent).toContain('75\u00a0%');
    expect(first.textContent).toContain('3 votes');
    expect(second.textContent).toContain('25\u00a0%');
    expect(second.textContent).toContain('1 vote');
    expect(fixture.nativeElement.querySelector('.answer-option--wrong')).toBeNull();
    expect(fixture.nativeElement.textContent).not.toContain('Raté');
  });

  it('lets a game master reveal, not answer', async () => {
    await render(question(), { is_host: true, is_playing: false });
    expect(buttons().every((button) => button.disabled)).toBe(true);
    fixture.nativeElement.querySelector('quizz-action-bar button').click();
    expect(send).toHaveBeenCalledWith({ type: 'advance', step: 1 });
  });
});
