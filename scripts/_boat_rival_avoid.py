"""纸船小游戏：哥哥的小船会撞穿障碍物。改成前方有障碍时自动绕开。"""
from pathlib import Path

p = Path(r"D:\APP\game\public\minigames\boat.html")
t = p.read_text(encoding="utf-8")

old = """    state.rival.y += ((state.player.y + 345 + Math.sin(now * .0008) * 40) - state.rival.y) * Math.min(1, dt * 1.4);
    state.rival.x = centerAt(state.rival.y) + Math.sin(now * .0009) * 80 + Math.sin(now * .0021) * 20;"""

new = """    state.rival.y += ((state.player.y + 345 + Math.sin(now * .0008) * 40) - state.rival.y) * Math.min(1, dt * 1.4);

    // 哥哥的船：默认顺着主水流慢慢漂，前方有障碍就绕开（不再直接穿过去）
    {
      const ry = state.rival.y;
      const wander = Math.sin(now * .0009) * 80 + Math.sin(now * .0021) * 20;
      let wantX = centerAt(ry) + wander;

      // 往前看一段：找出会挡路的那块，挑空间大的一侧绕
      const LOOK = 260;
      let dodgeX = null;
      for (const o of world.obstacles) {
        const dy = o.y - ry;
        if (dy < -50 || dy > LOOK) continue;
        const clearance = o.r + 34;
        if (Math.abs(wantX - o.x) > clearance) continue;
        const c0 = centerAt(o.y);
        const hw0 = halfWidthAt(o.y) - 42;
        const leftRoom = (o.x - clearance) - (c0 - hw0);
        const rightRoom = (c0 + hw0) - (o.x + clearance);
        dodgeX = o.x + (rightRoom >= leftRoom ? clearance : -clearance);
        break;
      }
      if (dodgeX !== null) wantX = dodgeX;

      // 别撞岸
      const rc = centerAt(ry);
      const rhw = halfWidthAt(ry) - 46;
      wantX = Math.min(rc + rhw, Math.max(rc - rhw, wantX));

      state.rival.x += (wantX - state.rival.x) * Math.min(1, dt * 3.4);
    }"""

if old in t:
    t = t.replace(old, new, 1)
    p.write_text(t, encoding="utf-8")
    print("哥哥小船绕障逻辑已写入")
else:
    print("没匹配到 rival 移动代码")
