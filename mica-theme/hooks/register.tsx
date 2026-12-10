import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

// Windows 11 Mica: neutral grays lightly tinted by a blurred desktop wallpaper.
const { theme, problems } = makeColors({
  label: 'Mica',
  roles: { accent: '#0067c0', danger: '#c42b1c', success: '#0f7b0f', warning: '#9d5d00', pro: '#7a4fb5' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#eef0f5',
        'surface-1': '#f6f7fa',
        'surface-2': '#fbfbfd',
        'text-primary': '#1b1b1f',
        'text-secondary': '#43454d',
        'text-muted': '#5c5f68',
      },
    },
  },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#1c1d22',
        'surface-1': '#24252b',
        'surface-2': '#2b2c33',
        'surface-3': '#2f3037',
        'text-primary': '#f3f3f5',
        'text-secondary': '#cfd0d6',
        'text-muted': '#a9abb3',
      },
    },
    roles: { accent: '#4cc2ff' },
  },
})

// A still, heavily blurred "wallpaper" under a neutral wash: the Mica look.
const SCENE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<style>
.base{fill:#e9ecf3}
.wash{fill:#f3f4f8;opacity:0.62}
.b1{fill:#9cc3ff}.b2{fill:#c9b6ff}.b3{fill:#a6e3e0}.b4{fill:#ffd2b8}
@media (prefers-color-scheme: dark){
.base{fill:#16171c}
.wash{fill:#1e1f25;opacity:0.7}
.b1{fill:#1f4f9a}.b2{fill:#4a2f86}.b3{fill:#145a63}.b4{fill:#6a3a2c}
}
</style>
<defs><filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="140"/></filter></defs>
<rect class="base" width="1600" height="1000"/>
<g filter="url(#blur)">
<ellipse class="b1" cx="250" cy="180" rx="520" ry="360"/>
<ellipse class="b2" cx="1400" cy="220" rx="480" ry="340"/>
<ellipse class="b3" cx="1250" cy="900" rx="560" ry="320"/>
<ellipse class="b4" cx="300" cy="920" rx="420" ry="280"/>
</g>
<rect class="wash" width="1600" height="1000"/>
</svg>`

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: 'mica', glass: { blur: 30, opacity: 0.55 } },
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    const set = await $.theme.set(LOOK)

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)

    return <Svg source={SCENE} alt="Soft blurred wallpaper tint, Windows Mica style" />
  })
}
