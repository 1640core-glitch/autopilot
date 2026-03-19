"""
ai_rgb_to_cmyk_gui.py — GUI frontend for ai_rgb_to_cmyk.py

Requires:
    - tkinter (bundled with standard Python)
    - ai_rgb_to_cmyk.py in the same directory
"""

from __future__ import annotations

import io
import queue
import sys
import threading
import tkinter as tk
from pathlib import Path
from tkinter import filedialog, font, messagebox, scrolledtext, ttk

# Allow running from any working directory by adding the script's directory to sys.path
_SCRIPT_DIR = Path(__file__).parent
if str(_SCRIPT_DIR) not in sys.path:
    sys.path.insert(0, str(_SCRIPT_DIR))

from ai_rgb_to_cmyk import DELTA_E_WARN_THRESHOLD_DEFAULT, GRAY_THRESHOLD_DEFAULT, convert_ai_rgb_to_cmyk


# ---------------------------------------------------------------------------
# Queue-based stdout redirect
# ---------------------------------------------------------------------------

class _QueueStream(io.TextIOBase):
    """Write-only stream that puts lines into a queue for the GUI thread."""

    def __init__(self, log_queue: queue.Queue[str]) -> None:
        self._queue = log_queue

    def write(self, text: str) -> int:
        if text:
            self._queue.put(text)
        return len(text)

    def flush(self) -> None:
        pass


# ---------------------------------------------------------------------------
# Main application window
# ---------------------------------------------------------------------------

