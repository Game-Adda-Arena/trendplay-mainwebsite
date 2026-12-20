'use client';

import dynamic from 'next/dynamic';
import ModeRunner from './ModeRunner';
import GameLobby from './GameLobby';

const LOBBY_SLUGS = new Set(['ludo', 'jackaroo', 'chess', 'tic-tac-toe', 'dots-and-boxes']);

const Loading = () => (
  <div className="tp-game-loading">
    <div className="tp-game-loading-icon" aria-hidden="true">🎮</div>
    <div className="tp-game-loading-bar"><span /></div>
    <div className="muted" style={{ fontSize: '0.84rem', fontWeight: 600 }}>Loading…</div>
  </div>
);

const GAME_MAP = {
  'shabd-guess': dynamic(() => import('./WordGames').then((m) => m.ShabdGuessGame), { loading: Loading }),
  'word-groups': dynamic(() => import('./WordGames').then((m) => m.ConnectionsGame), { loading: Loading }),
  'word-ladder': dynamic(() => import('./WordGames').then((m) => m.WordLadderGame), { loading: Loading }),
  'lock-code': dynamic(() => import('./LogicGames').then((m) => m.LockCodeGame), { loading: Loading }),
  'sudoku-mini': dynamic(() => import('./LogicGames').then((m) => m.SudokuMiniGame), { loading: Loading }),
  'number-wordle': dynamic(() => import('./LogicGames').then((m) => m.NumberWordleGame), { loading: Loading }),
  'emoji-film': dynamic(() => import('./MovieGames').then((m) => m.EmojiFilmGame), { loading: Loading }),
  'film-link': dynamic(() => import('./MovieGames').then((m) => m.FilmLinkGame), { loading: Loading }),
  'dialogue-guess': dynamic(() => import('./MovieGames').then((m) => m.DialogueGuessGame), { loading: Loading }),
  'song-guess': dynamic(() => import('./MovieGames').then((m) => m.SongGuessGame), { loading: Loading }),
  'flag-guess': dynamic(() => import('./WorldGames').then((m) => m.FlagGuessGame), { loading: Loading }),
  'country-guess': dynamic(() => import('./WorldGames').then((m) => m.CountryGuessGame), { loading: Loading }),
  'higher-or-lower': dynamic(() => import('./WorldGames').then((m) => m.HigherOrLowerGame), { loading: Loading }),
  'memory-match': dynamic(() => import('./QuickGames').then((m) => m.MemoryMatchGame), { loading: Loading }),
  'reaction-speed': dynamic(() => import('./QuickGames').then((m) => m.ReactionSpeedGame), { loading: Loading }),
  'would-you-rather': dynamic(() => import('./QuickGames').then((m) => m.WouldYouRatherGame), { loading: Loading }),
  'word-blanks': dynamic(() => import('./WordBlanksGame').then((m) => m.WordBlanksGame), { loading: Loading }),
  'dont-touch-color': dynamic(() => import('./DontTouchColorGame').then((m) => m.DontTouchColorGame), { loading: Loading }),
  'tic-tac-toe': dynamic(() => import('./BoardGamesQuick').then((m) => m.TicTacToeGame), { loading: Loading }),
  'dots-and-boxes': dynamic(() => import('./BoardGamesQuick').then((m) => m.DotsAndBoxesGame), { loading: Loading }),
  chess: dynamic(() => import('./ChessGame').then((m) => m.ChessGame), { loading: Loading }),
  ludo: dynamic(() => import('./LudoGame').then((m) => m.LudoGame), { loading: Loading }),
  jackaroo: dynamic(() => import('./JackarooGame').then((m) => m.JackarooGame), { loading: Loading }),
  'undercover-imposter': dynamic(() => import('./Batch2PartyGames').then((m) => m.UndercoverImposterGame), { loading: Loading }),
  'name-place-animal-thing': dynamic(() => import('./Batch2PartyGames').then((m) => m.NamePlaceAnimalThingGame), { loading: Loading }),
  'bollywood-cricket-trivia': dynamic(() => import('./Batch2PartyGames').then((m) => m.BollywoodCricketTriviaGame), { loading: Loading })
};

export default function GameRunner({ slug }) {
  const Component = GAME_MAP[slug];
  if (!Component) {
    return <div className="panel game-stage">Game module not found.</div>;
  }
  if (LOBBY_SLUGS.has(slug)) {
    return (
      <GameLobby slug={slug}>
        {(lobbyConfig) => <Component lobbyConfig={lobbyConfig} />}
      </GameLobby>
    );
  }
  return (
    <ModeRunner slug={slug}>
      <Component />
    </ModeRunner>
  );
}
