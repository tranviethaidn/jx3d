#!/usr/bin/env python3
"""Validate this project's deliberately small skill frontmatter and local links."""
import argparse
import json
import re
import tempfile
from pathlib import Path
from urllib.parse import unquote

NAME = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
LINK = re.compile(r"(?<!!)\[[^\]\n]+\]\(([^)\n]+)\)")
FENCE = re.compile(r"^\s*(`{3,}|~{3,})")

def metadata(path, problems):
    if not path.is_file():
        problems.append(f"Missing {path}")
        return {}
    values = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        item = re.match(r"^\s+(display_name|short_description|default_prompt):\s*(.+)$", line)
        if item:
            try:
                values[item[1]] = json.loads(item[2])
            except (ValueError, TypeError):
                problems.append(f"Expected a quoted metadata string at {path}")
    return values

def check_pack(pack):
    errors = []
    skills = sorted(p for p in pack.iterdir() if p.is_dir() and (p / "SKILL.md").is_file())
    if not skills:
        return ["No skills found"], 0
    for folder in skills:
        path = folder / "SKILL.md"
        text = path.read_text(encoding="utf-8")
        header = re.match(r"\A---\n(.*?)\n---(?:\n|$)", text, re.S)
        if not header:
            errors.append(f"Invalid frontmatter at {path}")
            continue
        fields = {}
        for line in header[1].splitlines():
            match = re.fullmatch(r"([a-z-]+):\s*(.+)", line)
            if not match:
                errors.append(f"Unsupported frontmatter line at {path}")
                continue
            key, value = match.groups()
            if key in fields:
                errors.append(f"Duplicate field {key} at {path}")
            if value.startswith('"'):
                try:
                    value = json.loads(value)
                except ValueError:
                    errors.append(f"Invalid quoted value at {path}")
            fields[key] = value
        name, desc = fields.get("name", ""), fields.get("description", "")
        if not NAME.fullmatch(name) or len(name) > 64 or name != folder.name:
            errors.append(f"Invalid or mismatched skill name at {path}")
        if not isinstance(desc, str) or not desc.strip() or len(desc) > 1024:
            errors.append(f"Invalid description at {path}")
        meta = metadata(folder / "agents/openai.yaml", errors)
        for key in ["display_name", "short_description", "default_prompt"]:
            if not isinstance(meta.get(key), str) or not meta[key].strip():
                errors.append(f"Missing metadata {key} at {folder}")
        if isinstance(meta.get("short_description"), str) and not 25 <= len(meta["short_description"]) <= 64:
            errors.append(f"Metadata description length at {folder}")
        if "$" + name not in str(meta.get("default_prompt", "")):
            errors.append(f"Default prompt does not invoke {name}")
    # Check the entire pack's Markdown, including the catalog and source notes.
    for path in pack.rglob("*.md"):
        fence = None
        for line in path.read_text(encoding="utf-8").splitlines():
            marker = FENCE.match(line)
            if marker:
                kind = marker[1][0]
                fence = kind if fence is None else None if fence == kind else fence
                continue
            if fence:
                continue
            for match in LINK.finditer(line):
                raw = match[1].strip().strip("<>")
                if re.match(r"^[a-z][a-z0-9+.-]*:", raw, re.I) or raw.startswith("#"):
                    continue
                target = unquote(raw.split("#", 1)[0])
                if not target or not (path.parent / target).exists():
                    errors.append(f"Broken link in {path}: {raw}")
    return errors, len(skills)

def self_test():
    with tempfile.TemporaryDirectory(prefix="jx3d-skill-check-") as directory:
        pack = Path(directory)
        skill = pack / "jx3d-check"
        (skill / "agents").mkdir(parents=True)
        source = '---\nname: jx3d-check\ndescription: "Check local fixtures."\n---\n[fixture](fixture.md)\n'
        (skill / "SKILL.md").write_text(source, encoding="utf-8")
        (skill / "fixture.md").write_text("Fixture", encoding="utf-8")
        (skill / "agents/openai.yaml").write_text(
            'interface:\n  display_name: "Fixture"\n  short_description: "Validate the local skill fixture"\n  default_prompt: "Use $jx3d-check to verify the fixture."\n',
            encoding="utf-8",
        )
        assert not check_pack(pack)[0], "Valid fixture rejected"
        (skill / "fixture.md").unlink()
        assert any("Broken link" in e for e in check_pack(pack)[0]), "Missing link undetected"
        (skill / "fixture.md").write_text("Fixture", encoding="utf-8")
        (skill / "SKILL.md").write_text(source.replace("name: jx3d-check", "name: wrong-name"), encoding="utf-8")
        assert any("mismatched" in e for e in check_pack(pack)[0]), "Name mismatch undetected"
        (skill / "SKILL.md").write_text(source, encoding="utf-8")
        meta = skill / "agents/openai.yaml"
        meta.write_text(meta.read_text(encoding="utf-8").replace("$jx3d-check", "$another-skill"), encoding="utf-8")
        assert any("does not invoke" in e for e in check_pack(pack)[0]), "Broken invocation undetected"
    print("PASS validator self-test")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", type=Path, default=Path(__file__).resolve().parents[1])
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
    errors, count = check_pack(args.pack.resolve())
    if errors:
        for error in errors:
            print(error)
        raise SystemExit(1)
    print(f"PASS {count} skills, metadata and local Markdown links")

if __name__ == "__main__":
    main()
