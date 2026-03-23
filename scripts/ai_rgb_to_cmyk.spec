# -*- mode: python ; coding: utf-8 -*-
import os
a = Analysis(
    ['ai_rgb_to_cmyk_gui.py'],
    pathex=[],
    binaries=[],
    datas=[
        ('ai_rgb_to_cmyk.jsx', '.'),
        ('ps_convert_cmyk.jsx', '.'),
    ],
    hiddenimports=[],
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
)
pyz = PYZ(a.pure)
exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='AI RGB to CMYK Converter',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
)
app = BUNDLE(
    exe,
    name='AI RGB to CMYK Converter.app',
    icon=None,
    bundle_identifier=None,
)
