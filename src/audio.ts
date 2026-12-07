/* 合成音效已停用。
   这个文件曾经用 Web Audio 实时合成 whoosh / flash / chime / 心电监护 / 秒针，
   现在游戏里只使用 `public/sfx` 与 `public/bgm` 下的真实音频素材，
   所以这里保留同名接口、不再发出任何声音，避免各组件调用处报错。 */

type LoopMode = 'ecg' | 'tick' | null

class SoundEngine {
  muted = false

  unlock(): void {}
  setMuted(muted: boolean): void {
    this.muted = muted
  }
  play(_name: 'whoosh' | 'flash' | 'chime' | 'soft' | 'ring'): void {}
  setLoop(_mode: LoopMode): void {}
  stopAll(): void {}
}

export const sound = new SoundEngine()
