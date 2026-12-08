import type { EngineInterface, Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'
import { buildScene } from './scene'

const PLUGIN = 'snowy-noel'
const SCENE_ID = 'snowy-noel'

// Claude's warm beige surfaces; clay accent, olive success, ornament gold for warning.
const { theme, problems } = makeColors({
  label: 'Snowy Noel',
  only: 'light',
  roles: { accent: '#c96442', danger: '#b3261e', success: '#5e7047', warning: '#a8741a', pro: '#6d4a9a' },
  light: {
    gray: {
      anchors: {
        'surface-0': '#f0eee6',
        'surface-1': '#f5f4ed',
        'surface-2': '#faf9f5',
        'text-primary': '#29261b',
        'text-secondary': '#4d4a40',
        'text-muted': '#67635a',
      },
    },
  },
})

const LOOK: ThemeSetArgs = {
  colors: theme,
  backdrop: { scene: SCENE_ID, glass: { blur: 14, tint: '#f5f3ec', opacity: 0.45 } },
  overrideColorScheme: 'light',
}

let scene: string | undefined

async function apply($: EngineInterface): Promise<string> {
  const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

  if (unpainted !== undefined) {
    $.ui.toast(unpainted)
  }

  const set = await $.theme.set(LOOK)

  return set.isDrawn ? 'Snowy Noel 已应用。' : `Snowy Noel 已设置，但当前窗口不绘制主题：${set.reason}`
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({ name: 'noel', description: '重新应用 Snowy Noel 圣诞雪地主题' })
    await apply($)

    return next(e)
  })

  on('command.run', { command: 'noel' }, async $ => ({ text: await apply($) }))

  on('ui.render', { component: 'Backdrop' }, ($, e, next) => {
    if (e.props.plugin !== PLUGIN || e.props.scene !== SCENE_ID) {
      return next(e)
    }
    if (e.surface !== 'desktop' && e.surface !== 'mobile') {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    scene ??= buildScene()

    return <Svg source={scene} alt="像素格子画的晴天雪地：远中近三层雪坡和松树，左下角低头吃草的驯鹿，右边装饰好的圣诞树，圣诞老人驾驯鹿雪橇从天上来回飞过，字符雪花慢慢飘落" isInteractive />
  })
}
