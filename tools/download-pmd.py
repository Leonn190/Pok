import urllib.request
import zipfile
from pathlib import Path

url = "https://github.com/PMDCollab/SpriteCollab/archive/refs/heads/master.zip"
print("Baixando sprites...", flush=True)
urllib.request.urlretrieve(url, "pmd.zip")
print("Extraindo formas normais...", flush=True)
count = 0
with zipfile.ZipFile("pmd.zip") as z:
    Path(".cache/pmd-master").mkdir(parents=True, exist_ok=True)
    Path(".cache/pmd-master/revision.txt").write_bytes(z.comment)
    for arquivo in z.namelist():
        partes = arquivo.split("/")
        if len(partes) == 4 and partes[1] == "sprite" and partes[2].isdigit() and partes[2] != "0000" and partes[3]:
            destino = Path("sprites") / partes[2] / partes[3]
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(z.read(arquivo))
            count += 1
    # Preserve tracker, source credits and standard-form subfolders for the game importer.
    for arquivo in z.namelist():
        partes = arquivo.split("/")
        relative = "/".join(partes[1:])
        if not partes[-1] or ".." in partes:
            continue
        if partes[1] in ("sprite", "portrait") or relative in ("tracker.json", "credit_names.txt", "README.md", "LICENSE.md"):
            destino = Path(".cache/pmd-master") / relative
            destino.parent.mkdir(parents=True, exist_ok=True)
            destino.write_bytes(z.read(arquivo))
Path("pmd.zip").unlink()
print(f"Download concluído! {count} arquivos em sprites/", flush=True)