class App(tk.Tk):
    def __init__(self) -> None:
        super().__init__()
        self.title("AI RGB to CMYK Converter")
        self.resizable(True, True)
        self.minsize(640, 520)

        self._selected_files: list[Path] = []
        self._output_dir: Path | None = None
        self._log_queue: queue.Queue[str] = queue.Queue()
        self._running = False

        self._build_ui()
        self._poll_log_queue()

    # ------------------------------------------------------------------
    # UI construction
    # ------------------------------------------------------------------

    def _build_ui(self) -> None:
        pad = {"padx": 8, "pady": 4}

        # --- File selection ---
        file_frame = ttk.LabelFrame(self, text="Input Files")
        file_frame.pack(fill=tk.X, **pad)

        self._file_label = ttk.Label(file_frame, text="No files selected", anchor="w")
        self._file_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6, pady=4)

        ttk.Button(file_frame, text="Select Files…", command=self._select_files).pack(
            side=tk.RIGHT, padx=6, pady=4
        )

        # --- Output directory ---
        out_frame = ttk.LabelFrame(self, text="Output Directory")
        out_frame.pack(fill=tk.X, **pad)

        self._out_label = ttk.Label(out_frame, text="No directory selected", anchor="w")
        self._out_label.pack(side=tk.LEFT, fill=tk.X, expand=True, padx=6, pady=4)

        ttk.Button(out_frame, text="Select Directory…", command=self._select_output_dir).pack(
            side=tk.RIGHT, padx=6, pady=4
        )

        # --- Delta-E threshold ---
        thresh_frame = ttk.Frame(self)
        thresh_frame.pack(fill=tk.X, **pad)

        ttk.Label(thresh_frame, text="ΔE Threshold:").pack(side=tk.LEFT, padx=(0, 6))

        self._delta_e_var = tk.StringVar(value=str(DELTA_E_WARN_THRESHOLD_DEFAULT))
        vcmd = (self.register(self._validate_float), "%P")
        self._delta_e_entry = ttk.Entry(
            thresh_frame, textvariable=self._delta_e_var, width=8,
            validate="key", validatecommand=vcmd
        )
        self._delta_e_entry.pack(side=tk.LEFT)

        ttk.Label(thresh_frame, text="Gray Threshold (0-255):").pack(side=tk.LEFT, padx=(12, 6))

        self._gray_threshold_var = tk.StringVar(value=str(GRAY_THRESHOLD_DEFAULT))
        vcmd_int = (self.register(self._validate_int), "%P")
        self._gray_threshold_entry = ttk.Entry(
            thresh_frame, textvariable=self._gray_threshold_var, width=6,
            validate="key", validatecommand=vcmd_int
        )
        self._gray_threshold_entry.pack(side=tk.LEFT)

        # --- Progress ---
        progress_frame = ttk.Frame(self)
        progress_frame.pack(fill=tk.X, **pad)

        self._progress_label = ttk.Label(progress_frame, text="Ready", anchor="w")
        self._progress_label.pack(side=tk.LEFT, fill=tk.X, expand=True)

        self._progress_bar = ttk.Progressbar(progress_frame, mode="determinate", length=200)
        self._progress_bar.pack(side=tk.RIGHT, padx=(8, 0))

        # --- Convert button ---
        self._convert_btn = ttk.Button(
            self, text="Convert", command=self._start_conversion, style="Accent.TButton"
        )
        self._convert_btn.pack(pady=(4, 2))

        # --- Log area ---
        log_frame = ttk.LabelFrame(self, text="Log")
        log_frame.pack(fill=tk.BOTH, expand=True, **pad)

        mono = font.nametofont("TkFixedFont")
        self._log_text = scrolledtext.ScrolledText(
            log_frame, state=tk.DISABLED, wrap=tk.WORD,
            font=mono, height=14, background="#1e1e1e", foreground="#d4d4d4",
            insertbackground="#d4d4d4"
        )
        self._log_text.pack(fill=tk.BOTH, expand=True, padx=4, pady=4)

        # --- Summary bar ---
        self._summary_label = ttk.Label(self, text="", anchor="w", relief=tk.SUNKEN)
        self._summary_label.pack(fill=tk.X, side=tk.BOTTOM, padx=8, pady=(0, 4))

    # ------------------------------------------------------------------
    # Validation
    # ------------------------------------------------------------------

    @staticmethod
    def _validate_int(value: str) -> bool:
        if value == "":
            return True
        try:
            int(value)
            return True
        except ValueError:
            return False

    @staticmethod
    def _validate_float(value: str) -> bool:
        if value == "" or value == "-":
            return True
        try:
            float(value)
            return True
        except ValueError:
            return False

    # ------------------------------------------------------------------
    # File / directory dialogs
    # ------------------------------------------------------------------

    def _select_files(self) -> None:
        paths = filedialog.askopenfilenames(
            title="Select .ai files",
            filetypes=[("Adobe Illustrator", "*.ai"), ("All files", "*.*")],
        )
        if paths:
            self._selected_files = [Path(p) for p in paths]
            count = len(self._selected_files)
            label = (
                self._selected_files[0].name
                if count == 1
                else f"{count} files selected"
            )
            self._file_label.config(text=label)

    def _select_output_dir(self) -> None:
        directory = filedialog.askdirectory(title="Select output directory")
        if directory:
            self._output_dir = Path(directory)
            self._out_label.config(text=str(self._output_dir))

    # ------------------------------------------------------------------
    # Conversion
    # ------------------------------------------------------------------

    def _get_delta_e(self) -> float:
        try:
            return float(self._delta_e_var.get())
        except ValueError:
            return DELTA_E_WARN_THRESHOLD_DEFAULT

    def _get_gray_threshold(self) -> int:
        try:
            return int(self._gray_threshold_var.get())
        except ValueError:
            return GRAY_THRESHOLD_DEFAULT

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

        delta_e = self._get_delta_e()
        gray_threshold = self._get_gray_threshold()
        files = list(self._selected_files)
        output_dir = self._output_dir

        thread = threading.Thread(
            target=self._conversion_worker,
            args=(files, output_dir, delta_e, gray_threshold),
            daemon=True,
        )
        thread.start()

    def _conversion_worker(
        self,
        files: list[Path],
        output_dir: Path,
        delta_e: float,
        gray_threshold: int,
    ) -> None:
        total = len(files)
        success_count = 0
        skip_count = 0
        total_warnings = 0
        error_count = 0

        stream = _QueueStream(self._log_queue)
        old_stdout = sys.stdout
        old_stderr = sys.stderr
        sys.stdout = stream
        sys.stderr = stream

        try:
            for idx, input_path in enumerate(files, start=1):
                progress_msg = f"({idx}/{total}) {input_path.name}"
                self._log_queue.put(f"\n{'=' * 60}\n")
                self._log_queue.put(f"Processing: {progress_msg}\n")
                self._log_queue.put(f"__PROGRESS__:{idx}:{total}:{progress_msg}")

                output_path = output_dir / f"{input_path.stem}_cmyk{input_path.suffix or '.ai'}"
                try:
                    skipped, warning_count = convert_ai_rgb_to_cmyk(
                        input_path, output_path, delta_e, gray_threshold
                    )
                    if skipped:
                        skip_count += 1
                    else:
                        success_count += 1
                        total_warnings += warning_count
                except (FileNotFoundError, ValueError, RuntimeError) as exc:
                    error_count += 1
                    self._log_queue.put(f"  Error: {exc}\n")
                except Exception as exc:  # noqa: BLE001
                    error_count += 1
                    self._log_queue.put(f"  Unexpected error: {exc}\n")
        finally:
            sys.stdout = old_stdout
            sys.stderr = old_stderr

        self._log_queue.put(f"\n{'=' * 60}\n")
        self._log_queue.put(
            f"Summary: {total} file(s) processed\n"
            f"  ✓ Success : {success_count}\n"
            f"  ⤼ Skipped : {skip_count}\n"
            f"  ⚠  Warnings: {total_warnings}\n"
            f"  ✗ Errors  : {error_count}\n"
        )
        self._log_queue.put(
            f"__DONE__:{success_count}:{skip_count}:{total_warnings}:{error_count}:{total}"
        )

    # ------------------------------------------------------------------
    # Log polling (runs on GUI thread via after())
    # ------------------------------------------------------------------

    def _poll_log_queue(self) -> None:
        try:
            while True:
                msg = self._log_queue.get_nowait()
                if msg.startswith("__PROGRESS__:"):
                    _, idx_s, total_s, label = msg.split(":", 3)
                    idx = int(idx_s)
                    total = int(total_s)
                    self._progress_label.config(text=f"Processing {idx}/{total}: {label}")
                    self._progress_bar.config(maximum=total, value=idx)
                elif msg.startswith("__DONE__:"):
                    _, s, sk, w, e, t = msg.split(":")
                    success, skip, warns, errors, total = int(s), int(sk), int(w), int(e), int(t)
                    self._progress_label.config(text=f"Done — {total} file(s) processed")
                    self._progress_bar.config(value=total)
                    self._summary_label.config(
                        text=(
                            f"✓ Success: {success}   "
                            f"⤼ Skipped: {skip}   "
                            f"⚠ Warnings: {warns}   "
                            f"✗ Errors: {errors}"
                        )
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


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------

def main() -> None:
    app = App()
    app.mainloop()


if __name__ == "__main__":
    main()
