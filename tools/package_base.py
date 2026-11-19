"""@summary Build deterministic Base-only USTAR candidates from anchored ordinary Windows sources; never install or confer trust."""
from __future__ import annotations
import argparse
import contextlib
import ctypes
from ctypes import wintypes
import hashlib
import io
import json
import ntpath
import os
from pathlib import Path
import struct
import sys
import tarfile
import tomllib

MAX_ENTRIES, MAX_ARTIFACT, MAX_EXECUTABLE, MAX_NOTICE, MAX_PATH = 65, 8388608, 4194304, 65536, 240


class PackageError(Exception):
    """@summary Closed local packaging refusal; messages contain no imported content or private path."""


def name_valid(path: str) -> bool:
    """@summary Mirror the canonical finite relative name grammar, not a content/trust decision. @return Syntax accepted."""
    if not isinstance(path, str) or not path or len(path) > MAX_PATH:
        return False
    parts = path.split('/')
    if len(parts) > 16:
        return False
    for part in parts:
        if not part or len(part) > 100 or part in ('.', '..') or part[-1] in '. ':
            return False
        if any(ord(c) < 33 or ord(c) > 126 or c in '\\:*?"<>|' for c in part):
            return False
        stem = part.split('.')[0].lower()
        if stem in ('con', 'prn', 'aux', 'nul') or (len(stem) == 4 and stem[:3] in ('com', 'lpt') and stem[3] in '123456789'):
            return False
    return True


def pairs_unique(pairs):
    """@summary Refuse duplicate JSON selector keys before interpreting a value. @return Complete unique object."""
    result = {}
    for key, value in pairs:
        if key in result:
            raise PackageError('Duplicate selector key')
        result[key] = value
    return result


def selection(data: bytes):
    """@summary Read explicit source-owned membership only; no hashes, keys, URLs or downloaded trust are accepted."""
    try:
        value = json.loads(data.decode('utf-8'), object_pairs_hook=pairs_unique)
    except (ValueError, UnicodeError) as error:
        raise PackageError('Invalid selector encoding or JSON') from error
    if not isinstance(value, dict) or set(value) != {'schemaVersion', 'files'} or type(value['schemaVersion']) is not int or value['schemaVersion'] != 1:
        raise PackageError('Unsupported selector fields or version')
    entries = value['files']
    if not isinstance(entries, list) or not 3 <= len(entries) <= MAX_ENTRIES:
        raise PackageError('Selector entry bound')
    names, result, notices = set(), [], 0
    for entry in entries:
        if not isinstance(entry, dict) or set(entry) != {'path', 'notice'} or type(entry['notice']) is not bool or not name_valid(entry['path']):
            raise PackageError('Invalid selector entry')
        path = entry['path']
        if path.lower() in names:
            raise PackageError('Duplicate folded selector member')
        names.add(path.lower())
        if entry['notice']:
            if path != 'LICENSE':
                raise PackageError('Unsupported notice member')
            notices += 1
        elif path != 'mod.toml' and not (path.startswith('scripts/') and path.endswith('.luau')):
            raise PackageError('Unsupported executable selector')
        if not entry['notice'] and any(c not in 'abcdefghijklmnopqrstuvwxyz0123456789/.-_' for c in path):
            raise PackageError('Noncanonical executable member')
        result.append((path, entry['notice']))
    if notices != 1 or 'mod.toml' not in names or 'scripts/init.luau' not in names:
        raise PackageError('Required Base members absent')
    return sorted(result)


class FileTime(ctypes.Structure):
    """@summary Exact Windows FILETIME layout for observed identity only."""
    _fields_ = [('low', wintypes.DWORD), ('high', wintypes.DWORD)]


class Information(ctypes.Structure):
    """@summary Exact BY_HANDLE_FILE_INFORMATION layout for retained ordinary objects."""
    _fields_ = [('attributes', wintypes.DWORD), ('created', FileTime), ('accessed', FileTime), ('modified', FileTime),
                ('volume', wintypes.DWORD), ('size_high', wintypes.DWORD), ('size_low', wintypes.DWORD),
                ('links', wintypes.DWORD), ('index_high', wintypes.DWORD), ('index_low', wintypes.DWORD)]


class UnicodeString(ctypes.Structure):
    """@summary Exact native counted Unicode name; only one validated component is ever supplied."""
    _fields_ = [('length', wintypes.USHORT), ('maximum', wintypes.USHORT), ('buffer', ctypes.c_void_p)]


