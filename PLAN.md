# Paper.io Clone -- React + Canvas + TypeScript

## Architecture

The game engine runs outside React for performance (requestAnimationFrame loop). React handles all UI overlays (HUD, menus, death screen). A bridge hook syncs game state to React on each frame.

```mermaid
graph LR
    subgraph reactLayer [React Layer]
        App[App.tsx]
        HUD[HUD Overlay]
        Start[Start Screen]
        Death[Death Screen]
        Skins[Skin Selector]
        Mini[Minimap]
        Leader[Leaderboard]
    end

    subgraph gameEngine [Game Engine]
        GameLoop[Game Loop]
        Grid[Grid / Territory]
        Players[Player Entities]
        Bots[AI Bots]
        Renderer[Canvas Renderer]
        Camera[Camera System]
        Input[Input Handler]
        Collision[Collision System]
        Territory[Territory Capture]
    end

    App --> GameCanvas
    GameCanvas --> GameLoop
    GameLoop --> Grid
    GameLoop --> Players
    GameLoop --> Bots
    GameLoop --> Collision
    GameLoop --> Territory
    GameLoop --> Renderer
    Renderer --> Camera
    Input --> Players
    GameLoop -.->|"state sync"| HUD
    GameLoop -.->|"state sync"| Mini
    GameLoop -.->|"state sync"| Leader
```

## Tech Stack

- **Vite** -- fast dev server, HMR
- **React 18 + TypeScript** -- UI layer
- **HTML5 Canvas 2D** -- game rendering (no framework needed for this scope)
- **Zero game-framework dependencies** -- keeps it tinkerable

## Project Structure

```
paper-io-clone/
  src/
    main.tsx                  -- React entry
    App.tsx                   -- Root component, screen routing
    game/
      Game.ts                 -- Master game class: loop, state, lifecycle
      Grid.ts                 -- 2D ownership grid, cell states
      Player.ts               -- Player entity (position, trail, territory, skin)
      Bot.ts                  -- AI behavior: direction changes, expansion strategy
      Renderer.ts             -- Canvas draw calls, grid rendering, trails, players
      Camera.ts               -- Viewport tracking, smooth follow, zoom
      Input.ts                -- Keyboard + touch/swipe input
      CollisionSystem.ts      -- Trail crossing, boundary, self-collision
      TerritorySystem.ts      -- Flood fill on trail close, area calculation
      constants.ts            -- Grid size, speeds, colors, tuning knobs
      types.ts                -- Shared TypeScript types
    components/
      GameCanvas.tsx           -- Canvas element wrapper, game init/teardown
      HUD.tsx                  -- Live score, %, kill count overlay
      Minimap.tsx              -- Small overview map in corner
      StartScreen.tsx          -- Title, skin picker, start button
      DeathScreen.tsx          -- Game over, stats, retry
      SkinSelector.tsx         -- Color/pattern picker
      Leaderboard.tsx          -- Top players list (in-game)
    hooks/
      useGameState.ts          -- Bridges engine state to React (subscribe pattern)
    assets/
      skins.ts                 -- Skin definitions (colors, patterns, names)
    styles/
      index.css                -- Global styles, overlays
```

## Core Algorithms

### Territory Capture (the hard part)

When a player's trail reconnects to their existing territory:

1. Close the trail loop (connect trail endpoints to territory boundary)
2. Run **scanline flood fill** from all non-enclosed empty cells
3. Everything NOT reached by the flood = newly captured territory
4. This correctly handles concave shapes and interior holes

### AI Bot Behavior

Bots use a simple state machine:

- **EXPAND** -- move outward from territory, creating moderate-sized loops
- **RETURN** -- head back toward own territory to close the loop
- **EVADE** -- if another player's trail is nearby, change direction
- Direction changes have randomized timing to feel organic
- Difficulty scaling: faster decision-making, larger territory grabs

### Collision Detection

- Each frame, check if any player's head position lands on another player's trail
- Check map boundaries
- Check self-collision (player crossing own trail)
- O(1) lookups via the grid (each cell stores trail owner)

## Rendering Pipeline

- **Grid cells** -- colored by owner, with subtle borders
- **Trails** -- slightly transparent, pulsing effect
- **Players** -- small square/circle with directional indicator
- **Camera** -- smooth lerp follow on the human player, slight zoom-out as territory grows
- **Minimap** -- downsampled version of the full grid rendered to a small canvas

## Polished Features

- Smooth movement interpolation (not snapping cell-to-cell)
- Kill animations (opponent dissolves, territory fades)
- Score popup on territory capture (+X%)
- Percentage-based progress bar
- 8-12 unlockable skins (color themes + patterns)
- Responsive layout (works on desktop + mobile with touch/swipe)
- Start screen with animated background (bots playing)
- Death screen with stats (% covered, kills, time survived)
- In-game leaderboard showing all players ranked by %

## Key Design Decisions

- **Grid resolution**: 200x200 cells. Large enough to feel expansive, small enough to render fast.
- **Tick rate**: 60fps rendering, game logic at fixed 20 ticks/sec (deterministic updates decoupled from framerate).
- **Bot count**: 5-8 active bots, respawning when killed.
- **Movement**: Continuous within cells (not discrete grid steps) for smooth feel, but territory snaps to grid.
