"""
ai_rgb_to_cmyk_gui.py — GUI frontend for RGB→CMYK conversion

3-phase pipeline:
  1. Illustrator: export embedded images as TIFF
  2. Photoshop: convert TIFFs from RGB to CMYK (Japan Color 2001 Coated, Perceptual)
  3. Illustrator: reimport converted images, convert doc to CMYK, fix gray→K-only

Requires:
    - tkinter (bundled with standard Python)
    - Adobe Illustrator + Photoshop installed
"""

from __future__ import annotations

import json
import os
import queue
import shutil
import subprocess
import tempfile
import threading
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, font, messagebox, scrolledtext, ttk

import sys
if getattr(sys, 'frozen', False):
    _SCRIPT_DIR = Path(sys._MEIPASS)
else:
    _SCRIPT_DIR = Path(__file__).parent
_AI_JSX_PATH = _SCRIPT_DIR / "ai_rgb_to_cmyk.jsx"
_PS_JSX_PATH = _SCRIPT_DIR / "ps_convert_cmyk.jsx"


def _run_osascript(app_name: str, jsx_path: str, timeout: int = 3600) -> subprocess.CompletedProcess:
    script = (
        f'tell application "{app_name}"\n'
        f'  activate\n'
        f'  do javascript file "{jsx_path}"\n'
        f'end tell'
    )
    return subprocess.run(
        ["osascript", "-e", script],
        capture_output=True,
        text=True,
        timeout=timeout,
    )