class ObjectAttributes(ctypes.Structure):
    """@summary Native object attributes rooted in the actual retained directory, never an arbitrary object path."""
    _fields_ = [('length', wintypes.ULONG), ('root', wintypes.HANDLE), ('name', ctypes.POINTER(UnicodeString)),
                ('attributes', wintypes.ULONG), ('security', ctypes.c_void_p), ('quality', ctypes.c_void_p)]


class IoStatus(ctypes.Structure):
    """@summary Native synchronous IO_STATUS_BLOCK layout; pending/reparse is not treated as success."""
    _fields_ = [('status', ctypes.c_void_p), ('information', ctypes.c_size_t)]


class Handle:
    """@summary Own one genuine synchronous ordinary file/directory handle, not filesystem ownership inferred from a name."""
    def __init__(self, api, value, directory):
        """@summary Adopt only this original successful native call's returned descriptor."""
        self.api, self.value, self.directory = api, value, directory

    def close(self):
        """@summary Close the same retained handle without deleting any evidence or recursively following paths."""
        if self.value is not None:
            value, self.value = self.value, None
            if not self.api.kernel.CloseHandle(value):
                raise PackageError('Original handle close failed')

    def __enter__(self):
        """@summary Retain this exact ordinary descriptor through the enclosing finite capture."""
        return self

    def __exit__(self, *_):
        """@summary End only actual synchronous handle ownership, never delete partial output."""
        self.close()


