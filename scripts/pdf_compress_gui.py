"""
pdf_compress_gui.py — GUI frontend for PDF compression via Ghostscript

Compression pipeline:
  1. Try presets in order: screen → ebook → printer
  2. If target size still not reached, reduce DPI stepwise: 150 → 100 → 72

Requires:
    - tkinter (bundled with standard Python)
    - Ghostscript installed via Homebrew (gs command)
"""

from __future__ import annotations

import os
import queue
import subprocess
import tempfile
import threading
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, font, messagebox, scrolledtext, ttk

_GS_PRESETS = ["screen", "ebook", "printer"]
_GS_DPI_STEPS = [150, 100, 72]
_GS_CMD = "gs"


def _find_gs() -> str:
    brew_gs = "/opt/homebrew/bin/gs"
    if Path(brew_gs).exists():
        return brew_gs
    brew_gs_intel = "/usr/local/bin/gs"
    if Path(brew_gs_intel).exists():
        return brew_gs_intel
    return _GS_CMD


def _compress_pdf(
    input_path: Path,
    output_path: Path,
    preset: str,
    dpi: int | None,
    gs_cmd: str,
) -> subprocess.CompletedProcess:
    cmd = [
        gs_cmd,
        "-sDEVICE=pdfwrite",
        "-dCompatibilityLevel=1.4",
        f"-dPDFSETTINGS=/{preset}",
        "-dNOPAUSE",
        "-dQUIET",
        "-dBATCH",
    ]
    if dpi is not None:
        cmd += [f"-dColorImageResolution={dpi}", f"-dGrayImageResolution={dpi}"]
    cmd += [f"-sOutputFile={output_path}", str(input_path)]
    return subprocess.run(cmd, capture_output=True, text=True, timeout=180)


