"""Git에 등록한 확장 파일만 웹 스토어 제출용 ZIP에 담고 다시 검사한다."""
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile
import json
import subprocess

root = Path(__file__).resolve().parents[1]
source = root / "extension"
manifest = json.loads((source / "manifest.json").read_text(encoding="utf-8"))
output = root / "dist" / f"personal-information-filter-in-ai-{manifest['version']}.zip"
output.parent.mkdir(exist_ok=True)

paths = subprocess.check_output(["git", "ls-files", "-z", "--", "extension"], cwd=root)
files = sorted(Path(s.decode("utf-8")).relative_to("extension").as_posix()
               for s in paths.split(b"\0") if s)
required = {"_locales/ko/messages.json", "_locales/en/messages.json", "locale.js",
            "manifest.json", "files.html", "file-page.js", "export.js",
            "popup.js", "popup.css", "files.css", "reader.html", "reader.js",
            manifest["background"]["service_worker"], manifest["action"]["default_popup"],
            *manifest["icons"].values()}
for script in manifest["content_scripts"]:
    required.update(script["js"])
if required.difference(files):
    raise SystemExit(f"누락된 파일 {required.difference(files)}")
with ZipFile(output, "w", ZIP_DEFLATED) as archive:
    for name in files:
        path = source / name
        if not path.resolve().is_relative_to(source) or path.name.startswith("."):
            raise SystemExit(f"포함할 수 없는 경로 {name}")
        archive.write(path, name)
with ZipFile(output) as archive:
    if archive.testzip() or set(archive.namelist()) != set(files):
        raise SystemExit("ZIP 검증 실패")
    for name in files:
        if archive.read(name) != (source / name).read_bytes():
            raise SystemExit(f"내용이 다름 {name}")
print(f"{output.name} / {len(files)}개 파일 / {output.stat().st_size:,}바이트")
