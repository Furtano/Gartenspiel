import { Game, WEBGL } from 'phaser'
import GameScene from './scenes/GameScene.js'

new Game({
  type: WEBGL,
  parent: 'game',
  width: 1672,
  height: 941,
  backgroundColor: '#102c37',
  scene: [GameScene],
})

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(console.warn)
}