class App(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("PDF Compress")
        self.resizable(True, True)
        self.minsize(600, 480)
        self.geometry("640, 540")

        self._input_path: Path | None = None
        self._log_queue: queue.Queue[str] = queue.Queue()
        self._running = False
        self._target_mb = tk.StringVar(value="5")

        self._build_ui()
        self._poll_log_queue()

    def _build_ui(self) -> None:
        style = ttk.Style()
        style.configure("Section.TLabelframe.Label", font=("Helvetica Neue", 13, "bold"))
        style.configure("Section.TLabelframe", labelmargins=(0, 0, 0, 4))

        pad = {"padx": 12, "pady": 4}
        section_pady = {"padx": 12, "pady": (12, 4)}

        # ---- Header ----
        header = tk.Frame(self, bg="#2c3e50", height=56)
        header.pack(fill=tk.X)
        header.pack_propagate(False)
        tk.Label(
            header, text="PDF Compress",
            bg="#2c3e50", fg="#ffffff",
            font=("Helvetica Neue", 18, "bold"),
            anchor="w",
        ).pack(side=tk.LEFT, padx=16, pady=10)
        tk.Label(
            header, text="Ghostscript による PDF 圧縮",
            bg="#2c3e50", fg="#95a5a6",
            font=("Helvetica Neue", 11),
            anchor="w",
        ).pack(side=tk.LEFT, padx=(0, 16), pady=10)

        # ---- Description ----
        desc_frame = tk.Frame(self, bg="#ecf0f1")
        desc_frame.pack(fill=tk.X, padx=12, pady=(8, 4))
        tk.Label(
            desc_frame,
            text="  プリセット (screen → ebook → printer) で順次試行し、目標サイズ未達なら DPI を段階的に下げます (150 → 100 → 72)",
            bg="#ecf0f1", fg="#2c3e50",
            font=("Helvetica Neue", 10),
            anchor="w", justify=tk.LEFT, wraplength=600,
        ).pack(fill=tk.X, padx=10, pady=6)

        # ---- Input / Settings ----
        io_frame = ttk.LabelFrame(self, text="入出力", style="Section.TLabelframe")
        io_frame.pack(fill=tk.X, **section_pady)

        # File row
        file_row = ttk.Frame(io_frame)
        file_row.pack(fill=tk.X, padx=10, pady=(6, 2))
        ttk.Label(file_row, text="PDF ファイル:").pack(side=tk.LEFT)
        self._file_label = ttk.Label(file_row, text="未選択", anchor="w", foreground="#7f8c8d")
        self._file_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=(6, 8))
        ttk.Button(file_row, text="ファイルを選択...", command=self._select_file).pack(side=tk.RIGHT)

        # Target size row
        size_row = ttk.Frame(io_frame)
        size_row.pack(fill=tk.X, padx=10, pady=(2, 6))
        ttk.Label(size_row, text="目標サイズ:").pack(side=tk.LEFT)
        self._target_entry = ttk.Entry(size_row, textvariable=self._target_mb, width=8)
        self._target_entry.pack(side=tk.LEFT, padx=(6, 2))
        ttk.Label(size_row, text="MB").pack(side=tk.LEFT)

        # ---- Action + Progress ----
        action_frame = ttk.Frame(self)
        action_frame.pack(fill=tk.X, **pad)

        self._compress_btn = ttk.Button(action_frame, text="圧縮開始", command=self._start_compression)
        self._compress_btn.pack(side=tk.LEFT)

        self._progress_bar = ttk.Progressbar(action_frame, mode="indeterminate", length=200)
        self._progress_bar.pack(side=tk.RIGHT, padx=(8, 0))
        self._progress_label = ttk.Label(action_frame, text="待機中", anchor="w")
        self._progress_label.pack(side=tk.RIGHT, fill=tk.X, expand=True, padx=(12, 4))

        # ---- Log ----
        log_frame = ttk.LabelFrame(self, text="ログ", style="Section.TLabelframe")
        log_frame.pack(fill=tk.BOTH, expand=True, padx=12, pady=(4, 8))
        mono = font.nametofont("TkFixedFont")
        self._log_text = scrolledtext.ScrolledText(
            log_frame, state=tk.DISABLED, wrap=tk.WORD,
            font=mono, height=10, background="#1e1e1e", foreground="#d4d4d4",
            insertbackground="#d4d4d4",
        )
        self._log_text.pack(fill=tk.BOTH, expand=True, padx=6, pady=6)

        # ---- Status bar ----
        self._summary_label = ttk.Label(self, text="", anchor="w", relief=tk.SUNKEN)
        self._summary_label.pack(fill=tk.X, side=tk.BOTTOM, padx=12, pady=(0, 6))

    def _select_file(self) -> None:
        path = filedialog.askopenfilename(
            title="Select PDF file",
            filetypes=[("PDF files", "*.pdf"), ("All files", "*.*")],
        )
        if path:
            self._input_path = Path(path)
            self._file_label.config(text=self._input_path.name)

    def _start_compression(self) -> None:
        if self._running:
            return
        if self._input_path is None:
            messagebox.showwarning("未選択", "PDF ファイルを選択してください。")
            return
        try:
            target_mb = float(self._target_mb.get())
            if target_mb <= 0:
                raise ValueError
        except ValueError:
            messagebox.showwarning("入力エラー", "目標サイズに正の数値を入力してください。")
            return

        self._running = True
        self._compress_btn.config(state=tk.DISABLED)
        self._summary_label.config(text="")
        self._clear_log()
        self._progress_bar.start(10)
        self._progress_label.config(text="処理中...")

        threading.Thread(
            target=self._compression_pipeline,
            args=(self._input_path, target_mb),
            daemon=True,
        ).start()

    def _compression_pipeline(self, input_path: Path, target_mb: float) -> None:
        target_bytes = int(target_mb * 1024 * 1024)
        gs_cmd = _find_gs()
        input_size = input_path.stat().st_size

        self._log_queue.put(f"入力ファイル: {input_path.name}\n")
        self._log_queue.put(f"入力サイズ: {input_size / 1024 / 1024:.2f} MB\n")
        self._log_queue.put(f"目標サイズ: {target_mb:.1f} MB\n")
        self._log_queue.put(f"Ghostscript: {gs_cmd}\n\n")

        if input_size <= target_bytes:
            self._log_queue.put("入力ファイルは既に目標サイズ以下です。\n")
            self._log_queue.put("__DONE__:skip")
            return

        output_path = input_path.parent / f"{input_path.stem}_compressed.pdf"
        best_path: Path | None = None
        best_size: int | None = None
        reached = False

        with tempfile.TemporaryDirectory(prefix="pdf_compress_") as tmp_dir:
            tmp_base = Path(tmp_dir)

            # Phase 1: Try presets
            for preset in _GS_PRESETS:
                self._log_queue.put(f"[プリセット: {preset}] 試行中...\n")
                tmp_out = tmp_base / f"out_{preset}.pdf"
                try:
                    result = _compress_pdf(input_path, tmp_out, preset, None, gs_cmd)
                except subprocess.TimeoutExpired:
                    self._log_queue.put(f"  タイムアウト\n")
                    continue
                if result.returncode != 0:
                    self._log_queue.put(f"  エラー: {result.stderr.strip()}\n")
                    continue
                if not tmp_out.exists():
                    self._log_queue.put(f"  出力ファイルが生成されませんでした\n")
                    continue

                size = tmp_out.stat().st_size
                self._log_queue.put(f"  → {size / 1024 / 1024:.2f} MB\n")

                if best_size is None or size < best_size:
                    best_size = size
                    best_path = tmp_out

                if size <= target_bytes:
                    self._log_queue.put(f"  ✓ 目標サイズ達成\n")
                    reached = True
                    break

            # Phase 2: DPI reduction if target not reached
            if not reached:
                self._log_queue.put(f"\nプリセットで目標未達。DPI 段階的削減を試みます...\n")
                for dpi in _GS_DPI_STEPS:
                    self._log_queue.put(f"[DPI: {dpi}] 試行中...\n")
                    tmp_out = tmp_base / f"out_dpi{dpi}.pdf"
                    try:
                        result = _compress_pdf(input_path, tmp_out, "screen", dpi, gs_cmd)
                    except subprocess.TimeoutExpired:
                        self._log_queue.put(f"  タイムアウト\n")
                        continue
                    if result.returncode != 0:
                        self._log_queue.put(f"  エラー: {result.stderr.strip()}\n")
                        continue
                    if not tmp_out.exists():
                        self._log_queue.put(f"  出力ファイルが生成されませんでした\n")
                        continue

                    size = tmp_out.stat().st_size
                    self._log_queue.put(f"  → {size / 1024 / 1024:.2f} MB\n")

                    if best_size is None or size < best_size:
                        best_size = size
                        best_path = tmp_out

                    if size <= target_bytes:
                        self._log_queue.put(f"  ✓ 目標サイズ達成\n")
                        reached = True
                        break

            if best_path is None or not best_path.exists():
                self._log_queue.put("\n圧縮に失敗しました。\n")
                self._log_queue.put("__DONE__:error")
                return

            import shutil
            shutil.copy2(str(best_path), str(output_path))

        final_size = output_path.stat().st_size
        self._log_queue.put(f"\n出力ファイル: {output_path.name}\n")
        self._log_queue.put(f"出力サイズ: {final_size / 1024 / 1024:.2f} MB\n")
        ratio = (1 - final_size / input_size) * 100
        self._log_queue.put(f"圧縮率: {ratio:.1f}%\n")

        if reached:
            self._log_queue.put(f"__DONE__:success:{final_size}:{output_path}")
        else:
            self._log_queue.put(f"__DONE__:warn:{final_size}:{output_path}")

    def _poll_log_queue(self) -> None:
        try:
            while True:
                msg = self._log_queue.get_nowait()
                if msg.startswith("__DONE__:"):
                    parts = msg.split(":", 3)
                    status = parts[1]
                    self._progress_bar.stop()
                    self._running = False
                    self._compress_btn.config(state=tk.NORMAL)

                    if status == "skip":
                        self._progress_label.config(text="完了")
                        self._summary_label.config(
                            text="入力ファイルは既に目標サイズ以下です。圧縮不要。"
                        )
                    elif status == "error":
                        self._progress_label.config(text="エラー")
                        self._summary_label.config(text="圧縮に失敗しました。")
                        messagebox.showerror("エラー", "圧縮に失敗しました。ログを確認してください。")
                    elif status == "success":
                        final_mb = int(parts[2]) / 1024 / 1024
                        out_name = Path(parts[3]).name if len(parts) > 3 else ""
                        self._progress_label.config(text="完了")
                        self._summary_label.config(
                            text=f"完了: {out_name}  ({final_mb:.2f} MB) — 目標サイズ達成"
                        )
                    elif status == "warn":
                        final_mb = int(parts[2]) / 1024 / 1024
                        out_name = Path(parts[3]).name if len(parts) > 3 else ""
                        self._progress_label.config(text="警告: 目標サイズ未達")
                        self._summary_label.config(
                            text=f"警告: {out_name}  ({final_mb:.2f} MB) — 目標サイズに達しませんでした"
                        )
                        messagebox.showwarning(
                            "目標サイズ未達",
                            f"最大限圧縮しましたが、目標サイズに達しませんでした。\n"
                            f"出力サイズ: {final_mb:.2f} MB\n"
                            f"出力ファイル: {out_name}",
                        )
                else:
                    self._append_log(msg)
        except queue.Empty:
            pass
        self.after(50, self._poll_log_queue)

    def _append_log(self, text: str) -> None:
        self._log_text.config(state=tk.NORMAL)
        self._log_text.insert(tk.END, text)
        self._log_text.see(tk.END)
        self._log_text.config(state=tk.DISABLED)

    def _clear_log(self) -> None:
        self._log_text.config(state=tk.NORMAL)
        self._log_text.delete("1.0", tk.END)
        self._log_text.config(state=tk.DISABLED)


def main() -> None:
    app = App()
    app.mainloop()


if __name__ == "__main__":
    main()
