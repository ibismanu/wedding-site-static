"""Crea invitati.json a partire da un CSV esportato dal foglio degli invitati.

Uso:
    python crea_invitati.py invitati.csv > invitati.json

Il CSV deve avere le colonne: Nome, Cognome, Invitato, Età Bambino.
Vengono inclusi solo gli adulti con Invitato = "Sì" (stessa regola del vecchio import).
"""
import csv
import json
import sys


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    with open(sys.argv[1], encoding="utf-8-sig", newline="") as file:
        reader = csv.DictReader(file)
        required = {"Nome", "Cognome", "Invitato", "Età Bambino"}
        if not reader.fieldnames or not required.issubset(reader.fieldnames):
            sys.exit(f"Il CSV deve contenere le colonne: {', '.join(sorted(required))}")
        names = []
        for row in reader:
            first = (row["Nome"] or "").strip()
            last = (row["Cognome"] or "").strip()
            if (row["Invitato"] or "").strip() == "Sì" and first and last and not (row["Età Bambino"] or "").strip():
                name = f"{first} {last}"
                if name not in names:
                    names.append(name)
    json.dump(sorted(names), sys.stdout, ensure_ascii=False, indent=2)
    sys.stdout.write("\n")
    print(f"{len(names)} invitati", file=sys.stderr)


if __name__ == "__main__":
    main()
