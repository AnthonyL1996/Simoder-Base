"""@summary Real ordinary Windows packaging, malicious selector/path/race and actual Core reader roundtrip regressions; no installation or network."""
import argparse
import ctypes
from ctypes import wintypes
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import struct
import subprocess
import sys
import tarfile
import tempfile


def require(value, diagnostic):
    """@summary Assert actual behavior with static diagnostics rather than importing untrusted source text into logs."""
    if not value:
        raise AssertionError(diagnostic)


def main():
    """@summary Retain all fresh test output/evidence under the explicit private root; never delete unknown paths."""
    parser=argparse.ArgumentParser()
    parser.add_argument('--source', required=True)
    parser.add_argument('--root', required=True)
    parser.add_argument('--reader', required=True)
    args=parser.parse_args()
    source=Path(args.source).absolute();parent=Path(args.root).absolute()
    require(parent.is_dir() and not parent.is_symlink(),'explicit existing private test root')
    root=Path(tempfile.mkdtemp(prefix='base-package-',dir=parent))
    script=source/'tools/package_base.py'
    specification=importlib.util.spec_from_file_location('simoder_base_package_test_subject',script)
    module=importlib.util.module_from_spec(specification);specification.loader.exec_module(module)
    selected=json.loads((source/'package-files.json').read_text(encoding='utf-8'))
    runs=[]

    def run(selected_source, output, extra=(), succeeds=True):
        """@summary Invoke the isolated trusted developer tool once, never retry a failed/ambiguous build."""
        result=subprocess.run([sys.executable,'-I',str(script),'--source',str(selected_source),'--output',str(output),*extra],capture_output=True,text=True,timeout=30)
        runs.append({'name':output.name,'exit':result.returncode,'expectedSuccess':succeeds})
        require((result.returncode==0)==succeeds,f'{output.name}: actual package outcome differs; exit={result.returncode}; diagnostic={result.stderr.strip()}')
        if succeeds:
            value=json.loads(result.stdout);require(value['status']=='CANDIDATE_BUILT_NOT_TRUSTED','build never issues acceptance')
        return result

    def clone(name):
        """@summary Copy only the actual explicit Base membership and selector into a fresh owned adversarial source."""
        target=root/name;target.mkdir()
        for item in selected['files']:
            path=target/item['path'];path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes((source/item['path']).read_bytes())
        (target/'package-files.json').write_bytes((source/'package-files.json').read_bytes())
        return target

    def selector_case(name, mutate):
        """@summary Require malformed/foreign selectors to refuse before creating any output directory."""
        target=clone(name);value=json.loads(json.dumps(selected));mutate(value);(target/'package-files.json').write_text(json.dumps(value),encoding='utf-8')
        output=root/(name+'-out');run(target,output,succeeds=False);require(not output.exists(),'invalid selector produced output')

    def junction(link, target):
        """@summary Create one actual test-owned NTFS mount-point reparse entry without administrator or host policy changes."""
        link.mkdir();api=module.Windows();handle=api.kernel.CreateFileW(str(link),0x40000000,0,None,3,0x02000000|0x00200000,None)
        require(handle!=ctypes.c_void_p(-1).value,'actual owned junction handle')
        substitute=('\\??\\'+str(target)).encode('utf-16-le');printed=str(target).encode('utf-16-le')
        paths=substitute+b'\0\0'+printed+b'\0\0'
        payload=struct.pack('<IHHHHHH',0xA0000003,8+len(paths),0,0,len(substitute),len(substitute)+2,len(printed))+paths
        device=api.kernel.DeviceIoControl;device.argtypes=[wintypes.HANDLE,wintypes.DWORD,ctypes.c_void_p,wintypes.DWORD,ctypes.c_void_p,wintypes.DWORD,ctypes.POINTER(wintypes.DWORD),ctypes.c_void_p];device.restype=wintypes.BOOL
        data=ctypes.create_string_buffer(payload);returned=wintypes.DWORD()
        try:
            require(bool(device(handle,0x000900A4,data,len(payload),None,0,ctypes.byref(returned),None)),'actual junction creation, no bypass/skip')
        finally:
            require(bool(api.kernel.CloseHandle(handle)),'original junction handle closed')

    first,second=root/'build-a',root/'build-b';run(source,first);run(source,second)
    artifact=(first/'base.tar').read_bytes();require(artifact==(second/'base.tar').read_bytes(),'actual archive deterministic across fresh builds')
    require((first/'base.provenance.json').read_bytes()==(second/'base.provenance.json').read_bytes(),'provenance deterministic across identical captured bytes')
    provenance=json.loads((first/'base.provenance.json').read_text(encoding='utf-8'))
    require(provenance['requiresIndependentSelection'] is True and provenance['trust']=='unapproved-build-candidate','provenance is not runtime trust')
    require(provenance['artifact']['sha256']==hashlib.sha256(artifact).hexdigest() and provenance['artifact']['size']==len(artifact),'actual emitted archive digest/length')
    with tarfile.open(first/'base.tar','r:') as archive:
        members=archive.getmembers();require([member.name for member in members]==sorted(item['path'] for item in selected['files']),'complete canonical selected membership only')
        for member in members:
            require(member.isfile() and member.mode==0o644 and member.uid==member.gid==member.mtime==0 and not member.uname and not member.gname,'restricted actual USTAR metadata')
            require(archive.extractfile(member).read()==(source/member.name).read_bytes(),'raw selected payload preserved including license')
    reader_output=root/'native-reader';reader_output.mkdir()
    read=subprocess.run([str(Path(args.reader).absolute()),str(first/'base.tar'),str(reader_output)],capture_output=True,text=True,timeout=30)
    runs.append({'name':'actual-core-reader','exit':read.returncode,'expectedSuccess':True})
    require(read.returncode==0,'actual Snapshot Capture with independent native selected digest/map: '+read.stderr.strip())
    existing=root/'existing';existing.mkdir();(existing/'sentinel').write_bytes(b'untouched')
    run(source,existing,succeeds=False);require((existing/'sentinel').read_bytes()==b'untouched' and not (existing/'base.tar').exists(),'no overwrite/adoption of existing output')
    selector_case('unknown-field',lambda value:value.update({'url':'https://invalid.example/never-used'}))
    selector_case('unknown-version',lambda value:value.update({'schemaVersion':2}))
    selector_case('traversal',lambda value:value['files'][0].update({'path':'../LICENSE'}))
    selector_case('stream',lambda value:value['files'][0].update({'path':'LICENSE:stream'}))
    selector_case('foreign-asset',lambda value:value['files'][0].update({'path':'texture.png','notice':False}))
    selector_case('folded-duplicate',lambda value:value['files'].append({'path':'MOD.TOML','notice':False}))
    malformed=clone('duplicate-selector');raw=(malformed/'package-files.json').read_text(encoding='utf-8');(malformed/'package-files.json').write_text(raw.replace('"schemaVersion": 1','"schemaVersion": 1, "schemaVersion": 1',1),encoding='utf-8')
    run(malformed,root/'duplicate-selector-out',succeeds=False)
    foreign=clone('unknown-script');(foreign/'scripts/unselected.luau').write_bytes(b'return {}\n');run(foreign,root/'unknown-script-out',succeeds=False)
    license_empty=clone('empty-license');(license_empty/'LICENSE').write_bytes(b'');run(license_empty,root/'empty-license-out',succeeds=False)
    hard=clone('hardlink');(hard/'extra-hardlink').hardlink_to(hard/'scripts/init.luau');run(hard,root/'hardlink-out',succeeds=False)
    writer=clone('writer');api=module.Windows();opened=api.kernel.CreateFileW(str(writer/'scripts/init.luau'),0x40000000,7,None,3,0x00200000,None)
    require(opened!=ctypes.c_void_p(-1).value,'actual potential writer handle')
    try:
        run(writer,root/'writer-out',succeeds=False)
    finally:
        require(bool(api.kernel.CloseHandle(opened)),'potential writer handle closed')
    foreign_tree=root/'foreign-tree';foreign_tree.mkdir()
    reparse=clone('junction');(reparse/'scripts/lib').rename(reparse/'scripts/lib-original');junction(reparse/'scripts/lib',foreign_tree)
    run(reparse,root/'junction-out',succeeds=False)
    race=clone('junction-race');original=module.Windows.child;switched=False
    def cut(self,parent_handle,name,directory,create=False):
        """@summary Introduce a real junction after enumeration but before the actual no-reparse child open; never fake a result."""
        nonlocal switched
        if name=='lib' and directory and not create and not switched:
            switched=True;(race/'scripts/lib').rename(race/'scripts/lib-original');junction(race/'scripts/lib',foreign_tree)
        return original(self,parent_handle,name,directory,create)
    module.Windows.child=cut
    try:
        try:
            module.build(str(race),'package-files.json',str(root/'junction-race-out'))
        except module.PackageError:
            pass
        else:
            raise AssertionError('actual post-enumeration junction race accepted')
    finally:
        module.Windows.child=original
    require(switched and not (root/'junction-race-out').exists(),'real junction race refused without output')
    run(str(source/'..'/source.name),root/'dotdot-out',succeeds=False)
    run(source,root/'selector-traversal-out',('--selection','../package-files.json'),succeeds=False)
    receipt={'status':'PASS','scope':'Actual Windows local package/reader only; no install/network/VM/trust promotion','root':str(root),'runs':runs,'artifact':provenance['artifact'],
             'junctionRace':'actual metadata change before original relative open refused','symlinkSpecific':'NOT_RUN; actual junction reparse tested'}
    (root/'test-result.json').write_text(json.dumps(receipt,indent=2)+'\n',encoding='utf-8')
    print(json.dumps({'status':'PASS','cases':len(runs)+1,'receipt':str(root/'test-result.json')}))


if __name__=='__main__':
    main()