class Windows:
    """@summary Minimal existing-OS developer build IO, using root-relative no-reparse opens and fresh creation only."""
    def __init__(self):
        """@summary Bind standard system functions; no installation, elevated access, network or shipped dependency."""
        if os.name != 'nt':
            raise PackageError('Windows packaging qualification required')
        self.kernel = ctypes.WinDLL('kernel32.dll', use_last_error=True)
        self.native = ctypes.WinDLL('ntdll.dll')
        k = self.kernel
        k.CreateFileW.argtypes = [wintypes.LPCWSTR, wintypes.DWORD, wintypes.DWORD, ctypes.c_void_p, wintypes.DWORD, wintypes.DWORD, wintypes.HANDLE]
        k.CreateFileW.restype = wintypes.HANDLE
        k.CloseHandle.argtypes = [wintypes.HANDLE]; k.CloseHandle.restype = wintypes.BOOL
        k.GetDriveTypeW.argtypes = [wintypes.LPCWSTR]; k.GetDriveTypeW.restype = wintypes.UINT
        k.GetFileType.argtypes = [wintypes.HANDLE]; k.GetFileType.restype = wintypes.DWORD
        k.GetFileInformationByHandle.argtypes = [wintypes.HANDLE, ctypes.POINTER(Information)]; k.GetFileInformationByHandle.restype = wintypes.BOOL
        k.GetFileInformationByHandleEx.argtypes = [wintypes.HANDLE, ctypes.c_int, ctypes.c_void_p, wintypes.DWORD]; k.GetFileInformationByHandleEx.restype = wintypes.BOOL
        k.GetFinalPathNameByHandleW.argtypes = [wintypes.HANDLE, wintypes.LPWSTR, wintypes.DWORD, wintypes.DWORD]; k.GetFinalPathNameByHandleW.restype = wintypes.DWORD
        k.CompareStringOrdinal.argtypes = [wintypes.LPCWSTR, ctypes.c_int, wintypes.LPCWSTR, ctypes.c_int, wintypes.BOOL]; k.CompareStringOrdinal.restype = ctypes.c_int
        k.ReadFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]; k.ReadFile.restype = wintypes.BOOL
        k.WriteFile.argtypes = [wintypes.HANDLE, ctypes.c_void_p, wintypes.DWORD, ctypes.POINTER(wintypes.DWORD), ctypes.c_void_p]; k.WriteFile.restype = wintypes.BOOL
        k.FlushFileBuffers.argtypes = [wintypes.HANDLE]; k.FlushFileBuffers.restype = wintypes.BOOL
        self.native.NtCreateFile.argtypes = [ctypes.POINTER(wintypes.HANDLE), wintypes.DWORD, ctypes.POINTER(ObjectAttributes), ctypes.POINTER(IoStatus),
                                            ctypes.c_void_p, wintypes.ULONG, wintypes.ULONG, wintypes.ULONG, wintypes.ULONG, ctypes.c_void_p, wintypes.ULONG]
        self.native.NtCreateFile.restype = ctypes.c_long

    def info(self, handle):
        """@summary Check the original handle is ordinary, same-kind, disk-backed and non-hardlinked for a file."""
        info = Information()
        if not handle.value or self.kernel.GetFileType(handle.value) != 1 or not self.kernel.GetFileInformationByHandle(handle.value, ctypes.byref(info)):
            raise PackageError('Ordinary handle observation failed')
        if not (info.index_high or info.index_low) or info.attributes & (0x400 | 0x40) or bool(info.attributes & 0x10) != handle.directory or (not handle.directory and info.links != 1):
            raise PackageError('Reparse, device, hardlink or wrong-kind source refused')
        return (info.volume, info.index_high, info.index_low, info.attributes, info.size_high * (1 << 32) + info.size_low,
                info.links, info.modified.high, info.modified.low)

    def final(self, handle):
        """@summary Observe actual normalized volume-GUID path of an opened object, never resolve a mutable input name."""
        buffer = ctypes.create_unicode_buffer(32768)
        length = self.kernel.GetFinalPathNameByHandleW(handle.value, buffer, len(buffer), 1)
        if not length or length >= len(buffer) or not buffer.value.startswith('\\\\?\\Volume{'):
            raise PackageError('Actual final volume path unavailable')
        return buffer.value.rstrip('\\')

    def child(self, parent, name, directory, create=False):
        """@summary Open/create exactly one validated component against the actual retained directory; never follow reparses."""
        if not parent.directory or not name or name in ('.', '..') or len(name) > 255 or name[-1] in '. ' or any(c in '\\/:*?"<>|\0' or ord(c) < 32 for c in name):
            raise PackageError('Invalid single-component native name')
        before = self.info(parent)
        text = ctypes.create_unicode_buffer(name)
        counted = UnicodeString(len(name.encode('utf-16-le')), len(name.encode('utf-16-le')) + 2, ctypes.cast(text, ctypes.c_void_p))
        attributes = ObjectAttributes(ctypes.sizeof(ObjectAttributes), parent.value, ctypes.pointer(counted), 0x40 | 0x1000, None, None)
        value, status = wintypes.HANDLE(), IoStatus()
        access = 0x100080 | (7 if directory and create else 1 if directory or not create else 2)
        options = 0x20 | 0x200000 | (1 if directory else 0x40)
        result = self.native.NtCreateFile(ctypes.byref(value), access, ctypes.byref(attributes), ctypes.byref(status), None, 0x80,
                                          3 if directory else 1, 2 if create else 1, options, None, 0)
        if result != 0:
            if value.value and value.value != ctypes.c_void_p(-1).value:
                self.kernel.CloseHandle(value.value)
            raise PackageError('Root-relative ordinary open/create refused')
        handle = Handle(self, value.value, directory)
        try:
            observed = self.info(handle)
            expected = self.final(parent) + '\\' + name
            actual = self.final(handle)
            if observed[0] != before[0] or self.kernel.CompareStringOrdinal(actual, -1, expected, -1, True) != 2 or self.info(parent)[:3] != before[:3]:
                raise PackageError('Original parent/volume/path identity changed')
            return handle
        except BaseException:
            handle.close()
            raise

    def directory(self, text, stack):
        """@summary Anchor each explicit fixed-drive path component with no-reparse opens, retaining original ancestry."""
        text = os.fspath(text).replace('/', '\\')
        if len(text) < 4 or len(text) > 32760 or text[0] not in 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ' or text[1:3] != ':\\' or '\\\\' in text[3:]:
            raise PackageError('Absolute ordinary fixed-drive path required')
        parts = text[3:].split('\\')
        if len(parts) > 65 or any(not part or part in ('.', '..') for part in parts):
            raise PackageError('Noncanonical or excessive source ancestry')
        drive = text[:3]
        if self.kernel.GetDriveTypeW(drive) != 3:
            raise PackageError('Fixed local drive required')
        value = self.kernel.CreateFileW('\\\\?\\' + drive, 0x100081, 3, None, 3, 0x02000000 | 0x00200000, None)
        if value == ctypes.c_void_p(-1).value:
            raise PackageError('Fixed drive directory open failed')
        handle = stack.enter_context(Handle(self, value, True)); self.info(handle)
        for part in parts:
            handle = stack.enter_context(self.child(handle, part, True))
        return handle

    def entries(self, directory):
        """@summary Enumerate actual retained directory by handle, refusing malformed/unbounded results without following names."""
        result, folded, first = [], set(), True
        while True:
            buffer = ctypes.create_string_buffer(65536)
            ok = self.kernel.GetFileInformationByHandleEx(directory.value, 11 if first else 10, buffer, len(buffer))
            first = False
            if not ok:
                if ctypes.get_last_error() == 18:
                    return result
                raise PackageError('Original directory enumeration failed')
            at = 0
            while True:
                if at + 104 > len(buffer):
                    raise PackageError('Malformed directory record')
                next_offset, = struct.unpack_from('<I', buffer, at)
                attrs, length = struct.unpack_from('<II', buffer, at + 56)
                if length % 2 or not length or length > 510 or at + 104 + length > len(buffer):
                    raise PackageError('Malformed directory name')
                name = buffer.raw[at + 104:at + 104 + length].decode('utf-16-le')
                identity, = struct.unpack_from('<Q', buffer, at + 96)
                if name not in ('.', '..'):
                    if name.casefold() in folded or len(result) >= 4096:
                        raise PackageError('Ambiguous or excessive directory inventory')
                    folded.add(name.casefold()); result.append((name, bool(attrs & 0x10), attrs, identity))
                if next_offset == 0:
                    break
                if next_offset % 8 or next_offset < 104 + length or at + next_offset >= len(buffer):
                    raise PackageError('Malformed directory linkage')
                at += next_offset

    def read(self, handle, maximum):
        """@summary Capture one share-read-only ordinary source and verify same retained identity/length after exact EOF."""
        before = self.info(handle)
        if before[4] > maximum:
            raise PackageError('Selected source exceeds finite bound')
        output = bytearray()
        while len(output) < before[4]:
            requested = min(65536, before[4] - len(output)); buffer = ctypes.create_string_buffer(requested); got = wintypes.DWORD()
            if not self.kernel.ReadFile(handle.value, buffer, requested, ctypes.byref(got), None) or got.value != requested:
                raise PackageError('Original source read incomplete')
            output.extend(buffer.raw)
        extra, got = ctypes.create_string_buffer(1), wintypes.DWORD()
        if not self.kernel.ReadFile(handle.value, extra, 1, ctypes.byref(got), None) or got.value or self.info(handle) != before:
            raise PackageError('Original source identity/content length changed')
        return bytes(output)

    def write(self, directory, name, data, stack):
        """@summary Create one fresh ordinary output under the actual directory, flush it and never overwrite or delete evidence."""
        handle = stack.enter_context(self.child(directory, name, False, True))
        for at in range(0, len(data), 65536):
            chunk = data[at:at + 65536]; buffer = ctypes.create_string_buffer(chunk); written = wintypes.DWORD()
            if not self.kernel.WriteFile(handle.value, buffer, len(chunk), ctypes.byref(written), None) or written.value != len(chunk):
                raise PackageError('Fresh output write incomplete; evidence retained')
        if not self.kernel.FlushFileBuffers(handle.value) or self.info(handle)[4] != len(data):
            raise PackageError('Fresh output flush/length incomplete; evidence retained')


