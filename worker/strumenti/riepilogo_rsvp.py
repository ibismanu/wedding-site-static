"""Riepilogo delle risposte RSVP salvate nel repository privato.

Uso (dalla cartella del repository privato clonato, dopo un `git pull`):
    python riepilogo_rsvp.py [cartella-repo] [--csv riepilogo.csv]

Stampa chi ha risposto, chi no e i totali per menù; con --csv salva anche una
tabella apribile con Excel / Google Fogli / LibreOffice.
"""
import argparse
import csv
import json
from collections import Counter
from pathlib import Path


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("repo", nargs="?", default=".")
    parser.add_argument("--csv", dest="csv_path")
    args = parser.parse_args()

    repo = Path(args.repo)
    guests = json.loads((repo / "invitati.json").read_text(encoding="utf-8"))
    answers = {}
    for path in sorted((repo / "rsvp").glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        answers[data["nome"]] = data

    present = [a for a in answers.values() if a["confermato"]]
    absent = [a for a in answers.values() if not a["confermato"]]
    missing = [name for name in guests if name not in answers]
    menus = Counter(a["menu"] for a in present)
    for answer in present:
        menus.update(child["menu"] for child in answer.get("dettaglio_bambini", []))

    print(f"Risposte: {len(answers)} su {len(guests)} invitati\n")
    print(f"PRESENTI ({len(present)} adulti, "
          f"{sum(a['bambini'] for a in present)} bambini, {sum(a['neonati'] for a in present)} neonati)")
    for a in sorted(present, key=lambda a: a["nome"]):
        kids = ", ".join(f"{c['eta']} anni/{c['menu']}" for c in a.get("dettaglio_bambini", []))
        print(f"  - {a['nome']}: {a['menu']}" + (f"  [bambini: {kids}]" if kids else ""))
    print(f"\nASSENTI ({len(absent)})")
    for a in sorted(absent, key=lambda a: a["nome"]):
        print(f"  - {a['nome']}")
    print(f"\nNON HANNO ANCORA RISPOSTO ({len(missing)})")
    for name in missing:
        print(f"  - {name}")
    print("\nMENÙ (adulti + bambini presenti)")
    for menu, count in menus.most_common():
        print(f"  {menu}: {count}")

    if args.csv_path:
        with open(args.csv_path, "w", encoding="utf-8-sig", newline="") as file:
            writer = csv.writer(file)
            writer.writerow(["Nome", "Risposta", "Menù", "Bambini (4+)", "Neonati (0-3)",
                             "Dettaglio bambini", "Aggiornato il"])
            for name in sorted(set(guests) | set(answers)):
                a = answers.get(name)
                if a is None:
                    writer.writerow([name, "Nessuna risposta", "", "", "", "", ""])
                    continue
                kids = "; ".join(f"{c['eta']} anni - {c['menu']}" for c in a.get("dettaglio_bambini", []))
                writer.writerow([name, "Sì" if a["confermato"] else "No", a["menu"] or "",
                                 a["bambini"], a["neonati"], kids, a["aggiornato_il"]])
        print(f"\nCSV salvato in {args.csv_path}")


if __name__ == "__main__":
    main()
