// Vom warmen Tageslicht über Abendrot bis zum blauen Mondlicht.
export function light(hours) {
  const keys = [
    [0, 62, 92, 178], [5, 62, 92, 178], [6, 255, 164, 125],
    [8, 255, 255, 255], [17, 255, 255, 255], [19, 255, 145, 105],
    [21, 62, 92, 178], [24, 62, 92, 178],
  ]
  const i = keys.findIndex(([hour]) => hour > hours)
  const a = keys[i - 1]
  const b = keys[i]
  const t = (hours - a[0]) / (b[0] - a[0])
  const mix = n => Math.round(a[n] + (b[n] - a[n]) * t)
  return (mix(1) << 16) | (mix(2) << 8) | mix(3)
}

export function fireflies(scene) {
  return Array.from({ length: 34 }, () => {
    const x = Math.random() * 1672
    const y = 130 + Math.random() * 600
    const halo = scene.add.circle(0, 0, 10, 0xffe055, 0.18)
    const dot = scene.add.circle(0, 0, 3, 0xfff99c)
    const fly = scene.add.container(x, y, [halo, dot]).setAlpha(0)
    scene.tweens.add({
      targets: fly, x: x + 40, y: y - 45, ease: 'Sine.inOut',
      duration: 1800 + Math.random() * 2800, yoyo: true, repeat: -1,
    })
    return fly
  })
}
