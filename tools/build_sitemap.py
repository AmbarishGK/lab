#!/usr/bin/env python3
"""Write sitemap.xml for the Robot Lab (https://ambarishgk.me/lab/).

Run from the repo root after adding or removing a robot page:
    python3 tools/build_sitemap.py
"""
import pathlib

BASE = "https://ambarishgk.me/lab/"
root = pathlib.Path(__file__).resolve().parent.parent

pages = ["", "about.html", "compare.html", "perception/"]
pages += sorted(p.parent.relative_to(root).as_posix() + "/"
                for p in root.glob("robots/*/index.html"))

lines = ['<?xml version="1.0" encoding="UTF-8"?>',
         '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
lines += [f"  <url><loc>{BASE}{p}</loc></url>" for p in pages]
lines.append("</urlset>")
(root / "sitemap.xml").write_text("\n".join(lines) + "\n")
print(f"sitemap.xml: {len(pages)} pages")