def script_inventory(api, source, stack):
    """@summary Inventory the actual anchored script tree without following reparses; this is an observed scan, not path immortality."""
    root_entries = {name: (directory, attrs, identity) for name, directory, attrs, identity in api.entries(source)}
    if 'LICENSE' not in root_entries or 'mod.toml' not in root_entries or 'scripts' not in root_entries:
        raise PackageError('Canonical Base root entries absent')
    scripts = stack.enter_context(api.child(source, 'scripts', True))
    pending, result, directories = [(scripts, 'scripts')], [], 0
    while pending:
        parent, prefix = pending.pop()
        for name, directory, attrs, identity in api.entries(parent):
            relative = prefix + '/' + name
            if attrs & (0x400 | 0x40) or not name_valid(relative):
                raise PackageError('Nonordinary or noncanonical script tree')
            handle = stack.enter_context(api.child(parent, name, directory))
            actual = api.info(handle)
            if (actual[1] << 32 | actual[2]) != identity:
                raise PackageError('Enumerated original script entry changed')
            if directory:
                directories += 1
                if directories > MAX_ENTRIES * 16:
                    raise PackageError('Script directory bound')
                pending.append((handle, relative))
            else:
                if not relative.endswith('.luau') or len(result) >= MAX_ENTRIES:
                    raise PackageError('Unselected or excessive script member')
                result.append((relative, handle))
    return dict(result)


