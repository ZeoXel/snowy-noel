# Snowy Noel

为 Claude Code 桌面端浅色窗口做的圣诞主题：用 ASCII 格子画的晴天雪地，配 Claude 的米色。

A light-window Christmas theme for the Claude Code desktop app: a sunny snowy morning drawn on an ASCII tile grid, in Claude's warm beige.

![Snowy Noel 背景场景](assets/screenshot.png)

- 远、中、近三层雪坡，越远越淡、松树越小，模拟纵深
- 右边是一棵装饰好的圣诞树，树上的小灯会慢慢闪，树下放着礼物
- 左下角有一只驯鹿，会低头吃雪、再抬头
- 圣诞老人驾着驯鹿雪橇在左上角天空缓缓飘动，驯鹿会迈腿
- 画面按左中右三栏布局：中间对话栏后面只放远处的淡色山谷、小木屋和小松，雪也下得更稀，在毛玻璃下化成柔和的轮廓
- 格子太阳的光晕会慢慢变亮变暗，`*` `+` 字符雪花分两层飘落
- 界面底色用米色（`#f0eee6`），主色是陶土橙
- 系统开启"减少动态效果"时，画面停成一张完整的静止图

## 安装 / Install

在终端里的 Claude Code 会话中输入：

```text
/plugin install snowy-noel --marketplace ZeoXel/snowy-noel
```

先回答 `y` 添加 marketplace，再选择安装范围。

在 shell 里安装：

```bash
claude plugin install snowy-noel --marketplace ZeoXel/snowy-noel
```

在桌面 app 里（不能用 `/plugin` 时）：点输入框旁的 **+** → Plugins → Add marketplace，填 `ZeoXel/snowy-noel`，再选 Add plugin。

## 使用 / Usage

- 主题在会话开始时自动应用
- `/noel`：重新应用主题，比如被其他主题插件覆盖之后
- 如果还装了 theme-examples 之类的主题插件，先用 `/custom-theme off` 关掉它，不然它每轮都会把背景换回去

需要支持主题背景的 Claude 桌面端版本。

## 许可 / License

MIT
