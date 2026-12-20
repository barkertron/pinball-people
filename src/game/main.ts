import { AUTO, Game, Scale, Types } from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH } from './config';
import { Boot } from './scenes/Boot';
import { Preload } from './scenes/Preload';
import { Game as MainGame } from './scenes/Game';
import { Downtime } from './scenes/Downtime';
import { Tables } from './scenes/Tables';

const config: Types.Core.GameConfig = {
    type: AUTO,
    width: GAME_WIDTH,
    height: GAME_HEIGHT,
    parent: 'game-container',
    backgroundColor: BACKGROUND_COLOR,
    scale: {
        mode: Scale.FIT,
        autoCenter: Scale.CENTER_BOTH
    },
    input: {
        activePointers: 3
    },
    scene: [
        Boot,
        Preload,
        Tables,
        MainGame,
        Downtime
    ]
};

const StartGame = (parent: string) => {
    return new Game({ ...config, parent });
}

export default StartGame;
