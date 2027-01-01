"""録音日記の画面。サインインの後ろで待ち、録音機がつながったら「始めますか」と聞く。もう一度開くと、進み具合の窓を出す。"""
import ctypes, os, queue, socket, sys, threading, time, traceback
import tkinter as tk
from tkinter import ttk
import core

PORT = 47615
BG, INK, SUB, ACC = "#1d1a26", "#f3eef8", "#b9aecb", "#8f6bd1"

def power():
    """(充電器につながっているか, 電池の残り%)"""
    if not core.WIN: return True, 100
    class P(ctypes.Structure): _fields_ = [("ac", ctypes.c_ubyte), ("flag", ctypes.c_ubyte), ("left", ctypes.c_ubyte), ("x", ctypes.c_ubyte), ("a", ctypes.c_uint32), ("b", ctypes.c_uint32)]
    p = P(); ctypes.windll.kernel32.GetSystemPowerStatus(ctypes.byref(p)); return p.ac != 0, p.left
def awake(on):
    if core.WIN: ctypes.windll.kernel32.SetThreadExecutionState(0x80000000 | (1 if on else 0))

class App:
    def __init__(self, hidden=False, find=core.drives):
        self.find, self.q, self.seen, self.asking, self.said = find, queue.Queue(), set(), None, ""
        self.work = core.Work(show=lambda **k: self.q.put(k))
        r = self.root = tk.Tk(); r.title("録音日記"); r.configure(bg=BG, padx=22, pady=18); r.resizable(False, False); r.protocol("WM_DELETE_WINDOW", r.withdraw)
        ttk.Style().theme_use("clam"); ttk.Style().configure("K.Horizontal.TProgressbar", troughcolor="#332d42", background=ACC, borderwidth=0)
        self.text = self.label(r, "はじめています", 12); self.text.pack(anchor="w")
        self.bar = ttk.Progressbar(r, length=400, maximum=1, style="K.Horizontal.TProgressbar"); self.bar.pack(pady=12, fill="x")
        self.news = self.label(r, "", 10, SUB); self.news.pack(anchor="w")
        row = tk.Frame(r, bg=BG); row.pack(fill="x", pady=(14, 0))
        self.hold = self.button(row, "一時停止", self.pause); self.hold.pack(side="left"); self.button(row, "窓を閉じる（裏で続ける）", r.withdraw).pack(side="left", padx=8); self.button(row, "終了", self.leave).pack(side="right")
        if hidden: r.withdraw()
        threading.Thread(target=self.run, daemon=True).start(); threading.Thread(target=self.watch, daemon=True).start(); self.tick()
    def label(self, at, text, size, fg=INK): return tk.Label(at, text=text, bg=BG, fg=fg, font=("Yu Gothic UI", size), wraplength=400, justify="left")
    def button(self, at, text, f, main=False): return tk.Button(at, text=text, command=f, bg=ACC if main else "#332d42", fg="white", activebackground=ACC, activeforeground="white", relief="flat", padx=14, pady=7, font=("Yu Gothic UI", 10, "bold" if main else "normal"), cursor="hand2")
    def pause(self): self.work.paused = not self.work.paused; self.hold.config(text="再開" if self.work.paused else "一時停止")
    def leave(self): self.work.quit = True; self.root.destroy()
    def front(self): self.root.deiconify(); self.root.attributes("-topmost", True); self.root.after(400, lambda: self.root.attributes("-topmost", False))

    def run(self):     # 仕事の係
        if core.WIN:
            k = ctypes.windll.kernel32; k.GetCurrentProcess.restype = ctypes.c_void_p; k.SetPriorityClass(ctypes.c_void_p(k.GetCurrentProcess()), 0x4000)   # ほかの作業を重くしない
        while not self.work.quit:
            try: awake(self.work.busy()); did = self.work.step()
            except Exception: core.log(traceback.format_exc()); did = False; self.q.put({"say": "うまくいかない所がありました（log.txt に控えました）"}); time.sleep(30)
            if not did: time.sleep(2)
    def watch(self):   # 録音機を見つける係
        while not self.work.quit:
            try:
                now = self.find(); ids = {d[0] for d in now}; self.seen &= ids; new = [d for d in now if d[0] not in self.seen]
                if new and not self.asking:
                    time.sleep(3); found = []   # 送信機が2つある時に、そろうのを待つ
                    for serial, name, root in self.find():
                        if serial in self.seen: continue
                        self.seen.add(serial); known = self.work.s["devices"].get(serial)
                        if known == "no": continue
                        if fs := core.scan(serial, root, set(self.work.s["files"])): found.append((serial, fs, name, known))
                    if found: self.asking = True; self.q.put({"ask": found})
            except OSError as e: core.log("見張り", repr(e))
            time.sleep(3)
    def tick(self):
        try:
            while True:
                m = self.q.get_nowait()
                if m.get("text"): self.text.config(text=m["text"])
                if "part" in m: self.bar.config(value=m["part"] or 0)
                if m.get("say"): self.news.config(text=m["say"])
                if m.get("ask"): self.question(m["ask"])
                if m.get("front"): self.front()
        except queue.Empty: pass
        self.root.after(200, self.tick)
    def question(self, found):
        w = self.ask_win = tk.Toplevel(self.root, bg=BG, padx=24, pady=20); w.title("録音日記"); w.resizable(False, False); w.attributes("-topmost", True)
        n, gb = sum(len(f[1]) for f in found), sum(x["size"] for f in found for x in f[1]) / 1e9; new = [f for f in found if f[3] != "yes"]
        self.label(w, "文字起こしを始めますか？", 15).pack(anchor="w"); self.label(w, f"{'・'.join(f[2] for f in found)} に、新しい録音が{n}本（{gb:.1f}GB）あります。", 11).pack(anchor="w", pady=(8, 0))
        ac, left = power(); self.label(w, "充電器につないだまま、ふたは開けておいてください。" if ac else f"ノートパソコンが充電されていません（残り{left}%）。時間がかかるので、充電器をつないでください。", 10, SUB if ac else "#ffb4a8").pack(anchor="w", pady=(8, 0))
        def end(f=None):
            if f: f()
            self.asking = None; w.destroy()
        w.protocol("WM_DELETE_WINDOW", end); row = tk.Frame(w, bg=BG); row.pack(fill="x", pady=(18, 0))
        def go(): self.work.paused = False; self.hold.config(text="一時停止"); self.work.give("take", [(f[0], f[1]) for f in found]); self.front()
        b = self.button(row, "始める", lambda: end(go), True); b.pack(side="left"); b.focus_set(); b.bind("<Return>", lambda e: b.invoke()); self.button(row, "あとで", end).pack(side="left", padx=8)
        if new: self.button(row, "この機器では聞かない", lambda: end(lambda: self.work.give("never", [f[0] for f in new]))).pack(side="right")

def main():
    s = socket.socket()
    try: s.bind(("127.0.0.1", PORT))
    except OSError:    # もう動いている：窓を出してもらう
        with socket.create_connection(("127.0.0.1", PORT), 3): return
    s.listen()
    if core.WIN:
        try: ctypes.windll.shcore.SetProcessDpiAwareness(1)
        except Exception: pass
    a = App(hidden="--hidden" in sys.argv)
    def door():
        while True: c, _ = s.accept(); c.close(); a.q.put({"front": True})
    threading.Thread(target=door, daemon=True).start(); a.root.mainloop()
if __name__ == "__main__": main()
