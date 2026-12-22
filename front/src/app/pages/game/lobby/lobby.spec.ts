import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GameConnection } from '../../../core/game/game-connection';
import { GameState, PlayerView } from '../../../core/game/game.models';
import { Lobby } from './lobby';

function player(id: string, overrides: Partial<PlayerView> = {}): PlayerView {
  return {
    id,
    name: id,
    is_host: false,
    is_playing: true,
    is_connected: true,
    is_ready: false,
    score: 0,
    rank: 1,
    has_answered: false,
    is_right: null,
    ...overrides,
  };
}

function lobbyState(overrides: Partial<GameState> = {}): GameState {
  return {
    type: 'state',
    code: 'ABCD',
    phase: 'lobby',
    step: 0,
    playlist: null,
    start_blocker: 'En attente de 1 joueur',
    question_number: 0,
    question_count: 0,
    seconds_left: null,
    your_id: 'host',
    players: [player('host', { is_host: true, is_playing: false }), player('guest')],
    question: null,
    ...overrides,
  };
}

describe('Lobby', () => {
  let fixture: ComponentFixture<Lobby>;
  const send = vi.fn();
  const text = () => fixture.nativeElement.textContent as string;
  const mainButton = () =>
    fixture.nativeElement.querySelector('quizz-action-bar button') as HTMLButtonElement;

  async function render(state: GameState): Promise<void> {
    fixture.componentRef.setInput('state', state);
    // Not whenStable(): it would wait for the pending playlist request.
    fixture.detectChanges();
  }

  beforeEach(() => {
    send.mockClear();
    TestBed.configureTestingModule({
      imports: [Lobby],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: GameConnection, useValue: { send, error: () => null } },
      ],
    });
    fixture = TestBed.createComponent(Lobby);
  });

  it('lets the host pick a playlist, then start once nothing is missing', async () => {
    await render(lobbyState());
    TestBed.inject(HttpTestingController)
      .expectOne('/api/playlists')
      .flush([{ id: 0, title: 'Test', question_count: 5, timer_seconds: 60 }]);
    await fixture.whenStable();
    expect(text()).toContain('5 questions, 60 s par question');
    expect(text()).toContain('En attente de 1 joueur');
    expect(mainButton().disabled).toBe(true);

    fixture.nativeElement.querySelector('input[type=radio]').click();
    expect(send).toHaveBeenCalledWith({ type: 'select_playlist', playlist_id: 0 });

    await render(lobbyState({ start_blocker: null }));
    mainButton().click();
    expect(send).toHaveBeenCalledWith({ type: 'advance', step: 0 });
  });

  it('only lets a guest say they are ready', async () => {
    await render(lobbyState({ your_id: 'guest' }));
    TestBed.inject(HttpTestingController).expectNone('/api/playlists');
    expect(fixture.nativeElement.querySelector('quizz-share-link')).toBeNull();
    expect(mainButton().textContent).toContain('Je suis prêt');
    mainButton().click();
    expect(send).toHaveBeenCalledWith({ type: 'ready', is_ready: true });
  });
});