def build(source_text, selector_name, output_text):
    """@summary Capture selected ordinary Base bytes, emit deterministic archive/provenance into one fresh local directory, never install or select trust."""
    if not name_valid(selector_name) or '/' in selector_name or not selector_name.endswith('.json'):
        raise PackageError('Unknown selector name')
    api = Windows()
    with contextlib.ExitStack() as stack:
        root = api.directory(source_text, stack)
        selector = stack.enter_context(api.child(root, selector_name, False))
        selector_bytes = api.read(selector, 65536); selected = selection(selector_bytes)
        scripts = script_inventory(api, root, stack)
        if set(scripts) != {path for path, notice in selected if path.startswith('scripts/')}:
            raise PackageError('Script inventory differs from explicit selection')
        captured, executable, records = {}, 0, []
        for path, notice in selected:
            handle = scripts[path] if path in scripts else stack.enter_context(api.child(root, path, False))
            data = api.read(handle, MAX_NOTICE if notice else MAX_EXECUTABLE)
            if notice and not data:
                raise PackageError('Required license is empty')
            if not notice:
                executable += len(data)
                if executable > MAX_EXECUTABLE:
                    raise PackageError('Executable capture aggregate bound')
            captured[path] = data
            records.append({'path': path, 'size': len(data), 'sha256': hashlib.sha256(data).hexdigest(), 'notice': notice})
        try:
            mod = tomllib.loads(captured['mod.toml'].decode('utf-8'))
            version = mod['metadata']['version']
            if mod.get('schemaVersion') != 2 or mod.get('format') != 'simoder.authoring' or mod['metadata']['id'] != 'simoder.base' or not isinstance(version, str) or not 1 <= len(version) <= 64 or any(ord(c) < 33 or ord(c) > 126 for c in version):
                raise ValueError('Manifest shape')
        except (ValueError, KeyError, TypeError, UnicodeError) as error:
            raise PackageError('Invalid selected Base manifest') from error
        archive = io.BytesIO()
        with tarfile.open(fileobj=archive, mode='w', format=tarfile.USTAR_FORMAT) as tar:
            for path, _ in selected:
                info = tarfile.TarInfo(path); info.size = len(captured[path]); info.mode = 0o644
                info.uid = info.gid = info.mtime = 0; info.uname = info.gname = ''; info.type = tarfile.REGTYPE
                tar.addfile(info, io.BytesIO(captured[path]))
        payload = archive.getvalue()
        if not 1024 <= len(payload) <= MAX_ARTIFACT or len(payload) % 512:
            raise PackageError('Archive representation bound')
        provenance = {'schemaVersion': 1, 'format': 'simoder.base.artifact.candidate', 'trust': 'unapproved-build-candidate',
                      'requiresIndependentSelection': True, 'version': version, 'selectionSha256': hashlib.sha256(selector_bytes).hexdigest(),
                      'artifact': {'name': 'base.tar', 'size': len(payload), 'sha256': hashlib.sha256(payload).hexdigest()}, 'files': records}
        encoded = (json.dumps(provenance, sort_keys=True, indent=2) + '\n').encode('utf-8')
        output = os.fspath(output_text).replace('/', '\\'); parent_text, leaf = ntpath.split(output)
        if not name_valid(leaf) or '/' in leaf or '\\' in leaf:
            raise PackageError('Fresh output directory name invalid')
        parent = api.directory(parent_text, stack)
        directory = stack.enter_context(api.child(parent, leaf, True, True))
        api.write(directory, 'base.tar', payload, stack); api.write(directory, 'base.provenance.json', encoded, stack)
        return provenance


def main():
    """@summary Explicit offline developer CLI; source membership never becomes runtime trust or an install action."""
    parser = argparse.ArgumentParser(description='Build an unapproved deterministic Base archive candidate; no network or installation.')
    parser.add_argument('--source', required=True)
    parser.add_argument('--selection', default='package-files.json')
    parser.add_argument('--output', required=True, help='Fresh immediate child of an existing ordinary fixed-drive directory')
    args = parser.parse_args()
    try:
        result = build(args.source, args.selection, args.output)
    except (PackageError, OSError, ValueError, UnicodeError, tarfile.TarError) as error:
        print('Base package refused: ' + (str(error) if isinstance(error, PackageError) else 'bounded build failure'), file=sys.stderr)
        return 1
    print(json.dumps({'status': 'CANDIDATE_BUILT_NOT_TRUSTED', 'size': result['artifact']['size'], 'sha256': result['artifact']['sha256'], 'files': len(result['files'])}))
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
