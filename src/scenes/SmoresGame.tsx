import { HtmlMinigame } from './HtmlMinigame'

/* 5.4 烤棉花糖：外部 HTML 游戏。
   结算页里的【再来一次 / 完成烤制】由游戏内注入的脚本渲染，
   点「完成烤制」时它会发 done 消息，这里收到就接回剧情。 */
export function SmoresGame({ onDone }: { onDone: (user?: boolean) => void }) {
  return (
    <HtmlMinigame
      src="/minigames/smores.html"
      title="烤棉花糖"
      hint="烤棉花糖 · 组装 S'mores"
      onDone={onDone}
      ownResult
    />
  )
}
