"""録音日記（tools/voice）のテスト。python3 tests/voice_test.py 　Whisperもパソコンの部品も要らない"""
import os, sys, tempfile, time, unittest, wave, json
os.environ["ROKUON_HOME"] = tempfile.mkdtemp()
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "tools", "voice"))
import core

class Ears:
    def __init__(self): self.out = {}; self.n = 0; self.bad = False
    def rest(self): pass
    def hear(self, path, tell, stop):
        self.n += 1; tell(1)
        if self.bad: raise RuntimeError("memory")
        if stop(): raise core.Stop()
        return self.out.get(os.path.basename(path).split("_", 1)[1], [[0, 2, "今日は駅前で山田さんと打ち合わせをして、来週までに見積もりを送る約束をした。"]])

class T(unittest.TestCase):
    def setUp(self):
        import shutil
        shutil.rmtree(core.HOME, ignore_errors=True); os.makedirs(core.HOME)
        self.v, self.rec = tempfile.mkdtemp(), tempfile.mkdtemp(); core.write_json("config.json", {"vault": self.v}); self.asked = []; self.down = False; self.make()
    def make(self):
        def ask(text, cfg):
            self.asked.append(text)
            if self.down: raise RuntimeError("limit")
            return f"### その日のこと\nまとめ{len(self.asked)}"
        self.ears = Ears(); self.w = core.Work(ask=ask, ears=self.ears)
    def wav(self, name, sec=3):
        p = os.path.join(self.rec, name); os.makedirs(os.path.dirname(p), exist_ok=True)
        with wave.open(p, "w") as w: w.setnchannels(1); w.setsampwidth(3); w.setframerate(16000); w.writeframes(b"\1\2\3" * 16000 * sec)
        return p
    def take(self): self.w.give("take", [("AB", core.scan("AB", self.rec, set(self.w.s["files"])))]); self.run_()
    def run_(self):
        for _ in range(50):
            self.w.guarded = 0
            for a, _, ns in os.walk(self.v):   # 書いた直後は触らないので、時間がたったことにする
                for n in ns: os.utime(os.path.join(a, n), (time.time() - 60,) * 2)
            if not self.w.step(): break
    def note(self, day="2027-01-01"): return core.note_path(day, self.w.cfg)
    def put(self, text, day="2027-01-01"):   # アプリが丸ごと上書きしたのと同じ
        p = self.note(day); os.makedirs(os.path.dirname(p), exist_ok=True)
        with open(p, "w", encoding="utf-8", newline="") as f: f.write(text)
        os.utime(p, (time.time() - 60,) * 2)
    def read(self, day="2027-01-01"): return core.read_note(self.note(day))

    def test_waits_for_note_then_same_page(self):
        src = self.wav("DJI/TX01_MIC001_20270101_100000.wav"); self.take()
        self.assertTrue(os.path.exists(src)); self.assertFalse(os.path.exists(self.note()))
        self.put("---\ndate: 2027-01-01\n---\n\n- 天気：晴れ\n"); self.run_(); t = self.read()
        self.assertTrue(t.startswith("---\ndate: 2027-01-01\n---\n\n- 天気：晴れ\n")); self.assertIn("## 録音から\n### その日のこと\nまとめ1", t)
    def test_comes_back_after_app_overwrites(self):
        self.put("A\n"); self.wav("a_20270101_100000.wav"); self.take(); self.put("B\n"); self.run_()
        self.assertTrue(self.read().startswith("B\n")); self.assertEqual(self.read().count("## 録音から"), 1)
        before = self.read(); self.put(before); self.run_(); self.assertEqual(self.read(), before); self.assertEqual(len(self.asked), 1)
    def test_append_mode_text_after_block_is_kept(self):
        self.put("A\n"); self.wav("a_20270101_100000.wav"); self.take(); self.put(self.read() + "\n## 追記 21:00\nあと\n"); self.wav("b_20270101_120000.wav"); self.take()
        self.assertIn("## 追記 21:00\nあと\n", self.read()); self.assertIn("まとめ2", self.read()); self.assertNotIn("まとめ1", self.read())
    def test_hand_edit_is_kept(self):
        self.put("A\n"); self.wav("a_20270101_100000.wav"); self.take(); self.put(self.read().replace("まとめ1", "直した文")); self.run_()
        self.put("A2\n"); self.run_(); self.assertIn("直した文", self.read())
        self.wav("b_20270101_120000.wav"); self.take(); self.assertIn("直した文", self.read()); self.assertIn("### あとから届いた録音\n#### その日のこと\nまとめ2", self.read())
        self.put(core.put_block(self.read(), "")); self.run_(); self.assertNotIn("直した文", self.read())
    def test_four_am(self):
        self.ears.out["a_20270102_033000.wav"] = [[0, 2, "まだ起きている。" * 5], [3600, 3602, "おはよう、よく寝た。" * 5]]
        self.wav("a_20270102_033000.wav"); self.take(); self.assertEqual(sorted(self.w.s["days"]), ["2027-01-01", "2027-01-02"])
    def test_no_double_and_orig(self):
        self.wav("a_20270101_100000.wav"); self.wav("a_20270101_100000_orig.wav"); self.assertEqual([f["name"] for f in core.scan("AB", self.rec)], ["a_20270101_100000.wav"])
        self.take(); self.take(); self.assertEqual(self.ears.n, 1)
    def test_claude_fails_then_retry(self):
        self.put("A\n"); self.down = True; self.wav("a_20270101_100000.wav"); self.take(); self.assertEqual(self.read(), "A\n"); self.assertEqual(len(self.asked), 1)
        self.down = False; self.make(); self.run_(); self.assertIn("まとめ", self.read()); self.assertEqual(self.ears.n, 0)   # 開き直しても、文字起こしはやり直さない
    def test_hear_fails_three_times(self):
        self.ears.bad = True; self.wav("a_20270101_100000.wav"); self.take(); f = next(iter(self.w.s["files"].values())); self.assertEqual((f["status"], self.ears.n), ("failed", 3))
    def test_makes_note_after_wait(self):
        self.wav("a_20270101_100000.wav"); self.take(); self.w.s["days"]["2027-01-01"]["at"] -= 40 * 3600; self.run_(); self.assertTrue(self.read().startswith("---\ndate: 2027-01-01\n---\n\n%%録音ここから"))
    def test_crlf_and_changed_under_us(self):
        self.assertEqual(core.put_block("a\r\nb\r\n", "x").count("\r\n"), 6); self.put("A"); self.assertFalse(core.write_note(self.note(), "old", "new")); self.assertEqual(self.read(), "A")
    def test_unplugged(self):
        p = self.wav("a_20270101_100000.wav"); found = core.scan("AB", self.rec); os.remove(p); self.w.give("take", [("AB", found)]); self.run_(); self.assertEqual(self.w.s["files"], {})
    def test_quiet_day(self):
        self.ears.out["a_20270101_100000.wav"] = [[0, 1, "うん"]]; self.put("A\n"); self.wav("a_20270101_100000.wav"); self.take(); self.assertEqual((self.asked, self.read()), ([], "A\n"))
    def test_cut_at_silence(self):
        from types import SimpleNamespace as N
        W = lambda a, b, w: N(start=a, end=b, word=w)
        self.assertEqual(core.cut(N(start=0, end=130, text="朝昼", words=[W(0, 1, "朝"), W(1, 2, "だ"), W(129, 130, "昼")])), [(0, 2, "朝だ"), (129, 130, "昼")]); self.assertEqual(core.cut(N(start=0, end=1, text=" あ", words=None)), [(0, 1, "あ")])
    def test_ghost_and_long(self):
        self.assertTrue(core.GHOST.match("ご視聴ありがとうございました。")); self.assertFalse(core.GHOST.match("字幕の付け方を、あとで山田さんに聞いておく"))
        core.summarize("d", ["12:00 " + "あ" * 1000] * 100, core.config(), lambda t, c: self.asked.append(t) or "x"); self.assertEqual(len(self.asked), 3)
if __name__ == "__main__": unittest.main()
