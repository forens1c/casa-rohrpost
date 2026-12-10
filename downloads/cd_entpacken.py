"""Read the verified German Classic Adventures CD BIN locally, with no network."""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path

CD_SHA256 = "51fcadfdd337759a5b51f1a333212730d8c45c746b6e3ca413f8512c558f8b4e"
GAMES = {"ZAKMCKRK": "ZAKEXE.EXE", "MANIAC": "MANIACEX.EXE"}

def extract(image, out):
    if out.exists() or out.is_symlink():
        raise ValueError("Der Zielordner muss neu sein.")
    raw = image.read_bytes()
    if sha256(raw).hexdigest() != CD_SHA256:
        raise ValueError("Nicht das in der Anleitung geprüfte CD-Abbild.")
    iso = b"".join(raw[p+16:p+2064] for p in range(0, len(raw), 2352))

    def ptr(record):
        return int.from_bytes(record[2:6], "little") * 2048, int.from_bytes(record[10:14], "little")

    def children(pair):
        pos, size = pair
        q, data = 0, iso[pos:pos+size]
        while q < len(data):
            size = data[q]
            if not size:
                q = (q // 2048 + 1) * 2048
                continue
            record = data[q:q+size]
            q += size
            name = record[33:33+record[32]].decode("ascii").split(";")[0]
            yield name, ptr(record)

    pvd = iso[16*2048:17*2048]
    if pvd[1:6] != b"CD001":
        raise ValueError("ISO9660-Signatur fehlt.")
    root = dict(children(ptr(pvd[156:])))
    out.mkdir()
    for folder, executable in GAMES.items():
        dest = out / folder
        dest.mkdir()
        for name, (pos, size) in children(root[folder]):
            room = len(name) == 6 and name[:2].isdigit() and name.endswith(".LFL")
            if name == executable or room:
                (dest / name).write_bytes(iso[pos:pos+size])

if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("cd_bin", type=Path)
    cli.add_argument("neuer_ordner", type=Path)
    args = cli.parse_args()
    try:
        extract(args.cd_bin, args.neuer_ordner)
    except (ValueError, OSError) as exc:
        cli.exit(1, f"Stopp: {exc}\n")
    print("ZAKMCKRK und MANIAC wurden lokal ausgelesen.")