class App(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("AI RGB to CMYK Converter")
        self.resizable(True, True)
        self.minsize(640, 480)

        self._selected_files: list[Path] = []
        self._output_dir: Path | None = None
        self._log_queue: queue.Queue[str] = queue.Queue()
        self._running = False
        self._progress_file: Path | None = None
        self._last_progress_pos = 0

        self._mode = tk.StringVar(value="single")
        self._enable_gray_to_k = tk.BooleanVar(value=True)
        self._gray_threshold = tk.IntVar(value=9)
        self._enable_k_rounding = tk.BooleanVar(value=True)
        self._k_rounding_threshold = tk.IntVar(value=93)
        self._enable_ps_convert = tk.BooleanVar(value=True)
        self._enable_pre_convert = tk.BooleanVar(value=True)

        self._build_ui()
        self._poll_log_queue()

    def _build_ui(self) -> None:
        pad = {"padx": 8, "pady": 4}

        # About panel
        about_frame = ttk.LabelFrame(self, text="About")
        about_frame.pack(fill=tk.X, **pad)
        about_text = (
            "AI RGB to CMYK Converter\n"
            "Adobe Illustrator .ai ファイルを RGB から CMYK カラースペースに変換するツールです。\n\n"
            "3フェーズパイプライン:\n"
            "  1. Illustrator: 埋め込み画像を PSD としてエクスポート\n"
            "  2. Photoshop: PSD を Japan Color 2001 Coated プロファイルで CMYK 変換\n"
            "  3. Illustrator: CMYK変換 + グレー→Kチャンネル単色化 + 変換済み画像を再配置・保存\n\n"
            "動作要件: macOS, Adobe Illustrator, Adobe Photoshop"
        )
        ttk.Label(about_frame, text=about_text, justify=tk.LEFT, anchor="w").pack(
            fill=tk.X, padx=6, pady=4
        )

        # Conversion Options panel
        opts_frame = ttk.LabelFrame(self, text="Conversion Options")
        opts_frame.pack(fill=tk.X, **pad)

        ttk.Checkbutton(
            opts_frame, text="グレー→K単色変換を有効にする", variable=self._enable_gray_to_k
        ).grid(row=0, column=0, sticky=tk.W, padx=6, pady=2)
        ttk.Label(opts_frame, text="閾値").grid(row=0, column=1, padx=(8, 2), pady=2)
        self._gray_threshold_entry = ttk.Entry(opts_frame, textvariable=self._gray_threshold, width=5)
        self._gray_threshold_entry.grid(row=0, column=2, padx=2, pady=2)

        ttk.Checkbutton(
            opts_frame, text="K値丸め込みを有効にする (≥N → 100%)", variable=self._enable_k_rounding
        ).grid(row=1, column=0, sticky=tk.W, padx=6, pady=2)
        ttk.Label(opts_frame, text="閾値").grid(row=1, column=1, padx=(8, 2), pady=2)
        self._k_rounding_threshold_entry = ttk.Entry(
            opts_frame, textvariable=self._k_rounding_threshold, width=5
        )
        self._k_rounding_threshold_entry.grid(row=1, column=2, padx=2, pady=2)

        ttk.Checkbutton(
            opts_frame,
            text="Photoshop ICC プロファイル変換を有効にする",
            variable=self._enable_ps_convert,
        ).grid(row=2, column=0, columnspan=3, sticky=tk.W, padx=6, pady=2)

        ttk.Checkbutton(
            opts_frame,
            text="convertSampleColor 事前色変換を有効にする",
            variable=self._enable_pre_convert,
        ).grid(row=3, column=0, columnspan=3, sticky=tk.W, padx=6, pady=2)

        self._enable_gray_to_k.trace_add("write", self._on_gray_to_k_changed)
        self._enable_k_rounding.trace_add("write", self._on_k_rounding_changed)

        # Mode toggle
        mode_frame = ttk.Frame(self)
        mode_frame.pack(fill=tk.X, **pad)
        ttk.Label(mode_frame, text="Mode:").pack(side=tk.LEFT, padx=(0, 4))
        ttk.Radiobutton(
            mode_frame, text="Single File", variable=self._mode, value="single",
            command=self._on_mode_change,
        ).pack(side=tk.LEFT, padx=4)
        ttk.Radiobutton(
            mode_frame, text="Folder Batch", variable=self._mode, value="folder",
            command=self._on_mode_change,
        ).pack(side=tk.LEFT, padx=4)

        # Input Files frame
        self._file_frame = ttk.LabelFrame(self, text="Input Files")
        self._file_frame.pack(fill=tk.X, **pad)

        self._single_inner = ttk.Frame(self._file_frame)
        self._file_label = ttk.Label(self._single_inner, text="No files selected", anchor="w")
        self._file_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6, pady=4)
        ttk.Button(self._single_inner, text="Select Files...", command=self._select_files).pack(
            side=tk.RIGHT, padx=6, pady=4
        )

        self._folder_inner = ttk.Frame(self._file_frame)
        self._folder_label = ttk.Label(self._folder_inner, text="No folder selected", anchor="w")
        self._folder_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6, pady=4)
        ttk.Button(
            self._folder_inner, text="Select Source Folder...", command=self._select_folder
        ).pack(side=tk.RIGHT, padx=6, pady=4)

        self._single_inner.pack(fill=tk.X)

        # Output Directory frame
        out_frame = ttk.LabelFrame(self, text="Output Directory")
        out_frame.pack(fill=tk.X, **pad)
        self._out_label = ttk.Label(out_frame, text="No directory selected", anchor="w")
        self._out_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6, pady=4)
        ttk.Button(out_frame, text="Select Directory...", command=self._select_output_dir).pack(
            side=tk.RIGHT, padx=6, pady=4
        )

        # Progress frame
        progress_frame = ttk.Frame(self)
        progress_frame.pack(fill=tk.X, **pad)
        self._progress_label = ttk.Label(progress_frame, text="Ready", anchor="w")
        self._progress_label.pack(side=tk.LEFT, fill=tk.X, expand=True)
        self._progress_bar = ttk.Progressbar(progress_frame, mode="determinate", length=200)
        self._progress_bar.pack(side=tk.RIGHT, padx=(8, 0))

        self._convert_btn = ttk.Button(self, text="Convert", command=self._start_conversion)
        self._convert_btn.pack(pady=(4, 2))

        log_frame = ttk.LabelFrame(self, text="Log")
        log_frame.pack(fill=tk.BOTH, expand=True, **pad)
        mono = font.nametofont("TkFixedFont")
        self._log_text = scrolledtext.ScrolledText(
            log_frame, state=tk.DISABLED, wrap=tk.WORD,
            font=mono, height=14, background="#1e1e1e", foreground="#d4d4d4",
            insertbackground="#d4d4d4"
        )
        self._log_text.pack(fill=tk.BOTH, expand=True, padx=4, pady=4)

        self._summary_label = ttk.Label(self, text="", anchor="w", relief=tk.SUNKEN)
        self._summary_label.pack(fill=tk.X, side=tk.BOTTOM, padx=8, pady=(0, 4))

    def _select_files(self) -> None:
        paths = filedialog.askopenfilenames(
            title="Select .ai files",
            filetypes=[("Adobe Illustrator", "*.ai"), ("All files", "*.*")],
        )
        if paths:
            self._selected_files = [Path(p) for p in paths]
            count = len(self._selected_files)
            label = self._selected_files[0].name if count == 1 else f"{count} files selected"
            self._file_label.config(text=label)

    def _select_output_dir(self) -> None:
        directory = filedialog.askdirectory(title="Select output directory")
        if directory:
            self._output_dir = Path(directory)
            self._out_label.config(text=str(self._output_dir))

    def _select_folder(self) -> None:
        directory = filedialog.askdirectory(title="Select source folder")
        if directory:
            folder = Path(directory)
            ai_files = sorted(folder.glob("*.ai"))
            if not ai_files:
                messagebox.showwarning("No .ai files", "選択されたフォルダに .ai ファイルが見つかりませんでした。")
                self._folder_label.config(text="No folder selected")
                self._selected_files = []
            else:
                self._selected_files = ai_files
                self._folder_label.config(
                    text=f"フォルダ選択済み: {directory} ({len(ai_files)} 件の .ai ファイル)"
                )

    def _on_mode_change(self) -> None:
        self._selected_files = []
        if self._mode.get() == "single":
            self._folder_inner.pack_forget()
            self._single_inner.pack(fill=tk.X)
            self._file_label.config(text="No files selected")
        else:
            self._single_inner.pack_forget()
            self._folder_inner.pack(fill=tk.X)
            self._folder_label.config(text="No folder selected")

    def _on_gray_to_k_changed(self, *_: object) -> None:
        state = tk.NORMAL if self._enable_gray_to_k.get() else tk.DISABLED
        self._gray_threshold_entry.config(state=state)

    def _on_k_rounding_changed(self, *_: object) -> None:
        state = tk.NORMAL if self._enable_k_rounding.get() else tk.DISABLED
        self._k_rounding_threshold_entry.config(state=state)

    def _start_conversion(self) -> None:
        if self._running:
            return
        if not self._selected_files:
            messagebox.showwarning("No files", "Please select at least one .ai file.")
            return
        if self._output_dir is None:
            messagebox.showwarning("No output directory", "Please select an output directory.")
            return

        self._output_dir.mkdir(parents=True, exist_ok=True)
        self._running = True
        self._convert_btn.config(state=tk.DISABLED)
        self._summary_label.config(text="")
        self._clear_log()

        threading.Thread(target=self._conversion_pipeline, daemon=True).start()

    # ------------------------------------------------------------------
    # 3-phase pipeline
    # ------------------------------------------------------------------

    def _conversion_pipeline(self) -> None:
        tmp_dir = Path(tempfile.mkdtemp(prefix="ai_cmyk_"))
        progress_fd, progress_path = tempfile.mkstemp(suffix=".txt", prefix="ai_cmyk_progress_")
        os.close(progress_fd)
        self._progress_file = Path(progress_path)
        self._last_progress_pos = 0

        file_list = [str(p) for p in self._selected_files]
        config_path = _SCRIPT_DIR / "ai_rgb_to_cmyk_config.json"
        ps_config_path = _SCRIPT_DIR / "ps_convert_config.json"

        self.after(200, self._poll_progress_file)

        try:
            # ---- Phase 1: Export images from Illustrator ----
            self._log_queue.put("Phase 1/3: Exporting embedded images from Illustrator...\n")

            config = {
                "files": file_list,
                "outputDir": str(self._output_dir),
                "progressFile": progress_path,
                "tmpDir": str(tmp_dir),
                "phase": "export_images",
                "enableGrayToK": self._enable_gray_to_k.get(),
                "grayThreshold": self._gray_threshold.get(),
                "enableKRounding": self._enable_k_rounding.get(),
                "kRoundingThreshold": self._k_rounding_threshold.get(),
                "enablePreConvert": self._enable_pre_convert.get(),
            }
            config_path.write_text(json.dumps(config, ensure_ascii=False), encoding="utf-8")

            result = _run_osascript("Adobe Illustrator", str(_AI_JSX_PATH))
            if result.returncode != 0 and result.stderr:
                self._log_queue.put(f"  Illustrator error: {result.stderr}\n")

            # ---- Phase 2: Convert images in Photoshop ----
            # Collect all exported TIFFs
            tiff_files = sorted(tmp_dir.glob("*.psd"))
            all_tmp_files = sorted(tmp_dir.iterdir())
            self._log_queue.put(f"  Temp dir contents ({len(all_tmp_files)} files): {[f.name for f in all_tmp_files]}\n")
            if tiff_files:
                self._log_queue.put(f"\nPhase 2/3: Converting {len(tiff_files)} image(s) in Photoshop...\n")

                ps_config = {
                    "images": [str(t) for t in tiff_files],
                    "progressFile": progress_path,
                    "enablePsConvert": self._enable_ps_convert.get(),
                }
                ps_config_path.write_text(json.dumps(ps_config, ensure_ascii=False), encoding="utf-8")

                result = _run_osascript("Adobe Photoshop 2026", str(_PS_JSX_PATH))
                if result.returncode != 0 and result.stderr:
                    self._log_queue.put(f"  Photoshop error: {result.stderr}\n")
            else:
                self._log_queue.put("\nPhase 2/3: No embedded images found, skipping Photoshop.\n")

            # ---- Phase 3: Reimport + convert + fix grays ----
            self._log_queue.put(f"\nPhase 3/3: Converting to CMYK and fixing grays...\n")

            # Reset progress position for new phase
            self._last_progress_pos = 0
            progress_fd2, progress_path2 = tempfile.mkstemp(suffix=".txt", prefix="ai_cmyk_progress_")
            os.close(progress_fd2)
            self._progress_file = Path(progress_path2)

            config = {
                "files": file_list,
                "outputDir": str(self._output_dir),
                "progressFile": progress_path2,
                "tmpDir": str(tmp_dir),
                "phase": "convert",
                "enableGrayToK": self._enable_gray_to_k.get(),
                "grayThreshold": self._gray_threshold.get(),
                "enableKRounding": self._enable_k_rounding.get(),
                "kRoundingThreshold": self._k_rounding_threshold.get(),
                "enablePreConvert": self._enable_pre_convert.get(),
            }
            config_path.write_text(json.dumps(config, ensure_ascii=False), encoding="utf-8")

            result = _run_osascript("Adobe Illustrator", str(_AI_JSX_PATH))
            if result.returncode != 0 and result.stderr:
                self._log_queue.put(f"  Illustrator error: {result.stderr}\n")

        except subprocess.TimeoutExpired:
            self._log_queue.put("\nError: Conversion timed out\n")
        except Exception as exc:
            self._log_queue.put(f"\nError: {exc}\n")
        finally:
            # Cleanup
            for p in [config_path, ps_config_path]:
                try:
                    p.unlink(missing_ok=True)
                except OSError:
                    pass
            try:
                shutil.rmtree(tmp_dir, ignore_errors=True)
            except OSError:
                pass

            self.after(500, self._finalize_progress)

    # ------------------------------------------------------------------
    # Progress file polling
    # ------------------------------------------------------------------

    def _poll_progress_file(self) -> None:
        if self._progress_file is None:
            return
        try:
            if self._progress_file.exists():
                with open(self._progress_file, "r", encoding="utf-8") as f:
                    f.seek(self._last_progress_pos)
                    new_data = f.read()
                    self._last_progress_pos = f.tell()
                if new_data:
                    for line in new_data.strip().split("\n"):
                        if line:
                            self._handle_progress_line(line)
        except OSError:
            pass
        if self._running:
            self.after(200, self._poll_progress_file)

    def _handle_progress_line(self, line: str) -> None:
        parts = line.split(":", 3)
        tag = parts[0] if parts else ""

        if tag in ("STARTED", "PS_STARTED"):
            pass  # Already logged phase header
        elif tag == "PROCESSING":
            idx, total, name = parts[1], parts[2], parts[3]
            self._log_queue.put(f"\n{'=' * 50}\n")
            self._log_queue.put(f"Processing ({idx}/{total}): {name}\n")
            self._log_queue.put(f"__PROGRESS__:{idx}:{total}:({idx}/{total}) {name}")
        elif tag == "PS_PROCESSING":
            idx, total, name = parts[1], parts[2], parts[3]
            self._log_queue.put(f"  [PS] Converting ({idx}/{total}): {name}\n")
        elif tag in ("SUCCESS", "PS_SUCCESS"):
            name = parts[1]
            msg = parts[2] if len(parts) > 2 else ""
            extra = f" ({msg})" if msg else ""
            self._log_queue.put(f"  OK: {name}{extra}\n")
        elif tag == "SKIP":
            name = parts[1]
            reason = parts[2] if len(parts) > 2 else ""
            self._log_queue.put(f"  Skipped: {name} ({reason})\n")
        elif tag == "INFO":
            name = parts[1]
            msg = parts[2] if len(parts) > 2 else ""
            self._log_queue.put(f"  {name}: {msg}\n")
        elif tag in ("ERROR", "PS_ERROR"):
            name = parts[1]
            msg = parts[2] if len(parts) > 2 else "Unknown error"
            self._log_queue.put(f"  Error: {name} - {msg}\n")
        elif tag == "PHASE_DONE":
            pass  # Phase transitions handled in pipeline
        elif tag in ("PS_DONE",):
            pass  # Photoshop summary — pipeline continues
        elif tag == "DONE":
            success = int(parts[1])
            skip = int(parts[2])
            errors_str = parts[3] if len(parts) > 3 else "0"
            # parts[3] might be "errors:total" format
            sub = errors_str.split(":")
            errors = int(sub[0])
            total = int(sub[1]) if len(sub) > 1 else (success + skip + errors)
            self._log_queue.put(f"\n{'=' * 50}\n")
            self._log_queue.put(
                f"Summary: {total} file(s) processed\n"
                f"  Success : {success}\n"
                f"  Skipped : {skip}\n"
                f"  Errors  : {errors}\n"
            )
            self._log_queue.put(f"__DONE__:{success}:{skip}:0:{errors}:{total}")

    def _finalize_progress(self) -> None:
        if self._progress_file and self._progress_file.exists():
            try:
                with open(self._progress_file, "r", encoding="utf-8") as f:
                    f.seek(self._last_progress_pos)
                    new_data = f.read()
                if new_data:
                    for line in new_data.strip().split("\n"):
                        if line:
                            self._handle_progress_line(line)
            except OSError:
                pass
            try:
                self._progress_file.unlink(missing_ok=True)
            except OSError:
                pass

        self._progress_file = None
        self._running = False
        self._convert_btn.config(state=tk.NORMAL)

    # ------------------------------------------------------------------
    # Log queue → GUI
    # ------------------------------------------------------------------

    def _poll_log_queue(self) -> None:
        try:
            while True:
                msg = self._log_queue.get_nowait()
                if msg.startswith("__PROGRESS__:"):
                    _, idx_s, total_s, label = msg.split(":", 3)
                    self._progress_label.config(text=f"Processing {int(idx_s)}/{int(total_s)}: {label}")
                    self._progress_bar.config(maximum=int(total_s), value=int(idx_s))
                elif msg.startswith("__DONE__:"):
                    _, s, sk, w, e, t = msg.split(":")
                    self._progress_label.config(text=f"Done - {int(t)} file(s) processed")
                    self._progress_bar.config(value=int(t))
                    self._summary_label.config(
                        text=f"Success: {s}   Skipped: {sk}   Errors: {e}"
                    )
                    self._running = False
                    self._convert_btn.config(state=tk.NORMAL)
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
