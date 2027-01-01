"""最初に1回だけ：置き場所へ写す、保管庫を選ぶ、Whisperを下ろす、サインイン時に待つようにする。setup.bat から呼ばれる。
外す時は setup.bat の代わりに uninstall.bat。文字起こしとノートは残る。"""
import glob, os, shutil, subprocess, sys
import core
here = os.path.dirname(os.path.abspath(__file__)); RUN = r"Software\Microsoft\Windows\CurrentVersion\Run"
def reg(value):
    import winreg
    with winreg.CreateKey(winreg.HKEY_CURRENT_USER, RUN) as k:
        if value: winreg.SetValueEx(k, "rokuon-nikki", 0, winreg.REG_SZ, value)
        else:
            try: winreg.DeleteValue(k, "rokuon-nikki")
            except FileNotFoundError: pass
def link(pyw, app):
    q = lambda s: "'" + s.replace("'", "''") + "'"
    subprocess.run(["powershell", "-NoProfile", "-Command", f"$d=[Environment]::GetFolderPath('Desktop');$s=(New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path $d 'Rokuon Nikki.lnk'));$s.TargetPath={q(pyw)};$s.Arguments={q(chr(34) + app + chr(34))};$s.Save()"], check=False)
def vaults():
    h = os.path.expanduser("~"); roots = [os.path.join(h, "iCloudDrive", "iCloud~md~obsidian"), os.path.join(h, "iCloudDrive", "Obsidian"), os.path.join(h, "Documents"), h]
    return sorted({os.path.dirname(p) for r in roots for p in glob.glob(os.path.join(glob.escape(r), "*", ".obsidian"))}, key=lambda p: (os.path.basename(p) != "secretary", p))
def main():
    if "--remove" in sys.argv: reg(None); print("自動で待つのをやめました。動いている時は、窓の「終了」を押してください。"); return
    import tkinter as tk
    from tkinter import filedialog, messagebox
    r = tk.Tk(); r.withdraw(); r.attributes("-topmost", True)
    cfg = core.read_json("config.json", {}); v = cfg.get("vault") or next(iter(vaults()), "")
    if not v or not messagebox.askyesno("録音日記", f"日記の入っているObsidianの保管庫は、ここで合っていますか？\n\n{v}\n\n日記の場所：{core.BASE['note'] if 'note' not in cfg else cfg['note']}"):
        v = filedialog.askdirectory(title="Obsidianの保管庫（.obsidian のあるフォルダ）を選んでください", initialdir=v or os.path.expanduser("~"))
        if not v: sys.exit("保管庫が選ばれなかったので、やめました。")
    if not os.path.isdir(os.path.join(v, ".obsidian")) and not messagebox.askyesno("録音日記", "このフォルダには .obsidian がありません。本当にここでいいですか？"): sys.exit("やめました。")
    core.write_json("config.json", {**core.BASE, **cfg, "vault": os.path.normpath(v)})
    w = os.path.join(core.HOME, "words.txt")
    if not os.path.exists(w):
        with open(w, "w", encoding="utf-8-sig") as f: f.write("# よく出る人の名前や言葉を、1行に1つ書くと、聞き取りとまとめの表記が合いやすくなる\n")
    print("Whisperを下ろしています（約3GB。初回だけ）..."); ears = core.Ears(core.config()); ears.load(); print("用意できました。")
    try: print("Claude Code:", core.claude("「OK」とだけ答えてください。", core.config()))
    except Exception as e: messagebox.showwarning("録音日記", f"文字起こしはできますが、まとめに使うClaude Codeがまだ使えません。\n「claude」を開いてログインしてください。\n\n{e}")
    pyw, app = os.path.join(os.path.dirname(sys.executable), "pythonw.exe"), os.path.join(here, "app.py")
    reg(f'"{pyw}" "{app}" --hidden'); link(pyw, app); subprocess.Popen([pyw, app])
    messagebox.showinfo("録音日記", "用意ができました。録音機をUSBでつなぐと、「文字起こしを始めますか？」と出ます。")
if __name__ == "__main__": main()
